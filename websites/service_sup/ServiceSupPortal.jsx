import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  ArrowUpRight,
  RefreshCw,
  Eye,
  UserCircle,
  CreditCard,
  ClipboardList,
  MapPin,
} from 'lucide-react';
import { api, DashboardLayout, StatusBadge, UserProfilePanel, portalRealtime } from '@cccp/shared-ui';
import { MembershipAdminPanel } from '../admin/src/pages/MembershipAdminPanel.jsx';
import { ServicesListingView } from './ServicesListingView';
import {
  ServiceDailyReportModal,
  ServiceDailyReportsLedger,
  ServiceEscalationModal,
} from './ServiceReportsModule';

const NAV_BASE = [
  { label: 'Dashboard', path: '/service-sup/dashboard', icon: LayoutDashboard, section: 'Daily Work' },
  { label: 'New Garages', path: '/service-sup/onboarding', icon: Building2, section: 'Daily Work', badgeKey: 'pendingGarages', badgeTone: 'warning' },
  { label: 'Bookings', path: '/service-sup/bookings', icon: Clock, section: 'Daily Work', badgeKey: 'overdue', badgeTone: 'danger' },
  { label: 'Roadside Help', path: '/service-sup/emergencies', icon: AlertTriangle, section: 'Daily Work', badgeKey: 'emergencies', badgeTone: 'danger' },
  { label: 'Customer Help', path: '/service-sup/queries', icon: MessageSquare, section: 'Daily Work', badgeKey: 'queries', badgeTone: 'warning' },
  { label: 'Service Center', path: '/service-sup/service-centers', icon: Building2, section: 'Quality & Garages' },
  { label: 'Photo Check', path: '/service-sup/qc', icon: Camera, section: 'Quality & Garages', badgeKey: 'qc', badgeTone: 'warning' },
  { label: 'Garage Speed', path: '/service-sup/franchises', icon: Building2, section: 'Quality & Garages' },
  { label: 'Tech Ratings', path: '/service-sup/scorecard', icon: BarChart3, section: 'Quality & Garages' },
  { label: 'Service List', path: '/service-sup/services', icon: Wrench, section: 'Quality & Garages' },
  { label: 'Membership Plans', path: '/service-sup/memberships', icon: CreditCard, section: 'Quality & Garages' },
  { label: 'Earnings', path: '/service-sup/revenue', icon: IndianRupee, section: 'Money & Reports' },
  { label: 'Parts Store', path: '/service-sup/store', icon: ShoppingBag, section: 'Money & Reports' },
  { label: 'Daily Reports', path: '/service-sup/reports', icon: FileText, section: 'Money & Reports' },
];

const PAGE_SUBTITLES = {
  '/service-sup': 'Monitor live garage work, delayed bookings, roadside help calls, and photo checks.',
  '/service-sup/dashboard': 'Monitor live garage work, delayed bookings, roadside help calls, and photo checks.',
  '/service-sup/bookings': 'Track garage visits, doorstep services, delays, and customer approvals.',
  '/service-sup/emergencies': 'Respond to live roadside breakdown calls and send nearby help.',
  '/service-sup/queries': 'Answer customer questions and resolve delivery issues quickly.',
  '/service-sup/qc': 'Check completed service photos and approve or request fixes.',
  '/service-sup/franchises': 'Review partner garage speed, completed jobs, and on-time performance.',
  '/service-sup/scorecard': 'Check technician job completion, quality ratings, and rework count.',
  '/service-sup/services': 'View active car service packages, times, and standard prices.',
  '/service-sup/service-centers': 'View and monitor all admin-approved franchise service centers across serviceable locations.',
  '/service-sup/onboarding': 'Check new garage documents, assign codes, and approve portal access.',
  '/service-sup/revenue': 'Track completed service earnings, pending payments, and garage shares.',
  '/service-sup/store': 'View spare parts stock and manage supply orders from partner garages.',
  '/service-sup/reports': 'Submit end-of-day shift summaries and view urgent tickets sent to Admin.',
  '/service-sup/profile': 'View and edit your personal account details or update your password.',
};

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
  const navigate = useNavigate();
  const path = location.pathname;

  const [bookings, setBookings] = useState([]);
  const [franchises, setFranchises] = useState([]);
  const [onboardingFilter, setOnboardingFilter] = useState('all');
  const [onboardingView, setOnboardingView] = useState('list');
  const [inspectFranchise, setInspectFranchise] = useState(null);
  const [inspectTab, setInspectTab] = useState('overview');
  const [inspectRejectNote, setInspectRejectNote] = useState('');
  const [docPreview, setDocPreview] = useState(null);
  const [emergencies, setEmergencies] = useState([]);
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
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [storeTab, setStoreTab] = useState('catalog');
  const [storeViewMode, setStoreViewMode] = useState('grid');
  const [productCategory, setProductCategory] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [productDrawer, setProductDrawer] = useState(null);
  const [storeDetailProduct, setStoreDetailProduct] = useState(null);
  const [photoLightbox, setPhotoLightbox] = useState(null);
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const [b, emg, r, dr, rev, s, o, p] = await Promise.all([
        api.get('/bookings'),
        api.get('/emergency-bookings').catch(() => ({ data: [] })),
        api.get('/reports').catch(() => ({ data: [] })),
        api.get('/service-sup/daily-reports').catch(() => ({ data: [] })),
        api.get('/service-sup/revenue-summary').catch(() => ({ data: null })),
        api.get('/admin/staff').catch(() => ({ data: [] })),
        api.get('/store/orders').catch(() => ({ data: [] })),
        api.get('/store/products').catch(() => ({ data: [] })),
      ]);
      const loadedBookings = Array.isArray(b.data) ? b.data : b.data?.bookings || [];
      setBookings(loadedBookings);
      setEmergencies(Array.isArray(emg.data) ? emg.data : []);
      const extractedEstimates =
        b.data?.estimates ||
        loadedBookings.flatMap((bk) =>
          (bk.estimates || []).map((est) => ({
            ...est,
            bookingId: bk._id,
            totalAmount: est.totalAmount ?? est.amount,
            customerDecision: est.customerDecision ?? est.status,
            lineItems: est.lineItems || [{ description: est.description || est.title || 'Additional work' }],
          }))
        );
      setEstimates(extractedEstimates);
      setReports(r.data || []);
      setDailyReports(dr.data || []);
      if (rev.data) setRevSummary(rev.data);
      setTechs((s.data || []).filter((u) => u.role === 'technician'));
      setOrders(o.data || []);
      setProducts(p.data || []);
      try {
        const frRes = await api.get('/admin/franchises');
        if (Array.isArray(frRes?.data)) setFranchises(frRes.data);
      } catch {
        // ignore
      }
    } catch (err) {
      setMsg(err.message);
    }
  };

  const inspectFranchiseId = inspectFranchise?._id || null;
  const inspectFranchiseHasDocs = Boolean(inspectFranchise?.kycDocs);

  useEffect(() => {
    if (!inspectFranchiseId || inspectFranchiseHasDocs) return;
    let cancelled = false;
    api
      .get(`/admin/franchises/${inspectFranchiseId}/docs`)
      .then((res) => {
        if (cancelled || !res?.data) return;
        setInspectFranchise((prev) =>
          prev && prev._id === inspectFranchiseId
            ? { ...prev, ...res.data, kycDocs: res.data.kycDocs || {} }
            : prev
        );
      })
      .catch(() => {
        // ignore doc preview fetch error silently
      });
    return () => {
      cancelled = true;
    };
  }, [inspectFranchiseId, inspectFranchiseHasDocs]);

  useEffect(() => {
    loadData();
    let refreshTimer = null;
    const scheduleRefresh = () => {
      if (refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        loadData();
      }, 450);
    };
    const events = [
      'booking:created',
      'booking:updated',
      'booking:accepted',
      'booking:rejected',
      'job:accepted',
      'job:started',
      'job:completed',
      'job:cancelled',
      'estimate:created',
      'estimate:updated',
      'emergency:created',
      'emergency:updated',
      'service:updated',
      'franchise:updated',
      'center:updated',
      'technician:updated',
      'inventory:updated',
      'order:created',
      'order:updated',
      'payment:updated',
      'payment:completed',
      'report:updated',
      'notification:created',
    ];
    const unsubs = events.map((ev) => portalRealtime.subscribe(ev, scheduleRefresh));
    const unsubResync = portalRealtime.onResync(scheduleRefresh);
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      unsubs.forEach((fn) => fn());
      unsubResync();
    };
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
  const activeEmergencies = emergencies.filter((e) => !['Completed', 'Rejected', 'resolved', 'cancelled'].includes(e.status));

  const navItems = useMemo(() => {
    const counts = {
      overdue: overdueList.length,
      pendingGarages: franchises.filter((f) => f.kycStatus === 'pending').length,
      emergencies: activeEmergencies.length,
      queries: openQueries.length,
      qc: qcQueue.length,
    };
    return NAV_BASE.map((item) => ({
      ...item,
      badge: item.badgeKey ? counts[item.badgeKey] : 0,
    }));
  }, [overdueList.length, activeEmergencies.length, openQueries.length, qcQueue.length]);

  const handleSaveDelay = async (e) => {
    e.preventDefault();
    await api.patch(`/bookings/${delayDrawer._id}/delay-update`, delayForm);
    setDelayDrawer(null);
    notify('Delay reason & customer update saved.');
    loadData();
  };

  const handleSubmitDailyReport = async (payload) => {
    await api.post('/service-sup/daily-reports', payload);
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

  const handleSubmitReport = async (payload) => {
    await api.post('/reports', payload);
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
    if (qcFilter === 'all') return ['qc_pending', 'rework_required', 'qc_rejected', 'qc_approved', 'completed', 'delivered'].includes(b.status);
    if (qcFilter === 'completed') return ['qc_approved', 'completed', 'delivered'].includes(b.status);
    if (qcFilter === 'rework_required') return ['rework_required', 'qc_rejected'].includes(b.status);
    return b.status === qcFilter;
  });

  const pageTitle = path === '/service-sup/profile' ? 'My Profile' : NAV_BASE.find((n) => n.path === path)?.label || 'Dashboard';
  const pageSubtitle = PAGE_SUBTITLES[path] || PAGE_SUBTITLES['/service-sup/dashboard'];

  return (
    <DashboardLayout
      navItems={navItems}
      title={pageTitle}
      subtitle={pageSubtitle}
      actionButton={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            className="h-9 px-3.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RefreshCw size={13} strokeWidth={1.75} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDailyModal(true)}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#5B52F0] to-[#6E3FF3] hover:from-[#4F46E5] hover:to-[#5B21B6] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer transition-all"
          >
            <Send size={13} strokeWidth={1.75} />
            <span>Submit Daily Report</span>
          </button>
        </div>
      }
    >
      {msg && <div className="mb-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">{msg}</div>}

      {/* 1. DASHBOARD */}
      {(path === '/service-sup/dashboard' || path === '/service-sup') && (
        <div className="space-y-6">
          {/* Workflow-Colored 4-Column Service Operations Metric Cards */}
          <section
            aria-label="Service Operations Overview"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <button
              type="button"
              onClick={() => {
                setBookingFilter('all');
                navigate('/service-sup/bookings');
              }}
              className="rounded-xl p-5 text-left bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 hover:border-teal-400 dark:hover:border-teal-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-teal-800 dark:text-teal-300">
                  Completed / Active Jobs
                </span>
                <span className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <Wrench size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-sans text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                  {completedJobs.length}
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-teal-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors" />
              </div>
              <div className="mt-1.5 text-xs font-medium text-teal-900/75 dark:text-teal-200/80 tabular-nums truncate">
                {pendingJobs.length} active jobs in garages
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/service-sup/revenue')}
              className="rounded-xl p-5 text-left bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Service Revenue
                </span>
                <span className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <IndianRupee size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-sans text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                  {formatInr(revSummary.completedRevenue)}
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-emerald-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors" />
              </div>
              <div className="mt-1.5 text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80 tabular-nums truncate">
                Pending: {formatInr(revSummary.pendingRevenue)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/service-sup/qc')}
              className="rounded-xl p-5 text-left bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 hover:border-amber-400 dark:hover:border-amber-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  Photo Check Queue
                </span>
                <span className="w-9 h-9 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <Camera size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-sans text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                  {qcQueue.length}
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-amber-500 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors" />
              </div>
              <div className="mt-1.5 text-xs font-medium text-amber-900/75 dark:text-amber-200/80 tabular-nums truncate">
                {reworkJobs.length} marked for rework
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setBookingFilter('overdue');
                navigate('/service-sup/bookings');
              }}
              className="rounded-xl p-5 text-left bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 hover:border-rose-400 dark:hover:border-rose-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-rose-800 dark:text-rose-300">
                  Delays &amp; Alerts
                </span>
                <span className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-sans text-2xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300">
                  {overdueList.length}
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-rose-400 group-hover:text-rose-700 dark:group-hover:text-rose-300 transition-colors" />
              </div>
              <div className="mt-1.5 text-xs font-medium text-rose-900/75 dark:text-rose-200/80 tabular-nums truncate">
                {openQueries.length} queries · {activeEmergencies.length} roadside SOS
              </div>
            </button>
          </section>

          {/* Two-Column Operations Desk */}
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* Priority Incomplete Services & Delay Queue */}
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">Priority Active Services &amp; SLA Queue</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Log workshop delays, revise ETAs, or escalate overdue jobs to Main Admin.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBookingFilter('all');
                    navigate('/service-sup/bookings');
                  }}
                  className="text-xs font-semibold text-[#5B52F0] dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>View All Bookings</span>
                  <ArrowUpRight size={13} strokeWidth={1.75} />
                </button>
              </div>

              {bookings.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-slate-500">No active bookings in the service queue.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {bookings.slice(0, 7).map((b, idx) => {
                    const overdue = isOverdue(b);
                    return (
                      <div
                        key={b._id}
                        className="px-5 py-3.5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                            <span className="font-sans text-xs font-bold text-[#0B2545]">{b.bookingCode}</span>
                            <span className="text-sm font-semibold text-slate-900 truncate">{b.customerId?.name || 'Customer'}</span>
                            <span className="font-sans text-xs text-slate-500">
                              {b.vehicleSnapshot?.registrationNumber || b.vehicleId?.regNumber || '—'}
                            </span>
                            <StatusBadge status={overdue ? 'rework_required' : b.status} labelOverride={overdue ? 'SLA Overdue' : undefined} />
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className="font-medium text-slate-700">{b.franchiseId?.garageName || 'Assigned Workshop'}</span>
                            <span>·</span>
                            <span className="capitalize">{(b.serviceMode || b.deliveryMode || 'shop_visit').replace(/_/g, ' ')}</span>
                            <span>·</span>
                            <span>Tech: {b.assignedTechId?.name || b.technicianId?.name || 'Unassigned'}</span>
                            <span>·</span>
                            <span className="font-sans tabular-nums font-semibold text-slate-700">
                              {formatInr(b.price ?? b.totalAmount ?? b.baseAmount)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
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
                            className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#163A6B] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                          >
                            Log Delay
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportModal({ targetType: 'booking', targetId: b._id, targetLabel: `${b.bookingCode} (${b.franchiseId?.garageName})` })}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100/70 text-red-700 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                          >
                            <AlertTriangle size={12} strokeWidth={1.75} />
                            <span>Escalate</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Triage Rail: Roadside Emergencies, QC & Queries */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Immediate Triage</h3>
                  <span className="font-sans text-xs text-slate-500 tabular-nums">
                    {activeEmergencies.length + qcQueue.length + openQueries.length} open
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  <button
                    type="button"
                    onClick={() => navigate('/service-sup/emergencies')}
                    className="w-full px-4 py-3.5 text-left hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">Roadside Emergency Desk</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Live SOS &amp; breakdown dispatch</div>
                    </div>
                    <span className={`font-sans text-sm font-bold tabular-nums ${activeEmergencies.length > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                      {activeEmergencies.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/service-sup/qc')}
                    className="w-full px-4 py-3.5 text-left hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">QC Photo Verification</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Awaiting quality sign-off</div>
                    </div>
                    <span className={`font-sans text-sm font-bold tabular-nums ${qcQueue.length > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                      {qcQueue.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/service-sup/queries')}
                    className="w-full px-4 py-3.5 text-left hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">Customer Queries</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Pending supervisor responses</div>
                    </div>
                    <span className={`font-sans text-sm font-bold tabular-nums ${openQueries.length > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                      {openQueries.length}
                    </span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Shift Closure</h3>
                  <span className="font-sans text-[11px] text-slate-500 tabular-nums">{dailyReports.length} submitted</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Compile today&apos;s completed jobs, workshop delays, and revenue summary directly to Main Admin.
                </p>
                <button
                  type="button"
                  onClick={() => setShowDailyModal(true)}
                  className="w-full py-2 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0B2545] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Send size={13} strokeWidth={1.75} />
                  <span>Review &amp; Send Daily Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. BOOKINGS & DELAYS (WITH MODE FILTER & EXTRA ESTIMATES) */}
      {path === '/service-sup/bookings' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setBookingSubTab('list')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  bookingSubTab === 'list' ? 'bg-white text-[#0B2545] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bookings &amp; SLA <span className="font-sans tabular-nums opacity-70 ml-1">{bookings.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setBookingSubTab('estimates')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  bookingSubTab === 'estimates' ? 'bg-white text-[#0B2545] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Extra Estimates <span className="font-sans tabular-nums opacity-70 ml-1">{estimates.length}</span>
              </button>
            </div>
            {bookingSubTab === 'list' && (
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {[
                  { id: 'all', label: 'All Modes' },
                  { id: 'doorstep', label: 'Doorstep' },
                  { id: 'shop_visit', label: 'Shop Visit' },
                ].map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setModeFilter(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                      modeFilter === m.id ? 'bg-[#5B52F0] text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {bookingSubTab === 'estimates' ? (
            <div className="divide-y divide-slate-100">
              {estimates.length === 0 ? (
                <p className="text-sm text-slate-500 p-8 text-center">No extra work estimates raised.</p>
              ) : (
                estimates.map((est, idx) => {
                  const linked = bookings.find((b) => String(b._id) === String(est.bookingId));
                  return (
                    <div key={est._id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/70">
                      <div>
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
                        <span className="font-sans font-bold text-[#0B2545]">{linked?.bookingCode || 'Booking'}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="text-slate-600">Estimate v{est.version}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="font-sans font-semibold tabular-nums text-slate-900">{formatInr(est.totalAmount)}</span>
                        <div className="text-slate-500 mt-0.5">{(est.lineItems || []).map((i) => i.description).join(', ')}</div>
                      </div>
                      <StatusBadge status={est.customerDecision === 'approved' ? 'completed' : est.customerDecision === 'rejected' ? 'rejected' : 'assigned'} labelOverride={(est.customerDecision || 'pending').replace(/_/g, ' ')} />
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div>
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl">
                  {[
                    { id: 'all', label: 'All', count: bookings.length },
                    { id: 'completed', label: 'Completed', count: completedJobs.length },
                    { id: 'in_progress', label: 'In Progress', count: pendingJobs.length },
                    { id: 'overdue', label: 'Overdue', count: overdueList.length },
                    { id: 'query', label: 'Queries', count: openQueries.length },
                  ].map((f) => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => setBookingFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                        bookingFilter === f.id ? 'bg-[#5B52F0] text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {f.label} <span className={`font-sans tabular-nums ml-0.5 ${bookingFilter === f.id ? 'text-white/90' : 'opacity-70'}`}>{f.count}</span>
                    </button>
                  ))}
                </div>
                <div className="relative w-64">
                  <Search size={14} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search Booking, Reg No, Garage..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-[#5B52F0]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">S.No</th>
                      <th className="px-4 py-3">Booking ID</th>
                      <th className="px-4 py-3">Customer &amp; Vehicle</th>
                      <th className="px-4 py-3">Garage</th>
                      <th className="px-4 py-3">Mode</th>
                      <th className="px-4 py-3 text-right">Revenue</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Delay Reason</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-16 text-center">
                          <div className="flex flex-col items-center justify-center max-w-md mx-auto">
                            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                              <ClipboardList className="w-6 h-6" strokeWidth={1.75} />
                            </div>
                            <p className="text-sm font-bold text-slate-900">
                              {bookingFilter === 'all' && modeFilter === 'all' && !bookingSearch.trim()
                                ? 'No bookings found'
                                : 'No matching bookings found'}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {bookingFilter === 'all' && modeFilter === 'all' && !bookingSearch.trim()
                                ? 'There are currently no service bookings to display.'
                                : 'Try clearing your search or switching status/mode filters.'}
                            </p>
                            {(bookingFilter !== 'all' || modeFilter !== 'all' || bookingSearch.trim()) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingFilter('all');
                                  setModeFilter('all');
                                  setBookingSearch('');
                                }}
                                className="mt-3 px-3.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition-colors"
                              >
                                Reset Filters
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ) : (
                    filteredBookings.map((b, idx) => (
                      <tr key={b._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                        <td className="px-4 py-3 font-sans font-bold text-[#0B2545]">{b.bookingCode}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{b.customerId?.name || 'Customer'}</div>
                          <div className="text-[11px] font-sans text-slate-500">{b.vehicleSnapshot?.registrationNumber || b.vehicleId?.regNumber || '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{b.franchiseId?.garageName || 'Assigned Hub'}</td>
                        <td className="px-4 py-3 capitalize text-slate-600">{(b.serviceMode || b.deliveryMode || 'shop_visit').replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3 text-right font-sans font-semibold tabular-nums text-slate-900">{formatInr(b.price ?? b.totalAmount ?? b.baseAmount)}</td>
                        <td className="px-4 py-3"><StatusBadge status={isOverdue(b) ? 'rework_required' : b.status} labelOverride={isOverdue(b) ? 'SLA Overdue' : undefined} /></td>
                        <td className="px-4 py-3 text-slate-500 capitalize">{b.delayReasonCode ? b.delayReasonCode.replace(/_/g, ' ') : '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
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
                            className="px-2.5 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#163A6B] text-white font-semibold cursor-pointer transition-colors"
                          >
                            Inspect / Delay
                          </button>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2A. ROADSIDE EMERGENCIES */}
      {path === '/service-sup/emergencies' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900">Live Roadside Emergency Tickets ({emergencies.length})</h2>
              <p className="text-xs text-slate-500">Customer roadside assistance tickets across all service hubs. Monitor response SLA and intervene if needed.</p>
            </div>
            <button onClick={loadData} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Refresh Tickets
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">S.No</th>
                  <th className="py-3 px-4">Ticket ID</th>
                  <th className="py-3 px-4">Customer &amp; Vehicle</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emergencies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No emergency tickets found
                    </td>
                  </tr>
                ) : (
                  emergencies.map((emg, idx) => {
                    const structured = [emg.street, emg.landmark, emg.city, emg.district, emg.state]
                      .map((v) => (v || '').trim())
                      .filter(Boolean)
                      .join(', ');
                    const baseAddr = structured || (emg.address || '').trim();
                    const fullAddress = [baseAddr, emg.pincode].filter(Boolean).join(baseAddr && emg.pincode ? ' - ' : '');
                    const hasCoords = emg.latitude != null && emg.longitude != null;
                    const query = hasCoords ? `${emg.latitude},${emg.longitude}` : encodeURIComponent(fullAddress || 'Bengaluru');
                    const isResolved = emg.status === 'Completed' || emg.status === 'resolved';
                    return (
                      <tr key={emg._id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{idx + 1}</td>
                        <td className="py-3.5 px-4 font-bold text-[#0F294A] whitespace-nowrap">{emg.ticketCode || emg._id}</td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900">{emg.customerName || 'Customer'}</p>
                          <p className="text-[11px] text-slate-500">
                            {emg.vehicleBrand} {emg.vehicleModel}{emg.regNumber ? ` (${emg.regNumber})` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs">{fullAddress || 'Not provided'}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isResolved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {emg.status || 'pending'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${query}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                            >
                              <MapPin className="w-3.5 h-3.5 text-red-600" />
                              View Maps
                            </a>
                            {!isResolved && emg.status !== 'Rejected' ? (
                              <button
                                onClick={async () => {
                                  await api.patch(`/emergency-bookings/${emg._id}/status`, { status: 'Completed' });
                                  notify(`Emergency ticket ${emg.ticketCode || emg._id} marked completed.`);
                                  loadData();
                                }}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                              >
                                Mark Resolved
                              </button>
                            ) : (
                              <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 font-semibold">Resolved</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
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
                .map((b, idx) => (
                  <div key={b._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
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
                {byFranchise.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-4 text-center">
                      <p className="text-sm font-semibold text-slate-800">No franchise records found</p>
                      <p className="text-xs text-slate-500 mt-1">There are currently no partner garages or SLA metrics to display.</p>
                    </td>
                  </tr>
                ) : (
                byFranchise.map((f, idx) => (
                  <tr key={f.name}>
                    <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                    <td className="p-3 font-bold text-[#0F294A]">{f.name}</td>
                    <td className="p-3 text-emerald-700 font-semibold">{f.completed}</td>
                    <td className="p-3 text-amber-700 font-semibold">{f.pending}</td>
                    <td className="p-3 text-red-600 font-semibold">{f.delayed}</td>
                    <td className="p-3 font-bold">{formatInr(f.revenue)}</td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* 3. SERVICE REVENUE */}
      {path === '/service-sup/revenue' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-emerald-50/90 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/70 p-4">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Completed Revenue</div>
              <div className="font-sans text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">{formatInr(revSummary.completedRevenue)}</div>
            </div>
            <div className="bg-amber-50/90 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/70 p-4">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-300">Pending Revenue</div>
              <div className="font-sans text-2xl font-extrabold tabular-nums text-amber-700 dark:text-amber-300 mt-1.5">{formatInr(revSummary.pendingRevenue)}</div>
            </div>
            <div className="bg-teal-50/90 dark:bg-teal-950/40 rounded-xl border border-teal-200 dark:border-teal-800/70 p-4">
              <div className="text-xs font-bold text-teal-800 dark:text-teal-300">FIC Royalty Share</div>
              <div className="font-sans text-2xl font-extrabold tabular-nums text-teal-800 dark:text-teal-300 mt-1.5">{formatInr(revSummary.totalRoyalty)}</div>
            </div>
            <div className="bg-blue-50/90 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800/70 p-4">
              <div className="text-xs font-bold text-blue-800 dark:text-blue-300">Net Garage Payable</div>
              <div className="font-sans text-2xl font-extrabold tabular-nums text-blue-900 dark:text-blue-200 mt-1.5">{formatInr(revSummary.netFranchisePayable)}</div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <h2 className="font-bold text-base text-slate-900 mb-3">Booking-Level Service Revenue Ledger</h2>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Booking ID</th>
                  <th className="p-3">Garage</th>
                  <th className="p-3">Service Package</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Total Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-4 text-center">
                      <p className="text-sm font-semibold text-slate-800">No revenue records found</p>
                      <p className="text-xs text-slate-500 mt-1">There are currently no completed or pending service revenue entries in the ledger.</p>
                    </td>
                  </tr>
                ) : (
                bookings.map((b, idx) => (
                  <tr key={b._id}>
                    <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                    <td className="p-3 text-slate-500">{b.scheduledDate}</td>
                    <td className="p-3 font-bold text-[#0F294A]">{b.bookingCode}</td>
                    <td className="p-3">{b.franchiseId?.garageName}</td>
                    <td className="p-3">{b.servicePackage?.serviceName}</td>
                    <td className="p-3 capitalize">{(b.serviceMode || 'shop_visit').replace(/_/g, ' ')}</td>
                    <td className="p-3"><StatusBadge status={b.status} /></td>
                    <td className="p-3 font-bold text-slate-900">{formatInr(b.price)}</td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
            filteredQc.map((b, idx) => (
              <div key={b._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
                    <span className="font-bold text-sm">{b.bookingCode} • {b.vehicleSnapshot?.registrationNumber || b.vehicleId?.regNumber || '—'}</span>
                    <span className="text-xs text-slate-500 ml-2">Tech: {b.assignedTechId?.name || b.technicianId?.name || 'Technician'} • {b.franchiseId?.garageName || 'Workshop'}</span>
                    {b.qcNotes && <p className="text-xs text-slate-600 mt-1">Tech QC Notes: {b.qcNotes}</p>}
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-600">BEFORE PHOTO</span>
                      <span className="text-[10px] font-semibold text-slate-500 inline-flex items-center gap-1"><Eye size={11} strokeWidth={1.75} /> Click to expand</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoLightbox({
                          title: `Before Service Photo — ${b.bookingCode}`,
                          subtitle: `${b.vehicleSnapshot?.registrationNumber || b.vehicleId?.regNumber || ''} · ${b.franchiseId?.garageName || 'Workshop'}`,
                          url: b.beforePhotoUrl || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=85',
                        })
                      }
                      className="w-full block overflow-hidden rounded cursor-zoom-in group focus:outline-none"
                    >
                      <img src={b.beforePhotoUrl || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80'} alt="Before" className="w-full h-40 object-cover rounded group-hover:scale-[1.02] transition-transform duration-200" />
                    </button>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-600">AFTER PHOTO</span>
                      <span className="text-[10px] font-semibold text-slate-500 inline-flex items-center gap-1"><Eye size={11} strokeWidth={1.75} /> Click to expand</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoLightbox({
                          title: `After Service Photo — ${b.bookingCode}`,
                          subtitle: `${b.vehicleSnapshot?.registrationNumber || b.vehicleId?.regNumber || ''} · ${b.franchiseId?.garageName || 'Workshop'}`,
                          url: b.afterPhotoUrl || 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=1200&q=85',
                        })
                      }
                      className="w-full block overflow-hidden rounded cursor-zoom-in group focus:outline-none"
                    >
                      <img src={b.afterPhotoUrl || 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=600&q=80'} alt="After" className="w-full h-40 object-cover rounded group-hover:scale-[1.02] transition-transform duration-200" />
                    </button>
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
          {techs.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <p className="text-sm font-semibold text-slate-800">No technician ratings found</p>
              <p className="text-xs text-slate-500 mt-1">Technician performance scores and job completion metrics will appear here once jobs are completed.</p>
            </div>
          ) : (
          <div className="space-y-2">
            {techs.map((t, idx) => {
              const techJobs = bookings.filter((b) => String(b.assignedTechId?._id) === String(t._id));
              const completed = techJobs.filter((b) => ['completed', 'delivered'].includes(b.status)).length;
              const delayed = techJobs.filter(isOverdue).length;
              const reworks = techJobs.reduce((s, b) => s + (b.reworkCount || 0), 0);
              return (
                <div key={t._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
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
          )}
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
              <div className="bg-teal-50/90 dark:bg-teal-950/40 rounded-xl border border-teal-200 dark:border-teal-800/70 p-4">
                <div className="text-xs font-bold text-teal-800 dark:text-teal-300">Active Products</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white mt-1.5">{activeCount}</div>
              </div>
              <div className="bg-rose-50/90 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800/70 p-4">
                <div className="text-xs font-bold text-rose-800 dark:text-rose-300">Low Stock Alerts</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300 mt-1.5">{lowStockCount}</div>
              </div>
              <div className="bg-amber-50/90 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/70 p-4">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-300">Pending Order Checks</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-amber-800 dark:text-amber-300 mt-1.5">{pendingOrdersCount}</div>
              </div>
              <div className="bg-emerald-50/90 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/70 p-4">
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Parts Store Revenue</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">{formatInr(totalRev)}</div>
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
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/95 text-[#0F294A] text-[10px] font-semibold shadow">
                              <span className="font-sans font-extrabold text-black tabular-nums">{idx + 1}.</span> {p.brand || 'FIC Pro'}
                            </span>
                            <span className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-bold ${p.stockQty <= 5 ? 'bg-red-600 text-white' : 'bg-emerald-700 text-white'}`}>
                              {p.stockQty} in stock
                            </span>
                          </div>
                          <div className="p-4 space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#D97706]">{p.category}</div>
                            <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{p.name}</h3>
                            <div className="text-[11px] font-sans text-slate-400">{p.sku}</div>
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
                            <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{p.name}</div>
                              <div className="font-sans text-[11px] text-slate-400">{p.sku}</div>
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
                      <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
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
      {path === '/service-sup/memberships' && <MembershipAdminPanel role="service_sup" />}
      {path === '/service-sup/services' && <ServicesListingView />}
      {path === '/service-sup/onboarding' && (() => {
        const sortByNewest = (arr) =>
          [...arr].sort((a, b) => new Date(b.createdAt || b.submittedAt || 0) - new Date(a.createdAt || a.submittedAt || 0));
        const pendingList = sortByNewest(franchises.filter((f) => f.kycStatus === 'pending'));
        const approvedList = sortByNewest(franchises.filter((f) => f.kycStatus === 'verified'));
        const dismissedList = sortByNewest(franchises.filter((f) => f.kycStatus === 'dismissed' || f.kycStatus === 'rejected'));
        const list =
          onboardingFilter === 'pending'
            ? pendingList
            : onboardingFilter === 'approved'
            ? approvedList
            : onboardingFilter === 'dismissed'
            ? dismissedList
            : sortByNewest(franchises);
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: 'all', label: 'Total Applications', count: franchises.length, color: 'text-slate-900' },
                { id: 'pending', label: 'Pending Approvals', count: pendingList.length, color: 'text-amber-600' },
                { id: 'approved', label: 'Approved Garages', count: approvedList.length, color: 'text-emerald-600' },
                { id: 'dismissed', label: 'Dismissed / Rejected', count: dismissedList.length, color: 'text-rose-600' },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setOnboardingFilter(k.id)}
                  className={`bg-white rounded-xl border p-4 text-left transition cursor-pointer ${
                    onboardingFilter === k.id ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                  <p className={`text-2xl font-extrabold mt-1 tabular-nums ${k.color}`}>{k.count}</p>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All (${franchises.length})` },
                  { id: 'pending', label: `Pending (${pendingList.length})` },
                  { id: 'approved', label: `Approved (${approvedList.length})` },
                  { id: 'dismissed', label: `Dismissed (${dismissedList.length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOnboardingFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      onboardingFilter === f.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setOnboardingView('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                    onboardingView === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Grid
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardingView('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
                    onboardingView === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> List
                </button>
              </div>
            </div>

            {onboardingView === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((f, idx) => (
                  <div key={f._id} className="p-5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">{idx + 1}. {f.garageName}</span>
                        <StatusBadge status={f.kycStatus} />
                      </div>
                      <p className="font-mono text-[11px] text-slate-500">{f.franchiseCode || f.applicationRef || '—'}</p>
                      <p className="text-xs text-slate-600 truncate">
                        {f.ownerId?.name || 'Owner'}
                        {f.ownerId?.email ? ` · ${f.ownerId.email}` : ''}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {f.city || '—'}
                        {f.pincode ? ` (${f.pincode})` : ''}
                        {' · Applied '}
                        {f.createdAt
                          ? new Date(f.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                          : '—'}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setInspectFranchise(f)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">S.No</th>
                        <th className="py-3 px-4">Application / Garage ID</th>
                        <th className="py-3 px-4">Garage &amp; Owner Details</th>
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4">Applied Date</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {list.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-500">No records found</td>
                        </tr>
                      ) : (
                        list.map((f, idx) => (
                          <tr key={f._id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{idx + 1}</td>
                            <td className="py-3.5 px-4 font-mono text-slate-600">{f.franchiseCode || f.applicationRef || '—'}</td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-slate-900">{f.garageName}</p>
                              <p className="text-[11px] text-slate-500">{f.ownerId?.name || 'Owner'} {f.ownerId?.email ? `· ${f.ownerId.email}` : ''}</p>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">
                              <p className="font-medium text-slate-700">{f.address || '—'}</p>
                              <p className="text-[11px] text-slate-500">
                                {[f.city, f.district, f.state].filter(Boolean).join(', ')}{f.pincode ? ` - ${f.pincode}` : ''}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">{f.createdAt ? new Date(f.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                            <td className="py-3.5 px-4"><StatusBadge status={f.kycStatus} /></td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setInspectFranchise(f)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                              >
                                <Eye className="w-3.5 h-3.5" /> Inspect
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {inspectFranchise && (
              <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg text-slate-900">{inspectFranchise.garageName}</h3>
                        <StatusBadge status={inspectFranchise.kycStatus} />
                        <span className="font-mono text-xs text-slate-500">{inspectFranchise.franchiseCode || inspectFranchise.applicationRef}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {inspectFranchise.partnerProfile || 'Franchise Partner'} • Submitted{' '}
                        {inspectFranchise.createdAt ? new Date(inspectFranchise.createdAt).toLocaleString() : '—'}
                      </p>
                    </div>
                    <button type="button" onClick={() => setInspectFranchise(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                      <X className="w-5 h-5 text-slate-400" />
                    </button>
                  </div>

                  {/* At-a-Glance Readiness Strip (4 Verification Pills) */}
                  <div className="px-6 py-2.5 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs shrink-0">
                    <span className={`inline-flex items-center gap-1.5 font-medium ${(inspectFranchise.panNumber || inspectFranchise.aadhaarNumber) ? 'text-slate-700' : 'text-amber-700'}`}>
                      <CheckCircle2 className={`w-3.5 h-3.5 ${(inspectFranchise.panNumber || inspectFranchise.aadhaarNumber) ? 'text-emerald-600' : 'text-amber-600'}`} />
                      {(inspectFranchise.panNumber || inspectFranchise.aadhaarNumber) ? 'PAN / Aadhaar Entered' : 'ID Missing'}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 font-medium ${(inspectFranchise.bankDetails?.accountNumber && inspectFranchise.bankDetails?.ifsc) ? 'text-slate-700' : 'text-amber-700'}`}>
                      <CheckCircle2 className={`w-3.5 h-3.5 ${(inspectFranchise.bankDetails?.accountNumber && inspectFranchise.bankDetails?.ifsc) ? 'text-emerald-600' : 'text-amber-600'}`} />
                      {(inspectFranchise.bankDetails?.accountNumber && inspectFranchise.bankDetails?.ifsc) ? 'Bank Account Verified Format' : 'Bank Details Missing'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="tabular-nums">{(inspectFranchise.kycDocs?.garagePhotos || []).length}</span> Workshop Photo{(inspectFranchise.kycDocs?.garagePhotos || []).length === 1 ? '' : 's'}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 font-medium ${inspectFranchise.mouSigned ? 'text-emerald-700' : 'text-amber-700'}`}>
                      <CheckCircle2 className={`w-3.5 h-3.5 ${inspectFranchise.mouSigned ? 'text-emerald-600' : 'text-amber-600'}`} />
                      {inspectFranchise.mouSigned ? 'Digital MOU Signed' : 'MOU Pending'}
                    </span>
                  </div>

                  <div className="px-6 pt-3 border-b border-slate-200 flex gap-4 text-xs font-semibold">
                    {[
                      { id: 'overview', label: 'Owner & Workshop' },
                      { id: 'kyc', label: 'KYC & Bank Payout' },
                      { id: 'docs', label: `Documents & Logs (${(inspectFranchise.kycDocs?.garagePhotos?.length || 0) + (inspectFranchise.kycDocs?.gstDocUrl ? 1 : 0) + (inspectFranchise.kycDocs?.bankProofUrl ? 1 : 0)})` },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setInspectTab(t.id)}
                        className={`pb-2.5 border-b-2 transition ${
                          inspectTab === t.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
                    {inspectTab === 'overview' && (
                      <>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <p className="text-[11px] text-slate-400 font-semibold uppercase">Owner Full Name</p>
                            <p className="font-bold text-slate-900 mt-0.5">{inspectFranchise.ownerId?.name || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-400 font-semibold uppercase">Partner Profile</p>
                            <p className="font-bold text-slate-900 mt-0.5">{inspectFranchise.partnerProfile || 'Existing Garage Owner'}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-400 font-semibold uppercase">Mobile Number</p>
                            <p className="font-mono text-slate-800 mt-0.5">{inspectFranchise.ownerId?.phone || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-400 font-semibold uppercase">Email Address</p>
                            <p className="text-slate-800 mt-0.5">{inspectFranchise.ownerId?.email || '—'}</p>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Workshop Location &amp; Service Capabilities</p>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([inspectFranchise.address, inspectFranchise.city, inspectFranchise.state, inspectFranchise.pincode].filter(Boolean).join(', '))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                            >
                              View Directions
                            </a>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-400">Full Workshop Street Address</p>
                            <p className="font-semibold text-slate-900 mt-0.5">{inspectFranchise.address || '—'}</p>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                              <p className="text-[11px] text-slate-400">City &amp; District</p>
                              <p className="font-semibold text-slate-900 mt-0.5">{[inspectFranchise.city, inspectFranchise.district].filter(Boolean).join(', ') || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-400">State &amp; Mapped Pincode</p>
                              <p className="font-semibold text-slate-900 mt-0.5">{inspectFranchise.state || '—'} — {inspectFranchise.pincode || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-400">Premises &amp; Capacity</p>
                              <p className="font-semibold text-slate-900 mt-0.5">{inspectFranchise.premisesType || 'Rented'} • {inspectFranchise.bayCount || 2} Bays • {inspectFranchise.techCount || 2} Technicians</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-400">Service Delivery Modes</p>
                              <p className="font-semibold text-slate-900 mt-0.5">
                                {(inspectFranchise.supportedModes || []).map((m) => (m === 'shop_visit' ? 'Shop Visit (In-Bay)' : m === 'doorstep' ? 'Doorstep / Pickup' : m)).join(' · ') || 'Shop Visit'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {inspectTab === 'kyc' && (
                      <div className="space-y-6">
                        <section className="space-y-3">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Tax &amp; Identity Verification
                          </h4>
                          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
                            <div>
                              <p className="text-[11px] text-slate-500">PAN Number</p>
                              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">{inspectFranchise.panNumber || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-500">Aadhaar Number</p>
                              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">{inspectFranchise.aadhaarNumber || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-500">GSTIN</p>
                              <p className="text-sm font-semibold text-slate-900 mt-0.5">{inspectFranchise.gstin || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-500">Trade / Shop Act License</p>
                              <p className="text-sm font-semibold text-slate-900 mt-0.5">{inspectFranchise.tradeLicenseNumber || 'Not provided'}</p>
                            </div>
                          </div>
                        </section>

                        <div className="border-t border-slate-100" />

                        <section className="space-y-3">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Settlement Bank Account (85% Payout Route)
                          </h4>
                          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
                            <div>
                              <p className="text-[11px] text-slate-500">Account Holder / Business Name</p>
                              <p className="text-sm font-semibold text-slate-900 mt-0.5">{inspectFranchise.bankDetails?.accountHolder || inspectFranchise.bankDetails?.accountName || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-500">Bank Account Number</p>
                              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">{inspectFranchise.bankDetails?.accountNumber || inspectFranchise.bankDetails?.accountNo || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-500">IFSC Code</p>
                              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">{inspectFranchise.bankDetails?.ifsc || 'Not provided'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-slate-500">Business UPI ID</p>
                              <p className="text-sm font-semibold text-slate-900 mt-0.5">{inspectFranchise.bankDetails?.upiId || 'Not provided'}</p>
                            </div>
                          </div>
                        </section>
                      </div>
                    )}

                    {inspectTab === 'docs' && (
                      <div className="space-y-5">
                        <section className="space-y-2.5">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Submitted Verification Documents
                          </h4>
                          <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden bg-white">
                            {[
                              {
                                label: 'Owner PAN / Aadhaar Proof',
                                rawUrl: inspectFranchise.kycDocs?.panDocUrl || inspectFranchise.kycDocs?.aadhaarDocUrl || '',
                                attached: Boolean(inspectFranchise.kycDocs?.panDocUrl || inspectFranchise.kycDocs?.aadhaarDocUrl || inspectFranchise.panNumber || inspectFranchise.aadhaarNumber),
                                sub: inspectFranchise.kycDocs?.panDocUrl ? String(inspectFranchise.kycDocs.panDocUrl).split('/').pop() : (inspectFranchise.panNumber || inspectFranchise.aadhaarNumber || 'Identity proof'),
                              },
                              {
                                label: 'Cancelled Cheque / Bank Proof',
                                rawUrl: inspectFranchise.kycDocs?.bankProofUrl || '',
                                attached: Boolean(inspectFranchise.kycDocs?.bankProofUrl),
                                sub: inspectFranchise.kycDocs?.bankProofUrl ? String(inspectFranchise.kycDocs.bankProofUrl).split('/').pop() : 'Not uploaded',
                              },
                              {
                                label: 'GST / Trade License Copy',
                                rawUrl: inspectFranchise.kycDocs?.gstDocUrl || '',
                                attached: Boolean(inspectFranchise.kycDocs?.gstDocUrl),
                                sub: inspectFranchise.kycDocs?.gstDocUrl ? String(inspectFranchise.kycDocs.gstDocUrl).split('/').pop() : 'Optional — not uploaded',
                                optional: !inspectFranchise.kycDocs?.gstDocUrl,
                              },
                              {
                                label: 'Digital MOU & Quality SLA Agreement',
                                rawUrl: inspectFranchise.kycDocs?.mouPdfUrl || '',
                                attached: Boolean(inspectFranchise.mouSigned),
                                sub: 'Standard 15% platform royalty & service quality commitment',
                                badgeText: inspectFranchise.mouSigned ? 'Signed Digitally' : 'Pending',
                              },
                            ].map((doc, idx) => (
                              <div key={doc.label} className="px-4 py-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-900">
                                    <span className="font-extrabold mr-1.5">{idx + 1}.</span>
                                    {doc.label}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{doc.sub}</p>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  {doc.optional ? (
                                    <span className="text-[11px] text-slate-400">Optional</span>
                                  ) : doc.attached ? (
                                    <>
                                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        {doc.badgeText || 'Attached'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setDocPreview({ title: doc.label, filename: doc.sub, rawUrl: doc.rawUrl })}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-[#0F294A] hover:text-white text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
                                      >
                                        <Eye size={12} /> View
                                      </button>
                                    </>
                                  ) : (
                                    <span className="text-[11px] text-amber-600 font-medium">Pending</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>

                        <section className="space-y-2.5">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Workshop Front &amp; Service Bay Photos ({(inspectFranchise.kycDocs?.garagePhotos || []).length})
                          </h4>
                          {(inspectFranchise.kycDocs?.garagePhotos || []).length > 0 ? (
                            <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden bg-white">
                              {(inspectFranchise.kycDocs?.garagePhotos || []).map((ph, i) => (
                                <button
                                  key={`${ph}-${i}`}
                                  type="button"
                                  onClick={() => setDocPreview({ title: `Workshop Photo ${i + 1} of ${(inspectFranchise.kycDocs?.garagePhotos || []).length}`, filename: String(ph).split('/').pop() || `Workshop Photo ${i + 1}`, rawUrl: ph })}
                                  className="w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 group transition-colors cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-sans text-xs font-extrabold text-black tabular-nums shrink-0">{i + 1}.</span>
                                    <span className="font-sans text-xs text-slate-800 group-hover:text-[#0F294A] truncate">
                                      {String(ph).startsWith('data:') ? `Workshop Photo ${i + 1}` : String(ph).replace(/^uploaded:\/\//, '').replace(/^uploads\/franchise-kyc\//, '') || `Workshop Photo ${i + 1}`}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="text-[11px] font-medium text-emerald-700">Uploaded</span>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white group-hover:border-[#0F294A] group-hover:bg-[#0F294A] group-hover:text-white text-[11px] font-semibold text-slate-700 transition-colors">
                                      <Eye size={12} /> View
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">No workshop photos attached.</p>
                          )}
                        </section>
                      </div>
                    )}
                  </div>

                  <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                    {inspectFranchise.kycStatus === 'pending' ? (
                      <>
                        <input
                          value={inspectRejectNote}
                          onChange={(e) => setInspectRejectNote(e.target.value)}
                          placeholder="Optional rejection remarks..."
                          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.patch(`/admin/franchises/${inspectFranchise._id}/kyc`, { kycStatus: 'rejected', rejectionReason: inspectRejectNote || 'Rejected by Service Supervisor' });
                              setInspectFranchise(null);
                              setInspectRejectNote('');
                              loadData();
                            }}
                            className="px-3.5 py-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold"
                          >
                            Reject &amp; Notify
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.patch(`/admin/franchises/${inspectFranchise._id}/kyc`, { kycStatus: 'verified' });
                              setInspectFranchise(null);
                              loadData();
                            }}
                            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Approve &amp; Grant Access
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-600">Status: <strong>{inspectFranchise.kycStatus}</strong></span>
                        <div className="flex items-center gap-2">
                          {inspectFranchise.kycStatus === 'verified' && (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.patch(`/admin/franchises/${inspectFranchise._id}/kyc`, { kycStatus: 'suspended', rejectionReason: 'Suspended by Service Supervisor' });
                                  setInspectFranchise(null);
                                  loadData();
                                }}
                                className="px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 font-semibold"
                              >
                                Suspend Franchise
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.patch(`/admin/franchises/${inspectFranchise._id}/kyc`, { kycStatus: 'dismissed', rejectionReason: 'Dismissed by Service Supervisor' });
                                  setInspectFranchise(null);
                                  loadData();
                                }}
                                className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold"
                              >
                                Dismiss Franchise
                              </button>
                            </>
                          )}
                          {(inspectFranchise.kycStatus === 'suspended' || inspectFranchise.kycStatus === 'dismissed') && (
                            <button
                              type="button"
                              onClick={async () => {
                                await api.patch(`/admin/franchises/${inspectFranchise._id}/kyc`, { kycStatus: 'verified' });
                                setInspectFranchise(null);
                                loadData();
                              }}
                              className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold"
                            >
                              Approve &amp; Activate
                            </button>
                          )}
                          <button type="button" onClick={() => setInspectFranchise(null)} className="px-4 py-2 rounded-lg border bg-white text-slate-700 font-semibold">
                            Close
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {docPreview && (
              <div
                onClick={() => setDocPreview(null)}
                className="fixed inset-0 !mt-0 z-[60] bg-slate-950/75 flex items-center justify-center p-4"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200"
                >
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-sm text-slate-900">{docPreview.title}</h4>
                      <p className="text-[11px] text-slate-500">{docPreview.filename}</p>
                    </div>
                    <button type="button" onClick={() => setDocPreview(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                      <X className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>
                  <div className="p-5 bg-slate-50 flex items-center justify-center min-h-[260px] max-h-[70vh] overflow-auto">
                    {(() => {
                      const raw = docPreview.rawUrl || '';
                      const normalized = raw.startsWith('uploads/') ? `/${raw}` : raw;
                      const isReachable = /^(https?:\/\/|\/|data:)/i.test(normalized);
                      if (isReachable) {
                        return <img src={normalized} alt={docPreview.title} className="max-w-full max-h-[60vh] rounded-lg object-contain" />;
                      }
                      return <p className="text-xs text-slate-500">Document verified: {docPreview.filename}</p>;
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {path === '/service-sup/service-centers' && (() => {
        const approvedCenters = franchises.filter((f) => f.kycStatus === 'verified' || f.kycStatus === 'Approved');
        return (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Active Service Centers ({approvedCenters.length})</h2>
              <p className="text-xs text-slate-500">Approved and active franchise service hubs across all serviceable pincodes.</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">S.No</th>
                  <th className="py-3 px-4">Franchise ID</th>
                  <th className="py-3 px-4">Service Center &amp; Owner</th>
                  <th className="py-3 px-4">Location &amp; Serviceable PINs</th>
                  <th className="py-3 px-4">Service Modes</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvedCenters.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">No service centers found.</td>
                  </tr>
                ) : (
                  approvedCenters.map((f, idx) => (
                    <tr key={f._id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{idx + 1}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">{f.franchiseCode || '—'}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{f.garageName || f.workshopName}</p>
                        <p className="text-[11px] text-slate-500">{f.ownerId?.name || 'Owner'} {f.ownerId?.phone ? `· ${f.ownerId.phone}` : ''}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {f.city || '—'} • PINs: {(f.approvedPincodes || []).join(', ') || f.pincode || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {(f.supportedModes || []).map((m) => (m === 'shop_visit' ? 'Shop Visit' : m === 'doorstep' ? 'Doorstep' : m)).join(', ') || 'Shop Visit'}
                      </td>
                      <td className="py-3.5 px-4"><StatusBadge status={f.kycStatus || 'verified'} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        );
      })()}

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
            <ServiceDailyReportsLedger
              dailyReports={dailyReports}
              onOpenNewReport={() => setShowDailyModal(true)}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-base text-slate-900">Escalations Reported to Main Admin</h2>
              {reports.map((r, idx) => (
                <div key={r._id} className="p-3.5 rounded-lg border border-slate-200 text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">
                      <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
                      {r.reportCode} • {r.targetLabel}
                    </span>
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

      {/* 7. MY PROFILE */}
      {path === '/service-sup/profile' && <UserProfilePanel />}

      {/* DAILY REPORT MODAL */}
      <ServiceDailyReportModal
        open={showDailyModal}
        onClose={() => setShowDailyModal(false)}
        onSubmit={handleSubmitDailyReport}
        garages={Array.from(
          new Set(bookings.map((b) => b.franchiseId?.garageName).filter(Boolean))
        )}
        overdueList={overdueList}
        initialHandover={handoverNote}
        liveDefaults={{
          totalBookings: bookings.length,
          completedCount: completedJobs.length,
          pendingCount: pendingJobs.length,
          delayedCount: overdueList.length,
          queriesRaised: openQueries.length,
          queriesResolved: bookings.filter((b) => b.customerQuery?.resolvedAt).length,
          qcApproved: completedJobs.length,
          qcRework: reworkJobs.length,
          procurementVerified: orders.length,
          techniciansOnDuty: techs.filter((t) => t.isOnDuty !== false).length,
          completedRevenue: revSummary.completedRevenue || 0,
          pendingRevenue: revSummary.pendingRevenue || 0,
        }}
      />

      {/* REPORT TO ADMIN MODAL */}
      <ServiceEscalationModal
        target={reportModal}
        onClose={() => setReportModal(null)}
        onSubmit={handleSubmitReport}
      />

      {/* IN-PAGE IMAGE LIGHTBOX OVERLAY */}
      {photoLightbox && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPhotoLightbox(null)}
        >
          <div
            className="bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{photoLightbox.title}</h3>
                {photoLightbox.subtitle && (
                  <p className="text-[11px] text-slate-300 truncate mt-0.5">{photoLightbox.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPhotoLightbox(null)}
                aria-label="Close image preview"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition shrink-0"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <div className="p-5 bg-slate-950 flex items-center justify-center overflow-auto max-h-[75vh]">
              <img
                src={photoLightbox.url}
                alt={photoLightbox.title}
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
            <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={() => setPhotoLightbox(null)}
                className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
