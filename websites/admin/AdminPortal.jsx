import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPin,
  SlidersHorizontal,
  IndianRupee,
  Wallet,
  Users,
  ShoppingBag,
  FileText,
  Building2,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Plus,
  X,
  Search,
  UserCheck,
  UserCircle,
  ClipboardCheck,
  ArrowUpRight,
  Clock,
  Inbox,
  Landmark,
  Download,
  LayoutGrid,
  List,
} from 'lucide-react';
import { api, DashboardLayout, StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Onboarding Approvals', path: '/admin/onboarding', icon: UserCheck },
  { label: 'Franchises & Pincodes', path: '/admin/franchises', icon: MapPin },
  { label: 'Service Catalog', path: '/admin/catalog', icon: SlidersHorizontal },
  { label: 'Payment Ledger', path: '/admin/ledger', icon: Landmark },
  { label: 'Royalty & Settlements', path: '/admin/settlements', icon: IndianRupee },
  { label: 'Referral Rewards', path: '/admin/referrals', icon: Wallet },
  { label: 'Staff & Technicians', path: '/admin/staff', icon: Users },
  { label: 'Customers', path: '/admin/customers', icon: UserCircle },
  { label: 'Supervisor Work', path: '/admin/supervisor-work', icon: ClipboardCheck },
  { label: 'Procurement Store', path: '/admin/store', icon: ShoppingBag },
  { label: 'Audit Logs', path: '/admin/audit-logs', icon: FileText },
];

export function AdminPortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  const [stats, setStats] = useState(null);
  const [inboxTab, setInboxTab] = useState('escalations');
  const [escalations, setEscalations] = useState([]);
  const [franchises, setFranchises] = useState([]);
  const [pincodes, setPincodes] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [ledgerData, setLedgerData] = useState({ settlementHoldDays: 3, kpis: {}, entries: [] });
  const [ledgerFilter, setLedgerFilter] = useState('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerDrawer, setLedgerDrawer] = useState(null);
  const [dispatchUtr, setDispatchUtr] = useState('');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [storeTab, setStoreTab] = useState('catalog');
  const [storeViewMode, setStoreViewMode] = useState('grid');
  const [viewModes, setViewModes] = useState({
    dashboard: 'list',
    onboarding: 'list',
    franchises: 'list',
    catalog: 'list',
    ledger: 'list',
    settlements: 'list',
    referrals: 'list',
    staff: 'list',
    customers: 'list',
    supervisor: 'list',
    audit: 'list',
  });
  const getViewMode = (key) => viewModes[key] || 'list';
  const setPageViewMode = (key, mode) => setViewModes((prev) => ({ ...prev, [key]: mode }));
  const ViewToggle = ({ pageKey }) => {
    const mode = getViewMode(pageKey);
    return (
      <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setPageViewMode(pageKey, 'grid')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
            mode === 'grid'
              ? 'bg-[#0b2545] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
          Grid
        </button>
        <button
          type="button"
          onClick={() => setPageViewMode(pageKey, 'list')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
            mode === 'list'
              ? 'bg-[#0b2545] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <List className="h-3.5 w-3.5" strokeWidth={1.75} />
          List
        </button>
      </div>
    );
  };
  const [productCategory, setProductCategory] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [productDrawer, setProductDrawer] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [staff, setStaff] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [supWork, setSupWork] = useState({ qcBookings: [], escalations: [], insuranceLeads: [] });
  const [auditLogs, setAuditLogs] = useState([]);
  const [refConfig, setRefConfig] = useState({ isEnabled: true, rewardMode: 'fixed', fixedAmount: 300 });

  const [drawerItem, setDrawerItem] = useState(null);
  const [showAddService, setShowAddService] = useState(false);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxSort, setInboxSort] = useState('newest');
  const [msg, setMsg] = useState('');

  const [newService, setNewService] = useState({
    categoryName: 'Foam & Interior Detailing',
    serviceName: '',
    description: '',
    basePrice: 999,
    doorstepCharge: 199,
    allowedModes: ['shop_visit', 'doorstep'],
  });
  const [newStaff, setNewStaff] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    role: 'service_sup',
    assignedZone: 'Bengaluru South',
    payoutUpiId: '',
  });
  const [newPincode, setNewPincode] = useState({ state: 'Karnataka', district: 'Bengaluru Urban', city: 'Bengaluru', pincode: '' });

  const loadAll = async () => {
    try {
      const [s, e, f, pin, cat, st, ldg, o, prod, p, rc, stf, cust, sw, logs] = await Promise.all([
        api.get('/admin/dashboard-stats'),
        api.get('/reports'),
        api.get('/admin/franchises'),
        api.get('/admin/pincodes'),
        api.get('/public/catalog'),
        api.get('/admin/settlements'),
        api.get('/admin/ledger'),
        api.get('/store/orders'),
        api.get('/store/products'),
        api.get('/admin/referral-payouts'),
        api.get('/admin/settings/referral-config'),
        api.get('/admin/staff'),
        api.get('/admin/customers'),
        api.get('/admin/supervisor-work'),
        api.get('/admin/audit-logs'),
      ]);
      setStats(s.data);
      setEscalations(e.data || []);
      setFranchises(f.data || []);
      setPincodes(pin.data || []);
      setCatalog(cat.data || []);
      setSettlements(st.data || []);
      if (ldg.data) setLedgerData(ldg.data);
      setOrders(o.data || []);
      setProducts(prod.data || []);
      setPayouts(p.data || []);
      if (rc.data) setRefConfig(rc.data);
      setStaff(stf.data || []);
      setCustomers(cust.data || []);
      if (sw.data) setSupWork(sw.data);
      setAuditLogs(logs.data || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const notify = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  const handleResolveEscalation = async (id, directive) => {
    await api.patch(`/reports/${id}`, { status: 'resolved', adminDirective: directive || 'Reviewed and resolved by Main Admin.' });
    setDrawerItem(null);
    notify('Escalation resolved.');
    loadAll();
  };

  const handleFranchiseKyc = async (f, kycStatus) => {
    await api.patch(`/admin/franchises/${f._id}/kyc`, {
      kycStatus,
      approvedPincodes: kycStatus === 'verified' ? [f.pincode] : [],
      royaltyRule: { type: 'percentage', value: 15 },
    });
    setDrawerItem(null);
    notify(`${f.garageName} marked as ${kycStatus}.`);
    loadAll();
  };

  const handleReleaseSettlement = async (id) => {
    await api.patch(`/admin/settlements/${id}`, { settlementStatus: 'settled' });
    notify('Franchise settlement released.');
    loadAll();
  };

  const handleAdvanceOrder = async (id, status) => {
    await api.patch(`/store/orders/${id}`, { status });
    notify(`Procurement order updated to ${status}.`);
    loadAll();
  };

  const handleSaveRefConfig = async (e) => {
    e.preventDefault();
    await api.put('/admin/settings/referral-config', refConfig);
    notify('Technician referral reward rate updated.');
    loadAll();
  };

  const handlePayReferral = async (id) => {
    await api.patch(`/admin/referral-payouts/${id}/pay`, {});
    notify('Technician referral reward marked as Paid.');
    loadAll();
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    await api.post('/admin/catalog', newService);
    setShowAddService(false);
    setNewService({ categoryName: 'Foam & Interior Detailing', serviceName: '', description: '', basePrice: 999, doorstepCharge: 199, allowedModes: ['shop_visit', 'doorstep'] });
    notify('Service added to catalog.');
    loadAll();
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    await api.post('/admin/staff', newStaff);
    setShowAddStaff(false);
    setNewStaff({ name: '', phone: '', email: '', password: '', role: 'service_sup', assignedZone: 'Bengaluru South', payoutUpiId: '' });
    notify('Staff member created.');
    loadAll();
  };

  const handleAddPincode = async (e) => {
    e.preventDefault();
    await api.post('/admin/pincodes', newPincode);
    setNewPincode({ state: 'Karnataka', district: 'Bengaluru Urban', city: 'Bengaluru', pincode: '' });
    notify('Pincode added.');
    loadAll();
  };

  const pageTitle = NAV.find((n) => n.path === path)?.label || 'Admin Dashboard';

  return (
    <DashboardLayout
      navItems={NAV}
      title={pageTitle}
      actionButton={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddStaff(true)}
            className="px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus size={14} strokeWidth={1.75} />
            <span>Create Staff</span>
          </button>
        </div>
      }
    >
      {msg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {msg}
        </div>
      )}

      {/* 1. DASHBOARD */}
      {(path === '/admin/dashboard' || path === '/admin') && (() => {
        const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
        const timeAgo = (dateStr) => {
          if (!dateStr) return 'Recently';
          const mins = Math.max(1, Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000));
          if (mins < 60) return `${mins}m ago`;
          const hrs = Math.floor(mins / 60);
          if (hrs < 24) return `${hrs}h ago`;
          return `${Math.floor(hrs / 24)}d ago`;
        };

        const openEscalations = escalations.filter((e) => e.status === 'open');
        const pendingKycs = franchises.filter((f) => f.kycStatus === 'pending');
        const readySettlements = settlements.filter((s) => s.settlementStatus === 'ready_for_payout');
        const pendingPayouts = payouts.filter((p) => p.payoutStatus === 'approved_pending_payout');
        const pendingFranchisePayable = readySettlements.reduce((sum, s) => sum + (s.royaltyBreakdown?.franchisePayable || 0), 0);

        const q = inboxSearch.toLowerCase();
        const sortByDate = (a, b) => (inboxSort === 'oldest' ? new Date(a.createdAt) - new Date(b.createdAt) : new Date(b.createdAt) - new Date(a.createdAt));

        const filteredEscalations = escalations
          .filter((e) => !q || e.reportCode?.toLowerCase().includes(q) || e.targetLabel?.toLowerCase().includes(q) || e.issueCategory?.toLowerCase().includes(q))
          .sort((a, b) => {
            if (inboxSort === 'severity') {
              const aHigh = a.issueCategory?.toLowerCase().includes('sla') ? 1 : 0;
              const bHigh = b.issueCategory?.toLowerCase().includes('sla') ? 1 : 0;
              if (bHigh !== aHigh) return bHigh - aHigh;
            }
            return sortByDate(a, b);
          });

        const filteredFranchises = franchises
          .filter((f) => !q || f.garageName?.toLowerCase().includes(q) || f.city?.toLowerCase().includes(q) || f.pincode?.includes(q))
          .sort(sortByDate);

        const filteredSettlements = settlements
          .filter((s) => !q || s.bookingId?.bookingCode?.toLowerCase().includes(q) || s.franchiseId?.garageName?.toLowerCase().includes(q))
          .sort(sortByDate);

        const filteredPayouts = payouts
          .filter((p) => !q || p.rewardCode?.toLowerCase().includes(q) || p.technicianId?.name?.toLowerCase().includes(q) || p.leadId?.vehicleRegNo?.toLowerCase().includes(q))
          .sort(sortByDate);

        return (
        <div className="space-y-5">
          {/* 4 Clickable KPI Cards with Period & Delta */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/admin/franchises')}
              className="text-left bg-white rounded-xl border border-slate-200 hover:border-[#0F294A] p-4 shadow-sm transition group"
            >
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  ACTIVE FRANCHISES
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600">LIVE</span>
                </span>
                <Building2 size={18} strokeWidth={1.75} className="text-[#0F294A]" />
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <div className="text-2xl font-extrabold text-slate-900">{stats?.activeFranchises ?? 0}</div>
                <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                  +12% vs last wk <ArrowUpRight size={12} strokeWidth={1.75} />
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Across approved pincodes</div>
            </button>

            <button
              onClick={() => navigate('/admin/supervisor-work')}
              className="text-left bg-white rounded-xl border border-slate-200 hover:border-[#0F294A] p-4 shadow-sm transition group"
            >
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  COMPLETED SERVICES
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600">TODAY</span>
                </span>
                <CheckCircle2 size={18} strokeWidth={1.75} className="text-emerald-600" />
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <div className="text-2xl font-extrabold text-slate-900">{stats?.completedServices ?? 0}</div>
                <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                  +8% vs last wk <ArrowUpRight size={12} strokeWidth={1.75} />
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Photo-verified jobs</div>
            </button>

            <button
              onClick={() => navigate('/admin/supervisor-work')}
              className="text-left bg-white rounded-xl border border-slate-200 hover:border-[#0F294A] p-4 shadow-sm transition group"
            >
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  POLICIES ISSUED
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600">MTD</span>
                </span>
                <ShieldCheck size={18} strokeWidth={1.75} className="text-[#D97706]" />
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <div className="text-2xl font-extrabold text-slate-900">{stats?.policiesIssued ?? 0}</div>
                <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                  +15% vs last mo <ArrowUpRight size={12} strokeWidth={1.75} />
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Partner-mediated policies</div>
            </button>

            <button
              onClick={() => navigate('/admin/settlements')}
              className="text-left bg-white rounded-xl border border-slate-200 hover:border-[#0F294A] p-4 shadow-sm transition group"
            >
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  REVENUE & ROYALTY
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600">MTD</span>
                </span>
                <IndianRupee size={18} strokeWidth={1.75} className="text-[#0F294A]" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-2">
                {formatInr(stats?.grossRevenue)}
              </div>
              <div className="flex items-center justify-between text-[11px] mt-1">
                <span className="text-emerald-700 font-semibold">Royalty: {formatInr(stats?.totalRoyalty)}</span>
                <span className="text-amber-700 font-semibold">Due: {formatInr(pendingFranchisePayable)}</span>
              </div>
            </button>
          </div>

          {/* Compact Trend & Pipeline Strip */}
          <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-bold text-[#0F294A] uppercase tracking-wider text-[11px]">Operations Pipeline</div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button onClick={() => setInboxTab('escalations')} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 font-semibold hover:bg-red-100 transition">
                Open Escalations: {openEscalations.length}
              </button>
              <button onClick={() => setInboxTab('kyc')} className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 transition">
                Pending KYC / MOU: {pendingKycs.length}
              </button>
              <button onClick={() => setInboxTab('settlements')} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 font-semibold hover:bg-blue-100 transition">
                Ready Settlements: {readySettlements.length}
              </button>
              <button onClick={() => setInboxTab('referrals')} className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 font-semibold hover:bg-emerald-100 transition">
                Pending Tech Rewards: {pendingPayouts.length}
              </button>
            </div>
          </div>

          {/* Action-Required Inbox */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-slate-50 px-4 pt-3 gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'escalations', label: `Escalations (${openEscalations.length})` },
                  { id: 'kyc', label: `Franchise KYC & MOU (${pendingKycs.length})` },
                  { id: 'settlements', label: `Settlements & Orders (${settlements.length + orders.length})` },
                  { id: 'referrals', label: `Tech Referral Payouts (${pendingPayouts.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setInboxTab(t.id)}
                    className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition ${
                      inboxTab === t.id ? 'bg-white border-[#0F294A] text-[#0F294A]' : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pb-2">
                <div className="relative">
                  <Search size={13} strokeWidth={1.75} className="absolute left-2.5 top-2 text-slate-400" />
                  <input
                    value={inboxSearch}
                    onChange={(e) => setInboxSearch(e.target.value)}
                    placeholder="Filter inbox..."
                    className="pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs w-40 outline-none focus:border-[#0F294A]"
                  />
                </div>
                <select
                  value={inboxSort}
                  onChange={(e) => setInboxSort(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs outline-none"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="severity">By Severity</option>
                </select>
                <ViewToggle pageKey="dashboard" />
              </div>
            </div>

            <div className="p-5">
              {inboxTab === 'escalations' && (
                filteredEscalations.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Inbox size={32} strokeWidth={1.5} className="mx-auto text-slate-400" />
                    <div className="text-sm font-semibold text-slate-700">No escalations match your filter</div>
                    <button onClick={() => navigate('/admin/supervisor-work')} className="text-xs font-semibold text-[#0F294A] hover:text-[#D97706]">
                      View Supervisor Work & Reports →
                    </button>
                  </div>
                ) : (
                  <div className={getViewMode('dashboard') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
                    {filteredEscalations.map((esc, idx) => {
                      const isHigh = esc.issueCategory?.toLowerCase().includes('sla');
                      return (
                        <div key={esc._id} className={`p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-xs flex ${getViewMode('dashboard') === 'grid' ? 'flex-col justify-between' : 'flex-col sm:flex-row sm:items-center justify-between'} gap-3 transition bg-white`}>
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-bold">#{idx + 1}</span>
                              <AlertTriangle size={15} strokeWidth={1.75} className={isHigh ? 'text-red-600' : 'text-amber-600'} />
                              <span className="font-bold text-sm text-slate-900">{esc.reportCode}</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isHigh ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                                {isHigh ? 'High / SLA Breach' : 'Medium / Quality'}
                              </span>
                              <StatusBadge status={esc.status === 'open' ? 'escalated' : 'completed'} labelOverride={esc.status} />
                              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                                <Clock size={11} strokeWidth={1.75} />
                                {timeAgo(esc.createdAt)}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 text-[11px]">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">{esc.targetLabel}</span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{esc.issueCategory}</span>
                            </div>
                            <p className="text-xs text-slate-600">{esc.description}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {esc.status === 'open' && (
                              <button
                                onClick={() => handleResolveEscalation(esc._id)}
                                className="px-3 py-2 rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold"
                              >
                                Quick Resolve
                              </button>
                            )}
                            <button
                              onClick={() => setDrawerItem({ type: 'escalation', data: esc })}
                              className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold"
                            >
                              Review & Resolve
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {inboxTab === 'kyc' && (
                filteredFranchises.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Inbox size={32} strokeWidth={1.5} className="mx-auto text-slate-400" />
                    <div className="text-sm font-semibold text-slate-700">No franchise applications found</div>
                    <button onClick={() => navigate('/admin/onboarding')} className="text-xs font-semibold text-[#0F294A] hover:text-[#D97706]">
                      Go to Onboarding Approvals →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredFranchises.map((f) => (
                      <div key={f._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{f.garageName}</span>
                            <StatusBadge status={f.kycStatus} />
                            <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                              <Clock size={11} strokeWidth={1.75} />
                              {timeAgo(f.createdAt)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">PIN: {f.pincode}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{f.city}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">Bays: {f.bayCount}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">GSTIN: {f.gstin || 'N/A'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {f.kycStatus === 'pending' && (
                            <button
                              onClick={() => handleFranchiseKyc(f, 'verified')}
                              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() => setDrawerItem({ type: 'franchise', data: f })}
                            className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold"
                          >
                            Inspect & Sanction
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {inboxTab === 'settlements' && (
                filteredSettlements.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Inbox size={32} strokeWidth={1.5} className="mx-auto text-slate-400" />
                    <div className="text-sm font-semibold text-slate-700">No settlements match your filter</div>
                    <button onClick={() => navigate('/admin/settlements')} className="text-xs font-semibold text-[#0F294A] hover:text-[#D97706]">
                      View All Settlements →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredSettlements.map((s) => (
                      <div key={s._id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#0F294A]">{s.bookingId?.bookingCode}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">{s.franchiseId?.garageName}</span>
                            <StatusBadge status={s.settlementStatus} />
                          </div>
                          <div className="text-xs text-slate-600">
                            Gross: {formatInr(s.royaltyBreakdown?.grossAmount)} • Royalty: {formatInr(s.royaltyBreakdown?.companyRoyalty)} • <strong>Payable: {formatInr(s.royaltyBreakdown?.franchisePayable)}</strong>
                          </div>
                        </div>
                        {s.settlementStatus === 'ready_for_payout' && (
                          <button onClick={() => handleReleaseSettlement(s._id)} className="px-3.5 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold shrink-0">
                            Release Payout
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}

              {inboxTab === 'referrals' && (
                filteredPayouts.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Inbox size={32} strokeWidth={1.5} className="mx-auto text-slate-400" />
                    <div className="text-sm font-semibold text-slate-700">No technician referral payouts pending</div>
                    <button onClick={() => navigate('/admin/referrals')} className="text-xs font-semibold text-[#0F294A] hover:text-[#D97706]">
                      Open Referral Rewards →
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredPayouts.map((p) => (
                      <div key={p._id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#0F294A]">{p.rewardCode}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">Tech: {p.technicianId?.name}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">{p.leadId?.vehicleRegNo}</span>
                            <StatusBadge status={p.payoutStatus} />
                          </div>
                          <div className="text-xs text-slate-600">
                            UPI: {p.technicianId?.payoutUpiId || 'Not set'} • <strong>Reward: {formatInr(p.rewardAmount)}</strong>
                          </div>
                        </div>
                        {p.payoutStatus === 'approved_pending_payout' && (
                          <button onClick={() => handlePayReferral(p._id)} className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold shrink-0">
                            Pay Reward
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* 1B. ONBOARDING APPROVALS */}
      {path === '/admin/onboarding' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-slate-900">
                  Pending Franchise Onboarding Approvals ({franchises.filter((f) => f.kycStatus === 'pending').length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Registered franchise owners remain on the KYC holding screen until approved here.
                </p>
              </div>
              <ViewToggle pageKey="onboarding" />
            </div>

            {franchises.filter((f) => f.kycStatus === 'pending').length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No pending franchise onboarding applications.</p>
            ) : (
              <div className={getViewMode('onboarding') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
                {franchises
                  .filter((f) => f.kycStatus === 'pending')
                  .map((f, idx) => (
                    <div key={f._id} className={`p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex ${getViewMode('onboarding') === 'grid' ? 'flex-col justify-between' : 'flex-col lg:flex-row lg:items-center justify-between'} gap-4`}>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                          <span className="font-bold text-sm text-slate-900">{f.garageName}</span>
                          <StatusBadge status={f.kycStatus} />
                        </div>
                        <div className="text-xs text-slate-600">
                          Owner: <strong>{f.ownerId?.name}</strong> ({f.ownerId?.phone} • {f.ownerId?.email})
                        </div>
                        <div className="text-xs text-slate-600">
                          Location: {f.city}, {f.state} — Pincode: <strong>{f.pincode}</strong> • Bays: {f.bayCount} • GSTIN: {f.gstin || 'N/A'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setDrawerItem({ type: 'franchise', data: f })}
                          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                        >
                          Inspect Docs
                        </button>
                        <button
                          onClick={() => handleFranchiseKyc(f, 'verified')}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Approve & Grant Access
                        </button>
                        <button
                          onClick={() => handleFranchiseKyc(f, 'rejected')}
                          className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-base text-slate-900">Processed Applications</h2>
            <div className={getViewMode('onboarding') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3' : 'space-y-2'}>
              {franchises
                .filter((f) => f.kycStatus !== 'pending')
                .map((f, idx) => (
                  <div key={f._id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-sm bg-white hover:border-slate-300 transition">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold text-slate-400 shrink-0">#{idx + 1}</span>
                      <div className="truncate">
                        <span className="font-bold">{f.garageName}</span> ({f.franchiseCode || 'No ID'}) • {f.city} ({f.pincode})
                      </div>
                    </div>
                    <StatusBadge status={f.kycStatus} />
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. FRANCHISES & PINCODES */}
      {path === '/admin/franchises' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-base text-slate-900">Franchise Applications & Approved Garages</h2>
              <ViewToggle pageKey="franchises" />
            </div>
            <div className={getViewMode('franchises') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
              {franchises.map((f, idx) => (
                <div key={f._id} className={`p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-xs transition bg-white flex ${getViewMode('franchises') === 'grid' ? 'flex-col justify-between' : 'flex-col sm:flex-row sm:items-center justify-between'} gap-3`}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <span className="font-bold text-sm">{f.garageName}</span>
                      <span className="text-xs font-mono text-slate-500">{f.franchiseCode || 'Pending ID'}</span>
                      <StatusBadge status={f.kycStatus} />
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Owner: {f.ownerId?.name} • {f.city} • Approved PINs: {(f.approvedPincodes || []).join(', ') || f.pincode} • Modes: {(f.supportedModes || []).join(', ')}
                    </div>
                  </div>
                  <button onClick={() => setDrawerItem({ type: 'franchise', data: f })} className="px-3.5 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold">
                    Inspect Details
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="font-bold text-base text-slate-900">Pincode Management (State → District → City → Pincode)</h2>
            <form onSubmit={handleAddPincode} className="grid sm:grid-cols-5 gap-2">
              <input placeholder="State" value={newPincode.state} onChange={(e) => setNewPincode({ ...newPincode, state: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <input placeholder="District" value={newPincode.district} onChange={(e) => setNewPincode({ ...newPincode, district: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <input placeholder="City" value={newPincode.city} onChange={(e) => setNewPincode({ ...newPincode, city: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <input placeholder="6-Digit Pincode" value={newPincode.pincode} onChange={(e) => setNewPincode({ ...newPincode, pincode: e.target.value })} maxLength={6} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#D97706] text-white text-xs font-semibold">Add Pincode</button>
            </form>
            <div className="grid sm:grid-cols-3 gap-3">
              {pincodes.map((p) => (
                <div key={p._id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                  <div className="font-bold text-sm text-[#0F294A]">{p.pincode} — {p.city}</div>
                  <div className="text-slate-500">{p.district}, {p.state}</div>
                  <div className="mt-1 font-semibold text-emerald-700">{p.mappedFranchises?.length || 0} Mapped Franchise(s)</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. SERVICE CATALOG */}
      {path === '/admin/catalog' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search size={15} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search service or category..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <ViewToggle pageKey="catalog" />
              <button onClick={() => setShowAddService(true)} className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Plus size={14} strokeWidth={1.75} />
                <span>Add Service</span>
              </button>
            </div>
          </div>
          {getViewMode('catalog') === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalog
                .filter((c) => c.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) || c.categoryName.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((c, idx) => {
                  const availableFranchises = franchises.filter(
                    (f) => f.kycStatus === 'verified' && (!f.offeredServices?.length || f.offeredServices.includes(c.serviceName))
                  );
                  return (
                    <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm transition flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-bold">#{idx + 1}</span>
                          <StatusBadge status={c.isActive ? 'active' : 'inactive'} />
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">{c.categoryName}</div>
                          <h3 className="font-bold text-sm text-slate-900 mt-0.5">{c.serviceName}</h3>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-bold text-slate-900">₹{c.basePrice}</span>
                          <span className="text-slate-500">Doorstep: +₹{c.doorstepFee}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {availableFranchises.slice(0, 2).map((f) => (
                            <span key={f._id} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                              {f.garageName}
                            </span>
                          ))}
                          {availableFranchises.length > 2 && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-medium">
                              +{availableFranchises.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => setDrawerItem({ type: 'service', data: { ...c, availableFranchises } })}
                        className="w-full py-2 rounded-lg bg-[#0F294A] hover:bg-[#1a3a63] text-white text-xs font-semibold transition"
                      >
                        View Details
                      </button>
                    </div>
                  );
                })}
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Service Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Base Price</th>
                  <th className="p-3">Doorstep</th>
                  <th className="p-3">Available FIC Franchises</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {catalog
                  .filter((c) => c.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) || c.categoryName.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map((c, idx) => {
                    const availFranchises = franchises.filter(
                      (f) => f.kycStatus === 'verified' && (f.authorizedServices || []).includes(c.categoryName)
                    );
                    return (
                    <tr key={c._id}>
                      <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900">{c.serviceName}</td>
                      <td className="p-3 text-slate-600">{c.categoryName}</td>
                      <td className="p-3 font-semibold">₹{c.basePrice}</td>
                      <td className="p-3">+₹{c.doorstepCharge}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {availFranchises.length === 0 ? (
                            <span className="text-slate-400">None mapped</span>
                          ) : (
                            availFranchises.map((f) => (
                              <span key={f._id} className="px-2 py-0.5 rounded bg-slate-100 text-[#0F294A] font-medium text-[11px]">
                                {f.garageName}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="p-3"><StatusBadge status={c.isActive ? 'verified' : 'rejected'} labelOverride={c.isActive ? 'Active' : 'Inactive'} /></td>
                      <td className="p-3">
                        <button
                          onClick={() => setDrawerItem({ type: 'service', data: { ...c, availFranchises } })}
                          className="px-3 py-1 rounded bg-[#0F294A] text-white font-semibold"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* 3B. MASTER PAYMENT LEDGER & 2-3 DAY DISPATCH */}
      {path === '/admin/ledger' && (() => {
        const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
        const k = ledgerData.kpis || {};
        const filteredEntries = (ledgerData.entries || []).filter((e) => {
          const q = ledgerSearch.toLowerCase();
          const matchSearch =
            !q ||
            e.txnCode?.toLowerCase().includes(q) ||
            e.referenceCode?.toLowerCase().includes(q) ||
            e.gatewayOrBankRef?.toLowerCase().includes(q) ||
            e.franchiseId?.garageName?.toLowerCase().includes(q) ||
            e.userId?.name?.toLowerCase().includes(q);
          if (!matchSearch) return false;
          if (ledgerFilter === 'credit') return e.direction === 'credit';
          if (ledgerFilter === 'debit') return e.direction === 'debit';
          if (ledgerFilter === 'holding') return e.settlementStatus === 'holding_window';
          if (ledgerFilter === 'ready') return e.settlementStatus === 'ready_for_dispatch';
          return true;
        });

        const exportCsv = () => {
          const rows = [
            ['TxnID', 'Direction', 'Category', 'Reference', 'Gross', 'Royalty', 'Net', 'UTR', 'Status'],
            ...filteredEntries.map((e) => [e.txnCode, e.direction, e.category, e.referenceCode, e.grossAmount, e.royaltyAmount, e.netAmount, e.gatewayOrBankRef, e.settlementStatus]),
          ];
          const csv = rows.map((r) => r.join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `fic-master-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
          a.click();
        };

        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs text-slate-600">
                Centralized tracking of all funds collected into FIC accounts, <strong>2–3 day holding balances</strong>, and payouts dispatched to Franchise Owners &amp; Technicians.
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Hold Window:</span>
                {[2, 3].map((d) => (
                  <button
                    key={d}
                    onClick={async () => {
                      await api.put('/admin/settings/settlement-hold', { settlementHoldDays: d });
                      notify(`Settlement holding window set to ${d} days.`);
                      loadAll();
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold border ${ledgerData.settlementHoldDays === d ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'bg-white text-slate-700 border-slate-300'}`}
                  >
                    T+{d} Days
                  </button>
                ))}
                <button onClick={exportCsv} className="px-3 py-1.5 rounded-lg bg-[#D97706] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                  <Download size={13} strokeWidth={1.75} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* 5 Executive Financial KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500">TOTAL COLLECTED IN FIC</div>
                <div className="text-xl font-extrabold text-[#0F294A] mt-1">{formatInr(k.totalCollectedInFic)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500">IN {ledgerData.settlementHoldDays}-DAY HOLD</div>
                <div className="text-xl font-extrabold text-amber-600 mt-1">{formatInr(k.inHoldingWindowAmount)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500">READY FOR DISPATCH</div>
                <div className="text-xl font-extrabold text-blue-700 mt-1">{formatInr(k.readyForDispatchAmount)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500">TOTAL DISPATCHED</div>
                <div className="text-xl font-extrabold text-emerald-700 mt-1">{formatInr(k.totalDispatchedAmount)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-[11px] font-semibold text-slate-500">FIC NET RETAINED</div>
                <div className="text-xl font-extrabold text-slate-900 mt-1">{formatInr(k.ficNetRetained)}</div>
              </div>
            </div>

            {/* Filters & Table */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'All Transactions' },
                    { id: 'credit', label: 'Credits (Money In)' },
                    { id: 'debit', label: 'Debits (Payouts Out)' },
                    { id: 'holding', label: 'In 2–3 Day Hold' },
                    { id: 'ready', label: 'Ready to Dispatch' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setLedgerFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${ledgerFilter === f.id ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'bg-white text-slate-600 border-slate-200'}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative w-60">
                    <Search size={14} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      value={ledgerSearch}
                      onChange={(e) => setLedgerSearch(e.target.value)}
                      placeholder="Search Txn, Ref, UTR, Garage..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <ViewToggle pageKey="ledger" />
                </div>
              </div>

              {getViewMode('ledger') === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredEntries.map((entry, idx) => (
                    <div key={entry.id} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs transition flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-bold">#{idx + 1}</span>
                          <StatusBadge status={entry.status} />
                        </div>
                        <div>
                          <div className="font-mono text-xs font-bold text-slate-900">{entry.id}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{entry.module} • {entry.refCode}</div>
                        </div>
                        <div className="text-xs font-medium text-slate-700">{entry.counterparty}</div>
                        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 text-xs">
                          <div>
                            <div className="text-[10px] text-slate-400">Gross</div>
                            <div className="font-bold text-slate-900">{formatInr(entry.grossAmount)}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400">Royalty</div>
                            <div className="font-semibold text-amber-700">{formatInr(entry.royaltyAmount)}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400">Net</div>
                            <div className="font-bold text-emerald-700">{formatInr(entry.netAmount)}</div>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setLedgerDrawer(entry)}
                        className="w-full py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                      >
                        Inspect Entry
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="p-3">S.No</th>
                      <th className="p-3">Txn ID</th>
                      <th className="p-3">Direction</th>
                      <th className="p-3">Module &amp; Ref</th>
                      <th className="p-3">Counterparty</th>
                      <th className="p-3">Gross</th>
                      <th className="p-3">Royalty</th>
                      <th className="p-3">Net</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredEntries.map((e, idx) => (
                      <tr key={e._id}>
                        <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                        <td className="p-3 font-bold text-[#0F294A]">{e.txnCode}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${e.direction === 'credit' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                            {e.direction === 'credit' ? 'CREDIT +' : 'DEBIT -'}
                          </span>
                        </td>
                        <td className="p-3">{e.category.replace('_', ' ')} • <strong>{e.referenceCode}</strong></td>
                        <td className="p-3">{e.franchiseId?.garageName || e.userId?.name || 'FIC'}</td>
                        <td className="p-3 font-semibold">{formatInr(e.grossAmount)}</td>
                        <td className="p-3 text-slate-500">{formatInr(e.royaltyAmount)}</td>
                        <td className="p-3 font-bold">{formatInr(e.netAmount)}</td>
                        <td className="p-3">
                          <StatusBadge
                            status={e.settlementStatus === 'dispatched' ? 'settled' : e.settlementStatus === 'ready_for_dispatch' ? 'completed' : 'assigned'}
                            labelOverride={e.settlementStatus.replace(/_/g, ' ')}
                          />
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => { setLedgerDrawer(e); setDispatchUtr(''); }}
                            className="px-3 py-1 rounded bg-[#0F294A] text-white font-semibold"
                          >
                            {e.settlementStatus === 'ready_for_dispatch' ? 'Dispatch' : 'Inspect'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 4. ROYALTY & SETTLEMENTS */}
      {path === '/admin/settlements' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900">Franchise Settlements & Royalty Deductions</h2>
            <ViewToggle pageKey="settlements" />
          </div>
          <div className={getViewMode('settlements') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
            {settlements.map((s, idx) => (
              <div key={s._id} className={`p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white flex ${getViewMode('settlements') === 'grid' ? 'flex-col justify-between' : 'flex-col sm:flex-row sm:items-center justify-between'} gap-2 text-sm`}>
                <div>
                  <span className="text-xs font-bold text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-bold">{s.bookingId?.bookingCode}</span> • {s.franchiseId?.garageName} • Gross: ₹{s.royaltyBreakdown?.grossAmount} • Royalty: ₹{s.royaltyBreakdown?.companyRoyalty} • <strong>Net Payable: ₹{s.royaltyBreakdown?.franchisePayable}</strong>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={s.settlementStatus} />
                  {s.settlementStatus === 'ready_for_payout' && (
                    <button onClick={() => handleReleaseSettlement(s._id)} className="px-3 py-1.5 rounded bg-[#0F294A] text-white text-xs font-semibold">
                      Release Payout
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. REFERRAL REWARDS */}
      {path === '/admin/referrals' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveRefConfig} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-end gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Active Technician Referral Reward (INR per Policy)</label>
              <input
                type="number"
                value={refConfig.fixedAmount}
                onChange={(e) => setRefConfig({ ...refConfig, fixedAmount: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-48"
              />
            </div>
            <button type="submit" className="px-5 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold">
              Save Reward Rate
            </button>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-900">Technician Referral Payout Ledger</h2>
              <ViewToggle pageKey="referrals" />
            </div>
            <div className={getViewMode('referrals') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
              {payouts.map((p, idx) => (
                <div key={p._id} className={`p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white flex ${getViewMode('referrals') === 'grid' ? 'flex-col justify-between' : 'flex-col sm:flex-row sm:items-center justify-between'} gap-2 text-sm`}>
                  <div>
                    <span className="text-xs font-bold text-slate-400 mr-2">#{idx + 1}</span>
                    <span className="font-bold">{p.rewardCode}</span> • Tech: {p.technicianId?.name} ({p.technicianId?.payoutUpiId || 'No UPI'}) • Reg: {p.leadId?.vehicleRegNo} • <strong>₹{p.rewardAmount}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.payoutStatus} />
                    {p.payoutStatus === 'approved_pending_payout' && (
                      <button onClick={() => handlePayReferral(p._id)} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                        Pay Reward
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. STAFF & TECHNICIANS */}
      {path === '/admin/staff' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900">All Supervisors & Technicians ({staff.length})</h2>
            <ViewToggle pageKey="staff" />
          </div>
          <div className={getViewMode('staff') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
            {staff.map((u, idx) => (
              <div key={u._id} className={`p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white flex ${getViewMode('staff') === 'grid' ? 'flex-col justify-between gap-3' : 'items-center justify-between'} text-sm`}>
                <div>
                  <span className="text-xs font-bold text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-bold">{u.name}</span> • <span className="text-xs uppercase font-semibold text-[#D97706]">{u.role.replace('_', ' ')}</span>
                  <div className="text-xs text-slate-500 mt-0.5">{u.phone} • {u.email} • {u.franchiseId?.garageName || u.assignedZone || 'Central'}</div>
                </div>
                <StatusBadge status={u.isActive ? 'verified' : 'rejected'} labelOverride={u.isActive ? 'Active' : 'Suspended'} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6B. CUSTOMERS */}
      {path === '/admin/customers' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-base text-slate-900">Registered Customers ({customers.length})</h2>
            <div className="flex items-center gap-2">
              <div className="relative w-56">
                <Search size={15} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, phone, email..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <ViewToggle pageKey="customers" />
            </div>
          </div>
          {getViewMode('customers') === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customers
                .filter((c) => {
                  const q = searchTerm.toLowerCase();
                  return !q || c.name?.toLowerCase().includes(q) || c.phone?.includes(q) || c.email?.toLowerCase().includes(q);
                })
                .map((c, idx) => (
                  <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs transition flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-bold">#{idx + 1}</span>
                        <StatusBadge status={c.isActive ? 'verified' : 'rejected'} labelOverride={c.isActive ? 'Active' : 'Inactive'} />
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900">{c.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{c.phone} • {c.email}</div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                        <span className="font-mono text-[#0F294A] font-semibold">{c.referralCode || '—'}</span>
                        <span className="text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setDrawerItem({ type: 'customer', data: c })}
                      className="w-full py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                    >
                      View Details
                    </button>
                  </div>
                ))}
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Referral Code</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Joined</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers
                  .filter((c) => {
                    const q = searchTerm.toLowerCase();
                    return !q || c.name?.toLowerCase().includes(q) || c.phone?.includes(q) || c.email?.toLowerCase().includes(q);
                  })
                  .map((c, idx) => (
                    <tr key={c._id}>
                      <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900">{c.name}</td>
                      <td className="p-3">{c.phone}</td>
                      <td className="p-3 text-slate-600">{c.email}</td>
                      <td className="p-3 font-mono text-[#0F294A]">{c.referralCode || '—'}</td>
                      <td className="p-3"><StatusBadge status={c.isActive ? 'verified' : 'rejected'} labelOverride={c.isActive ? 'Active' : 'Inactive'} /></td>
                      <td className="p-3 text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td className="p-3">
                        <button
                          onClick={() => setDrawerItem({ type: 'customer', data: c })}
                          className="px-3 py-1 rounded bg-[#0F294A] text-white font-semibold"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* 6C. SUPERVISOR WORK & REPORTS */}
      {path === '/admin/supervisor-work' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-900">
                Service Supervisor — QC Reviews & Escalation Reports ({supWork.qcBookings.length} QC / {supWork.escalations.length} Reports)
              </h2>
              <ViewToggle pageKey="supervisor" />
            </div>
            <div className={getViewMode('supervisor') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
              {supWork.qcBookings.map((b, idx) => (
                <div key={b._id} className={`p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white flex ${getViewMode('supervisor') === 'grid' ? 'flex-col justify-between gap-3' : 'items-center justify-between'} text-xs`}>
                  <div>
                    <span className="text-slate-400 font-bold mr-2">#{idx + 1}</span>
                    <span className="font-bold text-[#0F294A]">{b.bookingCode}</span> • {b.franchiseId?.garageName} • Tech: {b.assignedTechId?.name || 'N/A'}
                    <div className="text-slate-500 mt-0.5">Remarks: {b.serviceSupRemarks || 'QC Approved'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={b.status} />
                    <button onClick={() => setDrawerItem({ type: 'sup_qc', data: b })} className="px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold">
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-base text-slate-900">
              Insurance Supervisor — Handled Leads & Issued Policies ({supWork.insuranceLeads.length})
            </h2>
            <div className="space-y-2">
              {supWork.insuranceLeads.map((l, idx) => (
                <div key={l._id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 font-bold mr-2">#{idx + 1}</span>
                    <span className="font-bold text-[#0F294A]">{l.leadCode}</span> • {l.vehicleRegNo} • {l.customerName}
                    <div className="text-slate-500 mt-0.5">
                      Supervisor: {l.assignedSupId?.name || 'Insurance Sup'} • Partner: {l.policyDetails?.insurerPartner || 'Pending'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={l.status} />
                    <button onClick={() => setDrawerItem({ type: 'sup_ins', data: l })} className="px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold">
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. PROCUREMENT STORE */}
      {path === '/admin/store' && (() => {
        const activeProducts = products.filter((p) => p.isActive);
        const lowStockProducts = products.filter((p) => p.stockQty <= (p.lowStockThreshold || 5));
        const pendingOrders = orders.filter((o) => o.status === 'pending_verification');
        const totalProcRev = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.totalAmount || 0), 0);

        return (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">ACTIVE PRODUCTS</div>
                <div className="text-2xl font-extrabold text-[#0F294A] mt-1">{activeProducts.length}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">LOW STOCK ALERTS</div>
                <div className="text-2xl font-extrabold text-amber-600 mt-1">{lowStockProducts.length}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">PENDING ORDER VERIFICATIONS</div>
                <div className="text-2xl font-extrabold text-blue-700 mt-1">{pendingOrders.length}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">PROCUREMENT REVENUE</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">₹{totalProcRev.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setStoreTab('catalog')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold ${storeTab === 'catalog' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
                >
                  Product Catalog &amp; Stock ({products.length})
                </button>
                <button
                  onClick={() => setStoreTab('orders')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold ${storeTab === 'orders' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
                >
                  Franchise Procurement Orders ({orders.length})
                </button>
              </div>
              {storeTab === 'catalog' && (
                <button
                  onClick={() =>
                    setProductDrawer({
                      sku: `FIC-EQ-${Math.floor(500 + Math.random() * 400)}`,
                      name: '',
                      brand: '',
                      category: 'Pressure Washers & Vacuums',
                      description: '',
                      b2bPrice: 5000,
                      mrp: 6500,
                      stockQty: 10,
                      lowStockThreshold: 5,
                      warrantyMonths: 12,
                      isActive: true,
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus size={14} strokeWidth={1.75} />
                  <span>Add Product</span>
                </button>
              )}
            </div>

            {storeTab === 'catalog' ? (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search size={14} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search Product, SKU, Brand, Category..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setStoreViewMode('grid')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${storeViewMode === 'grid' ? 'bg-[#0F294A] text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      <LayoutGrid size={14} strokeWidth={1.75} />
                      <span>Grid</span>
                    </button>
                    <button
                      onClick={() => setStoreViewMode('list')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${storeViewMode === 'list' ? 'bg-[#0F294A] text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      <List size={14} strokeWidth={1.75} />
                      <span>List</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['all', 'Pressure Washers & Vacuums', 'Polishing & Detailing Machines', 'Diagnostics & Air Tools', 'Hand Toolkits & Lifts', 'Car Care Chemicals & PPF'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setProductCategory(cat)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border ${productCategory === cat ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-slate-600 border-slate-200'}`}
                    >
                      {cat === 'all' ? 'All Categories' : cat}
                    </button>
                  ))}
                </div>

                {(() => {
                  const filteredProducts = products.filter((p) => {
                    const q = productSearch.toLowerCase();
                    const matchCat = productCategory === 'all' || p.category === productCategory;
                    const matchQ = !q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
                    return matchCat && matchQ;
                  });
                  const fallbackImg = 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&q=75';

                  return storeViewMode === 'grid' ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredProducts.map((p, idx) => (
                        <div key={p._id} className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm flex flex-col justify-between">
                          <div>
                            <div className="relative h-36 bg-slate-100">
                              <img src={p.imageUrl || fallbackImg} alt={p.name} className="w-full h-full object-cover" />
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-white/95 text-[#0F294A] text-[10px] font-bold shadow">#{idx + 1} • {p.brand}</span>
                              <span className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold ${p.stockQty <= (p.lowStockThreshold || 5) ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'}`}>
                                {p.stockQty} in stock
                              </span>
                            </div>
                            <div className="p-4 space-y-1">
                              <div className="text-[11px] font-semibold text-[#D97706]">{p.category}</div>
                              <div className="font-bold text-sm text-slate-900">{p.name}</div>
                              <div className="text-[11px] font-mono text-slate-400">{p.sku}</div>
                              <div className="pt-1 text-base font-extrabold text-[#0F294A]">
                                ₹{p.b2bPrice} <span className="text-xs font-normal line-through text-slate-400">₹{p.mrp}</span>
                              </div>
                            </div>
                          </div>
                          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                            <button onClick={() => setDrawerItem({ type: 'product', data: p })} className="font-semibold text-[#0F294A] hover:underline">
                              View Details
                            </button>
                            <button onClick={() => setProductDrawer(p)} className="px-3 py-1 rounded bg-[#0F294A] text-white font-semibold">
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
                              <td className="p-3 text-slate-500 font-semibold">{idx + 1}</td>
                              <td className="p-3">
                                <div className="font-bold text-[#0F294A]">{p.name}</div>
                                <div className="text-[11px] font-mono text-slate-500">{p.sku}</div>
                              </td>
                              <td className="p-3">
                                <div>{p.category}</div>
                                <div className="text-[11px] text-slate-500">{p.brand}</div>
                              </td>
                              <td className="p-3">
                                <span className="font-bold text-slate-900">₹{p.b2bPrice}</span>{' '}
                                <span className="line-through text-slate-400">₹{p.mrp}</span>
                              </td>
                              <td className="p-3">
                                <div className="flex items-center gap-1.5">
                                  <span className={`px-2 py-0.5 rounded font-bold ${p.stockQty === 0 ? 'bg-red-50 text-red-700' : p.stockQty <= (p.lowStockThreshold || 5) ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                                    {p.stockQty}
                                  </span>
                                  <button
                                    onClick={async () => { await api.patch(`/store/products/${p._id}/stock`, { adjustment: 5 }); loadAll(); }}
                                    className="px-1.5 py-0.5 rounded border border-slate-300 text-[10px] font-bold hover:bg-slate-100"
                                  >
                                    +5
                                  </button>
                                </div>
                              </td>
                              <td className="p-3">{p.warrantyMonths}m</td>
                              <td className="p-3"><StatusBadge status={p.isActive ? 'verified' : 'rejected'} labelOverride={p.isActive ? 'Active' : 'Hidden'} /></td>
                              <td className="p-3 flex gap-1.5">
                                <button onClick={() => setDrawerItem({ type: 'product', data: p })} className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 font-semibold">
                                  View Details
                                </button>
                                <button onClick={() => setProductDrawer(p)} className="px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold">
                                  Edit
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h2 className="font-bold text-base text-slate-900">Franchise Procurement Orders</h2>
                {orders.map((o, idx) => (
                  <div key={o._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="text-xs font-bold text-slate-400 mr-2">#{idx + 1}</span>
                      <span className="font-bold">{o.orderCode}</span> • {o.franchiseId?.garageName} • ₹{o.totalAmount} • Ref: {o.paymentRef}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={o.status} />
                      {o.status === 'pending_verification' && (
                        <button onClick={() => handleAdvanceOrder(o._id, 'dispatched')} className="px-3 py-1.5 rounded bg-[#D97706] text-white text-xs font-semibold">
                          Verify &amp; Dispatch
                        </button>
                      )}
                      {o.status === 'dispatched' && (
                        <button onClick={() => handleAdvanceOrder(o._id, 'delivered')} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                          Mark Delivered
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* 8. AUDIT LOGS */}
      {path === '/admin/audit-logs' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900">Platform Audit Logs</h2>
            <ViewToggle pageKey="audit" />
          </div>
          <div className={getViewMode('audit') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
            {auditLogs.map((log, idx) => (
              <div key={log._id} className={`p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white text-xs flex ${getViewMode('audit') === 'grid' ? 'flex-col justify-between gap-2' : 'items-center justify-between'}`}>
                <div>
                  <span className="text-slate-400 font-bold mr-2">#{idx + 1}</span>
                  <span className="font-bold text-[#0F294A]">{log.action}</span> • {log.details}
                  <div className="text-slate-500 mt-0.5">By: {log.actorId?.name || 'System'} ({log.actorRole})</div>
                </div>
                <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CENTRALIZED ADD / EDIT STORE PRODUCT MODAL */}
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
              loadAll();
            }}
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-slate-900">{productDrawer._id ? 'Edit Tool / Machine' : 'Add Tool / Machine'}</h3>
                <p className="text-xs text-slate-500">Complete all product, pricing, stock, and image details</p>
              </div>
              <button type="button" onClick={() => setProductDrawer(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                <input placeholder="e.g. Heavy-Duty Pressure Washer" value={productDrawer.name} onChange={(e) => setProductDrawer({ ...productDrawer, name: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select value={productDrawer.category} onChange={(e) => setProductDrawer({ ...productDrawer, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                  <option value="Pressure Washers & Vacuums">Pressure Washers &amp; Vacuums</option>
                  <option value="Polishing & Detailing Machines">Polishing &amp; Detailing Machines</option>
                  <option value="Diagnostics & Air Tools">Diagnostics &amp; Air Tools</option>
                  <option value="Hand Toolkits & Lifts">Hand Toolkits &amp; Lifts</option>
                  <option value="Car Care Chemicals & PPF">Car Care Chemicals &amp; PPF</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SKU / Stock Code *</label>
                <input placeholder="FIC-EQ-101" value={productDrawer.sku} onChange={(e) => setProductDrawer({ ...productDrawer, sku: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Brand *</label>
                <input placeholder="e.g. Karcher, Bosch, 3M" value={productDrawer.brand} onChange={(e) => setProductDrawer({ ...productDrawer, brand: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit of Measure</label>
                <select value={productDrawer.unit || 'Unit / Machine'} onChange={(e) => setProductDrawer({ ...productDrawer, unit: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                  <option value="Unit / Machine">Unit / Machine</option>
                  <option value="Set / Kit">Set / Kit</option>
                  <option value="20L Can">20L Can</option>
                  <option value="5L Can">5L Can</option>
                  <option value="Roll">Roll</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description &amp; Specs *</label>
              <textarea rows={2} placeholder="Key usage, motor wattage/bar pressure, and what's included..." value={productDrawer.description} onChange={(e) => setProductDrawer({ ...productDrawer, description: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">B2B Price (₹) *</label>
                <input type="number" min={0} value={productDrawer.b2bPrice} onChange={(e) => setProductDrawer({ ...productDrawer, b2bPrice: Number(e.target.value) })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">MRP (₹) *</label>
                <input type="number" min={0} value={productDrawer.mrp} onChange={(e) => setProductDrawer({ ...productDrawer, mrp: Number(e.target.value) })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">GST Rate (%)</label>
                <select value={productDrawer.gstPercent ?? 18} onChange={(e) => setProductDrawer({ ...productDrawer, gstPercent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                  <option value={18}>18%</option>
                  <option value={28}>28%</option>
                  <option value={12}>12%</option>
                  <option value={5}>5%</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stock Qty *</label>
                <input type="number" min={0} value={productDrawer.stockQty} onChange={(e) => setProductDrawer({ ...productDrawer, stockQty: Number(e.target.value) })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Low-Stock Alert</label>
                <input type="number" min={1} value={productDrawer.lowStockThreshold ?? 5} onChange={(e) => setProductDrawer({ ...productDrawer, lowStockThreshold: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Min Order Qty</label>
                <input type="number" min={1} value={productDrawer.minOrderQty ?? 1} onChange={(e) => setProductDrawer({ ...productDrawer, minOrderQty: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Warranty (Months)</label>
                <input type="number" min={0} value={productDrawer.warrantyMonths} onChange={(e) => setProductDrawer({ ...productDrawer, warrantyMonths: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Image URL (or Upload)</label>
                <input
                  placeholder="https://..."
                  value={productDrawer.imageUrl || ''}
                  onChange={(e) => setProductDrawer({ ...productDrawer, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Upload Image File</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setProductDrawer({ ...productDrawer, imageUrl: reader.result });
                    reader.readAsDataURL(file);
                  }}
                  className="w-full text-xs text-slate-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={productDrawer.isActive} onChange={(e) => setProductDrawer({ ...productDrawer, isActive: e.target.checked })} />
                <span>Active in Franchise Store</span>
              </label>
              <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-sm font-semibold">
                {productDrawer._id ? 'Update Product & Stock' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LEDGER DISPATCH DRAWER */}
      {ledgerDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.patch(`/admin/ledger/${ledgerDrawer._id}/dispatch`, {
                bankUtr: dispatchUtr,
                overrideHold: ledgerDrawer.settlementStatus === 'holding_window',
                overrideReason: ledgerDrawer.settlementStatus === 'holding_window' ? 'Admin early dispatch' : '',
              });
              setLedgerDrawer(null);
              notify('Franchise payout dispatched and logged.');
              loadAll();
            }}
            className="bg-white w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <div className="text-xs font-bold text-[#D97706]">{ledgerDrawer.txnCode}</div>
                <h3 className="font-bold text-base text-slate-900">Transaction &amp; Dispatch Details</h3>
              </div>
              <button type="button" onClick={() => setLedgerDrawer(null)}><X size={18} /></button>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div><strong>Reference:</strong> {ledgerDrawer.referenceCode} ({ledgerDrawer.category.replace('_', ' ')})</div>
              <div><strong>Franchise:</strong> {ledgerDrawer.franchiseId?.garageName || 'N/A'}</div>
              <div><strong>Gross:</strong> ₹{ledgerDrawer.grossAmount} | <strong>Royalty:</strong> ₹{ledgerDrawer.royaltyAmount} | <strong>Net Payable:</strong> ₹{ledgerDrawer.netAmount}</div>
              <div><strong>Gateway / UTR:</strong> {ledgerDrawer.gatewayOrBankRef || 'Pending'}</div>
              {ledgerDrawer.eligibleDispatchAt && (
                <div><strong>Eligible Dispatch:</strong> {new Date(ledgerDrawer.eligibleDispatchAt).toLocaleString()}</div>
              )}
            </div>
            {ledgerDrawer.settlementStatus !== 'dispatched' && ledgerDrawer.direction === 'credit' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bank / UPI UTR Reference *</label>
                  <input
                    value={dispatchUtr}
                    onChange={(e) => setDispatchUtr(e.target.value)}
                    placeholder="e.g. HDFC-UTR-991022"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
                  {ledgerDrawer.settlementStatus === 'holding_window' ? 'Override Hold & Dispatch Early' : 'Confirm Dispatch & Log Bank UTR'}
                </button>
              </>
            )}
          </form>
        </div>
      )}

      {/* CENTRALIZED PRODUCT DETAILS MODAL */}
      {drawerItem?.type === 'product' && (() => {
        const p = drawerItem.data;
        const savings = Math.max(0, (p.mrp || 0) - (p.b2bPrice || 0));
        const discountPct = p.mrp ? Math.round((savings / p.mrp) * 100) : 0;
        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200">
              <div className="grid md:grid-cols-12">
                <div className="md:col-span-5 relative bg-slate-100 min-h-[240px]">
                  <img
                    src={p.imageUrl || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&q=75'}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0F294A] text-xs font-bold shadow">
                    {p.brand}
                  </span>
                  {discountPct > 0 && (
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#D97706] text-white text-xs font-bold shadow">
                      {discountPct}% B2B Savings
                    </span>
                  )}
                </div>

                <div className="md:col-span-7 p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97706]">{p.category}</span>
                        <h3 className="font-bold text-lg text-slate-900 leading-snug mt-0.5">{p.name}</h3>
                        <span className="text-xs font-mono text-slate-400">{p.sku}</span>
                      </div>
                      <button onClick={() => setDrawerItem(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                        <X size={18} />
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                      {p.description || 'No description provided.'}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">B2B Price</div>
                        <div className="text-base font-extrabold text-[#0F294A]">₹{p.b2bPrice}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Market MRP</div>
                        <div className="text-base font-bold text-slate-400 line-through">₹{p.mrp}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Available Stock</div>
                        <div className={`text-sm font-bold ${p.stockQty <= (p.lowStockThreshold || 5) ? 'text-amber-600' : 'text-emerald-700'}`}>
                          {p.stockQty} {p.unit || 'Units'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Warranty</div>
                        <div className="text-sm font-bold text-slate-800">{p.warrantyMonths} Months</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      onClick={() => setDrawerItem(null)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => {
                        setProductDrawer(p);
                        setDrawerItem(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold"
                    >
                      Edit Product
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* RIGHT-SIDE DETAILS DRAWER */}
      {drawerItem && drawerItem.type !== 'product' && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-base text-slate-900">
                {drawerItem.type === 'franchise'
                  ? 'Franchise KYC & MOU Inspection'
                  : drawerItem.type === 'customer'
                  ? 'Customer Profile Details'
                  : drawerItem.type === 'sup_qc'
                  ? 'Service Supervisor QC Report'
                  : drawerItem.type === 'sup_ins'
                  ? 'Insurance Supervisor Lead Report'
                  : drawerItem.type === 'service'
                  ? 'Service Catalog Details'
                  : drawerItem.type === 'product'
                  ? 'Procurement Product Details'
                  : 'Escalation Review'}
              </h3>
              <button onClick={() => setDrawerItem(null)} className="p-1 rounded hover:bg-slate-100">
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            {drawerItem.type === 'franchise' && (
              <div className="space-y-3 text-sm">
                <div><strong>Garage:</strong> {drawerItem.data.garageName}</div>
                <div><strong>Owner:</strong> {drawerItem.data.ownerId?.name} ({drawerItem.data.ownerId?.phone})</div>
                <div><strong>Location:</strong> {drawerItem.data.address}, {drawerItem.data.city} — {drawerItem.data.pincode}</div>
                <div><strong>GSTIN:</strong> {drawerItem.data.gstin || 'N/A'} | <strong>Bays:</strong> {drawerItem.data.bayCount}</div>
                <div><strong>MOU Signed:</strong> {drawerItem.data.mouSigned ? 'Yes' : 'No'}</div>
                {drawerItem.data.kycStatus === 'pending' && (
                  <div className="flex gap-2 pt-3">
                    <button onClick={() => handleFranchiseKyc(drawerItem.data, 'verified')} className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                      Approve & Map Pincode
                    </button>
                    <button onClick={() => handleFranchiseKyc(drawerItem.data, 'rejected')} className="flex-1 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold">
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )}

            {drawerItem.type === 'escalation' && (
              <div className="space-y-3 text-sm">
                <div><strong>Report ID:</strong> {drawerItem.data.reportCode}</div>
                <div><strong>Target:</strong> {drawerItem.data.targetLabel}</div>
                <div><strong>Issue:</strong> {drawerItem.data.issueCategory}</div>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">{drawerItem.data.description}</p>
                {drawerItem.data.status === 'open' && (
                  <button
                    onClick={() => handleResolveEscalation(drawerItem.data._id)}
                    className="w-full py-2.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                  >
                    Mark Escalation Resolved
                  </button>
                )}
              </div>
            )}

            {drawerItem.type === 'customer' && (
              <div className="space-y-2.5 text-sm">
                <div><strong>Name:</strong> {drawerItem.data.name}</div>
                <div><strong>Phone:</strong> {drawerItem.data.phone}</div>
                <div><strong>Email:</strong> {drawerItem.data.email}</div>
                <div><strong>Referral Code:</strong> {drawerItem.data.referralCode || '—'}</div>
                <div><strong>Status:</strong> {drawerItem.data.isActive ? 'Active' : 'Inactive'}</div>
                <div><strong>Joined:</strong> {new Date(drawerItem.data.createdAt).toLocaleString()}</div>
              </div>
            )}

            {drawerItem.type === 'sup_qc' && (
              <div className="space-y-2.5 text-sm">
                <div><strong>Booking Code:</strong> {drawerItem.data.bookingCode}</div>
                <div><strong>Garage:</strong> {drawerItem.data.franchiseId?.garageName || 'N/A'}</div>
                <div><strong>Technician:</strong> {drawerItem.data.assignedTechId?.name || 'N/A'}</div>
                <div><strong>Status:</strong> {drawerItem.data.status}</div>
                <div><strong>Supervisor Remarks:</strong> {drawerItem.data.serviceSupRemarks || 'QC Approved'}</div>
              </div>
            )}

            {drawerItem.type === 'sup_ins' && (
              <div className="space-y-2.5 text-sm">
                <div><strong>Lead Code:</strong> {drawerItem.data.leadCode}</div>
                <div><strong>Customer:</strong> {drawerItem.data.customerName} ({drawerItem.data.customerPhone})</div>
                <div><strong>Vehicle Reg:</strong> {drawerItem.data.vehicleRegNo}</div>
                <div><strong>Partner:</strong> {drawerItem.data.policyDetails?.insurerPartner || 'Pending'}</div>
                <div><strong>Policy No:</strong> {drawerItem.data.policyDetails?.policyNumber || 'Pending'}</div>
                <div><strong>Status:</strong> {drawerItem.data.status}</div>
              </div>
            )}

            {drawerItem.type === 'product' && (
              <div className="space-y-3 text-sm">
                <img
                  src={drawerItem.data.imageUrl || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&q=75'}
                  alt={drawerItem.data.name}
                  className="w-full h-44 object-cover rounded-xl border border-slate-200"
                />
                <div><strong>Product:</strong> {drawerItem.data.name}</div>
                <div><strong>SKU:</strong> {drawerItem.data.sku} | <strong>Brand:</strong> {drawerItem.data.brand}</div>
                <div><strong>Category:</strong> {drawerItem.data.category}</div>
                <div><strong>Description:</strong> {drawerItem.data.description || 'N/A'}</div>
                <div><strong>B2B Price:</strong> ₹{drawerItem.data.b2bPrice} | <strong>MRP:</strong> ₹{drawerItem.data.mrp}</div>
                <div><strong>Available Stock:</strong> {drawerItem.data.stockQty} | <strong>Warranty:</strong> {drawerItem.data.warrantyMonths} months</div>
              </div>
            )}

            {drawerItem.type === 'service' && (
              <div className="space-y-3 text-sm">
                <div><strong>Service Name:</strong> {drawerItem.data.serviceName}</div>
                <div><strong>Category:</strong> {drawerItem.data.categoryName}</div>
                <div><strong>Description:</strong> {drawerItem.data.description || 'N/A'}</div>
                <div><strong>Base Price:</strong> ₹{drawerItem.data.basePrice} | <strong>Doorstep:</strong> +₹{drawerItem.data.doorstepCharge}</div>
                <div><strong>Duration:</strong> {drawerItem.data.estimatedDurationMins || 90} mins</div>
                <div>
                  <strong>Available FIC Franchises ({drawerItem.data.availFranchises?.length || 0}):</strong>
                  <div className="mt-1.5 space-y-1.5">
                    {(drawerItem.data.availFranchises || []).map((f) => (
                      <div key={f._id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <span className="font-bold text-[#0F294A]">{f.garageName}</span> ({f.franchiseCode}) — {f.city}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD SERVICE MODAL */}
      {showAddService && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleAddService} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <h3 className="font-bold text-base">Add Service to Catalog</h3>
              <button type="button" onClick={() => setShowAddService(false)}><X size={18} /></button>
            </div>
            <input placeholder="Service Name" value={newService.serviceName} onChange={(e) => setNewService({ ...newService, serviceName: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            <input placeholder="Category" value={newService.categoryName} onChange={(e) => setNewService({ ...newService, categoryName: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" placeholder="Base Price" value={newService.basePrice} onChange={(e) => setNewService({ ...newService, basePrice: Number(e.target.value) })} required className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <input type="number" placeholder="Doorstep Charge" value={newService.doorstepCharge} onChange={(e) => setNewService({ ...newService, doorstepCharge: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0F294A] text-white text-sm font-semibold">Save Service</button>
          </form>
        </div>
      )}

      {/* ADD STAFF MODAL */}
      {showAddStaff && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleAddStaff} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-base text-slate-900">Create Staff / Technician</h3>
                <p className="text-[11px] text-slate-500">All fields are validated with length and pattern rules</p>
              </div>
              <button type="button" onClick={() => setShowAddStaff(false)} className="p-1 rounded hover:bg-slate-100"><X size={18} /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name * (3–50 letters)</label>
                <input
                  placeholder="e.g. Karthik Nair"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                  minLength={3}
                  maxLength={50}
                  pattern="^[A-Za-z\s]{3,50}$"
                  title="3 to 50 alphabetic characters and spaces only"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">10-Digit Mobile *</label>
                <input
                  placeholder="e.g. 9876543210"
                  value={newStaff.phone}
                  onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  maxLength={10}
                  pattern="^[6-9][0-9]{9}$"
                  title="Valid 10-digit Indian mobile number starting with 6-9"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="staff@ficcccp.in"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  maxLength={80}
                  pattern="^[^\s@]+@[^\s@]+\.[^\s@]+$"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password * (8–32 chars)</label>
                <input
                  type="password"
                  placeholder="Min 8 chars, 1 letter & 1 number"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  minLength={8}
                  maxLength={32}
                  pattern="^(?=.*[A-Za-z])(?=.*\d).{8,32}$"
                  title="8-32 characters with at least 1 letter and 1 number"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                  <option value="service_sup">Service Supervisor</option>
                  <option value="insurance_sup">Insurance Supervisor</option>
                  <option value="technician">Technician</option>
                </select>
              </div>
              {newStaff.role === 'technician' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payout UPI ID</label>
                  <input
                    placeholder="tech@okicici"
                    value={newStaff.payoutUpiId}
                    onChange={(e) => setNewStaff({ ...newStaff, payoutUpiId: e.target.value })}
                    maxLength={60}
                    pattern="^[\w.\-]{2,50}@[a-zA-Z]{2,20}$"
                    title="Valid UPI ID (e.g. name@okicici)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Zone</label>
                  <input
                    placeholder="e.g. Bengaluru South"
                    value={newStaff.assignedZone}
                    onChange={(e) => setNewStaff({ ...newStaff, assignedZone: e.target.value })}
                    maxLength={40}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              )}
            </div>

            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-sm font-semibold">
              Create Account
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
