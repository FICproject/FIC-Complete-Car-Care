import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  IndianRupee,
  Camera,
  BarChart3,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  Search,
  Send,
  MessageSquare,
  Building2,
  ShoppingBag,
  Plus,
  LayoutGrid,
  List,
  Wrench,
} from 'lucide-react';
import { api, DashboardLayout, StatusBadge } from '@cccp/shared-ui';
import { ServicesListingView } from './ServicesListingView';

const NAV = [
  { label: 'Dashboard', path: '/service-sup/dashboard', icon: LayoutDashboard },
  { label: 'Bookings & Delays', path: '/service-sup/bookings', icon: Clock },
  { label: 'Customer Queries', path: '/service-sup/queries', icon: MessageSquare },
  { label: 'Franchise SLA', path: '/service-sup/franchises', icon: Building2 },
  { label: 'Services Listing', path: '/service-sup/services', icon: Wrench },
  { label: 'Service Revenue', path: '/service-sup/revenue', icon: IndianRupee },
  { label: 'QC Photo Queue', path: '/service-sup/qc', icon: Camera },
  { label: 'Technician Scorecard', path: '/service-sup/scorecard', icon: BarChart3 },
  { label: 'Procurement Store', path: '/service-sup/store', icon: ShoppingBag },
  { label: 'Daily Reports & Escalations', path: '/service-sup/reports', icon: FileText },
];

const DELAY_REASONS = [
  { value: 'awaiting_estimate', label: 'Awaiting Customer Extra-Estimate Approval' },
  { value: 'parts_delay', label: 'Parts / Consumables Delay' },
  { value: 'bay_congestion', label: 'Workshop Bay Congestion' },
  { value: 'doorstep_transit', label: 'Doorstep Transit / Traffic Delay' },
  { value: 'qc_rework', label: 'QC Rework In Progress' },
  { value: 'tech_unavailable', label: 'Technician Unavailability' },
  { value: 'other', label: 'Other (Specify)' },
];

export function ServiceSupPortal() {
  const location = useLocation();
  const path = location.pathname;

  const [bookings, setBookings] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [reports, setReports] = useState([]);
  const [dailyReports, setDailyReports] = useState([]);
  const [revSummary, setRevSummary] = useState({ completedRevenue: 0, pendingRevenue: 0, totalRoyalty: 0, netFranchisePayable: 0 });
  const [techs, setTechs] = useState([]);

  const [bookingFilter, setBookingFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [bookingSubTab, setBookingSubTab] = useState('list');
  const [bookingSearch, setBookingSearch] = useState('');
  const [qcFilter, setQcFilter] = useState('qc_pending');
  const [reportTab, setReportTab] = useState('daily');
  const [handoverNote, setHandoverNote] = useState('');
  const [handoverSaved, setHandoverSaved] = useState(false);

  const [delayDrawer, setDelayDrawer] = useState(null);
  const [delayForm, setDelayForm] = useState({ delayReasonCode: 'parts_delay', delayRemarks: '', revisedEta: '', supervisorReply: '', resolveQuery: true });
  const [dailyNotes, setDailyNotes] = useState('');
  const [showDailyModal, setShowDailyModal] = useState(false);

  const [remarks, setRemarks] = useState({});
  const [checklist, setChecklist] = useState({
    exteriorWash: true,
    interiorVac: true,
    glassMirrors: true,
    tyresWheels: true,
    zeroScratches: true,
  });
  const [reportModal, setReportModal] = useState(null);
  const [reportDesc, setReportDesc] = useState('');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [storeTab, setStoreTab] = useState('catalog');
  const [storeViewMode, setStoreViewMode] = useState('grid');
  const [productCategory, setProductCategory] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [productDrawer, setProductDrawer] = useState(null);
  const [storeDetailProduct, setStoreDetailProduct] = useState(null);
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const [b, r, dr, rev, s, o, p] = await Promise.all([
        api.get('/bookings'),
        api.get('/reports'),
        api.get('/service-sup/daily-reports'),
        api.get('/service-sup/revenue-summary'),
        api.get('/admin/staff'),
        api.get('/store/orders'),
        api.get('/store/products'),
      ]);
      setBookings(b.data?.bookings || []);
      setEstimates(b.data?.estimates || []);
      setReports(r.data || []);
      setDailyReports(dr.data || []);
      if (rev.data) setRevSummary(rev.data);
      setTechs((s.data || []).filter((u) => u.role === 'technician'));
      setOrders(o.data || []);
      setProducts(p.data || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const notify = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  const now = Date.now();
  const isOverdue = (b) => !['completed', 'delivered', 'cancelled'].includes(b.status) && new Date(b.slaDeadline).getTime() < now;
  const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const completedJobs = bookings.filter((b) => ['completed', 'delivered'].includes(b.status));
  const pendingJobs = bookings.filter((b) => !['completed', 'delivered', 'cancelled'].includes(b.status));
  const overdueList = bookings.filter(isOverdue);
  const qcQueue = bookings.filter((b) => b.status === 'qc_pending');
  const reworkJobs = bookings.filter((b) => b.status === 'rework_required');
  const openQueries = bookings.filter((b) => b.customerQuery?.hasOpenQuery);

  const handleSaveDelay = async (e) => {
    e.preventDefault();
    await api.patch(`/bookings/${delayDrawer._id}/delay-update`, delayForm);
    setDelayDrawer(null);
    notify('Delay reason & customer update saved.');
    loadData();
  };

  const handleSubmitDailyReport = async (e) => {
    e.preventDefault();
    await api.post('/service-sup/daily-reports', {
      reportDate: new Date().toISOString().slice(0, 10),
      metrics: {
        totalBookings: bookings.length,
        completedCount: completedJobs.length,
        pendingCount: pendingJobs.length,
        delayedCount: overdueList.length,
        queriesRaised: openQueries.length,
        queriesResolved: bookings.filter((b) => b.customerQuery?.resolvedAt).length,
        qcApproved: completedJobs.length,
        qcRework: reworkJobs.length,
        completedRevenue: revSummary.completedRevenue,
        pendingRevenue: revSummary.pendingRevenue,
      },
      pendingBreakdown: overdueList.map((b) => ({
        bookingId: b._id,
        bookingCode: b.bookingCode,
        delayReasonCode: b.delayReasonCode || 'other',
        delayRemarks: b.delayRemarks || 'Pending update',
      })),
      supervisorNotes: dailyNotes,
    });
    setDailyNotes('');
    setShowDailyModal(false);
    notify('Daily Work & Revenue Report submitted to Main Admin.');
    loadData();
  };

  const handleQcDecision = async (bookingId, decision) => {
    const r = remarks[bookingId] || '';
    if (decision === 'reject' && !r.trim()) {
      notify('Remarks are required when rejecting a job for rework.');
      return;
    }
    await api.patch(`/bookings/${bookingId}/qc-review`, {
      decision,
      serviceSupRemarks: r || 'QC Approved',
    });
    notify(`Booking QC ${decision === 'approve' ? 'Approved' : 'Rejected for Rework'}.`);
    loadData();
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    await api.post('/reports', {
      targetType: reportModal.targetType,
      targetId: reportModal.targetId,
      targetLabel: reportModal.targetLabel,
      issueCategory: reportModal.issueCategory || 'SLA Breach / Delay',
      description: reportDesc,
    });
    setReportModal(null);
    setReportDesc('');
    notify('Escalation report submitted to Main Admin.');
    loadData();
  };

  const filteredBookings = bookings.filter((b) => {
    const q = bookingSearch.toLowerCase();
    const matchesSearch =
      !q ||
      b.bookingCode?.toLowerCase().includes(q) ||
      b.vehicleSnapshot?.registrationNumber?.toLowerCase().includes(q) ||
      b.customerId?.name?.toLowerCase().includes(q) ||
      b.franchiseId?.garageName?.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (modeFilter !== 'all' && b.serviceMode !== modeFilter) return false;
    if (bookingFilter === 'completed') return ['completed', 'delivered'].includes(b.status);
    if (bookingFilter === 'in_progress') return ['booked', 'assigned', 'in_progress'].includes(b.status);
    if (bookingFilter === 'overdue') return isOverdue(b);
    if (bookingFilter === 'query') return b.customerQuery?.hasOpenQuery;
    return true;
  });

  const filteredQc = bookings.filter((b) => {
    if (qcFilter === 'all') return ['qc_pending', 'rework_required', 'completed'].includes(b.status);
    return b.status === qcFilter;
  });

  const pageTitle = NAV.find((n) => n.path === path)?.label || 'Service Supervisor Dashboard';

  return (
    <DashboardLayout
      navItems={NAV}
      title={pageTitle}
      actionButton={
        <button
          onClick={() => setShowDailyModal(true)}
          className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Send size={14} strokeWidth={1.75} />
          <span>Submit Daily Report to Admin</span>
        </button>
      }
    >
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">{msg}</div>}

      {/* 1. DASHBOARD */}
      {(path === '/service-sup/dashboard' || path === '/service-sup') && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">COMPLETED VS PENDING</div>
              <div className="text-2xl font-extrabold mt-1 text-slate-900">
                {completedJobs.length} <span className="text-sm font-semibold text-slate-400">/ {pendingJobs.length} pending</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Shop Visit & Doorstep</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">SERVICE REVENUE</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">{formatInr(revSummary.completedRevenue)}</div>
              <div className="text-xs text-amber-700 font-semibold mt-1">Pending: {formatInr(revSummary.pendingRevenue)}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">DELAYED & QUERIES</div>
              <div className="text-2xl font-extrabold text-red-600 mt-1">{overdueList.length}</div>
              <div className="text-xs text-slate-500 mt-1">Open Customer Queries: {openQueries.length}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">AWAITING QC & REWORK</div>
              <div className="text-2xl font-extrabold text-purple-700 mt-1">{qcQueue.length}</div>
              <div className="text-xs text-amber-700 font-semibold mt-1">Rework Required: {reworkJobs.length}</div>
            </div>
          </div>

          {/* Work & Revenue Snapshot Strip */}
          <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-[#0F294A] uppercase tracking-wider">Today&apos;s Snapshot:</span>
              <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">Completed: {completedJobs.length}</span>
              <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-800 font-semibold">Pending: {pendingJobs.length}</span>
              <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-800 font-semibold">Revenue: {formatInr(revSummary.completedRevenue)}</span>
            </div>
            <button onClick={() => setShowDailyModal(true)} className="text-xs font-semibold text-[#D97706] hover:underline">
              Review & Send Daily Report →
            </button>
          </div>

          {/* Priority Incomplete Services & Delay Queue */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-base text-slate-900">Priority Incomplete Services & Delay Queue</h2>
            {bookings.slice(0, 6).map((b) => (
              <div key={b._id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${isOverdue(b) ? 'bg-red-600' : 'bg-emerald-500'}`} />
                    <span className="font-bold text-[#0F294A]">{b.bookingCode}</span>
                    <span className="text-xs text-slate-600">{b.customerId?.name} • {b.vehicleSnapshot?.registrationNumber}</span>
                    <StatusBadge status={isOverdue(b) ? 'rework_required' : b.status} labelOverride={isOverdue(b) ? 'Overdue' : undefined} />
                  </div>
                  <div className="text-xs text-slate-500">
                    {b.franchiseId?.garageName} • {b.serviceMode.replace('_', ' ')} • Tech: {b.assignedTechId?.name || 'Unassigned'} • {formatInr(b.price)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setDelayDrawer(b);
                      setDelayForm({
                        delayReasonCode: b.delayReasonCode || 'parts_delay',
                        delayRemarks: b.delayRemarks || '',
                        revisedEta: '',
                        supervisorReply: b.customerQuery?.supervisorReply || '',
                        resolveQuery: true,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                  >
                    Log Delay Reason
                  </button>
                  <button
                    onClick={() => setReportModal({ targetType: 'booking', targetId: b._id, targetLabel: `${b.bookingCode} (${b.franchiseId?.garageName})` })}
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <AlertTriangle size={13} strokeWidth={1.75} />
                    <span>Report Admin</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. BOOKINGS & DELAYS (WITH MODE FILTER & EXTRA ESTIMATES) */}
      {path === '/service-sup/bookings' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex gap-2">
              <button
                onClick={() => setBookingSubTab('list')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${bookingSubTab === 'list' ? 'bg-[#0F294A] text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                Bookings & SLA ({bookings.length})
              </button>
              <button
                onClick={() => setBookingSubTab('estimates')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${bookingSubTab === 'estimates' ? 'bg-[#0F294A] text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                Extra Estimates & Approvals ({estimates.length})
              </button>
            </div>
            {bookingSubTab === 'list' && (
              <div className="flex gap-1.5">
                {[
                  { id: 'all', label: 'All Modes' },
                  { id: 'doorstep', label: 'Doorstep' },
                  { id: 'shop_visit', label: 'Shop Visit' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setModeFilter(m.id)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold border ${modeFilter === m.id ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-slate-600 border-slate-200'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {bookingSubTab === 'estimates' ? (
            <div className="space-y-2.5">
              {estimates.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No extra work estimates raised.</p>
              ) : (
                estimates.map((est) => {
                  const linked = bookings.find((b) => String(b._id) === String(est.bookingId));
                  return (
                    <div key={est._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-[#0F294A]">{linked?.bookingCode || 'Booking'}</span> • Estimate v{est.version} • <strong>{formatInr(est.totalAmount)}</strong>
                        <div className="text-slate-500 mt-0.5">{(est.lineItems || []).map((i) => i.description).join(', ')}</div>
                      </div>
                      <StatusBadge status={est.customerDecision === 'approved' ? 'completed' : est.customerDecision === 'rejected' ? 'rejected' : 'assigned'} labelOverride={est.customerDecision.replace('_', ' ')} />
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: `All Bookings (${bookings.length})` },
                { id: 'completed', label: `Completed (${completedJobs.length})` },
                { id: 'in_progress', label: `In Progress (${pendingJobs.length})` },
                { id: 'overdue', label: `Delayed / Overdue (${overdueList.length})` },
                { id: 'query', label: `Customer Queries (${openQueries.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setBookingFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    bookingFilter === f.id ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative w-64">
              <Search size={14} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search Booking, Reg No, Garage..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Booking ID</th>
                  <th className="p-3">Customer & Vehicle</th>
                  <th className="p-3">Garage</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Revenue</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Delay Reason</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBookings.map((b, idx) => (
                  <tr key={b._id}>
                    <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="p-3 font-bold text-[#0F294A]">{b.bookingCode}</td>
                    <td className="p-3">{b.customerId?.name} • {b.vehicleSnapshot?.registrationNumber}</td>
                    <td className="p-3">{b.franchiseId?.garageName}</td>
                    <td className="p-3 capitalize">{b.serviceMode.replace('_', ' ')}</td>
                    <td className="p-3 font-semibold">{formatInr(b.price)}</td>
                    <td className="p-3"><StatusBadge status={isOverdue(b) ? 'rework_required' : b.status} labelOverride={isOverdue(b) ? 'Overdue' : undefined} /></td>
                    <td className="p-3 text-slate-500">{b.delayReasonCode ? b.delayReasonCode.replace('_', ' ') : '—'}</td>
                    <td className="p-3 flex gap-1.5">
                      <button
                        onClick={() => {
                          setDelayDrawer(b);
                          setDelayForm({
                            delayReasonCode: b.delayReasonCode || 'parts_delay',
                            delayRemarks: b.delayRemarks || '',
                            revisedEta: '',
                            supervisorReply: b.customerQuery?.supervisorReply || '',
                            resolveQuery: true,
                          });
                        }}
                        className="px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold"
                      >
                        Inspect / Delay
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            </>
          )}
        </div>
      )}

      {/* 2B. CUSTOMER DELAY QUERIES */}
      {path === '/service-sup/queries' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-base text-slate-900">Customer Delay Queries ({openQueries.length} Open)</h2>
          {bookings.filter((b) => b.customerQuery?.hasOpenQuery || b.customerQuery?.queryText).length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No customer delay queries raised.</p>
          ) : (
            <div className="space-y-3">
              {bookings
                .filter((b) => b.customerQuery?.hasOpenQuery || b.customerQuery?.queryText)
                .map((b) => (
                  <div key={b._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#0F294A]">{b.bookingCode}</span>
                        <span className="text-slate-600">{b.customerId?.name} • {b.vehicleSnapshot?.registrationNumber}</span>
                        <StatusBadge status={b.customerQuery?.hasOpenQuery ? 'escalated' : 'completed'} labelOverride={b.customerQuery?.hasOpenQuery ? 'Open Query' : 'Resolved'} />
                      </div>
                      <p className="text-slate-700">{b.customerQuery?.queryText}</p>
                      {b.customerQuery?.supervisorReply && <p className="text-emerald-700 font-semibold">Reply: {b.customerQuery.supervisorReply}</p>}
                    </div>
                    <button
                      onClick={() => {
                        setDelayDrawer(b);
                        setDelayForm({
                          delayReasonCode: b.delayReasonCode || 'parts_delay',
                          delayRemarks: b.delayRemarks || '',
                          revisedEta: '',
                          supervisorReply: b.customerQuery?.supervisorReply || '',
                          resolveQuery: true,
                        });
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#0F294A] text-white font-semibold shrink-0"
                    >
                      Respond & Resolve
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* 2C. FRANCHISE SLA & DELAY SUMMARY */}
      {path === '/service-sup/franchises' && (() => {
        const byFranchise = Object.values(
          bookings.reduce((acc, b) => {
            const fId = b.franchiseId?._id || 'unknown';
            if (!acc[fId]) {
              acc[fId] = { name: b.franchiseId?.garageName || 'Unknown Garage', completed: 0, pending: 0, delayed: 0, revenue: 0 };
            }
            if (['completed', 'delivered'].includes(b.status)) {
              acc[fId].completed += 1;
              acc[fId].revenue += b.price || 0;
            } else if (b.status !== 'cancelled') {
              acc[fId].pending += 1;
            }
            if (isOverdue(b)) acc[fId].delayed += 1;
            return acc;
          }, {})
        );
        return (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <h2 className="font-bold text-base text-slate-900 mb-3">Franchise SLA & Delay Summary</h2>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Garage Name</th>
                  <th className="p-3">Completed</th>
                  <th className="p-3">Pending</th>
                  <th className="p-3">Delayed / Overdue</th>
                  <th className="p-3">Completed Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {byFranchise.map((f, idx) => (
                  <tr key={f.name}>
                    <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="p-3 font-bold text-[#0F294A]">{f.name}</td>
                    <td className="p-3 text-emerald-700 font-semibold">{f.completed}</td>
                    <td className="p-3 text-amber-700 font-semibold">{f.pending}</td>
                    <td className="p-3 text-red-600 font-semibold">{f.delayed}</td>
                    <td className="p-3 font-bold">{formatInr(f.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* 3. SERVICE REVENUE */}
      {path === '/service-sup/revenue' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">COMPLETED SERVICE REVENUE</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">{formatInr(revSummary.completedRevenue)}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">PENDING PIPELINE REVENUE</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">{formatInr(revSummary.pendingRevenue)}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">FIC ROYALTY SHARE</div>
              <div className="text-2xl font-extrabold text-[#0F294A] mt-1">{formatInr(revSummary.totalRoyalty)}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">NET FRANCHISE PAYABLE</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{formatInr(revSummary.netFranchisePayable)}</div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <h2 className="font-bold text-base text-slate-900 mb-3">Booking-Level Service Revenue Ledger</h2>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Booking ID</th>
                  <th className="p-3">Garage</th>
                  <th className="p-3">Service Package</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Total Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bookings.map((b, idx) => (
                  <tr key={b._id}>
                    <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="p-3 text-slate-500">{b.scheduledDate}</td>
                    <td className="p-3 font-bold text-[#0F294A]">{b.bookingCode}</td>
                    <td className="p-3">{b.franchiseId?.garageName}</td>
                    <td className="p-3">{b.servicePackage?.serviceName}</td>
                    <td className="p-3 capitalize">{b.serviceMode.replace('_', ' ')}</td>
                    <td className="p-3"><StatusBadge status={b.status} /></td>
                    <td className="p-3 font-bold text-slate-900">{formatInr(b.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2B. CUSTOMER DELAY QUERIES */}
      {path === '/service-sup/queries' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-base text-slate-900">Customer Delay Queries ({openQueries.length} Open)</h2>
          {bookings.filter((b) => b.customerQuery?.hasOpenQuery || b.customerQuery?.queryText).length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No customer delay queries raised.</p>
          ) : (
            <div className="space-y-3">
              {bookings
                .filter((b) => b.customerQuery?.hasOpenQuery || b.customerQuery?.queryText)
                .map((b) => (
                  <div key={b._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#0F294A]">{b.bookingCode}</span>
                        <span className="text-slate-600">{b.customerId?.name} • {b.vehicleSnapshot?.registrationNumber}</span>
                        <StatusBadge status={b.customerQuery?.hasOpenQuery ? 'escalated' : 'completed'} labelOverride={b.customerQuery?.hasOpenQuery ? 'Open Query' : 'Resolved'} />
                      </div>
                      <p className="text-slate-700">{b.customerQuery?.queryText}</p>
                      {b.customerQuery?.supervisorReply && <p className="text-emerald-700 font-semibold">Reply: {b.customerQuery.supervisorReply}</p>}
                    </div>
                    <button
                      onClick={() => {
                        setDelayDrawer(b);
                        setDelayForm({
                          delayReasonCode: b.delayReasonCode || 'parts_delay',
                          delayRemarks: b.delayRemarks || '',
                          revisedEta: '',
                          supervisorReply: b.customerQuery?.supervisorReply || '',
                          resolveQuery: true,
                        });
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#0F294A] text-white font-semibold shrink-0"
                    >
                      Respond & Resolve
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* 2C. FRANCHISE SLA & DELAY SUMMARY */}
      {path === '/service-sup/franchises' && (() => {
        const byFranchise = Object.values(
          bookings.reduce((acc, b) => {
            const fId = b.franchiseId?._id || 'unknown';
            if (!acc[fId]) {
              acc[fId] = { name: b.franchiseId?.garageName || 'Unknown Garage', completed: 0, pending: 0, delayed: 0, revenue: 0 };
            }
            if (['completed', 'delivered'].includes(b.status)) {
              acc[fId].completed += 1;
              acc[fId].revenue += b.price || 0;
            } else if (b.status !== 'cancelled') {
              acc[fId].pending += 1;
            }
            if (isOverdue(b)) acc[fId].delayed += 1;
            return acc;
          }, {})
        );
        return (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <h2 className="font-bold text-base text-slate-900 mb-3">Franchise SLA & Delay Summary</h2>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Garage Name</th>
                  <th className="p-3">Completed</th>
                  <th className="p-3">Pending</th>
                  <th className="p-3">Delayed / Overdue</th>
                  <th className="p-3">Completed Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {byFranchise.map((f, idx) => (
                  <tr key={f.name}>
                    <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="p-3 font-bold text-[#0F294A]">{f.name}</td>
                    <td className="p-3 text-emerald-700 font-semibold">{f.completed}</td>
                    <td className="p-3 text-amber-700 font-semibold">{f.pending}</td>
                    <td className="p-3 text-red-600 font-semibold">{f.delayed}</td>
                    <td className="p-3 font-bold">{formatInr(f.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* 4. QC PHOTO QUEUE */}
      {path === '/service-sup/qc' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'qc_pending', label: 'Waiting for Review' },
              { id: 'rework_required', label: 'Rework Required' },
              { id: 'completed', label: 'Approved' },
              { id: 'all', label: 'All QC Jobs' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setQcFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  qcFilter === f.id ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredQc.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No jobs in this QC filter.
            </div>
          ) : (
            filteredQc.map((b) => (
              <div key={b._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm">{b.bookingCode} • {b.vehicleSnapshot?.registrationNumber}</span>
                    <span className="text-xs text-slate-500 ml-2">Tech: {b.assignedTechId?.name} • {b.franchiseId?.garageName}</span>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                    <div className="text-xs font-bold text-slate-600 mb-1.5">BEFORE PHOTO</div>
                    <img src={b.beforePhotoUrl || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80'} alt="Before" className="w-full h-40 object-cover rounded" />
                  </div>
                  <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                    <div className="text-xs font-bold text-slate-600 mb-1.5">AFTER PHOTO</div>
                    <img src={b.afterPhotoUrl || 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=600&q=80'} alt="After" className="w-full h-40 object-cover rounded" />
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2">
                    <div className="text-xs font-bold text-slate-700">5-POINT QUALITY CHECKLIST</div>
                    {Object.entries({
                      exteriorWash: 'Exterior Wash & Finish',
                      interiorVac: 'Interior Vacuuming & Trim',
                      glassMirrors: 'Glass & Mirrors Streak-Free',
                      tyresWheels: 'Tyres & Wheels',
                      zeroScratches: 'Zero New Scratches',
                    }).map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={checklist[key]}
                          onChange={(e) => setChecklist({ ...checklist, [key]: e.target.checked })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {b.status === 'qc_pending' && (
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                    <input
                      value={remarks[b._id] || ''}
                      onChange={(e) => setRemarks({ ...remarks, [b._id]: e.target.value })}
                      placeholder="Supervisor remarks (required if rejecting)"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                    <button
                      onClick={() => handleQcDecision(b._id, 'reject')}
                      className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <XCircle size={15} strokeWidth={1.75} />
                      <span>Reject & Request Rework</span>
                    </button>
                    <button
                      onClick={() => handleQcDecision(b._id, 'approve')}
                      className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={15} strokeWidth={1.75} />
                      <span>Approve Quality</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 5. TECHNICIAN SCORECARD */}
      {path === '/service-sup/scorecard' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-base text-slate-900 mb-3">Technician Performance Scorecard</h2>
          <div className="space-y-2">
            {techs.map((t) => {
              const techJobs = bookings.filter((b) => String(b.assignedTechId?._id) === String(t._id));
              const completed = techJobs.filter((b) => ['completed', 'delivered'].includes(b.status)).length;
              const delayed = techJobs.filter(isOverdue).length;
              const reworks = techJobs.reduce((s, b) => s + (b.reworkCount || 0), 0);
              return (
                <div key={t._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-bold">{t.name}</span> • {t.franchiseId?.garageName || 'Central'}
                    <div className="text-xs text-slate-500">Completed: {completed} • Delayed: {delayed} • Rework Count: {reworks}</div>
                  </div>
                  <button
                    onClick={() => setReportModal({ targetType: 'technician', targetId: t._id, targetLabel: `Tech: ${t.name}`, issueCategory: 'Workmanship Quality' })}
                    className="px-3 py-1.5 rounded bg-red-50 text-red-700 text-xs font-semibold"
                  >
                    Escalate Tech to Admin
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5B. PROCUREMENT STORE */}
      {path === '/service-sup/store' && (() => {
        const categories = ['all', 'Pressure Washers & Vacuums', 'Polishing & Detailing Machines', 'Diagnostics & Air Tools', 'Hand Toolkits & Lifts', 'Car Care Chemicals & PPF'];
        const filteredProducts = products.filter((p) => {
          const matchCat = productCategory === 'all' || p.category === productCategory;
          const q = productSearch.toLowerCase();
          const matchQ = !q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q);
          return matchCat && matchQ;
        });
        const activeCount = products.filter((p) => p.isActive).length;
        const lowStockCount = products.filter((p) => p.stockQty <= 5).length;
        const pendingOrdersCount = orders.filter((o) => o.paymentStatus === 'pending_verification').length;
        const totalRev = orders.filter((o) => o.paymentStatus === 'verified').reduce((sum, o) => sum + (o.totalAmount || 0), 0);

        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-400">Active Products</div>
                <div className="text-2xl font-bold text-[#0F294A] mt-1">{activeCount}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-400">Low Stock Alerts</div>
                <div className="text-2xl font-bold text-[#D97706] mt-1">{lowStockCount}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-400">Pending Order Verifications</div>
                <div className="text-2xl font-bold text-[#0F294A] mt-1">{pendingOrdersCount}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase text-slate-400">Procurement Revenue</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">{formatInr(totalRev)}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setStoreTab('catalog')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${storeTab === 'catalog' ? 'bg-[#0F294A] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600'}`}
                >
                  Product Catalog &amp; Stock ({products.length})
                </button>
                <button
                  onClick={() => setStoreTab('orders')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${storeTab === 'orders' ? 'bg-[#0F294A] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600'}`}
                >
                  Franchise Procurement Orders ({orders.length})
                </button>
              </div>
              <button
                onClick={() => setProductDrawer({ name: '', sku: `FIC-EQ-${Math.floor(100 + Math.random() * 900)}`, brand: '', category: 'Pressure Washers & Vacuums', description: '', b2bPrice: 5000, mrp: 6500, stockQty: 10, warrantyMonths: 12, imageUrl: '', isActive: true })}
                className="px-4 py-2 rounded-xl bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs"
              >
                <Plus size={14} strokeWidth={1.75} />
                Add Product
              </button>
            </div>

            {storeTab === 'catalog' && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search size={15} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search Product, SKU, Brand, Category..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => setStoreViewMode('grid')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${storeViewMode === 'grid' ? 'bg-[#0b2545] text-white' : 'text-slate-600'}`}
                    >
                      <LayoutGrid size={14} strokeWidth={1.75} /> Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoreViewMode('list')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${storeViewMode === 'list' ? 'bg-[#0b2545] text-white' : 'text-slate-600'}`}
                    >
                      <List size={14} strokeWidth={1.75} /> List
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setProductCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${productCategory === cat ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}
                    >
                      {cat === 'all' ? 'All Categories' : cat}
                    </button>
                  ))}
                </div>

                {storeViewMode === 'grid' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredProducts.map((p, idx) => (
                      <div key={p._id} className="rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-slate-300 hover:shadow-sm transition flex flex-col justify-between">
                        <div>
                          <div className="relative h-44 bg-slate-100">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">No Image</div>
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold">
                              #{idx + 1} • {p.brand}
                            </span>
                            <span className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-bold ${p.stockQty <= 5 ? 'bg-red-600 text-white' : 'bg-emerald-700 text-white'}`}>
                              {p.stockQty} in stock
                            </span>
                          </div>
                          <div className="p-4 space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#D97706]">{p.category}</div>
                            <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{p.name}</h3>
                            <div className="text-[11px] font-mono text-slate-400">{p.sku}</div>
                            <div className="flex items-baseline gap-2 pt-1">
                              <span className="text-base font-bold text-slate-900">{formatInr(p.b2bPrice)}</span>
                              <span className="text-xs text-slate-400 line-through">{formatInr(p.mrp)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="px-4 pb-4 flex gap-2">
                          <button
                            onClick={() => setStoreDetailProduct(p)}
                            className="flex-1 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                          >
                            View Details
                          </button>
                          <button
                            onClick={() => setProductDrawer(p)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 uppercase">
                        <tr>
                          <th className="p-3">S.No</th>
                          <th className="p-3">Product &amp; SKU</th>
                          <th className="p-3">Category &amp; Brand</th>
                          <th className="p-3">B2B Price / MRP</th>
                          <th className="p-3">Stock Qty</th>
                          <th className="p-3">Warranty</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredProducts.map((p, idx) => (
                          <tr key={p._id}>
                            <td className="p-3 font-semibold text-slate-500">{idx + 1}</td>
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{p.name}</div>
                              <div className="font-mono text-[11px] text-slate-400">{p.sku}</div>
                            </td>
                            <td className="p-3">
                              <div className="text-slate-700">{p.category}</div>
                              <div className="text-[11px] text-slate-400">{p.brand}</div>
                            </td>
                            <td className="p-3">
                              <span className="font-bold text-slate-900">{formatInr(p.b2bPrice)}</span>{' '}
                              <span className="text-slate-400 line-through">{formatInr(p.mrp)}</span>
                            </td>
                            <td className="p-3 font-bold text-emerald-700">{p.stockQty}</td>
                            <td className="p-3 text-slate-600">{p.warrantyMonths}m</td>
                            <td className="p-3"><StatusBadge status={p.isActive ? 'active' : 'inactive'} /></td>
                            <td className="p-3 flex gap-1.5">
                              <button onClick={() => setStoreDetailProduct(p)} className="px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold">View</button>
                              <button onClick={() => setProductDrawer(p)} className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 font-semibold">Edit</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {storeTab === 'orders' && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h2 className="font-bold text-base text-slate-900">Franchise Procurement Orders ({orders.length})</h2>
                {orders.map((o, idx) => (
                  <div key={o._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <div>
                      <span className="text-xs font-bold text-slate-400 mr-2">#{idx + 1}</span>
                      <span className="font-bold text-[#0F294A]">{o.orderCode}</span> • {o.franchiseId?.garageName || 'Franchise'} • <strong>{formatInr(o.totalAmount)}</strong> • Ref: {o.utrReference || 'N/A'}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={o.paymentStatus} />
                      {o.paymentStatus === 'pending_verification' && (
                        <button
                          onClick={async () => {
                            await api.patch(`/store/orders/${o._id}`, { paymentStatus: 'verified', fulfillmentStatus: 'dispatched' });
                            notify('Order verified and dispatched.');
                            loadData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#D97706] text-white text-xs font-semibold"
                        >
                          Verify &amp; Dispatch
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {productDrawer && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (productDrawer._id) {
                      await api.put(`/store/products/${productDrawer._id}`, productDrawer);
                      notify('Product updated.');
                    } else {
                      await api.post('/store/products', productDrawer);
                      notify('Product added to catalog.');
                    }
                    setProductDrawer(null);
                    loadData();
                  }}
                  className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 max-h-[90vh] overflow-y-auto"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-slate-900">{productDrawer._id ? 'Edit Product' : 'Add Tool / Machine'}</h3>
                    <button type="button" onClick={() => setProductDrawer(null)}><X size={18} strokeWidth={1.75} /></button>
                  </div>
                  <input required placeholder="Product Name *" value={productDrawer.name} onChange={(e) => setProductDrawer({ ...productDrawer, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required placeholder="SKU *" value={productDrawer.sku} onChange={(e) => setProductDrawer({ ...productDrawer, sku: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                    <input required placeholder="Brand *" value={productDrawer.brand} onChange={(e) => setProductDrawer({ ...productDrawer, brand: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                  </div>
                  <select value={productDrawer.category} onChange={(e) => setProductDrawer({ ...productDrawer, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs">
                    {categories.filter((c) => c !== 'all').map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input placeholder="Product Image URL" value={productDrawer.imageUrl || ''} onChange={(e) => setProductDrawer({ ...productDrawer, imageUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                  <textarea required rows={2} placeholder="Short Description *" value={productDrawer.description} onChange={(e) => setProductDrawer({ ...productDrawer, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">B2B Price (₹) *</label>
                      <input type="number" required value={productDrawer.b2bPrice} onChange={(e) => setProductDrawer({ ...productDrawer, b2bPrice: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">MRP (₹) *</label>
                      <input type="number" required value={productDrawer.mrp} onChange={(e) => setProductDrawer({ ...productDrawer, mrp: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Stock Qty *</label>
                      <input type="number" required value={productDrawer.stockQty} onChange={(e) => setProductDrawer({ ...productDrawer, stockQty: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Warranty (Months)</label>
                      <input type="number" value={productDrawer.warrantyMonths} onChange={(e) => setProductDrawer({ ...productDrawer, warrantyMonths: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0F294A] text-white text-xs font-semibold">Save Product</button>
                </form>
              </div>
            )}

            {storeDetailProduct && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-slate-900">Procurement Product Details</h3>
                    <button onClick={() => setStoreDetailProduct(null)}><X size={18} strokeWidth={1.75} /></button>
                  </div>
                  {storeDetailProduct.imageUrl && (
                    <img src={storeDetailProduct.imageUrl} alt={storeDetailProduct.name} className="w-full h-44 object-cover rounded-xl" />
                  )}
                  <div className="text-xs space-y-1.5">
                    <div><strong>Product:</strong> {storeDetailProduct.name}</div>
                    <div><strong>SKU:</strong> {storeDetailProduct.sku} | <strong>Brand:</strong> {storeDetailProduct.brand}</div>
                    <div><strong>Category:</strong> {storeDetailProduct.category}</div>
                    <div><strong>Description:</strong> {storeDetailProduct.description}</div>
                    <div><strong>B2B Price:</strong> {formatInr(storeDetailProduct.b2bPrice)} | <strong>MRP:</strong> {formatInr(storeDetailProduct.mrp)}</div>
                    <div><strong>Available Stock:</strong> {storeDetailProduct.stockQty} | <strong>Warranty:</strong> {storeDetailProduct.warrantyMonths} months</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 5B. SERVICES LISTING */}
      {path === '/service-sup/services' && <ServicesListingView />}

      {/* 6. DAILY REPORTS & ESCALATIONS */}
      {path === '/service-sup/reports' && (
        <div className="space-y-5">
          <div className="flex gap-2">
            <button
              onClick={() => setReportTab('daily')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${reportTab === 'daily' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
            >
              Daily Work & Revenue Reports ({dailyReports.length})
            </button>
            <button
              onClick={() => setReportTab('escalations')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${reportTab === 'escalations' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
            >
              Formal Escalations Log ({reports.length})
            </button>
            <button
              onClick={() => setReportTab('handover')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${reportTab === 'handover' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
            >
              Shift Handover Notes
            </button>
          </div>

          {reportTab === 'handover' ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="font-bold text-base text-slate-900">Shift Handover Notes</h2>
              <div className="grid sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div><strong>Open Pending:</strong> {pendingJobs.length}</div>
                <div><strong>Open Queries:</strong> {openQueries.length}</div>
                <div><strong>Active Reworks:</strong> {reworkJobs.length}</div>
                <div><strong>Provisional Revenue:</strong> {formatInr(revSummary.completedRevenue)}</div>
              </div>
              <textarea
                rows={4}
                value={handoverNote}
                onChange={(e) => setHandoverNote(e.target.value)}
                placeholder="Write end-of-shift context for incoming supervisor or Main Admin..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => { setHandoverSaved(true); setTimeout(() => setHandoverSaved(false), 3000); }}
                className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
              >
                Save Shift Handover Note
              </button>
              {handoverSaved && <p className="text-xs font-semibold text-emerald-700">Shift handover note saved.</p>}
            </div>
          ) : reportTab === 'daily' ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-slate-900">Submitted Daily Reports to Main Admin</h2>
                <button onClick={() => setShowDailyModal(true)} className="px-3.5 py-2 rounded-lg bg-[#D97706] text-white text-xs font-semibold">
                  + New Daily Report
                </button>
              </div>
              {dailyReports.length === 0 ? (
                <p className="text-sm text-slate-500">No daily reports submitted yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {dailyReports.map((dr) => (
                    <div key={dr._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-[#0F294A]">{dr.reportCode}</span> • Date: {dr.reportDate} • Completed: {dr.metrics?.completedCount} • Pending: {dr.metrics?.pendingCount} • <strong>Revenue: {formatInr(dr.metrics?.completedRevenue)}</strong>
                        {dr.supervisorNotes && <div className="text-slate-500 mt-0.5">Notes: {dr.supervisorNotes}</div>}
                      </div>
                      <StatusBadge status={dr.status === 'reviewed_by_admin' ? 'verified' : 'booked'} labelOverride={dr.status.replace('_', ' ')} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-base text-slate-900">Escalations Reported to Main Admin</h2>
              {reports.map((r) => (
                <div key={r._id} className="p-3.5 rounded-lg border border-slate-200 text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{r.reportCode} • {r.targetLabel}</span>
                    <StatusBadge status={r.status === 'open' ? 'escalated' : 'completed'} labelOverride={r.status} />
                  </div>
                  <div className="text-xs text-slate-600">{r.issueCategory}: {r.description}</div>
                  {r.adminDirective && <div className="text-xs text-emerald-700 font-semibold">Admin Directive: {r.adminDirective}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SLIDE-OVER DELAY & CUSTOMER QUERY DRAWER */}
      {delayDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <div className="text-xs font-bold text-[#D97706]">{delayDrawer.bookingCode}</div>
                <h3 className="font-bold text-base text-slate-900">Delay Reason & Customer Query</h3>
              </div>
              <button onClick={() => setDelayDrawer(null)} className="p-1 rounded hover:bg-slate-100"><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveDelay} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delay / Pending Reason</label>
                <select
                  value={delayForm.delayReasonCode}
                  onChange={(e) => setDelayForm({ ...delayForm, delayReasonCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                >
                  {DELAY_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Supervisor Remarks & Action Plan</label>
                <textarea
                  rows={2}
                  value={delayForm.delayRemarks}
                  onChange={(e) => setDelayForm({ ...delayForm, delayRemarks: e.target.value })}
                  placeholder="Reason received from franchise/technician..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Update / Query Reply</label>
                <input
                  value={delayForm.supervisorReply}
                  onChange={(e) => setDelayForm({ ...delayForm, supervisorReply: e.target.value })}
                  placeholder="Message to update customer..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold">
                Update Delay Status & Notify Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DAILY REPORT MODAL */}
      {showDailyModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitDailyReport} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <h3 className="font-bold text-base">Submit Daily Work & Revenue Report</h3>
              <button type="button" onClick={() => setShowDailyModal(false)}><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div><strong>Completed:</strong> {completedJobs.length}</div>
              <div><strong>Pending:</strong> {pendingJobs.length}</div>
              <div><strong>Overdue:</strong> {overdueList.length}</div>
              <div><strong>Revenue:</strong> {formatInr(revSummary.completedRevenue)}</div>
            </div>
            <textarea
              rows={3}
              value={dailyNotes}
              onChange={(e) => setDailyNotes(e.target.value)}
              placeholder="Operational highlights, bottlenecks, or garage notes for Main Admin..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0F294A] text-white text-sm font-semibold">
              Submit Report to Main Admin
            </button>
          </form>
        </div>
      )}

      {/* REPORT TO ADMIN MODAL */}
      {reportModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitReport} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <h3 className="font-bold text-base">Report Issue to Main Admin</h3>
              <button type="button" onClick={() => setReportModal(null)}><X size={18} /></button>
            </div>
            <div className="text-xs font-semibold text-slate-600">Target: {reportModal.targetLabel}</div>
            <textarea
              rows={3}
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              placeholder="Describe the SLA delay, complaint, or quality issue..."
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-lg bg-red-600 text-white text-sm font-semibold">
              Submit Escalation Report
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
