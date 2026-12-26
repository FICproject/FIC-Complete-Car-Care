import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LiveChatInboxPanel } from '../../packages/shared-ui/src/components/LiveChatInboxPanel.jsx';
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
  Loader2,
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
  Mail,
  Phone,
  Wrench,
  Camera,
  Eye,
  EyeOff,
  Ban,
  UserX,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Send,
  Calendar,
  ShieldAlert,
} from 'lucide-react';
import { api, DashboardLayout, StatusBadge, UserProfilePanel, portalRealtime } from '@cccp/shared-ui';
import { MembershipAdminPanel } from './src/pages/MembershipAdminPanel.jsx';

const NAV_BASE = [
  { section: 'Overview', label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { section: 'Overview', label: 'New Garages', path: '/admin/onboarding', icon: UserCheck },
  { section: 'Garages & Services', label: 'Garages & Areas', path: '/admin/franchises', icon: MapPin },
  { section: 'Garages & Services', label: 'Service Prices', path: '/admin/catalog', icon: SlidersHorizontal },
  { section: 'Garages & Services', label: 'Membership Plans', path: '/admin/memberships', icon: CreditCard },
  { section: 'Money & Payouts', label: 'Payments', path: '/admin/ledger', icon: Landmark },
  { section: 'Money & Payouts', label: 'Garage Payouts', path: '/admin/settlements', icon: IndianRupee },
  { section: 'Money & Payouts', label: 'Staff Rewards', path: '/admin/referrals', icon: Wallet },
  { section: 'People & Store', label: 'Staff & Techs', path: '/admin/staff', icon: Users },
  { section: 'People & Store', label: 'Customers', path: '/admin/customers', icon: UserCircle },
  { section: 'People & Store', label: 'Supervisor Work', path: '/admin/supervisor-work', icon: ClipboardCheck },
  { section: 'People & Store', label: 'Parts Store', path: '/admin/store', icon: ShoppingBag },
  { section: 'People & Store', label: 'Activity History', path: '/admin/audit-logs', icon: FileText },
  { section: 'People & Store', label: 'Live Chat', path: '/admin/live-chat', icon: MessageSquare },
];

const PAGE_SUBTITLES = {
  '/admin': 'Platform overview, new garage approvals, payouts, and urgent issues.',
  '/admin/dashboard': 'Platform overview, new garage approvals, payouts, and urgent issues.',
  '/admin/onboarding': 'Check new garage documents, assign codes, and approve portal access.',
  '/admin/franchises': 'Manage approved partner garages, service areas, and PIN codes.',
  '/admin/catalog': 'Set standard car service packages, prices, and doorstep fees.',
  '/admin/ledger': 'Track customer payments, hold periods, and bank transfers to garages.',
  '/admin/settlements': 'Review completed bookings and send payouts to partner garages.',
  '/admin/referrals': 'Set technician referral rewards and pay out earned bonuses.',
  '/admin/staff': 'Manage supervisors, garage owners, and technician accounts.',
  '/admin/customers': 'List of registered car owners, cities, and referral codes.',
  '/admin/supervisor-work': 'Review daily supervisor reports, completed service jobs, escalations, and issued insurance policies.',
  '/admin/store': 'Manage workshop spare parts, stock levels, and garage supply orders.',
  '/admin/audit-logs': 'Full history of approvals, settings updates, and payout actions.',
  '/admin/live-chat': 'Real-time customer support chat synced with the Customer App.',
  '/admin/profile': 'View and edit your personal account details or update your password.',
};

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
  const [settlementTab, setSettlementTab] = useState('ready');
  const [expandedGarage, setExpandedGarage] = useState(null);
  const [autoPayoutEnabled, setAutoPayoutEnabled] = useState(() => localStorage.getItem('fic_cccp_auto_payout') === 'true');
  const [holdDaysSetting, setHoldDaysSetting] = useState(() => Number(localStorage.getItem('fic_cccp_hold_days')) === 2 ? 2 : 3);
  const [commissionRate, setCommissionRate] = useState(() => {
    const saved = Number(localStorage.getItem('fic_cccp_commission_rate'));
    return Number.isFinite(saved) && saved >= 0 && saved <= 100 ? saved : 15;
  });
  const [commissionInput, setCommissionInput] = useState(() => {
    const saved = Number(localStorage.getItem('fic_cccp_commission_rate'));
    return Number.isFinite(saved) && saved >= 0 && saved <= 100 ? saved : 15;
  });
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
      <div className="inline-flex items-center rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setPageViewMode(pageKey, 'grid')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
            mode === 'grid'
              ? 'bg-[#5B52F0] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
          Grid
        </button>
        <button
          type="button"
          onClick={() => setPageViewMode(pageKey, 'list')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
            mode === 'list'
              ? 'bg-[#5B52F0] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
  const [serviceDailyReports, setServiceDailyReports] = useState([]);
  const [insuranceDailyReports, setInsuranceDailyReports] = useState([]);
  const [supReportTab, setSupReportTab] = useState('service');
  const [supReportSearch, setSupReportSearch] = useState('');
  const [supReportFilter, setSupReportFilter] = useState('all');
  const [expandedReportId, setExpandedReportId] = useState(null);
  const [adminReviewDrafts, setAdminReviewDrafts] = useState({});
  const [reviewingReportId, setReviewingReportId] = useState(null);
  const [kycProcessing, setKycProcessing] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [refConfig, setRefConfig] = useState({ isEnabled: true, rewardMode: 'fixed', fixedAmount: 300 });

  const [drawerItem, setDrawerItem] = useState(null);
  const [franchiseDocsLoading, setFranchiseDocsLoading] = useState(false);
  const [onboardingFilter, setOnboardingFilter] = useState('all');
  const [docPreview, setDocPreview] = useState(null);
  const [franchiseModalTab, setFranchiseModalTab] = useState('overview');
  const [rejectionNote, setRejectionNote] = useState('');
  const [showAddService, setShowAddService] = useState(false);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxSort, setInboxSort] = useState('newest');
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastSentEmail, setLastSentEmail] = useState(null);

  useEffect(() => {
    const onPaymentSync = (e) => {
      if (e.key === 'cccp_payment_sync_ts') loadAll?.();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && (path === '/admin/ledger' || path === '/admin/payouts')) {
        loadAll?.();
      }
    };
    window.addEventListener('storage', onPaymentSync);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = (path === '/admin/ledger' || path === '/admin/payouts')
      ? setInterval(() => loadAll?.(), 8000)
      : null;
    return () => {
      window.removeEventListener('storage', onPaymentSync);
      document.removeEventListener('visibilitychange', onVisibility);
      if (timer) clearInterval(timer);
    };
  }, [path]);

  const [newService, setNewService] = useState({
    categoryName: 'Foam & Interior Detailing',
    serviceName: '',
    description: '',
    basePrice: 999,
    doorstepCharge: 199,
    allowedModes: ['shop_visit', 'doorstep'],
  });
  const buildDefaultStaff = (role = 'service_sup') => ({
    role,
    employeeCode: `FIC-${role === 'technician' ? 'TECH' : role === 'insurance_sup' ? 'INS' : 'SUP'}-${Math.floor(200 + Math.random() * 799)}`,
    designation:
      role === 'technician'
        ? 'Senior Car Technician'
        : role === 'insurance_sup'
        ? 'Motor Insurance Advisor'
        : 'Zone Service Supervisor',
    name: '',
    phone: '',
    email: '',
    dob: '',
    gender: 'Male',
    address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    employmentType: 'Full-Time',
    workShift: 'General (9 AM - 6 PM)',
    joiningDate: new Date().toISOString().split('T')[0],
    experienceYears: '2',
    idProofType: 'Aadhaar',
    idProofNumber: '',
    franchiseId: '',
    skills: [],
    drivingLicenseNo: '',
    payoutUpiId: '',
    assignedZone: 'Bengaluru South',
    assignedPincodes: [],
    irdaiLicenseNo: '',
    reportingManager: 'Rajeshwari Iyer',
    emergencyContactName: '',
    emergencyContactRelation: 'Family',
    emergencyContactPhone: '',
    password: '',
    confirmPassword: '',
    isActive: true,
  });

  const [newStaff, setNewStaff] = useState(() => buildDefaultStaff('service_sup'));
  const [staffFormError, setStaffFormError] = useState('');
  const [staffSubmitting, setStaffSubmitting] = useState(false);
  const [showStaffPwd, setShowStaffPwd] = useState(false);
  const [staffRoleFilter, setStaffRoleFilter] = useState('all');
  const [techSubFilter, setTechSubFilter] = useState('all');
  const [staffSearch, setStaffSearch] = useState('');
  const [governanceModal, setGovernanceModal] = useState(null);
  const [governanceReason, setGovernanceReason] = useState('');
  const [governanceBusy, setGovernanceBusy] = useState(false);
  const [governanceError, setGovernanceError] = useState('');
  const [newPincode, setNewPincode] = useState({ state: 'Karnataka', district: 'Bengaluru Urban', city: 'Bengaluru', pincode: '' });
  const [franchisesTab, setFranchisesTab] = useState('garages');
  const [franchiseStatusFilter, setFranchiseStatusFilter] = useState('all');
  const [franchiseSearch, setFranchiseSearch] = useState('');

  const selectedFranchiseId = drawerItem?.type === 'franchise' ? drawerItem.data?._id : null;
  const selectedFranchiseHasDocs = Boolean(drawerItem?.type === 'franchise' && drawerItem.data?.kycDocs);

  useEffect(() => {
    if (!selectedFranchiseId || selectedFranchiseHasDocs) {
      setFranchiseDocsLoading(false);
      return;
    }
    let cancelled = false;
    setFranchiseDocsLoading(true);
    api
      .get(`/admin/franchises/${selectedFranchiseId}/docs`)
      .then((res) => {
        if (cancelled || !res?.data) return;
        setDrawerItem((prev) =>
          prev && prev.type === 'franchise' && prev.data?._id === selectedFranchiseId
            ? { ...prev, data: { ...prev.data, ...res.data, kycDocs: res.data.kycDocs || {} } }
            : prev
        );
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.message || 'Unable to load franchise documents.');
      })
      .finally(() => {
        if (!cancelled) setFranchiseDocsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFranchiseId, selectedFranchiseHasDocs]);

  const loadAll = async () => {
    setErrorMsg('');
    const results = await Promise.allSettled([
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
      api.get('/service-sup/daily-reports'),
      api.get('/insurance/daily-reports'),
    ]);
    const [s, e, f, pin, cat, st, ldg, o, prod, p, rc, stf, cust, sw, logs, sdr, idr] = results;
    if (s.status === 'fulfilled') setStats(s.value.data);
    if (e.status === 'fulfilled') setEscalations(e.value.data || []);
    if (f.status === 'fulfilled') setFranchises(f.value.data || []);
    if (pin.status === 'fulfilled') setPincodes(pin.value.data || []);
    if (cat.status === 'fulfilled') setCatalog(cat.value.data || []);
    if (st.status === 'fulfilled') setSettlements(st.value.data || []);
    if (ldg.status === 'fulfilled' && ldg.value.data) setLedgerData(ldg.value.data);
    if (o.status === 'fulfilled') setOrders(o.value.data || []);
    if (prod.status === 'fulfilled') setProducts(prod.value.data || []);
    if (p.status === 'fulfilled') setPayouts(p.value.data || []);
    if (rc.status === 'fulfilled' && rc.value.data) setRefConfig(rc.value.data);
    if (stf.status === 'fulfilled') setStaff(stf.value.data || []);
    if (cust.status === 'fulfilled') setCustomers(cust.value.data || []);
    if (sw.status === 'fulfilled' && sw.value.data) setSupWork(sw.value.data);
    if (logs.status === 'fulfilled') setAuditLogs(logs.value.data || []);
    if (sdr.status === 'fulfilled') setServiceDailyReports(Array.isArray(sdr.value.data) ? sdr.value.data : []);
    if (idr.status === 'fulfilled') setInsuranceDailyReports(Array.isArray(idr.value.data) ? idr.value.data : []);

    const errors = [...new Set(
      results
        .filter((r) => r.status === 'rejected')
        .map((r) => r.reason?.message || 'Failed to load some dashboard data.')
    )];
    if (errors.length > 0) {
      setErrorMsg(errors.join(' · '));
    }
  };

  useEffect(() => {
    loadAll();
    let refreshTimer = null;
    const scheduleRefresh = () => {
      if (refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        loadAll();
      }, 500);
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
      'insurance:updated',
      'membership:updated',
      'membership_plan:updated',
      'payout:updated',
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

  const resolveUserStatus = (u) => {
    if (!u) return 'active';
    if (u.accountStatus === 'dismissed') return 'dismissed';
    if (u.accountStatus === 'suspended' || u.isActive === false) return 'suspended';
    return 'active';
  };

  const openGovernanceModal = ({ entityType, id, name, subtitle, action }) => {
    setGovernanceError('');
    setGovernanceReason('');
    setGovernanceModal({ entityType, id, name, subtitle, action });
  };

  const handleConfirmGovernance = async (e) => {
    e.preventDefault();
    if (!governanceModal || governanceBusy) return;
    if ((governanceModal.action === 'suspend' || governanceModal.action === 'dismiss') && !governanceReason.trim()) {
      setGovernanceError(`Please enter a brief reason before ${governanceModal.action === 'dismiss' ? 'dismissing' : 'suspending'} this account.`);
      return;
    }
    setGovernanceBusy(true);
    setGovernanceError('');
    try {
      const endpoint =
        governanceModal.entityType === 'franchise'
          ? `/admin/franchises/${governanceModal.id}/status`
          : `/admin/users/${governanceModal.id}/status`;
      const res = await api.patch(endpoint, {
        action: governanceModal.action,
        reason: governanceReason.trim(),
      });
      setGovernanceModal(null);
      setGovernanceReason('');
      setDrawerItem(null);
      notify(res?.message || `${governanceModal.name} updated.`);
      loadAll();
    } catch (err) {
      setGovernanceError(err?.message || 'Unable to update account status right now.');
    } finally {
      setGovernanceBusy(false);
    }
  };

  const handleResolveEscalation = async (id, directive) => {
    await api.patch(`/reports/${id}`, { status: 'resolved', adminDirective: directive || 'Reviewed and resolved by Main Admin.' });
    setDrawerItem(null);
    notify('Escalation resolved.');
    loadAll();
  };

  const handleReviewDailyReport = async (kind, report) => {
    const id = report._id;
    const existingText = kind === 'service' ? (report.adminRemarks || '') : (report.adminReviewNotes || '');
    const draft = adminReviewDrafts[id] !== undefined ? adminReviewDrafts[id] : existingText;
    const trimmed = String(draft || '').trim().slice(0, 1000);
    setReviewingReportId(id);
    setErrorMsg('');
    try {
      const endpoint = kind === 'service'
        ? `/service-sup/daily-reports/${id}/review`
        : `/insurance/daily-reports/${id}/review`;
      const payload = kind === 'service'
        ? { adminRemarks: trimmed }
        : { adminReviewNotes: trimmed };
      const res = await api.patch(endpoint, payload);
      const updated = res?.data;
      if (kind === 'service') {
        setServiceDailyReports((prev) =>
          prev.map((r) => (r._id === id ? (updated || { ...r, status: 'reviewed_by_admin', adminRemarks: trimmed }) : r))
        );
      } else {
        setInsuranceDailyReports((prev) =>
          prev.map((r) => (r._id === id ? (updated || { ...r, status: 'Reviewed', adminReviewNotes: trimmed }) : r))
        );
      }
      setAdminReviewDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      notify(`Daily report ${report.reportCode || ''} marked as reviewed.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save review remarks.');
    } finally {
      setReviewingReportId(null);
    }
  };

  const handleFranchiseKyc = async (f, kycStatus, customReason) => {
    if (kycProcessing) return;
    setKycProcessing(`${f._id}:${kycStatus}`);
    try {
      const res = await api.patch(`/admin/franchises/${f._id}/kyc`, {
        kycStatus,
        rejectionReason: kycStatus === 'rejected' ? (customReason ?? rejectionNote ?? '').trim() : '',
        approvedPincodes: kycStatus === 'verified' ? [f.pincode] : [],
        royaltyRule: { type: 'percentage', value: 15 },
      });
      // Immediately reflect updated status in local state
      const updated = res?.data;
      setFranchises((prev) =>
        prev.map((item) =>
          item._id === f._id
            ? {
                ...item,
                ...(updated && typeof updated === 'object' ? updated : {}),
                kycStatus,
                rejectionReason: kycStatus === 'rejected' ? (customReason ?? rejectionNote ?? '').trim() : '',
              }
            : item
        )
      );
      setDrawerItem(null);
      setRejectionNote('');
      if (res?.data?.emailNotification?.sent) {
        setLastSentEmail(res.data.emailNotification);
      }
      notify(
        res?.message ||
          (kycStatus === 'verified'
            ? `${f.garageName} approved & email notification sent to ${f.ownerId?.email || 'owner'}.`
            : `${f.garageName} marked as ${kycStatus}.`)
      );
      // Refresh in background without blocking UI
      loadAll();
    } catch (err) {
      notify(err?.message || `Failed to update ${f.garageName}.`);
    } finally {
      setKycProcessing(null);
    }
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

  const handleRoleSwitch = (nextRole) => {
    const defaultDesignation =
      nextRole === 'technician'
        ? 'Senior Car Technician'
        : nextRole === 'insurance_sup'
        ? 'Motor Insurance Advisor'
        : 'Zone Service Supervisor';
    const prefix = nextRole === 'technician' ? 'TECH' : nextRole === 'insurance_sup' ? 'INS' : 'SUP';
    const verifiedGarages = franchises.filter((f) => f.kycStatus === 'verified');
    setNewStaff((prev) => ({
      ...prev,
      role: nextRole,
      designation: defaultDesignation,
      employeeCode: `FIC-${prefix}-${Math.floor(200 + Math.random() * 799)}`,
      franchiseId: nextRole === 'technician' ? prev.franchiseId || verifiedGarages[0]?._id || '' : '',
    }));
    setStaffFormError('');
  };

  const toggleStaffSkill = (skill) => {
    setNewStaff((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill) ? prev.skills.filter((s) => s !== skill) : [...prev.skills, skill],
    }));
  };

  const toggleStaffPincode = (code) => {
    setNewStaff((prev) => ({
      ...prev,
      assignedPincodes: prev.assignedPincodes.includes(code)
        ? prev.assignedPincodes.filter((p) => p !== code)
        : [...prev.assignedPincodes, code],
    }));
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    setStaffFormError('');

    const cleanPhone = newStaff.phone.replace(/\D/g, '').slice(-10);
    const cleanEmail = newStaff.email.trim().toLowerCase();

    if (!/^[A-Za-z\s.]{3,50}$/.test(newStaff.name.trim())) {
      setStaffFormError('Full name must be 3–50 alphabetic characters.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setStaffFormError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (staff.some((s) => s.phone === cleanPhone)) {
      setStaffFormError('A staff member with this mobile number already exists.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStaffFormError('Enter a valid official email address.');
      return;
    }
    if (staff.some((s) => s.email?.toLowerCase() === cleanEmail)) {
      setStaffFormError('A staff member with this email address already exists.');
      return;
    }
    if (newStaff.pincode && !/^\d{6}$/.test(newStaff.pincode.trim())) {
      setStaffFormError('Enter a valid 6-digit PIN code.');
      return;
    }
    if (newStaff.idProofType === 'Aadhaar' && newStaff.idProofNumber && !/^\d{12}$/.test(newStaff.idProofNumber.replace(/\D/g, ''))) {
      setStaffFormError('Aadhaar number must be exactly 12 digits.');
      return;
    }
    if (newStaff.idProofType === 'PAN' && newStaff.idProofNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(newStaff.idProofNumber.trim().toUpperCase())) {
      setStaffFormError('PAN number must follow standard format (e.g. ABCDE1234F).');
      return;
    }
    if (newStaff.role === 'technician' && franchises.some((f) => f.kycStatus === 'verified') && !newStaff.franchiseId) {
      setStaffFormError('Select an assigned Franchise / Workshop for this technician.');
      return;
    }
    if (newStaff.role === 'technician' && newStaff.skills.length === 0) {
      setStaffFormError('Select at least one service specialization for this technician.');
      return;
    }
    if (newStaff.emergencyContactPhone && !/^[6-9]\d{9}$/.test(newStaff.emergencyContactPhone.replace(/\D/g, ''))) {
      setStaffFormError('Emergency contact phone must be a valid 10-digit mobile number.');
      return;
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,32}$/.test(newStaff.password)) {
      setStaffFormError('Password must be 8–32 characters with at least 1 letter and 1 number.');
      return;
    }
    if (newStaff.password !== newStaff.confirmPassword) {
      setStaffFormError('Password and Confirm Password do not match.');
      return;
    }

    setStaffSubmitting(true);
    try {
      const payload = {
        name: newStaff.name.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        password: newStaff.password,
        role: newStaff.role,
        employeeCode: newStaff.employeeCode.trim(),
        designation: newStaff.designation.trim(),
        dob: newStaff.dob,
        gender: newStaff.gender,
        address: newStaff.address.trim(),
        city: newStaff.city.trim(),
        state: newStaff.state.trim(),
        pincode: newStaff.pincode.trim(),
        employmentType: newStaff.employmentType,
        workShift: newStaff.workShift,
        joiningDate: newStaff.joiningDate,
        experienceYears: Number(newStaff.experienceYears || 0),
        idProofType: newStaff.idProofType,
        idProofNumber: newStaff.idProofNumber.trim().toUpperCase(),
        franchiseId: newStaff.role === 'technician' ? newStaff.franchiseId : null,
        skills: newStaff.role === 'technician' ? newStaff.skills : [],
        drivingLicenseNo: newStaff.role === 'technician' ? newStaff.drivingLicenseNo.trim().toUpperCase() : '',
        payoutUpiId: newStaff.role === 'technician' ? newStaff.payoutUpiId.trim() : '',
        assignedZone: newStaff.role !== 'technician' ? newStaff.assignedZone.trim() : '',
        assignedPincodes: newStaff.role === 'service_sup' ? newStaff.assignedPincodes : [],
        irdaiLicenseNo: newStaff.role === 'insurance_sup' ? newStaff.irdaiLicenseNo.trim().toUpperCase() : '',
        reportingManager: newStaff.role !== 'technician' ? newStaff.reportingManager.trim() : '',
        emergencyContact: {
          name: newStaff.emergencyContactName.trim(),
          relation: newStaff.emergencyContactRelation.trim(),
          phone: newStaff.emergencyContactPhone.replace(/\D/g, '').slice(-10),
        },
        isActive: newStaff.isActive,
      };
      await api.post('/admin/staff', payload);
      setShowAddStaff(false);
      setNewStaff(buildDefaultStaff('service_sup'));
      setShowStaffPwd(false);
      notify(`${payload.name} registered successfully as ${payload.role.replace('_', ' ')}.`);
      loadAll();
    } catch (err) {
      setStaffFormError(err?.message || 'Unable to create staff account right now.');
    } finally {
      setStaffSubmitting(false);
    }
  };

  const handleAddPincode = async (e) => {
    e.preventDefault();
    await api.post('/admin/pincodes', newPincode);
    setNewPincode({ state: 'Karnataka', district: 'Bengaluru Urban', city: 'Bengaluru', pincode: '' });
    notify('Pincode added.');
    loadAll();
  };

  const pendingKycCount = franchises.filter((f) => f.kycStatus === 'pending').length;
  const openEscCount = escalations.filter((e) => e.status === 'open').length;
  const readySettleCount = settlements.filter((s) => s.settlementStatus === 'ready_for_payout').length;
  const pendingRefCount = payouts.filter((p) => p.payoutStatus === 'approved_pending_payout').length;
  const pendingOrderCount = orders.filter((o) => o.status === 'pending' || o.paymentStatus === 'pending_verification').length;

  const navItems = NAV_BASE.map((item) => {
    if (item.path === '/admin/dashboard') return { ...item, badge: openEscCount, badgeTone: 'danger' };
    if (item.path === '/admin/onboarding') return { ...item, badge: pendingKycCount, badgeTone: 'warning' };
    if (item.path === '/admin/settlements') return { ...item, badge: readySettleCount };
    if (item.path === '/admin/referrals') return { ...item, badge: pendingRefCount };
    if (item.path === '/admin/store') return { ...item, badge: pendingOrderCount };
    return item;
  });

  const pageTitle = path === '/admin/profile' ? 'My Profile' : NAV_BASE.find((n) => n.path === path)?.label || 'Dashboard';
  const pageSubtitle = PAGE_SUBTITLES[path] || PAGE_SUBTITLES['/admin/dashboard'];

  return (
    <DashboardLayout
      navItems={navItems}
      title={pageTitle}
      subtitle={pageSubtitle}
      actionButton={
        path === '/admin/staff' ? (
          <button
            type="button"
            onClick={() => {
              setStaffFormError('');
              setNewStaff(buildDefaultStaff('service_sup'));
              setShowAddStaff(true);
            }}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#5B52F0] to-[#6E3FF3] hover:from-[#4F46E5] hover:to-[#5B21B6] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus size={14} strokeWidth={2} />
            <span>Create Staff</span>
          </button>
        ) : null
      }
    >
      {errorMsg && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {msg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {msg}
        </div>
      )}

      {lastSentEmail && path === '/admin/onboarding' && (
        <div className="mb-4 p-4 rounded-xl bg-white border border-emerald-200 shadow-xs space-y-2 text-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-800 font-bold">
              <Mail size={15} strokeWidth={1.75} className="shrink-0" />
              <span>Email Notification Dispatched to {lastSentEmail.to}</span>
            </div>
            <button
              type="button"
              onClick={() => setLastSentEmail(null)}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Close email preview"
            >
              <X size={15} strokeWidth={1.75} />
            </button>
          </div>
          <div className="text-slate-700">
            <strong>Subject:</strong> {lastSentEmail.subject}
          </div>
          {lastSentEmail.preview && (
            <pre className="whitespace-pre-wrap font-sans text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
              {lastSentEmail.preview}
            </pre>
          )}
          {lastSentEmail.to && (
            <div>
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(lastSentEmail.to || '')}&su=${encodeURIComponent(lastSentEmail.subject || '')}&body=${encodeURIComponent(lastSentEmail.preview || '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              >
                <Mail className="w-4 h-4" />
                Send Mail
              </a>
            </div>
          )}
        </div>
      )}

      {path === '/admin/memberships' && <MembershipAdminPanel role="admin" />}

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
        <div className="space-y-6">
          {/* Workflow-Colored 4-Column Executive Metric Cards */}
          <section
            aria-label="Platform Overview Metrics"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <button
              type="button"
              onClick={() => navigate('/admin/franchises')}
              className="rounded-xl p-4 sm:p-5 min-h-[124px] flex flex-col justify-between text-left bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 hover:border-blue-400 dark:hover:border-blue-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-blue-300">
                    Active Garages
                  </span>
                  <span className="font-sans text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                    {stats?.activeFranchises ?? franchises.filter((f) => f.kycStatus === 'verified').length}
                  </span>
                </div>
                <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Building2 size={18} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 w-full mt-3 pt-2 border-t border-black/5">
                <span className="text-xs font-medium text-slate-500 dark:text-blue-200/80 truncate">
                  {pincodes.length} service areas · {pendingKycs.length} pending approval
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors shrink-0" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/supervisor-work')}
              className="rounded-xl p-4 sm:p-5 min-h-[124px] flex flex-col justify-between text-left bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 hover:border-teal-400 dark:hover:border-teal-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-teal-300">
                    Completed Services
                  </span>
                  <span className="font-sans text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                    {stats?.completedServices ?? 0}
                  </span>
                </div>
                <span className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 size={18} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 w-full mt-3 pt-2 border-t border-black/5">
                <span className="text-xs font-medium text-slate-500 dark:text-teal-200/80 truncate">
                  Photo-checked jobs across garages
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-teal-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors shrink-0" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/supervisor-work')}
              className="rounded-xl p-4 sm:p-5 min-h-[124px] flex flex-col justify-between text-left bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-indigo-300">
                    Issued Policies
                  </span>
                  <span className="font-sans text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                    {stats?.policiesIssued ?? 0}
                  </span>
                </div>
                <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 w-full mt-3 pt-2 border-t border-black/5">
                <span className="text-xs font-medium text-slate-500 dark:text-indigo-200/80 truncate">
                  {pendingPayouts.length} staff rewards queued
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-indigo-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors shrink-0" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/ledger')}
              className="rounded-xl p-4 sm:p-5 min-h-[124px] flex flex-col justify-between text-left bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-emerald-300">
                    Gross Revenue
                  </span>
                  <span className="font-sans text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white mt-1">
                    {formatInr(stats?.grossRevenue)}
                  </span>
                </div>
                <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <IndianRupee size={18} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 w-full mt-3 pt-2 border-t border-black/5">
                <span className="text-xs font-medium text-slate-500 dark:text-emerald-200/80 tabular-nums truncate">
                  Royalty {formatInr(stats?.totalRoyalty)} · Due {formatInr(pendingFranchisePayable)}
                </span>
                <ArrowUpRight size={15} strokeWidth={1.75} className="text-emerald-500 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors shrink-0" />
              </div>
            </button>
          </section>

          {/* Action-Required Governance Inbox */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
            {/* Segmented Tab Bar + Search & Sort */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl">
                {[
                  { id: 'escalations', label: 'Escalations', count: openEscalations.length, urgent: openEscalations.length > 0 },
                  { id: 'kyc', label: 'Franchise KYC', count: pendingKycs.length, urgent: pendingKycs.length > 0 },
                  { id: 'settlements', label: 'Settlements', count: settlements.length, urgent: false },
                  { id: 'referrals', label: 'Tech Rewards', count: pendingPayouts.length, urgent: false },
                ].map((t) => {
                  const active = inboxTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInboxTab(t.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#5B52F0] text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span>{t.label}</span>
                      <span
                        className={`font-sans text-[11px] tabular-nums ${
                          active ? 'text-white/90' : t.urgent ? 'text-amber-700 dark:text-amber-400 font-bold' : 'opacity-70'
                        }`}
                      >
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none">
                  <Search size={14} strokeWidth={1.75} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    value={inboxSearch}
                    onChange={(e) => setInboxSearch(e.target.value)}
                    placeholder="Filter queue..."
                    className="h-9 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 w-full sm:w-48 outline-none focus:border-[#5B52F0]"
                  />
                </div>
                <select
                  value={inboxSort}
                  onChange={(e) => setInboxSort(e.target.value)}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200 outline-none focus:border-[#5B52F0]"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="severity">By Severity</option>
                </select>
                <ViewToggle pageKey="dashboard" />
              </div>
            </div>

            {/* Flat Hairline-Divided Queue Content */}
            <div>
              {inboxTab === 'escalations' && (
                filteredEscalations.length === 0 ? (
                  <div className="py-12 px-6 text-center space-y-2">
                    <Inbox size={28} strokeWidth={1.5} className="mx-auto text-slate-300" />
                    <div className="text-sm font-semibold text-slate-800">No open escalations</div>
                    <p className="text-xs text-slate-500">All supervisor reports and SLA alerts are currently resolved.</p>
                    <button type="button" onClick={() => navigate('/admin/supervisor-work')} className="pt-1 text-xs font-semibold text-[#0B2545] hover:text-[#D97706] transition-colors">
                      View Supervisor Work &amp; Reports →
                    </button>
                  </div>
                ) : (
                  <div className={getViewMode('dashboard') === 'grid' ? 'p-5 grid grid-cols-1 md:grid-cols-2 gap-4' : 'divide-y divide-slate-100'}>
                    {filteredEscalations.map((esc, idx) => {
                      const isHigh = esc.issueCategory?.toLowerCase().includes('sla');
                      return (
                        <div
                          key={esc._id}
                          className={`${
                            getViewMode('dashboard') === 'grid'
                              ? 'p-4 rounded-xl border border-slate-200 flex flex-col justify-between'
                              : 'px-5 py-4 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between'
                          } gap-4 transition-colors`}
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                              <span className="font-sans text-xs font-bold text-[#0B2545]">{esc.reportCode}</span>
                              <StatusBadge status={esc.status === 'open' ? 'escalated' : 'resolved'} labelOverride={esc.status === 'open' ? (isHigh ? 'SLA Breach' : 'Open') : 'Resolved'} />
                              <span className="text-xs text-slate-500">
                                {esc.targetLabel} <span aria-hidden="true">·</span> {esc.issueCategory} <span aria-hidden="true">·</span> {timeAgo(esc.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{esc.description}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {esc.status === 'open' && (
                              <button
                                type="button"
                                onClick={() => handleResolveEscalation(esc._id)}
                                className="h-8 px-3 rounded-lg border border-slate-200 hover:border-emerald-600 hover:text-emerald-700 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                Resolve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDrawerItem({ type: 'escalation', data: esc })}
                              className="h-8 px-3.5 rounded-lg bg-[#0B2545] hover:bg-[#133560] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              Inspect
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
                  <div className="py-12 px-6 text-center space-y-2">
                    <Inbox size={28} strokeWidth={1.5} className="mx-auto text-slate-300" />
                    <div className="text-sm font-semibold text-slate-800">No franchise applications match your filter</div>
                    <button type="button" onClick={() => navigate('/admin/onboarding')} className="text-xs font-semibold text-[#0B2545] hover:text-[#D97706]">
                      Open Onboarding Approvals →
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredFranchises.map((f, idx) => (
                      <div key={f._id} className="px-5 py-4 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                            <span className="font-semibold text-sm text-slate-900">{f.garageName}</span>
                            <StatusBadge status={f.kycStatus} />
                            <span className="text-xs text-slate-400">{timeAgo(f.createdAt)}</span>
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {f.city} · PIN <span className="font-sans text-slate-700">{f.pincode}</span> · {f.bayCount || 0} Bays · GSTIN <span className="font-sans">{f.gstin || 'N/A'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {f.kycStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleFranchiseKyc(f, 'verified')}
                              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              Approve Access
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDrawerItem({ type: 'franchise', data: f })}
                            className="h-8 px-3.5 rounded-lg bg-[#0B2545] hover:bg-[#133560] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Inspect KYC
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {inboxTab === 'settlements' && (
                filteredSettlements.length === 0 ? (
                  <div className="py-12 px-6 text-center space-y-2">
                    <Inbox size={28} strokeWidth={1.5} className="mx-auto text-slate-300" />
                    <div className="text-sm font-semibold text-slate-800">No settlements match your filter</div>
                    <button type="button" onClick={() => navigate('/admin/settlements')} className="text-xs font-semibold text-[#0B2545] hover:text-[#D97706]">
                      Open Royalty &amp; Settlements →
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredSettlements.map((s, idx) => (
                      <div key={s._id} className="px-5 py-4 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                            <span className="font-sans text-xs font-bold text-[#0B2545]">{s.bookingId?.bookingCode || 'Booking'}</span>
                            <span className="text-sm font-semibold text-slate-900">{s.franchiseId?.garageName || 'Franchise Hub'}</span>
                            <StatusBadge status={s.settlementStatus} />
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            Gross {formatInr(s.royaltyBreakdown?.grossAmount)} · Royalty {formatInr(s.royaltyBreakdown?.companyRoyalty)} · Payable{' '}
                            <span className="font-semibold text-slate-900">{formatInr(s.royaltyBreakdown?.franchisePayable)}</span>
                          </div>
                        </div>
                        {s.settlementStatus === 'ready_for_payout' && (
                          <button
                            type="button"
                            onClick={() => handleReleaseSettlement(s._id)}
                            className="h-8 px-3.5 rounded-lg bg-[#0B2545] hover:bg-[#133560] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                          >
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
                  <div className="py-12 px-6 text-center space-y-2">
                    <Inbox size={28} strokeWidth={1.5} className="mx-auto text-slate-300" />
                    <div className="text-sm font-semibold text-slate-800">No technician referral payouts pending</div>
                    <button type="button" onClick={() => navigate('/admin/referrals')} className="text-xs font-semibold text-[#0B2545] hover:text-[#D97706]">
                      Open Referral Rewards →
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredPayouts.map((p, idx) => (
                      <div key={p._id} className="px-5 py-4 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                            <span className="font-sans text-xs font-bold text-[#0B2545]">{p.rewardCode || p.leadId?.leadCode || 'REF'}</span>
                            <span className="text-sm font-semibold text-slate-900">{p.technicianId?.name || 'Technician'}</span>
                            <StatusBadge status={p.payoutStatus} />
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            Vehicle <span className="font-sans text-slate-700">{p.leadId?.vehicleRegNo || 'N/A'}</span> · UPI {p.technicianId?.payoutUpiId || 'Not set'} · Reward{' '}
                            <span className="font-semibold text-emerald-700">{formatInr(p.rewardAmount)}</span>
                          </div>
                        </div>
                        {p.payoutStatus === 'approved_pending_payout' && (
                          <button
                            type="button"
                            onClick={() => handlePayReferral(p._id)}
                            className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                          >
                            Disburse Reward
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </section>
        </div>
        );
      })()}

      {/* 1B. ONBOARDING APPROVALS */}
      {path === '/admin/onboarding' && (() => {
        const openFranchiseInspector = (franchise, tab = 'overview', resetNote = false) => {
          setFranchiseModalTab(tab);
          setRejectionNote(resetNote ? '' : (franchise.rejectionReason || ''));
          setDrawerItem({ type: 'franchise', data: franchise });
        };
        const sortByNewest = (arr) =>
          [...arr].sort((a, b) => new Date(b.createdAt || b.submittedAt || 0) - new Date(a.createdAt || a.submittedAt || 0));
        const pendingFranchises = sortByNewest(franchises.filter((f) => f.kycStatus === 'pending'));
        const approvedFranchises = sortByNewest(franchises.filter((f) => f.kycStatus === 'verified'));
        const dismissedFranchises = sortByNewest(franchises.filter((f) => f.kycStatus === 'dismissed' || f.kycStatus === 'rejected'));
        const processedFranchises =
          onboardingFilter === 'approved'
            ? approvedFranchises
            : onboardingFilter === 'dismissed'
            ? dismissedFranchises
            : sortByNewest(franchises.filter((f) => f.kycStatus !== 'pending'));
        const showPending = onboardingFilter === 'all' || onboardingFilter === 'pending';
        const showProcessed = onboardingFilter === 'all' || onboardingFilter === 'approved' || onboardingFilter === 'dismissed';
        return (
        <div className="space-y-6">
          {/* 4 Clickable KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { id: 'all', label: 'Total Applications', count: franchises.length, color: 'text-slate-900' },
              { id: 'pending', label: 'Pending Approvals', count: pendingFranchises.length, color: 'text-amber-600' },
              { id: 'approved', label: 'Approved Garages', count: approvedFranchises.length, color: 'text-emerald-600' },
              { id: 'dismissed', label: 'Dismissed / Rejected', count: dismissedFranchises.length, color: 'text-rose-600' },
            ].map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setOnboardingFilter(k.id)}
                className={`bg-white rounded-xl border p-4 text-left transition cursor-pointer ${
                  onboardingFilter === k.id
                    ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                <p className={`text-2xl font-extrabold mt-1 tabular-nums ${k.color}`}>{k.count}</p>
              </button>
            ))}
          </div>

          {/* Status Filter Bar + View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `All (${franchises.length})` },
                { id: 'pending', label: `Pending (${pendingFranchises.length})` },
                { id: 'approved', label: `Approved (${approvedFranchises.length})` },
                { id: 'dismissed', label: `Dismissed (${dismissedFranchises.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOnboardingFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    onboardingFilter === f.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <ViewToggle pageKey="onboarding" />
          </div>

          {/* Unified Onboarding Table (List View) */}
          {getViewMode('onboarding') !== 'grid' ? (() => {
            const unifiedList =
              onboardingFilter === 'pending'
                ? pendingFranchises
                : onboardingFilter === 'approved'
                ? approvedFranchises
                : onboardingFilter === 'dismissed'
                ? dismissedFranchises
                : [...pendingFranchises, ...processedFranchises];
            return (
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
                      {unifiedList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-500">
                            No records found
                          </td>
                        </tr>
                      ) : (
                        unifiedList.map((f, idx) => (
                          <tr key={f._id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{idx + 1}</td>
                            <td className="py-3.5 px-4 font-mono text-slate-600">
                              {f.kycStatus === 'verified' ? (f.franchiseCode || f.applicationRef || '—') : (f.applicationRef || f.franchiseCode || '—')}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-slate-900">{f.garageName}</p>
                              <p className="text-[11px] text-slate-500">
                                {f.ownerId?.name || f.partnerProfile || 'Franchise Partner'}
                                {f.ownerId?.email ? ` · ${f.ownerId.email}` : ''}
                              </p>
                              {f.emailPreviewUrl && (
                                <a
                                  href={f.emailPreviewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-block mt-0.5 text-[11px] font-semibold text-indigo-600 hover:underline"
                                >
                                  Notified {f.ownerId?.email || ''} • Open Email Preview
                                </a>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 max-w-xs whitespace-normal break-words">
                              {f.address && <div className="font-medium text-slate-800">{f.address}</div>}
                              <div className="text-xs text-slate-500">
                                {[f.city, f.district, f.state].filter((v, i, arr) => v && arr.indexOf(v) === i).join(', ') || '—'}
                                {f.pincode ? ` - ${f.pincode}` : ''}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">
                              {f.createdAt ? new Date(f.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                            </td>
                            <td className="py-3.5 px-4">
                              <StatusBadge status={f.kycStatus} />
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openFranchiseInspector(f, 'overview', f.kycStatus === 'pending')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                              >
                                <Eye size={13} /> Inspect
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })() : (() => {
            const unifiedList =
              onboardingFilter === 'pending'
                ? pendingFranchises
                : onboardingFilter === 'approved'
                ? approvedFranchises
                : onboardingFilter === 'dismissed'
                ? dismissedFranchises
                : [...pendingFranchises, ...processedFranchises];
            return unifiedList.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                No applications found
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {unifiedList.map((f, idx) => (
                  <div
                    key={f._id}
                    className="p-5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition flex flex-col justify-between gap-4 min-h-[168px]"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums shrink-0">{idx + 1}.</span>
                        <h3 className="font-semibold text-sm text-slate-900 truncate">{f.garageName}</h3>
                        <StatusBadge status={f.kycStatus} />
                      </div>
                      <p className="font-mono text-[11px] text-slate-500">
                        {f.kycStatus === 'verified' ? (f.franchiseCode || f.applicationRef || '—') : (f.applicationRef || f.franchiseCode || '—')}
                      </p>
                      <p className="text-xs text-slate-500">
                        {f.ownerId?.name || f.partnerProfile || 'Franchise Partner'}
                        {f.ownerId?.email ? ` · ${f.ownerId.email}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        {f.city || '—'}{f.pincode ? ` (${f.pincode})` : ''}
                        {f.createdAt ? ` · Applied ${new Date(f.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
                      </p>
                    </div>
                    <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                      {f.emailPreviewUrl ? (
                        <a
                          href={f.emailPreviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          Open Email Preview
                        </a>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => openFranchiseInspector(f, 'overview', f.kycStatus === 'pending')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                      >
                        <Eye size={13} /> Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
        );
      })()}

      {/* 2. FRANCHISES & PINCODES */}
      {path === '/admin/franchises' && (() => {
        const q = franchiseSearch.trim().toLowerCase();
        const filteredFranchises = franchises.filter((f) => {
          if (franchiseStatusFilter !== 'all' && f.kycStatus !== franchiseStatusFilter) return false;
          if (!q) return true;
          return (
            (f.garageName || '').toLowerCase().includes(q) ||
            (f.ownerId?.name || '').toLowerCase().includes(q) ||
            (f.franchiseCode || '').toLowerCase().includes(q) ||
            (f.pincode || '').includes(q) ||
            (f.approvedPincodes || []).some((p) => String(p).includes(q))
          );
        });
        const counts = {
          all: franchises.length,
          verified: franchises.filter((f) => f.kycStatus === 'verified').length,
          pending: franchises.filter((f) => f.kycStatus === 'pending').length,
          suspended: franchises.filter((f) => f.kycStatus === 'suspended').length,
        };
        return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFranchisesTab('garages')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                franchisesTab === 'garages' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Garages &amp; Applications ({franchises.length})
            </button>
            <button
              type="button"
              onClick={() => setFranchisesTab('pincodes')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                franchisesTab === 'pincodes' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MapPin size={14} strokeWidth={1.75} />
              Pincode Management
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${franchisesTab === 'pincodes' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                {pincodes.length}
              </span>
            </button>
          </div>

          {franchisesTab === 'garages' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-base text-slate-900">Franchise Applications &amp; Approved Garages</h2>
              <ViewToggle pageKey="franchises" />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'all', label: `All (${counts.all})` },
                  { key: 'verified', label: `Verified (${counts.verified})` },
                  { key: 'pending', label: `Pending (${counts.pending})` },
                  { key: 'suspended', label: `Suspended (${counts.suspended})` },
                ].map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setFranchiseStatusFilter(pill.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      franchiseStatusFilter === pill.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={franchiseSearch}
                  onChange={(e) => setFranchiseSearch(e.target.value)}
                  placeholder="Search by garage name, owner, ID, or PIN..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>
            {filteredFranchises.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-900">No matching garages found</p>
                <button
                  type="button"
                  onClick={() => {
                    setFranchiseStatusFilter('all');
                    setFranchiseSearch('');
                  }}
                  className="text-xs font-semibold text-[#0F294A] hover:underline"
                >
                  Reset Filters
                </button>
              </div>
            ) : getViewMode('franchises') === 'list' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="p-3">S.NO.</th>
                      <th className="p-3">GARAGE &amp; ID</th>
                      <th className="p-3">OWNER &amp; CITY</th>
                      <th className="p-3">APPROVED PINS</th>
                      <th className="p-3">SERVICE MODES</th>
                      <th className="p-3">STATUS</th>
                      <th className="p-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredFranchises.map((f, idx) => (
                      <tr key={f._id} className="hover:bg-slate-50">
                        <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                        <td className="p-3">
                          <span className="font-bold text-slate-900">{f.garageName}</span>
                          <span className="ml-2 font-mono text-[11px] text-slate-500">{f.franchiseCode || 'Pending ID'}</span>
                        </td>
                        <td className="p-3 text-slate-700">
                          {f.ownerId?.name || 'Owner'} • {f.city || '—'}
                        </td>
                        <td className="p-3 font-mono text-slate-600">
                          {(f.approvedPincodes || []).join(', ') || f.pincode || '—'}
                        </td>
                        <td className="p-3 text-slate-600">
                          {(f.supportedModes || []).map((m) => (m === 'shop_visit' ? 'Shop Visit' : m === 'doorstep' ? 'Doorstep' : m)).join(', ') || 'Shop Visit'}
                        </td>
                        <td className="p-3">
                          <StatusBadge status={f.kycStatus} />
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {f.kycStatus === 'verified' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openGovernanceModal({
                                      entityType: 'franchise',
                                      id: f._id,
                                      name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                                      subtitle: 'Franchise Owner & Workshop Hub',
                                      action: 'suspend',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                                >
                                  <Ban size={12} strokeWidth={1.75} /> Suspend
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openGovernanceModal({
                                      entityType: 'franchise',
                                      id: f._id,
                                      name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                                      subtitle: 'Franchise Owner & Workshop Hub',
                                      action: 'dismiss',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                                >
                                  <UserX size={12} strokeWidth={1.75} /> Dismiss
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setDrawerItem({ type: 'franchise', data: f })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                            >
                              <Eye size={12} strokeWidth={1.75} /> Inspect
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFranchises.map((f, idx) => (
                <div key={f._id} className={`p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-xs transition bg-white flex ${getViewMode('franchises') === 'grid' ? 'flex-col justify-between h-[185px]' : 'flex-col sm:flex-row sm:items-center justify-between'} gap-3`}>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums shrink-0">{idx + 1}.</span>
                        <span className="font-bold text-sm truncate">{f.garageName}</span>
                        <span className="text-xs font-sans text-slate-500 shrink-0">{f.franchiseCode || 'Pending ID'}</span>
                      </div>
                      <StatusBadge status={f.kycStatus} />
                    </div>
                    <div className="text-xs text-slate-600 line-clamp-2">
                      Owner: {f.ownerId?.name} • {f.city} • Approved PINs: {(f.approvedPincodes || []).join(', ') || f.pincode} • Modes: {(f.supportedModes || []).map((m) => (m === 'shop_visit' ? 'Shop Visit' : m === 'doorstep' ? 'Doorstep' : m)).join(', ')}
                    </div>
                    {(f.kycStatus === 'suspended' || f.kycStatus === 'dismissed') && f.rejectionReason && (
                      <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300 truncate">
                        Reason: {f.rejectionReason}
                      </div>
                    )}
                  </div>
                  <div className={`flex flex-wrap items-center gap-2 shrink-0 ${getViewMode('franchises') === 'grid' ? 'mt-auto pt-3 border-t border-slate-100' : ''}`}>
                    {f.kycStatus === 'verified' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'franchise',
                              id: f._id,
                              name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                              subtitle: 'Franchise Owner & Workshop Hub',
                              action: 'suspend',
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Ban size={13} strokeWidth={1.75} />
                          <span>Suspend</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'franchise',
                              id: f._id,
                              name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                              subtitle: 'Franchise Owner & Workshop Hub',
                              action: 'dismiss',
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <UserX size={13} strokeWidth={1.75} />
                          <span>Dismiss</span>
                        </button>
                      </>
                    )}
                    {f.kycStatus === 'suspended' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'franchise',
                              id: f._id,
                              name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                              subtitle: 'Franchise Owner & Workshop Hub',
                              action: 'reactivate',
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>Reactivate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'franchise',
                              id: f._id,
                              name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                              subtitle: 'Franchise Owner & Workshop Hub',
                              action: 'dismiss',
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <UserX size={13} strokeWidth={1.75} />
                          <span>Dismiss</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setDrawerItem({ type: 'franchise', data: f })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/70 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Eye size={13} strokeWidth={1.75} />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
          )}

          {franchisesTab === 'pincodes' && (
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
              {pincodes.map((p, idx) => (
                <div key={p._id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                    <div className="font-bold text-sm text-[#0F294A]">{p.pincode} — {p.city}</div>
                  </div>
                  <div className="text-slate-500 mt-0.5">{p.district}, {p.state}</div>
                  <div className="mt-1 font-semibold text-emerald-700">{p.mappedFranchises?.length || 0} Mapped Franchise(s)</div>
                </div>
              ))}
            </div>
          </div>
          )}
        </div>
        );
      })()}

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
                .filter((c) => {
                  const q = searchTerm.toLowerCase();
                  const sName = (c.serviceName || c.name || '').toLowerCase();
                  const cName = (c.categoryName || c.category || '').toLowerCase();
                  return !q || sName.includes(q) || cName.includes(q);
                })
                .map((c, idx) => {
                  const sName = c.serviceName || c.name || 'Unnamed Service';
                  const cName = c.categoryName || c.category || 'General';
                  const doorstep = Number(c.doorstepCharge ?? c.doorstepFee ?? 0);
                  const availFranchises = franchises.filter(
                    (f) =>
                      f.kycStatus === 'verified' &&
                      ((f.authorizedServices || []).includes(cName) ||
                        (f.offeredServices || []).includes(sName) ||
                        (!f.authorizedServices?.length && !f.offeredServices?.length))
                  );
                  return (
                    <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm transition flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                          <StatusBadge status={c.isActive ? 'verified' : 'rejected'} labelOverride={c.isActive ? 'Active' : 'Inactive'} />
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">{cName}</div>
                          <h3 className="font-bold text-sm text-slate-900 mt-0.5">{sName}</h3>
                        </div>
                        <div className="flex items-center gap-3 text-xs tabular-nums">
                          <span className="font-bold text-slate-900">₹{Number(c.basePrice || 0).toLocaleString('en-IN')}</span>
                          <span className="text-slate-500">Doorstep: +₹{doorstep.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {availFranchises.length === 0 ? (
                            <span className="text-[11px] text-slate-400">No verified hubs mapped yet</span>
                          ) : (
                            <>
                              {availFranchises.slice(0, 2).map((f) => (
                                <span key={f._id} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                                  {f.garageName}
                                </span>
                              ))}
                              {availFranchises.length > 2 && (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-medium">
                                  +{availFranchises.length - 2} more
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => setDrawerItem({ type: 'service', data: { ...c, serviceName: sName, categoryName: cName, doorstepCharge: doorstep, availFranchises } })}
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
                  .filter((c) => {
                    const q = searchTerm.toLowerCase();
                    const sName = (c.serviceName || c.name || '').toLowerCase();
                    const cName = (c.categoryName || c.category || '').toLowerCase();
                    return !q || sName.includes(q) || cName.includes(q);
                  })
                  .map((c, idx) => {
                    const sName = c.serviceName || c.name || 'Unnamed Service';
                    const cName = c.categoryName || c.category || 'General';
                    const doorstep = Number(c.doorstepCharge ?? c.doorstepFee ?? 0);
                    const availFranchises = franchises.filter(
                      (f) => f.kycStatus === 'verified' && (f.authorizedServices || []).includes(cName)
                    );
                    return (
                    <tr key={c._id}>
                      <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                      <td className="p-3 font-bold text-slate-900">{sName}</td>
                      <td className="p-3 text-slate-600">{cName}</td>
                      <td className="p-3 font-semibold tabular-nums">₹{Number(c.basePrice || 0).toLocaleString('en-IN')}</td>
                      <td className="p-3 tabular-nums">+₹{doorstep.toLocaleString('en-IN')}</td>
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
                          onClick={() => setDrawerItem({ type: 'service', data: { ...c, serviceName: sName, categoryName: cName, doorstepCharge: doorstep, availFranchises } })}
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
          if (ledgerFilter === 'refunds') return e.category === 'customer_refund' || e.settlementStatus === 'refunded';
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

            {/* 5 Workflow-Colored Financial KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="bg-blue-50/90 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800/70 p-4">
                <div className="text-xs font-bold text-blue-800 dark:text-blue-300">Total Collected</div>
                <div className="font-sans text-xl font-extrabold tabular-nums text-slate-950 dark:text-white mt-1.5">{formatInr(k.totalCollectedInFic)}</div>
              </div>
              <div className="bg-amber-50/90 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/70 p-4">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-300">In {ledgerData.settlementHoldDays}-Day Hold</div>
                <div className="font-sans text-xl font-extrabold tabular-nums text-amber-700 dark:text-amber-300 mt-1.5">{formatInr(k.inHoldingWindowAmount)}</div>
              </div>
              <div className="bg-sky-50/90 dark:bg-sky-950/40 rounded-xl border border-sky-200 dark:border-sky-800/70 p-4">
                <div className="text-xs font-bold text-sky-800 dark:text-sky-300">Ready for Payout</div>
                <div className="font-sans text-xl font-extrabold tabular-nums text-sky-800 dark:text-sky-300 mt-1.5">{formatInr(k.readyForDispatchAmount)}</div>
              </div>
              <div className="bg-emerald-50/90 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/70 p-4">
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Total Paid Out</div>
                <div className="font-sans text-xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">{formatInr(k.totalDispatchedAmount)}</div>
              </div>
              <div className="bg-indigo-50/90 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800/70 p-4">
                <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300">FIC Net Retained</div>
                <div className="font-sans text-xl font-extrabold tabular-nums text-indigo-900 dark:text-indigo-200 mt-1.5">{formatInr(k.ficNetRetained)}</div>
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
                    { id: 'refunds', label: 'Refunds' },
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
                    <div key={entry._id || entry.txnCode || idx} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs transition flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-sans text-xs font-extrabold text-black tabular-nums">
                            {idx + 1}. <span className="text-[#0F294A]">{entry.txnCode}</span>
                          </span>
                          <StatusBadge status={entry.settlementStatus || entry.status} />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${entry.direction === 'credit' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                            {entry.direction === 'credit' ? 'CREDIT +' : 'DEBIT -'}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {(entry.category || '').replace('_', ' ')} • <strong className="text-slate-700">{entry.referenceCode}</strong>
                          </span>
                          {entry.paymentStage === 'ADVANCE_25' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">25% Advance</span>
                          )}
                          {entry.paymentStage === 'BALANCE_75' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">75% Balance</span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-slate-700">{entry.franchiseId?.garageName || entry.userId?.name || 'FIC'}</div>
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
                      <th className="p-3">Date &amp; Time</th>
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
                        <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                        <td className="p-3 font-bold text-[#0F294A]">{e.txnCode}</td>
                        <td className="p-3 text-[11px] text-slate-600 whitespace-nowrap">
                          {e.createdAt
                            ? new Date(e.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${e.direction === 'credit' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                            {e.direction === 'credit' ? 'CREDIT +' : 'DEBIT -'}
                          </span>
                        </td>
                        <td className="p-3">
                          {e.category.replace('_', ' ')} • <strong>{e.referenceCode}</strong>
                          {e.paymentStage === 'ADVANCE_25' && (
                            <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">25% Advance</span>
                          )}
                          {e.paymentStage === 'BALANCE_75' && (
                            <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">75% Balance</span>
                          )}
                        </td>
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
                            Inspect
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

      {/* 4. ROYALTY & SETTLEMENTS — CONSOLIDATED PAYOUT HUB */}
      {path === '/admin/settlements' && (() => {
        const readyItems = settlements.filter((s) => s.settlementStatus === 'ready_for_payout');
        const pendingItems = settlements.filter((s) => s.settlementStatus !== 'ready_for_payout' && s.settlementStatus !== 'settled');

        // Group eligible payouts by Garage / Franchise Owner using saved DB snapshot amounts
        const garageMap = new Map();
        readyItems.forEach((s) => {
          const gid = s.franchiseId?._id || s.franchiseId || 'unknown';
          const gname = s.franchiseId?.garageName || 'Unknown Garage';
          if (!garageMap.has(gid)) {
            garageMap.set(gid, { id: gid, name: gname, items: [], totalGross: 0, totalRoyalty: 0, totalNet: 0 });
          }
          const grp = garageMap.get(gid);
          const gross = Number(s.royaltyBreakdown?.grossAmount || 0);
          const royalty = Number(s.royaltyBreakdown?.companyRoyalty ?? Math.round((gross * commissionRate) / 100));
          const net = Number(s.royaltyBreakdown?.franchisePayable ?? (gross - royalty));
          grp.items.push({ ...s, _gross: gross, _royalty: royalty, _net: net });
          grp.totalGross += gross;
          grp.totalRoyalty += royalty;
          grp.totalNet += net;
        });
        const consolidatedGarages = Array.from(garageMap.values());

        // Overall garage summary (all non-settled settlements grouped by garage)
        const allGarageMap = new Map();
        settlements.forEach((s) => {
          const gid = s.franchiseId?._id || s.franchiseId || 'unknown';
          const gname = s.franchiseId?.garageName || 'Unknown Garage';
          if (!allGarageMap.has(gid)) {
            allGarageMap.set(gid, { id: gid, name: gname, count: 0, readyCount: 0, pendingCount: 0, totalGross: 0, totalRoyalty: 0, totalNet: 0 });
          }
          const grp = allGarageMap.get(gid);
          const gross = Number(s.royaltyBreakdown?.grossAmount || 0);
          const royalty = Number(s.royaltyBreakdown?.companyRoyalty ?? Math.round((gross * commissionRate) / 100));
          const net = Number(s.royaltyBreakdown?.franchisePayable ?? (gross - royalty));
          grp.count += 1;
          if (s.settlementStatus === 'ready_for_payout') grp.readyCount += 1;
          else if (s.settlementStatus !== 'settled') grp.pendingCount += 1;
          grp.totalGross += gross;
          grp.totalRoyalty += royalty;
          grp.totalNet += net;
        });
        const allGarageSummaries = Array.from(allGarageMap.values());

        return (
        <div className="space-y-6">
          {/* Payout Settings Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(commissionInput);
                if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
                  alert('Please enter a valid commission rate between 0% and 100%.');
                  return;
                }
                setCommissionRate(parsed);
                localStorage.setItem('fic_cccp_commission_rate', String(parsed));
              }}
              className="flex flex-wrap items-end gap-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Commission / Royalty Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-44"
                />
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold hover:bg-[#163b6b] transition">
                Save Rate
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4">
              {/* Hold Window Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Hold Window:</span>
                {[2, 3].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      setHoldDaysSetting(days);
                      localStorage.setItem('fic_cccp_hold_days', String(days));
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      holdDaysSetting === days ? 'bg-[#0F294A] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    T+{days} Days
                  </button>
                ))}
              </div>

              {/* Auto-Payout Toggle */}
              <button
                type="button"
                onClick={() => {
                  const next = !autoPayoutEnabled;
                  setAutoPayoutEnabled(next);
                  localStorage.setItem('fic_cccp_auto_payout', String(next));
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                  autoPayoutEnabled
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-50 border-slate-300 text-slate-600'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${autoPayoutEnabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                Auto-Payout: {autoPayoutEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Per-Garage Revenue & Net Payable Summary */}
          {allGarageSummaries.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-base text-slate-900">Per-Garage Payable Summary (After Commission)</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allGarageSummaries.map((g) => (
                  <div key={g.id} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{g.name}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                        {g.count} bookings
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                      <div>
                        <div className="text-slate-500">Revenue</div>
                        <div className="font-bold text-slate-900">₹{g.totalGross}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Commission</div>
                        <div className="font-bold text-amber-700">₹{g.totalRoyalty}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Net Payable</div>
                        <div className="font-bold text-emerald-700">₹{g.totalNet}</div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                      Ready: <strong>{g.readyCount}</strong> • Pending / In Hold: <strong>{g.pendingCount}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSettlementTab('ready')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                settlementTab === 'ready' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              Ready for Payout ({consolidatedGarages.length} Garages • {readyItems.length} Bookings)
            </button>
            <button
              onClick={() => setSettlementTab('pending')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                settlementTab === 'pending' ? 'bg-[#0F294A] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              Pending Completion / In Hold ({pendingItems.length})
            </button>
          </div>

          {/* Tab 1: Consolidated Garage Payouts */}
          {settlementTab === 'ready' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="font-bold text-base text-slate-900">Consolidated Ready Payouts by Garage</h2>
              {consolidatedGarages.length === 0 ? (
                <div className="text-sm text-slate-500 py-6 text-center">No garages have completed bookings past the T+{holdDaysSetting} hold window.</div>
              ) : (
                <div className="space-y-3">
                  {consolidatedGarages.map((g, idx) => {
                    const isExpanded = expandedGarage === g.id;
                    return (
                      <div key={g.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                          <div>
                            <div className="font-bold text-slate-900">
                              {idx + 1}. {g.name} <span className="ml-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">{g.items.length} ready</span>
                            </div>
                            <div className="text-xs text-slate-600 mt-1">
                              Total Gross: <strong>₹{g.totalGross}</strong> • Total Royalty: <strong>₹{g.totalRoyalty}</strong> • Total Net Payable: <strong className="text-emerald-700">₹{g.totalNet}</strong>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setExpandedGarage(isExpanded ? null : g.id)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                            >
                              {isExpanded ? 'Hide Bookings' : 'View Batch'}
                            </button>
                            <button
                              onClick={() => Promise.all(g.items.map((item) => handleReleaseSettlement(item._id)))}
                              className="px-3.5 py-1.5 rounded-lg bg-[#0F294A] text-white text-xs font-semibold hover:bg-[#163b6b]"
                            >
                              Release Payout
                            </button>
                          </div>
                        </div>
                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50 p-3 space-y-2">
                            {g.items.map((b) => (
                              <div key={b._id} className="flex flex-wrap items-center justify-between text-xs bg-white p-2.5 rounded-lg border border-slate-200">
                                <span className="font-semibold text-slate-800">{b.bookingId?.bookingCode || b._id}</span>
                                <span className="text-slate-600">
                                  Gross: ₹{b._gross} • Royalty: ₹{b._royalty} • <strong>Net: ₹{b._net}</strong>
                                </span>
                                <StatusBadge status={b.settlementStatus} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Pending Completion / In Hold */}
          {settlementTab === 'pending' && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-slate-900">Pending Completion / In Hold Bookings</h2>
                <ViewToggle pageKey="settlements" />
              </div>
              <div className={getViewMode('settlements') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
                {pendingItems.map((s, idx) => {
                  const gross = Number(s.royaltyBreakdown?.grossAmount || 0);
                  const royalty = Number(s.royaltyBreakdown?.companyRoyalty ?? Math.round((gross * commissionRate) / 100));
                  const netPayable = Number(s.royaltyBreakdown?.franchisePayable ?? (gross - royalty));
                  return (
                    <div key={s._id} className={`p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white flex ${getViewMode('settlements') === 'grid' ? 'flex-col justify-between' : 'flex-col sm:flex-row sm:items-center justify-between'} gap-2 text-sm`}>
                      <div>
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
                        <span className="font-bold">{s.bookingId?.bookingCode}</span> • {s.franchiseId?.garageName} • Gross: ₹{gross} • Royalty: ₹{royalty} • <strong>Net Payable: ₹{netPayable}</strong>
                      </div>
                      <StatusBadge status={s.settlementStatus} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        );
      })()}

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
                    <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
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
      {path === '/admin/staff' && (() => {
        const isDirectTech = (u) =>
          u.role === 'technician' &&
          (u.registrationSource === 'direct' || u.isDirectTechnician === true || !u.franchiseId);

        const allTechnicians = staff.filter((u) => u.role === 'technician');
        const directTechCount = allTechnicians.filter(isDirectTech).length;
        const franchiseTechCount = allTechnicians.length - directTechCount;

        const filteredStaff = staff.filter((u) => {
          const matchesRole = staffRoleFilter === 'all' || u.role === staffRoleFilter;
          const matchesTechSub =
            staffRoleFilter !== 'technician' ||
            techSubFilter === 'all' ||
            (techSubFilter === 'direct' ? isDirectTech(u) : !isDirectTech(u));
          const q = staffSearch.trim().toLowerCase();
          const matchesQuery =
            !q ||
            u.name?.toLowerCase().includes(q) ||
            u.email?.toLowerCase().includes(q) ||
            u.phone?.includes(q) ||
            u.employeeCode?.toLowerCase().includes(q) ||
            u.assignedZone?.toLowerCase().includes(q) ||
            u.franchiseId?.garageName?.toLowerCase().includes(q);
          return matchesRole && matchesTechSub && matchesQuery;
        });

        const roleLabel = (r) =>
          r === 'service_sup'
            ? 'Service Supervisor'
            : r === 'insurance_sup'
            ? 'Insurance Supervisor'
            : r === 'technician'
            ? 'Technician'
            : String(r || '').replace('_', ' ');

        const roleTone = (r) =>
          r === 'technician'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
            : r === 'insurance_sup'
            ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30'
            : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30';

        return (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-base text-slate-900">
                  All Supervisors &amp; Technicians ({filteredStaff.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified operational personnel, shift assignments, KYC credentials, and workshop mappings.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'service_sup', label: 'Service Sup' },
                    { key: 'insurance_sup', label: 'Insurance Sup' },
                    { key: 'technician', label: 'Technicians' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setStaffRoleFilter(tab.key);
                        if (tab.key === 'technician') setTechSubFilter('all');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        staffRoleFilter === tab.key
                          ? 'bg-[#5B52F0] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-56">
                  <Search size={14} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Search name, code, zone..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <ViewToggle pageKey="staff" />
              </div>
            </div>

            {staffRoleFilter === 'technician' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {[
                  { key: 'all', label: 'All Technicians', count: allTechnicians.length },
                  { key: 'direct', label: 'Direct Technician', count: directTechCount },
                  { key: 'franchise', label: 'Franchise Owner Technician', count: franchiseTechCount },
                ].map((sub) => {
                  const active = techSubFilter === sub.key;
                  return (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => setTechSubFilter(sub.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                        active
                          ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span>{sub.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                          active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {sub.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredStaff.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No staff members match the current filter.
              </div>
            ) : (
              <div className={getViewMode('staff') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2.5'}>
                {filteredStaff.map((u, idx) => (
                  <div
                    key={u._id}
                    className={`p-4 rounded-xl border border-slate-200 hover:border-indigo-300/80 transition bg-white flex ${
                      getViewMode('staff') === 'grid' ? 'flex-col justify-between gap-3' : 'flex-col sm:flex-row sm:items-center justify-between gap-3'
                    } text-sm`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                        <span className="font-bold text-slate-900">{u.name}</span>
                        {u.employeeCode && (
                          <span className="font-sans text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {u.employeeCode}
                          </span>
                        )}
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${roleTone(u.role)}`}>
                          {roleLabel(u.role)}
                        </span>
                        {u.role === 'technician' && (
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              isDirectTech(u)
                                ? 'bg-indigo-50 text-[#4F46E5] border-indigo-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {isDirectTech(u)
                              ? 'Direct Technician'
                              : `Franchise Technician${
                                  u.franchiseId?.franchiseCode || u.franchiseId?.garageName
                                    ? ` • ${u.franchiseId?.franchiseCode || u.franchiseId?.garageName}`
                                    : ''
                                }`}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {u.designation && <span className="font-medium text-slate-700">{u.designation}</span>}
                        <span>• {u.phone}</span>
                        <span>• {u.email}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                        <span>
                          <strong className="text-slate-600">Assignment:</strong>{' '}
                          {u.franchiseId?.garageName || u.assignedZone || 'Central Desk'}
                        </span>
                        {u.workShift && (
                          <span>
                            <strong className="text-slate-600">Shift:</strong> {u.workShift}
                          </span>
                        )}
                        {u.experienceYears > 0 && (
                          <span>
                            <strong className="text-slate-600">Exp:</strong> {u.experienceYears} yrs
                          </span>
                        )}
                        {u.irdaiLicenseNo && (
                          <span className="font-sans text-violet-700 dark:text-violet-300">
                            IRDAI: {u.irdaiLicenseNo}
                          </span>
                        )}
                      </div>
                      {resolveUserStatus(u) !== 'active' && u.statusReason && (
                        <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                          Reason: {u.statusReason}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {resolveUserStatus(u) === 'pending' ? (
                        <>
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                            Pending Approval
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await api.patch(`/api/v1/admin/staff/${u._id}`, { accountStatus: 'active' });
                                await refresh();
                              } catch (err) {
                                alert(err?.message || 'Unable to approve technician.');
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                          >
                            Approve
                          </button>
                        </>
                      ) : (
                        <StatusBadge status={resolveUserStatus(u)} />
                      )}
                      {resolveUserStatus(u) === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'user',
                                id: u._id,
                                name: u.name,
                                subtitle: roleLabel(u.role),
                                action: 'suspend',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Ban size={13} strokeWidth={1.75} />
                            <span>Suspend</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'user',
                                id: u._id,
                                name: u.name,
                                subtitle: roleLabel(u.role),
                                action: 'dismiss',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <UserX size={13} strokeWidth={1.75} />
                            <span>Dismiss</span>
                          </button>
                        </>
                      )}
                      {resolveUserStatus(u) === 'suspended' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'user',
                                id: u._id,
                                name: u.name,
                                subtitle: roleLabel(u.role),
                                action: 'reactivate',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <RotateCcw size={13} strokeWidth={1.75} />
                            <span>Reactivate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'user',
                                id: u._id,
                                name: u.name,
                                subtitle: roleLabel(u.role),
                                action: 'dismiss',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <UserX size={13} strokeWidth={1.75} />
                            <span>Dismiss</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setDrawerItem({ type: 'staff', data: u })}
                        title="Inspect Staff Profile"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-indigo-500/15 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Eye size={14} strokeWidth={1.75} />
                        <span>Inspect</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* 6B. CUSTOMERS */}
      {path === '/admin/customers' && (() => {
        const filteredCustomers = customers.filter((c) => {
          const q = searchTerm.toLowerCase();
          return (
            !q ||
            c.name?.toLowerCase().includes(q) ||
            c.phone?.includes(q) ||
            c.email?.toLowerCase().includes(q) ||
            c.city?.toLowerCase().includes(q) ||
            c.pincode?.includes(q) ||
            c.primaryVehicle?.regNumber?.toLowerCase().includes(q)
          );
        });
        return (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base text-slate-900">Registered Customers ({filteredCustomers.length})</h2>
              <p className="text-xs text-slate-500">Customer contact info, service zone pincode, optional vehicle, and referral details.</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search size={15} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, phone, city, pincode, car..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <ViewToggle pageKey="customers" />
            </div>
          </div>
          {getViewMode('customers') === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.map((c, idx) => {
                const cStatus = resolveUserStatus(c);
                const isMember = Boolean(c.hasActiveMembership || c.membershipStatus === 'Active' || c.membership || (c.activeMembership && c.activeMembership.status === 'Active'));
                return (
                  <div key={c._id} className={`p-4 rounded-xl border transition flex flex-col justify-between gap-3 ${isMember ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-50/60 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'}`}>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                        <div className="flex items-center gap-1.5">
                          {isMember && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-400 text-amber-900 text-[10px] font-extrabold">
                              VIP Member
                            </span>
                          )}
                          <StatusBadge status={cStatus} />
                        </div>
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900">{c.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{c.phone} · {c.email}</div>
                      </div>
                      <div className="text-xs text-slate-600 space-y-1 pt-1.5 border-t border-slate-100">
                        <div>
                          <span className="text-slate-400">Zone: </span>
                          <span className="font-medium text-slate-800">
                            {c.city || c.pincode ? `${c.city || '—'}${c.pincode ? ` · ${c.pincode}` : ''}` : 'Not provided'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">Vehicle: </span>
                          <span className="font-sans text-slate-800">
                            {c.primaryVehicle?.regNumber
                              ? `${c.primaryVehicle.regNumber} (${c.primaryVehicle.fuelType || 'Petrol'})`
                              : 'Not added'}
                          </span>
                        </div>
                        {cStatus !== 'active' && c.statusReason && (
                          <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                            Reason: {c.statusReason}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                        <span className="font-sans text-[#0F294A] font-semibold">{c.referralCode || '—'}</span>
                        <span className="text-slate-400 tabular-nums">{new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDrawerItem({ type: 'customer', data: c })}
                        className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/70 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Eye size={13} strokeWidth={1.75} />
                        <span>Inspect</span>
                      </button>
                      {cStatus === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'suspend' })}
                            className="py-1.5 px-2.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Suspend
                          </button>
                          <button
                            type="button"
                            onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'dismiss' })}
                            className="py-1.5 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                      {cStatus === 'suspended' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'reactivate' })}
                            className="py-1.5 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Reactivate
                          </button>
                          <button
                            type="button"
                            onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'dismiss' })}
                            className="py-1.5 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3 font-semibold">S.No</th>
                  <th className="p-3 font-semibold">Customer</th>
                  <th className="p-3 font-semibold">Contact</th>
                  <th className="p-3 font-semibold">City &amp; Pincode</th>
                  <th className="p-3 font-semibold">Primary Vehicle</th>
                  <th className="p-3 font-semibold">Referral</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold">Joined</th>
                  <th className="p-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCustomers.map((c, idx) => {
                  const cStatus = resolveUserStatus(c);
                  const isMember = Boolean(c.hasActiveMembership || c.membershipStatus === 'Active' || c.membership || (c.activeMembership && c.activeMembership.status === 'Active'));
                  return (
                    <tr key={c._id} className={isMember ? 'bg-amber-50/80 hover:bg-amber-100/60 transition-colors' : 'hover:bg-slate-50/70'}>
                      <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${isMember ? 'text-amber-900' : 'text-slate-900'}`}>{c.name}</span>
                          {isMember && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-400 text-amber-900 text-[10px] font-extrabold">
                              VIP Member
                            </span>
                          )}
                        </div>
                        {cStatus !== 'active' && c.statusReason && (
                          <div className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">{c.statusReason}</div>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-sans text-slate-800 tabular-nums">{c.phone}</div>
                        <div className="text-slate-500">{c.email}</div>
                      </td>
                      <td className="p-3">
                        {c.city || c.pincode ? (
                          <div>
                            <div className="font-medium text-slate-800">{c.city || '—'}</div>
                            <div className="font-sans text-slate-500 tabular-nums">{c.pincode || '—'}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-3">
                        {c.primaryVehicle?.regNumber ? (
                          <div>
                            <div className="font-sans font-semibold text-slate-800">{c.primaryVehicle.regNumber}</div>
                            <div className="text-slate-500">{c.primaryVehicle.fuelType || 'Petrol'}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Not added</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-sans text-[#0F294A] font-semibold">{c.referralCode || '—'}</div>
                        {c.referredByCode && (
                          <div className="text-[11px] text-slate-500">By {c.referredByCode}</div>
                        )}
                      </td>
                      <td className="p-3">
                        <StatusBadge status={cStatus} />
                      </td>
                      <td className="p-3 text-slate-500 tabular-nums">{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDrawerItem({ type: 'customer', data: c })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/70 text-slate-700 font-semibold transition-colors cursor-pointer"
                          >
                            <Eye size={13} strokeWidth={1.75} />
                            <span>Inspect</span>
                          </button>
                          {cStatus === 'active' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'suspend' })}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold transition-colors cursor-pointer"
                              >
                                Suspend
                              </button>
                              <button
                                type="button"
                                onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'dismiss' })}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition-colors cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </>
                          )}
                          {cStatus === 'suspended' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'reactivate' })}
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold transition-colors cursor-pointer"
                              >
                                Reactivate
                              </button>
                              <button
                                type="button"
                                onClick={() => openGovernanceModal({ entityType: 'user', id: c._id, name: c.name, subtitle: 'Registered Customer', action: 'dismiss' })}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition-colors cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
        );
      })()}

      {/* 6C. SUPERVISOR WORK & REPORTS */}
      {path === '/admin/supervisor-work' && (() => {
        const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;
        const pendingServiceCount = serviceDailyReports.filter((r) => r.status !== 'reviewed_by_admin').length;
        const pendingInsuranceCount = insuranceDailyReports.filter((r) => String(r.status || '').toLowerCase() !== 'reviewed').length;
        const activeList = supReportTab === 'service' ? serviceDailyReports : insuranceDailyReports;
        const q = supReportSearch.trim().toLowerCase();

        const filteredReports = activeList.filter((r) => {
          const isReviewed = supReportTab === 'service'
            ? r.status === 'reviewed_by_admin'
            : String(r.status || '').toLowerCase() === 'reviewed';
          const isUrgentOrCritical = supReportTab === 'service'
            ? r.slaHealth === 'critical' || Boolean(r.urgentAdminReview)
            : String(r.deskStatus || '').toLowerCase().includes('critical') || String(r.deskStatus || '').toLowerCase().includes('escalat');

          if (supReportFilter === 'pending' && isReviewed) return false;
          if (supReportFilter === 'reviewed' && !isReviewed) return false;
          if (supReportFilter === 'critical' && !isUrgentOrCritical) return false;

          if (!q) return true;
          const haystack = [
            r.reportCode,
            r.reportDate,
            r.supervisorId?.name,
            r.supervisorName,
            r.hubScope,
            r.shiftSlot,
            r.priorityGarage,
            r.highlights,
            r.adminActionRequired,
            r.nextShiftHandover,
            r.supervisorNotes,
            r.dailySummary,
            r.issuesNeeded,
            r.deskStatus,
            ...(Array.isArray(r.bottleneckTags) ? r.bottleneckTags : []),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });

        const getServiceHealthMeta = (health) => {
          if (health === 'critical') return { label: 'Critical', cls: 'bg-rose-50 text-rose-700 border-rose-200', Icon: ShieldAlert };
          if (health === 'attention_needed') return { label: 'Needs Attention', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle };
          return { label: 'On Track', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 };
        };

        const getInsHealthMeta = (statusStr) => {
          const lower = String(statusStr || '').toLowerCase();
          if (lower.includes('critical') || lower.includes('escalat')) {
            return { label: statusStr || 'Critical', cls: 'bg-rose-50 text-rose-700 border-rose-200', Icon: ShieldAlert };
          }
          if (lower.includes('attention') || lower.includes('delay') || lower.includes('pending')) {
            return { label: statusStr || 'Needs Attention', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle };
          }
          return { label: statusStr || 'On Track', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 };
        };

        const activeExpandedId =
          expandedReportId && filteredReports.some((r) => r._id === expandedReportId)
            ? expandedReportId
            : filteredReports[0]?._id || null;

        return (
        <div className="space-y-6">
          {/* FULL-SIZE DAILY SUPERVISOR REPORTS REVIEW */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  Supervisor Daily Reports
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {pendingServiceCount + pendingInsuranceCount} report{pendingServiceCount + pendingInsuranceCount === 1 ? '' : 's'} awaiting review ({pendingServiceCount} Service · {pendingInsuranceCount} Insurance)
                </p>
              </div>
              <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start lg:self-auto">
                <button
                  type="button"
                  onClick={() => { setSupReportTab('service'); setExpandedReportId(null); }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    supReportTab === 'service'
                      ? 'bg-white dark:bg-slate-900 text-[#0F294A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Wrench className="w-4 h-4" strokeWidth={1.75} />
                  <span>Service Supervisor ({serviceDailyReports.length})</span>
                  {pendingServiceCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800 tabular-nums">
                      {pendingServiceCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setSupReportTab('insurance'); setExpandedReportId(null); }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    supReportTab === 'insurance'
                      ? 'bg-white dark:bg-slate-900 text-[#0F294A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                  <span>Insurance Supervisor ({insuranceDailyReports.length})</span>
                  {pendingInsuranceCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800 tabular-nums">
                      {pendingInsuranceCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type="text"
                  value={supReportSearch}
                  onChange={(e) => setSupReportSearch(e.target.value)}
                  placeholder="Search by code, supervisor, hub, date, or notes..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B52F0]/25 focus:border-[#5B52F0]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'pending', label: 'Pending Review' },
                  { key: 'reviewed', label: 'Reviewed' },
                  { key: 'critical', label: 'Critical / Urgent' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setSupReportFilter(f.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      supReportFilter === f.key
                        ? 'bg-[#0F294A] border-[#0F294A] text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredReports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 py-10 px-4 text-center">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" strokeWidth={1.75} />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  No {supReportTab === 'service' ? 'Service' : 'Insurance'} Supervisor daily reports match this filter.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Submitted shift reports will appear here in full size with metrics and action notes.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReports.map((r) => {
                  const isExpanded = activeExpandedId === r._id;
                  const isService = supReportTab === 'service';
                  const isReviewed = isService
                    ? r.status === 'reviewed_by_admin'
                    : String(r.status || '').toLowerCase() === 'reviewed';
                  const healthMeta = isService ? getServiceHealthMeta(r.slaHealth) : getInsHealthMeta(r.deskStatus);
                  const HealthIcon = healthMeta.Icon;
                  const supName = isService ? (r.supervisorId?.name || 'Service Supervisor') : (r.supervisorName || 'Insurance Supervisor');
                  const existingRemarks = isService ? (r.adminRemarks || '') : (r.adminReviewNotes || '');
                  const draftRemarks = adminReviewDrafts[r._id] !== undefined ? adminReviewDrafts[r._id] : existingRemarks;
                  const metrics = r.metrics || {};

                  return (
                    <div
                      key={r._id}
                      className={`rounded-2xl border transition-all overflow-hidden ${
                        isExpanded
                          ? 'border-[#0F294A]/30 dark:border-slate-600 shadow-sm bg-white dark:bg-slate-900'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/60 hover:border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedReportId(isExpanded ? '__none__' : r._id)}
                        className="w-full text-left px-5 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-[#0F294A] dark:text-white tracking-tight">
                              {r.reportCode || 'DAILY-REPORT'}
                            </span>
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${healthMeta.cls}`}>
                              <HealthIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {healthMeta.label}
                            </span>
                            {isService && r.urgentAdminReview && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white">
                                Urgent Admin Action
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                isReviewed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {isReviewed ? <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />}
                              {isReviewed ? 'Reviewed' : 'Pending Review'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                              {r.reportDate}
                            </span>
                            <span>Supervisor: <strong className="text-slate-800 dark:text-slate-200">{supName}</strong></span>
                            {isService && r.shiftSlot && <span>{r.shiftSlot}</span>}
                            {isService && r.hubScope && <span>Hub: {r.hubScope}</span>}
                            {r.submittedAt && <span>Submitted: {new Date(r.submittedAt).toLocaleString('en-IN')}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          {isService ? (
                            <div className="hidden sm:flex items-center gap-4 text-xs tabular-nums">
                              <div className="text-right">
                                <div className="text-slate-400">Completed</div>
                                <div className="font-bold text-slate-900 dark:text-white text-sm">{metrics.completedCount ?? 0} / {metrics.totalBookings ?? 0}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-slate-400">Overdue</div>
                                <div className={`font-bold text-sm ${(metrics.delayedCount ?? 0) > 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>{metrics.delayedCount ?? 0}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-slate-400">Revenue</div>
                                <div className="font-bold text-emerald-700 text-sm">{fmtINR(metrics.completedRevenue)}</div>
                              </div>
                            </div>
                          ) : (
                            <div className="hidden sm:flex items-center gap-4 text-xs tabular-nums">
                              <div className="text-right">
                                <div className="text-slate-400">Policies</div>
                                <div className="font-bold text-slate-900 dark:text-white text-sm">{r.policiesIssued ?? 0} / {r.leadsHandled ?? 0}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-slate-400">Premium</div>
                                <div className="font-bold text-slate-900 dark:text-white text-sm">{fmtINR(r.totalPremium)}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-slate-400">Net Earnings</div>
                                <div className="font-bold text-emerald-700 text-sm">{fmtINR(r.netEarnings)}</div>
                              </div>
                            </div>
                          )}
                          <div className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                            {isExpanded ? <ChevronUp className="w-4 h-4" strokeWidth={1.75} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.75} />}
                          </div>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-slate-100 dark:border-slate-800 p-5 sm:p-6 space-y-5 bg-white dark:bg-slate-900">
                          {/* KPI GRID */}
                          {isService ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                                {[
                                  { label: 'Total Bookings', value: metrics.totalBookings ?? 0, tone: 'text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/70' },
                                  { label: 'Completed Jobs', value: metrics.completedCount ?? 0, tone: 'text-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30' },
                                  { label: 'Pending / Active', value: metrics.pendingCount ?? 0, tone: 'text-blue-700 bg-blue-50/70 dark:bg-blue-950/30' },
                                  { label: 'Overdue / Delayed', value: metrics.delayedCount ?? 0, tone: (metrics.delayedCount ?? 0) > 0 ? 'text-rose-700 bg-rose-50/80 dark:bg-rose-950/30' : 'text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/70' },
                                  { label: 'Completed Revenue', value: fmtINR(metrics.completedRevenue), tone: 'text-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30' },
                                  { label: 'Pending Pipeline', value: fmtINR(metrics.pendingRevenue), tone: 'text-amber-800 bg-amber-50/70 dark:bg-amber-950/30' },
                                ].map((k) => (
                                  <div key={k.label} className={`rounded-xl border border-slate-200/70 dark:border-slate-700/60 p-3.5 ${k.tone}`}>
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{k.label}</div>
                                    <div className="text-xl font-extrabold tabular-nums mt-1">{k.value}</div>
                                  </div>
                                ))}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400 px-1">
                                <span>Customer Queries: <strong className="text-slate-900 dark:text-white tabular-nums">{metrics.queriesRaised ?? 0} raised / {metrics.queriesResolved ?? 0} resolved</strong></span>
                                <span>Supply Orders Verified: <strong className="text-slate-900 dark:text-white tabular-nums">{metrics.procurementVerified ?? 0}</strong></span>
                                <span>Technicians on Duty: <strong className="text-slate-900 dark:text-white tabular-nums">{metrics.techniciansOnDuty ?? 0}</strong></span>
                                {r.priorityGarage && (
                                  <span>Priority Garage: <strong className="text-rose-700">{r.priorityGarage}</strong></span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              {[
                                { label: 'Leads Handled', value: r.leadsHandled ?? 0, tone: 'text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/70' },
                                { label: 'Quotes Shared', value: r.quotesShared ?? 0, tone: 'text-blue-700 bg-blue-50/70 dark:bg-blue-950/30' },
                                { label: 'Policies Issued', value: r.policiesIssued ?? 0, tone: 'text-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30' },
                                { label: 'Claims Assisted', value: r.claimsAssisted ?? 0, tone: 'text-amber-800 bg-amber-50/70 dark:bg-amber-950/30' },
                                { label: 'Total Premium', value: fmtINR(r.totalPremium), tone: 'text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/70' },
                                { label: 'FIC Earnings', value: fmtINR(r.ficEarnings), tone: 'text-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30' },
                                { label: 'Referral Payouts', value: fmtINR(r.referralPayouts), tone: 'text-rose-700 bg-rose-50/70 dark:bg-rose-950/30' },
                                { label: 'Net Earnings', value: fmtINR(r.netEarnings), tone: 'text-[#0F294A] dark:text-white bg-indigo-50/70 dark:bg-indigo-950/30' },
                              ].map((k) => (
                                <div key={k.label} className={`rounded-xl border border-slate-200/70 dark:border-slate-700/60 p-3.5 ${k.tone}`}>
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{k.label}</div>
                                  <div className="text-xl font-extrabold tabular-nums mt-1">{k.value}</div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* FULL UNTRUNCATED NOTES */}
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-4 space-y-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                {isService ? 'Shift Highlights & Key Wins' : 'Daily Desk Summary'}
                              </h4>
                              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
                                {(isService ? (r.highlights || r.supervisorNotes) : r.dailySummary) || 'No summary note provided.'}
                              </p>
                            </div>
                            <div
                              className={`rounded-xl border p-4 space-y-2 ${
                                (isService ? r.adminActionRequired : r.issuesNeeded) || r.urgentAdminReview
                                  ? 'border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 dark:border-amber-700/60'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                              }`}
                            >
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                {isService ? 'Admin Action Requested' : 'Issues & Support Needed'}
                              </h4>
                              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
                                {(isService ? r.adminActionRequired : r.issuesNeeded) || 'No escalation or Admin action requested.'}
                              </p>
                            </div>
                          </div>

                          {/* SERVICE-SPECIFIC CONTEXT */}
                          {isService && (
                            <div className="space-y-4">
                              {Array.isArray(r.bottleneckTags) && r.bottleneckTags.length > 0 && (
                                <div className="space-y-2">
                                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Delay Drivers / Bottlenecks</div>
                                  <div className="flex flex-wrap gap-2">
                                    {r.bottleneckTags.map((tag) => (
                                      <span key={tag} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {r.nextShiftHandover && (
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Next-Shift Handover Notes</div>
                                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                                    {r.nextShiftHandover}
                                  </p>
                                </div>
                              )}

                              {Array.isArray(r.pendingBreakdown) && r.pendingBreakdown.length > 0 && (
                                <div className="rounded-xl border border-rose-200 bg-rose-50/40 dark:bg-rose-950/15 dark:border-rose-800/60 p-4 space-y-2.5">
                                  <div className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                    Attached Overdue / Delayed Bookings ({r.pendingBreakdown.length})
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {r.pendingBreakdown.map((item, bIdx) => (
                                      <div key={`${item.bookingCode || bIdx}-${bIdx}`} className="rounded-lg bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-900/50 p-3 text-xs space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="font-bold text-[#0F294A] dark:text-white">{item.bookingCode || 'Booking'}</span>
                                          {item.delayReasonCode && (
                                            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold">
                                              {String(item.delayReasonCode).replace(/_/g, ' ')}
                                            </span>
                                          )}
                                        </div>
                                        {item.delayRemarks && (
                                          <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{item.delayRemarks}</p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* ADMIN REVIEW REMARKS FORM */}
                          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                Main Admin Review &amp; Remarks
                              </h4>
                              {isReviewed && (r.reviewedBy || r.reviewedAt) && (
                                <span className="text-xs text-emerald-700 font-medium">
                                  Reviewed{r.reviewedBy ? ` by ${r.reviewedBy}` : ''}{r.reviewedAt ? ` on ${new Date(r.reviewedAt).toLocaleString('en-IN')}` : ''}
                                </span>
                              )}
                            </div>
                            <textarea
                              rows={3}
                              maxLength={1000}
                              value={draftRemarks}
                              onChange={(e) => setAdminReviewDrafts((prev) => ({ ...prev, [r._id]: e.target.value }))}
                              placeholder="Write your review remarks, directives, or follow-up instructions for this supervisor..."
                              className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B52F0]/25 focus:border-[#5B52F0]"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <span className="text-xs text-slate-500 tabular-nums">
                                {String(draftRemarks || '').length} / 1000 characters
                              </span>
                              <button
                                type="button"
                                disabled={reviewingReportId === r._id}
                                onClick={() => handleReviewDailyReport(isService ? 'service' : 'insurance', r)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-[#1E3A5F] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                              >
                                <Send className="w-4 h-4" strokeWidth={1.75} />
                                {reviewingReportId === r._id
                                  ? 'Saving...'
                                  : isReviewed
                                  ? 'Update Review Remarks'
                                  : 'Mark as Reviewed'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-900">
                Service Supervisor — Completed Jobs & Escalation Reports ({supWork.qcBookings.length} Jobs / {supWork.escalations.length} Reports)
              </h2>
              <ViewToggle pageKey="supervisor" />
            </div>
            <div className={getViewMode('supervisor') === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2.5'}>
              {supWork.qcBookings.map((b, idx) => {
                const techName = b.assignedTechId?.name || b.technicianId?.name || 'Unassigned';
                const qcRemark = b.serviceSupRemarks || b.qcNotes || 'QC Reviewed';
                const customerName = b.customerId?.name || b.customerName || 'Customer';
                const vehicleLabel = b.vehicleSnapshot?.regNumber || b.vehicleId?.regNumber || '';
                return (
                  <div key={b._id} className={`p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition bg-white flex ${getViewMode('supervisor') === 'grid' ? 'flex-col justify-between gap-3' : 'flex-wrap items-center justify-between gap-3'} text-xs`}>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                        <span className="font-sans font-bold text-[#0F294A]">{b.bookingCode}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-semibold text-slate-800">{b.franchiseId?.garageName || 'Franchise Hub'}</span>
                        {vehicleLabel && (
                          <span className="font-sans text-[11px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">{vehicleLabel}</span>
                        )}
                      </div>
                      <div className="text-slate-500">
                        Customer: <span className="text-slate-700 font-medium">{customerName}</span> • Tech: <span className="text-slate-700 font-medium">{techName}</span> • Remarks: {qcRemark}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={b.status} />
                      <button onClick={() => setDrawerItem({ type: 'sup_qc', data: b })} className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white font-semibold transition-colors">
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-base text-slate-900">
              Insurance Supervisor — Handled Leads & Issued Policies ({supWork.insuranceLeads.length})
            </h2>
            <div className="space-y-2.5">
              {supWork.insuranceLeads.map((l, idx) => {
                const regNo = l.vehicleReg || l.vehicleRegNo || 'N/A';
                const insurer = l.insurerName || l.policyDetails?.insurerPartner || 'Pending';
                const rewardAmt = Number(l.lockedRewardAmount || 0);
                return (
                  <div key={l._id} className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition flex flex-wrap items-center justify-between gap-3 text-xs bg-white">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                        <span className="font-sans font-bold text-[#0F294A]">{l.leadCode || l._id}</span>
                        <span className="font-sans text-[11px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">{regNo}</span>
                        <span className="font-semibold text-slate-800">{l.customerName}</span>
                      </div>
                      <div className="text-slate-500">
                        Supervisor: <span className="text-slate-700 font-medium">{l.assignedSupId?.name || 'Insurance Sup'}</span> • Partner: <span className="text-slate-700 font-medium">{insurer}</span>
                        {rewardAmt > 0 && (
                          <> • Locked Tech Reward: <span className="font-semibold text-emerald-700 tabular-nums">₹{rewardAmt.toLocaleString('en-IN')}</span></>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={l.status} />
                      <button onClick={() => setDrawerItem({ type: 'sup_ins', data: l })} className="px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white font-semibold transition-colors">
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        );
      })()}

      {/* 7. PROCUREMENT STORE */}
      {path === '/admin/store' && (() => {
        const activeProducts = products.filter((p) => p.isActive);
        const lowStockProducts = products.filter((p) => p.stockQty <= (p.lowStockThreshold || 5));
        const pendingOrders = orders.filter((o) => o.status === 'pending_verification');
        const totalProcRev = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.totalAmount || 0), 0);

        return (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-blue-50/90 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800/70 p-4">
                <div className="text-xs font-bold text-blue-800 dark:text-blue-300">Active Products</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white mt-1.5">{activeProducts.length}</div>
              </div>
              <div className="bg-rose-50/90 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800/70 p-4">
                <div className="text-xs font-bold text-rose-800 dark:text-rose-300">Low Stock Alerts</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300 mt-1.5">{lowStockProducts.length}</div>
              </div>
              <div className="bg-amber-50/90 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/70 p-4">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-300">Pending Order Checks</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-amber-800 dark:text-amber-300 mt-1.5">{pendingOrders.length}</div>
              </div>
              <div className="bg-emerald-50/90 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/70 p-4">
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Parts Store Revenue</div>
                <div className="font-sans text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">₹{totalProcRev.toLocaleString('en-IN')}</div>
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
                            <div className="relative h-36 bg-slate-100 group">
                              <button
                                type="button"
                                onClick={() =>
                                  setDocPreview({
                                    kind: 'image',
                                    title: p.name,
                                    filename: p.sku || 'product-image.jpg',
                                    subtitle: `${p.category || 'Equipment'} · ${p.brand || 'FIC Pro'}`,
                                    rawUrl: p.imageUrl || fallbackImg,
                                  })
                                }
                                className="w-full h-full block cursor-zoom-in focus:outline-none"
                                title="Click to preview image"
                              >
                                <img src={p.imageUrl || fallbackImg} alt={p.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200" />
                              </button>
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-white/95 text-[#0F294A] text-[10px] font-semibold shadow pointer-events-none"><span className="font-sans font-extrabold text-black tabular-nums">{idx + 1}.</span> {p.brand || 'FIC Pro'}</span>
                              <span className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold pointer-events-none ${p.stockQty <= (p.lowStockThreshold || 5) ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'}`}>
                                {p.stockQty} in stock
                              </span>
                            </div>
                            <div className="p-4 space-y-1">
                              <div className="text-[11px] font-semibold text-[#D97706]">{p.category}</div>
                              <div className="font-bold text-sm text-slate-900">{p.name}</div>
                              <div className="text-[11px] font-sans text-slate-400">{p.sku}</div>
                              <div className="pt-1 text-base font-extrabold text-[#0F294A] tabular-nums">
                                ₹{Number(p.b2bPrice ?? p.price ?? 0).toLocaleString('en-IN')}{' '}
                                <span className="text-xs font-normal line-through text-slate-400">
                                  ₹{Number(p.mrp ?? Math.round((p.b2bPrice ?? p.price ?? 0) * 1.2)).toLocaleString('en-IN')}
                                </span>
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
                              <td className="p-3 font-sans font-extrabold text-black tabular-nums">{idx + 1}.</td>
                              <td className="p-3">
                                <div className="font-bold text-[#0F294A]">{p.name}</div>
                                <div className="text-[11px] font-sans text-slate-500">{p.sku}</div>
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
                      <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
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
      {path === '/admin/live-chat' && (
        <LiveChatInboxPanel
          token={localStorage.getItem('cccp_token') || localStorage.getItem('token') || ''}
          realtime={typeof adminRealtime !== 'undefined' ? adminRealtime : null}
        />
      )}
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
                  <span className="font-sans text-xs font-extrabold text-black tabular-nums mr-2">{idx + 1}.</span>
                  <span className="font-bold text-[#0F294A]">{log.action}</span> • {log.details}
                  <div className="text-slate-500 mt-0.5">By: {log.actorId?.name || 'System'} ({log.actorRole})</div>
                </div>
                <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. MY PROFILE */}
      {path === '/admin/profile' && <UserProfilePanel />}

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
            className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border border-slate-200"
          >
            {/* Branded Header */}
            <div className="bg-gradient-to-r from-[#0B2545] to-[#163B6B] px-6 py-4 flex items-start justify-between text-white">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-amber-300">{ledgerDrawer.txnCode}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${ledgerDrawer.direction === 'credit' ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30' : 'bg-rose-400/20 text-rose-200 border border-rose-400/30'}`}>
                    {ledgerDrawer.direction === 'credit' ? 'CREDIT +' : 'DEBIT -'}
                  </span>
                </div>
                <h3 className="font-extrabold text-base mt-1">Transaction Details</h3>
              </div>
              <button type="button" onClick={() => setLedgerDrawer(null)} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition">
                <X size={16} className="text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* 3-Column Amount Breakdown */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Gross</p>
                  <p className="text-lg font-extrabold text-slate-900 mt-0.5">₹{Number(ledgerDrawer.grossAmount || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                  <p className="text-[10px] font-bold uppercase text-amber-700">{ledgerDrawer.category === 'customer_refund' ? 'Fee (25%)' : 'Royalty'}</p>
                  <p className="text-lg font-extrabold text-amber-800 mt-0.5">₹{Number(ledgerDrawer.royaltyAmount || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                  <p className="text-[10px] font-bold uppercase text-emerald-700">{ledgerDrawer.category === 'customer_refund' ? 'Refunded' : 'Net'}</p>
                  <p className="text-lg font-extrabold text-emerald-800 mt-0.5">₹{Number(ledgerDrawer.netAmount || 0).toLocaleString('en-IN')}</p>
                </div>
              </div>

              {/* Detailed Metadata Grid */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Reference</span>
                  <span className="font-bold text-slate-900">{ledgerDrawer.referenceCode || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Category</span>
                  <span className="font-semibold text-slate-800 capitalize">{(ledgerDrawer.category || '').replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Date &amp; Time</span>
                  <span className="font-semibold text-slate-800">
                    {ledgerDrawer.createdAt ? new Date(ledgerDrawer.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Status</span>
                  <span className="font-bold text-[#0B2545] capitalize">{(ledgerDrawer.settlementStatus || '').replace(/_/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Franchise / Garage</span>
                  <span className="font-semibold text-slate-800">{ledgerDrawer.franchiseId?.garageName || 'FIC Direct'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Gateway / UTR Ref</span>
                  <span className="font-mono font-semibold text-slate-800">{ledgerDrawer.gatewayOrBankRef || 'Pending'}</span>
                </div>
                {ledgerDrawer.eligibleDispatchAt && (
                  <div className="col-span-2 pt-2 border-t border-slate-200">
                    <span className="text-slate-400 block">Eligible Payout Date</span>
                    <span className="font-semibold text-slate-800">{new Date(ledgerDrawer.eligibleDispatchAt).toLocaleString('en-IN')}</span>
                  </div>
                )}
                {ledgerDrawer.notes && (
                  <div className="col-span-2 pt-2 border-t border-slate-200">
                    <span className="text-slate-400 block">Notes</span>
                    <span className="text-slate-700">{ledgerDrawer.notes}</span>
                  </div>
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
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLedgerDrawer(null)}
                  className="px-5 py-2 rounded-lg bg-[#0B2545] hover:bg-[#163B6B] text-white text-xs font-bold transition"
                >
                  Close
                </button>
              </div>
            </div>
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
                        <span className="text-xs font-sans text-slate-400">{p.sku}</span>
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

      {/* PARTNER REGISTRATION & KYC INSPECTOR MODAL */}
      {drawerItem && drawerItem.type === 'franchise' && (() => {
        const f = drawerItem.data;
        const cleanDoc = (u) => (u ? String(u).replace(/^uploaded:\/\//, '').replace(/^uploads\/franchise-kyc\//, '') : '');
        const bankHolder = f.bankDetails?.accountHolder || f.bankDetails?.accountName || 'Not provided';
        const bankNumber = f.bankDetails?.accountNumber || f.bankDetails?.accountNo || 'Not provided';
        const bankIfsc = f.bankDetails?.ifsc || 'Not provided';
        const bankUpi = f.bankDetails?.upiId || 'Not provided';
        const garagePhotos = f.kycDocs?.garagePhotos || [];
        const docCount = [
          f.kycDocs?.mouPdfUrl,
          f.kycDocs?.bankProofUrl,
          f.kycDocs?.gstDocUrl,
        ].filter(Boolean).length + garagePhotos.length;
        const hasIdNumbers = Boolean(f.panNumber || f.aadhaarNumber);
        const hasBankReady = Boolean(bankNumber !== 'Not provided' && bankIfsc !== 'Not provided');
        const modesText = (f.supportedModes || [])
          .map((m) => (m === 'shop_visit' ? 'Shop Visit (In-Bay)' : 'Doorstep / Pickup'))
          .join(' · ') || 'Shop Visit (In-Bay)';

        const tabs = [
          { id: 'overview', label: 'Owner & Workshop', icon: Building2 },
          { id: 'kyc', label: 'KYC & Bank Payout', icon: Landmark },
          { id: 'docs', label: `Documents & Logs (${docCount})`, icon: FileText },
        ];

        return (
          <div
            onClick={() => setDrawerItem(null)}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-3xl rounded-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
            >
              {/* Sticky Header */}
              <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0 bg-white">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-semibold text-lg text-slate-900 truncate">{f.garageName}</h3>
                    <StatusBadge status={f.kycStatus} />
                    {(f.franchiseCode || f.applicationRef) && (
                      <span className="font-sans text-xs text-slate-500">
                        {f.franchiseCode || f.applicationRef}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {f.partnerProfile || 'Franchise Partner'} · Submitted {f.createdAt ? new Date(f.createdAt).toLocaleString('en-IN') : 'Recently'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerItem(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition shrink-0 cursor-pointer"
                  aria-label="Close application inspector"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              {/* At-a-Glance Readiness Strip */}
              <div className="px-6 py-2.5 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs shrink-0">
                <span className={`inline-flex items-center gap-1.5 font-medium ${hasIdNumbers ? 'text-slate-700' : 'text-amber-700'}`}>
                  {hasIdNumbers ? <CheckCircle2 size={14} strokeWidth={1.75} className="text-emerald-600" /> : <Clock size={14} strokeWidth={1.75} className="text-amber-600" />}
                  {hasIdNumbers ? 'PAN / Aadhaar Entered' : 'ID Missing'}
                </span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${hasBankReady ? 'text-slate-700' : 'text-amber-700'}`}>
                  {hasBankReady ? <CheckCircle2 size={14} strokeWidth={1.75} className="text-emerald-600" /> : <Clock size={14} strokeWidth={1.75} className="text-amber-600" />}
                  {hasBankReady ? 'Bank Account Verified Format' : 'Bank Details Missing'}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Camera size={14} strokeWidth={1.75} className="text-slate-500" />
                  <span className="tabular-nums">{garagePhotos.length}</span> Workshop Photo{garagePhotos.length === 1 ? '' : 's'}
                </span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${f.mouSigned ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {f.mouSigned ? <ShieldCheck size={14} strokeWidth={1.75} className="text-emerald-600" /> : <Clock size={14} strokeWidth={1.75} className="text-amber-600" />}
                  {f.mouSigned ? 'Digital MOU Signed' : 'MOU Pending'}
                </span>
              </div>

              {/* Clean Underline Tabs */}
              <div className="px-6 border-b border-slate-200 flex items-center gap-6 shrink-0 bg-white overflow-x-auto">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = franchiseModalTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFranchiseModalTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'border-[#0B2545] text-[#0B2545]'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Icon size={14} strokeWidth={1.75} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Tab Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-xs">
                {franchiseModalTab === 'overview' && (
                  <>
                    {/* Owner & Contact */}
                    <section className="space-y-3 pb-5 border-b border-slate-200">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Owner &amp; Contact Information
                      </h4>
                      <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                        <div>
                          <dt className="text-[11px] text-slate-500">Owner Full Name</dt>
                          <dd className="text-sm font-semibold text-slate-900 mt-0.5">{f.ownerId?.name || 'Not provided'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Partner Profile</dt>
                          <dd className="text-sm font-semibold text-slate-900 mt-0.5">{f.partnerProfile || 'Existing Garage Owner'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Mobile Number</dt>
                          <dd className="text-sm font-sans tabular-nums font-medium text-slate-800 mt-0.5 flex items-center gap-1.5">
                            <Phone size={13} strokeWidth={1.75} className="text-slate-400" />
                            {f.ownerId?.phone || 'Not provided'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Email Address</dt>
                          <dd className="text-sm font-medium text-slate-800 mt-0.5 flex items-center gap-1.5 break-all">
                            <Mail size={13} strokeWidth={1.75} className="text-slate-400 shrink-0" />
                            {f.ownerId?.email || 'Not provided'}
                          </dd>
                        </div>
                      </dl>
                    </section>

                    {/* Workshop Location & Capabilities */}
                    <section className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Workshop Location &amp; Service Capabilities
                        </h4>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${
                            f.latitude && f.longitude
                              ? `${f.latitude},${f.longitude}`
                              : encodeURIComponent([f.address, f.city, f.district, f.state, f.pincode].filter(Boolean).join(', '))
                          }&travelmode=driving`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-[#1a3a63] text-white text-xs font-semibold transition-colors"
                        >
                          <MapPin size={13} strokeWidth={1.75} />
                          View Directions
                        </a>
                      </div>
                      <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                        <div className="sm:col-span-2">
                          <dt className="text-[11px] text-slate-500">Full Workshop Street Address</dt>
                          <dd className="text-sm font-medium text-slate-900 mt-0.5">{f.address || 'Not provided'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">City &amp; District</dt>
                          <dd className="text-sm font-medium text-slate-800 mt-0.5">
                            {f.city || 'N/A'}{f.district ? `, ${f.district}` : ''}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">State &amp; Mapped Pincode</dt>
                          <dd className="text-sm font-medium text-slate-800 mt-0.5">
                            {f.state || 'N/A'} — <span className="font-sans tabular-nums font-bold text-slate-900">{f.pincode || 'N/A'}</span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Premises &amp; Capacity</dt>
                          <dd className="text-sm font-medium text-slate-800 mt-0.5 capitalize tabular-nums">
                            {f.premisesType || 'rented'} · <strong>{f.bayCount || 0}</strong> Bays · <strong>{f.techCount || 0}</strong> Technicians
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Service Delivery Modes</dt>
                          <dd className="text-sm font-semibold text-slate-900 mt-0.5">{modesText}</dd>
                        </div>
                        <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                          <dt className="text-[11px] text-slate-500 mb-1.5">
                            Authorized Service Categories ({(f.authorizedServices || []).length})
                          </dt>
                          <dd className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
                            {(f.authorizedServices || []).length > 0 ? (
                              f.authorizedServices.map((srv) => (
                                <div key={srv} className="flex items-center gap-2 text-xs font-medium text-slate-800">
                                  <Wrench size={12} strokeWidth={1.75} className="text-[#0F294A] shrink-0" />
                                  <span>{srv}</span>
                                </div>
                              ))
                            ) : (
                              <span className="text-slate-400">No service categories specified.</span>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  </>
                )}

                {franchiseModalTab === 'kyc' && (
                  <>
                    {/* Tax & Identity */}
                    <section className="space-y-3 pb-5 border-b border-slate-200">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Tax &amp; Identity Verification
                      </h4>
                      <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                        <div>
                          <dt className="text-[11px] text-slate-500">PAN Number</dt>
                          <dd className="text-sm font-sans tabular-nums font-bold text-slate-900 mt-0.5">{f.panNumber || 'Not provided'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Aadhaar Number</dt>
                          <dd className="text-sm font-sans tabular-nums font-bold text-slate-900 mt-0.5">{f.aadhaarNumber || 'Not provided'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">GSTIN</dt>
                          <dd className="text-sm font-sans tabular-nums font-medium text-slate-800 mt-0.5">{f.gstin || 'Not provided'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Trade / Shop Act License</dt>
                          <dd className="text-sm font-sans font-medium text-slate-800 mt-0.5">{f.tradeLicenseNo || 'Not provided'}</dd>
                        </div>
                      </dl>
                    </section>

                    {/* Settlement Bank Account */}
                    <section className="space-y-3">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Settlement Bank Account (85% Payout Route)
                      </h4>
                      <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                        <div>
                          <dt className="text-[11px] text-slate-500">Account Holder / Business Name</dt>
                          <dd className="text-sm font-semibold text-slate-900 mt-0.5">{bankHolder}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Bank Account Number</dt>
                          <dd className="text-sm font-sans tabular-nums font-bold text-slate-900 mt-0.5">{bankNumber}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">IFSC Code</dt>
                          <dd className="text-sm font-sans tabular-nums font-bold text-slate-900 mt-0.5">{bankIfsc}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-slate-500">Business UPI ID</dt>
                          <dd className="text-sm font-sans font-medium text-slate-800 mt-0.5">{bankUpi}</dd>
                        </div>
                      </dl>
                    </section>
                  </>
                )}

                {franchiseModalTab === 'docs' && (
                  <>
                    {franchiseDocsLoading && (
                      <div className="px-4 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                        Loading verification documents...
                      </div>
                    )}
                    {/* Compliance Document Checklist */}
                    <section className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Submitted Verification Documents
                      </h4>
                      <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
                        {[
                          {
                            kind: 'pan',
                            label: 'Owner PAN / Aadhaar Proof',
                            rawUrl: f.kycDocs?.mouPdfUrl,
                            file: cleanDoc(f.kycDocs?.mouPdfUrl),
                            required: true,
                          },
                          {
                            kind: 'bank',
                            label: 'Cancelled Cheque / Bank Proof',
                            rawUrl: f.kycDocs?.bankProofUrl,
                            file: cleanDoc(f.kycDocs?.bankProofUrl),
                            required: true,
                          },
                          {
                            kind: 'gst',
                            label: 'GST / Trade License Copy',
                            rawUrl: f.kycDocs?.gstDocUrl,
                            file: cleanDoc(f.kycDocs?.gstDocUrl),
                            required: false,
                          },
                        ].map((doc, idx) => (
                          <button
                            key={doc.label}
                            type="button"
                            disabled={!doc.file}
                            onClick={() =>
                              doc.file &&
                              setDocPreview({
                                kind: doc.kind,
                                title: doc.label,
                                filename: doc.file,
                                rawUrl: doc.rawUrl,
                                franchise: f,
                              })
                            }
                            className={`w-full text-left px-4 py-3 flex items-center justify-between gap-4 bg-white transition-colors ${
                              doc.file ? 'hover:bg-slate-50 cursor-pointer group' : 'cursor-default opacity-80'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="font-sans text-xs font-extrabold text-black tabular-nums mt-0.5 shrink-0">{idx + 1}.</span>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 group-hover:text-[#0F294A] transition-colors">{doc.label}</div>
                                <div className="font-sans text-[11px] text-slate-500 truncate mt-0.5">
                                  {doc.file || (doc.required ? 'Not uploaded' : 'Optional — not uploaded')}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${doc.file ? 'text-emerald-700' : doc.required ? 'text-amber-700' : 'text-slate-400'}`}>
                                {doc.file ? (
                                  <>
                                    <CheckCircle2 size={14} strokeWidth={1.75} />
                                    Attached
                                  </>
                                ) : doc.required ? (
                                  <>
                                    <Clock size={14} strokeWidth={1.75} />
                                    Missing
                                  </>
                                ) : (
                                  'Optional'
                                )}
                              </span>
                              {doc.file && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white group-hover:border-[#0F294A] group-hover:bg-[#0F294A] group-hover:text-white text-[11px] font-semibold text-slate-700 transition-colors">
                                  <Eye size={12} strokeWidth={1.75} />
                                  View
                                </span>
                              )}
                            </div>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setDocPreview({
                              kind: 'mou',
                              title: 'Digital MOU & Quality SLA Agreement',
                              filename: `FIC_CCCP_Partner_MOU_${(f.franchiseCode || f.applicationCode || 'PARTNER').replace(/\s+/g, '_')}.pdf`,
                              rawUrl: null,
                              franchise: f,
                            })
                          }
                          className="w-full text-left px-4 py-3 flex items-center justify-between gap-4 bg-white hover:bg-slate-50 cursor-pointer group transition-colors"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="font-sans text-xs font-extrabold text-black tabular-nums mt-0.5 shrink-0">4.</span>
                            <div>
                              <div className="font-semibold text-slate-900 group-hover:text-[#0F294A] transition-colors">Digital MOU &amp; Quality SLA Agreement</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Standard 15% platform royalty &amp; service quality commitment
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${f.mouSigned ? 'text-emerald-700' : 'text-amber-700'}`}>
                              {f.mouSigned ? (
                                <>
                                  <ShieldCheck size={14} strokeWidth={1.75} />
                                  Signed Digitally
                                </>
                              ) : (
                                <>
                                  <Clock size={14} strokeWidth={1.75} />
                                  Pending
                                </>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white group-hover:border-[#0F294A] group-hover:bg-[#0F294A] group-hover:text-white text-[11px] font-semibold text-slate-700 transition-colors">
                              <Eye size={12} strokeWidth={1.75} />
                              View
                            </span>
                          </div>
                        </button>
                      </div>
                    </section>

                    {/* Workshop Photos */}
                    <section className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Workshop Front &amp; Service Bay Photos ({garagePhotos.length})
                      </h4>
                      {garagePhotos.length > 0 ? (
                        <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
                          {garagePhotos.map((ph, i) => (
                            <button
                              key={`${ph}-${i}`}
                              type="button"
                              onClick={() =>
                                setDocPreview({
                                  kind: 'photo',
                                  title: `Workshop Photo ${i + 1} of ${garagePhotos.length}`,
                                  filename: cleanDoc(ph),
                                  rawUrl: ph,
                                  franchise: f,
                                  photoIndex: i,
                                  allPhotos: garagePhotos,
                                })
                              }
                              className="w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50 cursor-pointer group transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-sans text-xs font-extrabold text-black tabular-nums shrink-0">{i + 1}.</span>
                                <Camera size={14} strokeWidth={1.75} className="text-slate-400 group-hover:text-[#0F294A] shrink-0 transition-colors" />
                                <span className="font-sans text-xs text-slate-800 group-hover:text-[#0F294A] truncate transition-colors">{cleanDoc(ph)}</span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-[11px] font-medium text-emerald-700">Uploaded</span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white group-hover:border-[#0F294A] group-hover:bg-[#0F294A] group-hover:text-white text-[11px] font-semibold text-slate-700 transition-colors">
                                  <Eye size={12} strokeWidth={1.75} />
                                  View
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-400">No workshop photos attached.</p>
                      )}
                    </section>

                    {/* Email Dispatch Log */}
                    {f.lastEmailNotification?.to && (
                      <section className="space-y-2">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Automated Partner Email Notification
                        </h4>
                        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 font-semibold">
                              <Mail size={14} strokeWidth={1.75} className="text-emerald-700 shrink-0" />
                              <span>Sent to {f.lastEmailNotification.to}</span>
                            </div>
                            {typeof f.lastEmailNotification.previewUrl === 'string' &&
                              f.lastEmailNotification.previewUrl.startsWith('https://') && (
                                <a
                                  href={f.lastEmailNotification.previewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-[#0F294A] underline underline-offset-2"
                                >
                                  Open Live Email Preview
                                </a>
                              )}
                          </div>
                          <div className="text-xs text-emerald-900">
                            <strong>Subject:</strong> {f.lastEmailNotification.subject || 'Franchise Status Update'}
                          </div>
                          {f.lastEmailNotification.preview && (
                            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-white border border-emerald-200 rounded-lg p-3 leading-relaxed">
                              {f.lastEmailNotification.preview}
                            </pre>
                          )}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>

              {/* Sticky Decision Footer (Always Reachable Without Scrolling) */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0">
                {f.kycStatus === 'pending' ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={rejectionNote}
                      onChange={(e) => setRejectionNote(e.target.value)}
                      placeholder="Optional rejection remarks (shown to applicant if declined)..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F294A]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!(f.email || f.ownerId?.email)}
                        onClick={() => {
                          const to = f.email || f.ownerId?.email || '';
                          if (!to) return;
                          const ownerName = f.ownerName || f.ownerId?.name || 'Franchise Partner';
                          const bizName = f.garageName || f.workshopName || 'CCCP Hub';
                          const regId = f.franchiseCode || f.applicationCode || f._id || '';
                          const loc = [f.address, f.city, f.state, f.pincode].filter(Boolean).join(', ');
                          const subject = 'Franchise Owner Registration Approval – CCCP';
                          const body = [
                            `Dear ${ownerName},`,
                            '',
                            'Congratulations!',
                            '',
                            'Your Franchise Owner registration with FIC Complete Car Care Project (CCCP) has been successfully approved by our Admin team.',
                            '',
                            'You can now access your Franchise Owner dashboard using your registered email address and password.',
                            '',
                            'Registration Details:',
                            `- Franchise Owner Name: ${ownerName}`,
                            `- Business Name: ${bizName}`,
                            `- Registration ID: ${regId}`,
                            `- Registered Email: ${to}`,
                            `- Business Location: ${loc}`,
                            '- Approval Status: Approved',
                            '',
                            'Welcome to the CCCP Franchise Network!',
                            '',
                            'Best Regards,',
                            'CCCP Admin Team',
                            'FIC Complete Car Care Project.',
                          ].join('\n');
                          window.open(
                            `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
                            '_blank',
                            'noopener,noreferrer'
                          );
                        }}
                        className="px-4 py-2 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold whitespace-nowrap transition disabled:opacity-50"
                      >
                        Send Mail
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(kycProcessing)}
                        onClick={() => handleFranchiseKyc(f, 'rejected', rejectionNote)}
                        className="px-4 py-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold whitespace-nowrap transition disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        {kycProcessing === `${f._id}:rejected` && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {kycProcessing === `${f._id}:rejected` ? 'Rejecting...' : 'Reject & Notify'}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(kycProcessing)}
                        onClick={() => handleFranchiseKyc(f, 'verified')}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap transition disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        {kycProcessing === `${f._id}:verified` && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {kycProcessing === `${f._id}:verified` ? 'Approving...' : 'Approve & Grant Access'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="text-slate-600">
                      {f.kycStatus === 'verified'
                        ? `Approved & active in Pincode ${f.pincode || 'N/A'} (${f.franchiseCode || 'Assigned'})`
                        : f.kycStatus === 'suspended'
                        ? `Franchise suspended${f.rejectionReason ? ` — ${f.rejectionReason}` : ''}`
                        : f.kycStatus === 'dismissed'
                        ? `Franchise dismissed${f.rejectionReason ? ` — ${f.rejectionReason}` : ''}`
                        : `Application declined${f.rejectionReason ? ` — ${f.rejectionReason}` : ''}`}
                    </div>
                    <div className="flex items-center gap-2">
                      {f.kycStatus === 'dismissed' && (
                        <button
                          type="button"
                          disabled={Boolean(kycProcessing)}
                          onClick={() => handleFranchiseKyc(f, 'verified')}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap transition cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                        >
                          {kycProcessing === `${f._id}:verified` && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          {kycProcessing === `${f._id}:verified` ? 'Activating...' : 'Approve & Activate'}
                        </button>
                      )}
                      {f.kycStatus === 'verified' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'franchise',
                                id: f._id,
                                name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                                subtitle: 'Franchise Owner & Workshop Hub',
                                action: 'suspend',
                              })
                            }
                            className="px-3.5 py-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold transition cursor-pointer"
                          >
                            Suspend Franchise
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'franchise',
                                id: f._id,
                                name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                                subtitle: 'Franchise Owner & Workshop Hub',
                                action: 'dismiss',
                              })
                            }
                            className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition cursor-pointer"
                          >
                            Dismiss Franchise
                          </button>
                        </>
                      )}
                      {f.kycStatus === 'suspended' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'franchise',
                                id: f._id,
                                name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                                subtitle: 'Franchise Owner & Workshop Hub',
                                action: 'reactivate',
                              })
                            }
                            className="px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold transition cursor-pointer"
                          >
                            Reactivate Franchise
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'franchise',
                                id: f._id,
                                name: `${f.garageName} (${f.ownerId?.name || 'Owner'})`,
                                subtitle: 'Franchise Owner & Workshop Hub',
                                action: 'dismiss',
                              })
                            }
                            className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition cursor-pointer"
                          >
                            Dismiss Franchise
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setDrawerItem(null)}
                        className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* IN-PAGE DOCUMENT & IMAGE VIEWER OVERLAY */}
      {docPreview && (() => {
        const { kind, title, filename, rawUrl, subtitle, franchise, photoIndex = 0, allPhotos = [] } = docPreview;
        const isReachableUrl = typeof rawUrl === 'string' && /^(https?:\/\/|\/|data:)/i.test(rawUrl);
        const isImageFile =
          kind === 'image' ||
          kind === 'photo' ||
          (typeof rawUrl === 'string' && (/\.(png|jpe?g|webp|gif|bmp|svg)(\?.*)?$/i.test(rawUrl) || rawUrl.startsWith('data:image/'))) ||
          (typeof filename === 'string' && /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(filename));
        const isPdfUrl =
          isReachableUrl &&
          ((typeof rawUrl === 'string' && (/\.pdf(\?.*)?$/i.test(rawUrl) || rawUrl.startsWith('data:application/pdf'))) ||
            (typeof filename === 'string' && /\.pdf$/i.test(filename)));

        const workshopSamplePhotos = [
          'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&q=85',
          'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=1200&q=85',
          'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=1200&q=85',
        ];
        const resolvedPhotoSrc = isReachableUrl
          ? rawUrl
          : workshopSamplePhotos[photoIndex % workshopSamplePhotos.length];

        const cleanPhotoName = (v) => (v ? String(v).replace(/^uploaded:\/\//i, '') : 'Workshop_Photo.jpg');
        const bankHolder = franchise?.bankDetails?.accountHolder || franchise?.bankAccountName || franchise?.garageName || '—';
        const bankNumber = franchise?.bankDetails?.accountNumber || franchise?.bankAccountNumber || '—';
        const bankIfsc = franchise?.bankDetails?.ifscCode || franchise?.ifscCode || '—';
        const bankUpi = franchise?.bankDetails?.upiId || 'Not provided';

        const switchPhoto = (delta) => {
          if (!allPhotos.length) return;
          const nextIdx = (photoIndex + delta + allPhotos.length) % allPhotos.length;
          const nextRaw = allPhotos[nextIdx];
          setDocPreview({
            ...docPreview,
            title: `Workshop Photo ${nextIdx + 1} of ${allPhotos.length}`,
            filename: cleanPhotoName(nextRaw),
            rawUrl: nextRaw,
            photoIndex: nextIdx,
          });
        };

        return (
          <div
            className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setDocPreview(null)}
          >
            <div
              className="bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Viewer Top Header */}
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    {kind === 'photo' || kind === 'image' ? (
                      <Camera size={17} strokeWidth={1.75} className="text-amber-400" />
                    ) : (
                      <FileText size={17} strokeWidth={1.75} className="text-amber-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">{title}</h3>
                    <p className="text-[11px] font-sans text-slate-300 truncate mt-0.5">
                      {subtitle || filename}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isReachableUrl && (
                    <a
                      href={rawUrl}
                      download={filename || true}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
                    >
                      <Download size={13} strokeWidth={1.75} />
                      Download
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDocPreview(null)}
                    aria-label="Close document preview"
                    className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
                  >
                    <X size={18} strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Viewer Main Canvas */}
              <div className="flex-1 overflow-y-auto bg-slate-100 p-5 sm:p-6">
                {/* 1. Real Image or Workshop Photo Lightbox */}
                {(kind === 'photo' || kind === 'image' || (isReachableUrl && isImageFile)) && (
                  <div className="space-y-4">
                    <div className="relative bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center min-h-[340px] max-h-[66vh]">
                      <img
                        src={kind === 'photo' ? resolvedPhotoSrc : rawUrl}
                        alt={title}
                        className="max-w-full max-h-[66vh] object-contain"
                      />
                      {kind === 'photo' && allPhotos.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => switchPhoto(-1)}
                            aria-label="Previous photo"
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white border border-white/20 flex items-center justify-center shadow-lg transition"
                          >
                            <ChevronLeft size={18} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => switchPhoto(1)}
                            aria-label="Next photo"
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white border border-white/20 flex items-center justify-center shadow-lg transition"
                          >
                            <ChevronRight size={18} strokeWidth={1.75} />
                          </button>
                        </>
                      )}
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-900">
                          {franchise ? `${franchise.garageName} — ${franchise.city || ''} (${franchise.pincode || '—'})` : title}
                        </div>
                        <div className="font-sans text-[11px] text-slate-500">File: {filename}</div>
                      </div>
                      {franchise && (
                        <div className="text-[11px] text-slate-600 tabular-nums">
                          {franchise.bayCount || 0} Service Bays · {franchise.techCount || 0} Technicians · {franchise.premisesType || 'Workshop'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. Real Embedded PDF */}
                {kind !== 'photo' && kind !== 'image' && isPdfUrl && (
                  <iframe
                    src={rawUrl}
                    title={title}
                    className="w-full h-[68vh] rounded-xl border border-slate-200 bg-white shadow-sm"
                  />
                )}

                {/* 3. Rendered Official Document Preview Sheet (PAN, Bank Proof, GST, Digital MOU) */}
                {kind !== 'photo' && kind !== 'image' && !(isReachableUrl && (isImageFile || isPdfUrl)) && (
                  <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-[#0F294A] text-white flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                          FIC CCCP Partner Verification Record
                        </div>
                        <div className="text-base font-bold mt-0.5">{title}</div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">
                        <ShieldCheck size={13} strokeWidth={1.75} />
                        {kind === 'mou' ? (franchise?.mouSigned ? 'Digitally Signed' : 'Pending Signature') : 'Submitted File'}
                      </span>
                    </div>

                    <div className="p-6 space-y-5 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 text-xs">
                        <div>
                          <span className="text-slate-500">Document Reference: </span>
                          <span className="font-sans font-semibold text-slate-900">{filename}</span>
                        </div>
                        <div className="text-slate-500">
                          Applicant: <span className="font-semibold text-slate-800">{franchise?.garageName || 'Partner Workshop'}</span>
                        </div>
                      </div>

                      {kind === 'pan' && (
                        <div className="space-y-4">
                          <div className="rounded-xl border-2 border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50/40 p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Identity &amp; Tax Proof Copy</div>
                                <div className="text-base font-bold text-[#0F294A] mt-0.5">{franchise?.ownerId?.name || 'Franchise Applicant'}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Permanent Account Number</div>
                                <div className="font-sans text-base font-extrabold text-slate-900 tracking-wider mt-0.5">
                                  {franchise?.panNumber || 'Not Provided'}
                                </div>
                              </div>
                            </div>
                            <dl className="grid sm:grid-cols-2 gap-4 text-xs">
                              <div>
                                <dt className="text-slate-500">Aadhaar Reference</dt>
                                <dd className="font-sans font-bold text-slate-900 mt-0.5">{franchise?.aadhaarNumber || 'Not Provided'}</dd>
                              </div>
                              <div>
                                <dt className="text-slate-500">Registered Mobile &amp; Email</dt>
                                <dd className="font-medium text-slate-800 mt-0.5">
                                  {franchise?.ownerId?.phone || '—'} · {franchise?.ownerId?.email || '—'}
                                </dd>
                              </div>
                              <div className="sm:col-span-2">
                                <dt className="text-slate-500">Registered Workshop Address</dt>
                                <dd className="font-medium text-slate-800 mt-0.5">
                                  {franchise?.address || '—'}, {franchise?.city || ''} {franchise?.state || ''} — {franchise?.pincode || ''}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        </div>
                      )}

                      {kind === 'bank' && (
                        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Cancelled Cheque / Settlement Proof</div>
                              <div className="text-base font-bold text-[#0F294A] mt-0.5">{bankHolder}</div>
                            </div>
                            <span className="px-2.5 py-1 rounded border border-red-300 text-red-700 font-sans text-[11px] font-bold uppercase tracking-widest">
                              CANCELLED
                            </span>
                          </div>
                          <dl className="grid sm:grid-cols-2 gap-4 text-xs">
                            <div>
                              <dt className="text-slate-500">Account Number</dt>
                              <dd className="font-sans text-sm font-extrabold text-slate-900 mt-0.5">{bankNumber}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">IFSC Code</dt>
                              <dd className="font-sans text-sm font-extrabold text-slate-900 mt-0.5">{bankIfsc}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Business UPI ID</dt>
                              <dd className="font-sans font-semibold text-slate-800 mt-0.5">{bankUpi}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Settlement Split</dt>
                              <dd className="font-semibold text-emerald-700 mt-0.5">85% Net Partner Payout / 15% Platform Royalty</dd>
                            </div>
                          </dl>
                        </div>
                      )}

                      {kind === 'gst' && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">GST Registration &amp; Trade License</div>
                              <div className="text-base font-bold text-[#0F294A] mt-0.5">{franchise?.garageName || 'Workshop'}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">GSTIN</div>
                              <div className="font-sans text-sm font-extrabold text-slate-900 mt-0.5">{franchise?.gstin || 'Not Registered'}</div>
                            </div>
                          </div>
                          <dl className="grid sm:grid-cols-2 gap-4 text-xs">
                            <div>
                              <dt className="text-slate-500">Trade / Shop Act License No.</dt>
                              <dd className="font-sans font-bold text-slate-900 mt-0.5">{franchise?.tradeLicenseNo || 'Not Provided'}</dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Premises Type &amp; Capacity</dt>
                              <dd className="font-medium text-slate-800 capitalize mt-0.5">
                                {franchise?.premisesType || 'Rented'} · {franchise?.bayCount || 0} Bays
                              </dd>
                            </div>
                            <div className="sm:col-span-2">
                              <dt className="text-slate-500">Principal Place of Business</dt>
                              <dd className="font-medium text-slate-800 mt-0.5">
                                {franchise?.address || '—'}, {franchise?.city || ''}, {franchise?.state || ''} — {franchise?.pincode || ''}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      )}

                      {kind === 'mou' && (
                        <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                            <div className="font-bold text-slate-900 text-sm">
                              Memorandum of Understanding &amp; Service Quality SLA
                            </div>
                            <p>
                              This digital partner agreement is executed between <strong>FIC Complete Car Care Platform (FIC CCCP)</strong> and{' '}
                              <strong>{franchise?.garageName || 'Partner Workshop'}</strong>, represented by{' '}
                              <strong>{franchise?.ownerId?.name || 'Authorized Signatory'}</strong>, operating in Pincode{' '}
                              <span className="font-sans font-bold">{franchise?.pincode || '—'}</span>.
                            </p>
                            <ol className="list-decimal pl-5 space-y-1.5 text-slate-600">
                              <li><strong>Commercial Split:</strong> Partner receives 85% of verified completed service billing; 15% platform royalty applies automatically at settlement.</li>
                              <li><strong>Quality Control &amp; Proof:</strong> Mandatory before/after service photo uploads and 5-point supervisor QC clearance before delivery closure.</li>
                              <li><strong>Transparent Estimates:</strong> Any additional parts or labour beyond base catalog scope requires digital customer approval prior to execution.</li>
                              <li><strong>SLA Compliance:</strong> Adherence to scheduled shop-visit &amp; doorstep ETAs and rapid response on assigned emergency SOS dispatches.</li>
                            </ol>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                            <div>
                              <div className="text-[11px] text-slate-500">Digital Signatory</div>
                              <div className="font-semibold text-slate-900">{franchise?.ownerId?.name || '—'} ({franchise?.ownerId?.email || '—'})</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[11px] text-slate-500">Execution Status</div>
                              <div className={`font-semibold ${franchise?.mouSigned ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {franchise?.mouSigned ? 'Digitally Accepted & Verified' : 'Awaiting Digital Signature'}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Viewer Footer */}
              <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 text-xs shrink-0">
                <div className="text-slate-500 truncate">
                  {kind === 'photo' && allPhotos.length > 1
                    ? `Photo ${photoIndex + 1} of ${allPhotos.length} — use arrows to browse`
                    : 'Previewing document directly over workspace'}
                </div>
                <button
                  type="button"
                  onClick={() => setDocPreview(null)}
                  className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-slate-800 text-white font-semibold transition"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CENTERED DETAILS MODAL (NON-FRANCHISE ITEMS) */}
      {drawerItem && drawerItem.type !== 'product' && drawerItem.type !== 'franchise' && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl max-h-[88vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {drawerItem.type === 'customer'
                    ? 'Customer Profile Details'
                    : drawerItem.type === 'staff'
                    ? 'Staff & Technician Profile'
                    : drawerItem.type === 'sup_qc'
                    ? 'Service Supervisor QC Report'
                    : drawerItem.type === 'sup_ins'
                    ? 'Insurance Supervisor Lead Report'
                    : drawerItem.type === 'service'
                    ? 'Service Catalog Details'
                    : 'Escalation Review'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {drawerItem.type === 'customer'
                    ? drawerItem.data.email || drawerItem.data.phone || 'Registered Customer'
                    : drawerItem.type === 'staff'
                    ? `${drawerItem.data.employeeCode || 'FIC Staff'} • ${String(drawerItem.data.role || '').replace('_', ' ').toUpperCase()}`
                    : drawerItem.type === 'sup_qc'
                    ? `${drawerItem.data.bookingCode || 'Booking'} • ${drawerItem.data.franchiseId?.garageName || 'Workshop'}`
                    : drawerItem.type === 'sup_ins'
                    ? `${drawerItem.data.leadCode || drawerItem.data._id} • ${drawerItem.data.customerName || 'Lead'}`
                    : drawerItem.type === 'service'
                    ? drawerItem.data.categoryName || 'Catalog Item'
                    : drawerItem.data.reportCode || 'Escalation'}
                </p>
              </div>
              <button onClick={() => setDrawerItem(null)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors">
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto divide-y divide-slate-100 text-xs">
              {drawerItem.type === 'escalation' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">Report ID</span>
                      <span className="font-sans font-bold text-slate-900 text-sm mt-0.5 block">{drawerItem.data.reportCode}</span>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">Status</span>
                      <div className="mt-1"><StatusBadge status={drawerItem.data.status || 'open'} /></div>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">Target</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block">{drawerItem.data.targetLabel}</span>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">Issue Category</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block">{drawerItem.data.issueCategory}</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-100">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block mb-1.5">Description</span>
                    <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200 leading-relaxed">{drawerItem.data.description}</p>
                  </div>
                  {drawerItem.data.status === 'open' && (
                    <div className="pt-3">
                      <button
                        onClick={() => handleResolveEscalation(drawerItem.data._id)}
                        className="w-full py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors"
                      >
                        Mark Escalation Resolved
                      </button>
                    </div>
                  )}
                </div>
              )}

              {drawerItem.type === 'customer' && (
                <>
                  <div className="pb-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-base text-slate-900">{drawerItem.data.name}</div>
                      <div className="text-slate-500 mt-0.5">
                        Joined {drawerItem.data.createdAt ? new Date(drawerItem.data.createdAt).toLocaleString() : 'Recently'}
                      </div>
                    </div>
                    <StatusBadge
                      status={resolveUserStatus(drawerItem.data)}
                    />
                  </div>

                  <div className="py-4 space-y-3">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Contact &amp; Location</div>
                    <div className="grid grid-cols-2 gap-4 text-slate-700">
                      <div>
                        <span className="text-slate-400 block">Mobile Number</span>
                        <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{drawerItem.data.phone || '—'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Email Address</span>
                        <span className="font-medium text-slate-900 break-all mt-0.5 block">{drawerItem.data.email || '—'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">City</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">{drawerItem.data.city || 'Not provided'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Service Pincode</span>
                        <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{drawerItem.data.pincode || 'Not provided'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 space-y-3">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Vehicle Details</div>
                    {(() => {
                      const v = drawerItem.data.primaryVehicle || drawerItem.data.vehicles?.[0] || null;
                      const reg = v?.regNumber || v?.registrationNumber || drawerItem.data.vehicleRegNo || '';
                      const label = [v?.make, v?.model].filter(Boolean).join(' ');
                      const fuel = v?.fuelType || drawerItem.data.fuelType || '';
                      return (
                        <div className="grid grid-cols-2 gap-4 text-slate-700">
                          <div>
                            <span className="text-slate-400 block">Primary Vehicle</span>
                            <span className="font-sans font-semibold text-slate-900 mt-0.5 block">
                              {reg ? `${reg}${label ? ` • ${label}` : ''}` : label || 'Not added yet'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Fuel Type</span>
                            <span className="font-semibold text-slate-900 mt-0.5 block">
                              {fuel || (reg ? 'Petrol' : '—')}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {resolveUserStatus(drawerItem.data) !== 'active' && drawerItem.data.statusReason && (
                    <div className="pt-4">
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                        Account {resolveUserStatus(drawerItem.data)} — {drawerItem.data.statusReason}
                      </div>
                    </div>
                  )}

                  {resolveUserStatus(drawerItem.data) !== 'dismissed' && (
                    <div className="pt-4 flex flex-wrap items-center justify-end gap-2">
                      {resolveUserStatus(drawerItem.data) === 'active' ? (
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'user',
                              id: drawerItem.data._id,
                              name: drawerItem.data.name,
                              subtitle: 'Registered Customer',
                              action: 'suspend',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                        >
                          <Ban size={13} strokeWidth={1.75} />
                          <span>Suspend Customer</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'user',
                              id: drawerItem.data._id,
                              name: drawerItem.data.name,
                              subtitle: 'Registered Customer',
                              action: 'reactivate',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>Reactivate Customer</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openGovernanceModal({
                            entityType: 'user',
                            id: drawerItem.data._id,
                            name: drawerItem.data.name,
                            subtitle: 'Registered Customer',
                            action: 'dismiss',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        <UserX size={13} strokeWidth={1.75} />
                        <span>Dismiss Customer</span>
                      </button>
                    </div>
                  )}
                </>
              )}

              {drawerItem.type === 'staff' && (() => {
                const u = drawerItem.data;
                return (
                  <>
                    <div className="pb-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-base text-slate-900">{u.name}</div>
                        <div className="text-slate-500 mt-0.5">
                          {u.designation || String(u.role || '').replace('_', ' ')} • Joined {u.joiningDate || 'Recently'}
                        </div>
                      </div>
                      <StatusBadge status={resolveUserStatus(u)} />
                    </div>

                    <div className="py-4 space-y-3">
                      <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Contact &amp; Identity</div>
                      <div className="grid grid-cols-2 gap-4 text-slate-700">
                        <div>
                          <span className="text-slate-400 block">Mobile Number</span>
                          <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{u.phone || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Official Email</span>
                          <span className="font-medium text-slate-900 break-all mt-0.5 block">{u.email || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Date of Birth / Gender</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">
                            {[u.dob, u.gender].filter(Boolean).join(' • ') || 'Not provided'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Location &amp; PIN</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">
                            {[u.city, u.state, u.pincode].filter(Boolean).join(', ') || 'Not provided'}
                          </span>
                        </div>
                        {u.address && (
                          <div className="col-span-2">
                            <span className="text-slate-400 block">Residential Address</span>
                            <span className="font-medium text-slate-900 mt-0.5 block">{u.address}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="py-4 space-y-3">
                      <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Employment &amp; Assignment</div>
                      <div className="grid grid-cols-2 gap-4 text-slate-700">
                        <div>
                          <span className="text-slate-400 block">Employee Code</span>
                          <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{u.employeeCode || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Employment Type &amp; Shift</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">
                            {[u.employmentType, u.workShift].filter(Boolean).join(' • ') || 'Full-Time'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Assigned Hub / Zone</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">
                            {u.franchiseId?.garageName || u.assignedZone || 'Central Operations'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Experience</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">
                            {u.experienceYears ? `${u.experienceYears} Years` : 'Not specified'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">KYC ID Proof</span>
                          <span className="font-sans font-semibold text-slate-900 mt-0.5 block">
                            {u.idProofType && u.idProofNumber ? `${u.idProofType}: ${u.idProofNumber}` : 'Pending KYC'}
                          </span>
                        </div>
                        {u.role === 'technician' ? (
                          <>
                            <div>
                              <span className="text-slate-400 block">Payout UPI ID</span>
                              <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{u.payoutUpiId || 'Not linked'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Driving License No.</span>
                              <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{u.drivingLicenseNo || 'Not provided'}</span>
                            </div>
                            {Array.isArray(u.skills) && u.skills.length > 0 && (
                              <div className="col-span-2">
                                <span className="text-slate-400 block mb-1">Specializations</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {u.skills.map((sk) => (
                                    <span key={sk} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-[11px]">
                                      {sk}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div>
                              <span className="text-slate-400 block">Reporting Manager</span>
                              <span className="font-semibold text-slate-900 mt-0.5 block">{u.reportingManager || 'Main Admin'}</span>
                            </div>
                            {u.role === 'insurance_sup' && (
                              <div>
                                <span className="text-slate-400 block">IRDAI / POSP License</span>
                                <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{u.irdaiLicenseNo || 'Not provided'}</span>
                              </div>
                            )}
                            {u.role === 'service_sup' && Array.isArray(u.assignedPincodes) && u.assignedPincodes.length > 0 && (
                              <div className="col-span-2">
                                <span className="text-slate-400 block mb-1">Coverage Pincodes</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {u.assignedPincodes.map((pc) => (
                                    <span key={pc} className="font-sans px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200 font-semibold text-[11px]">
                                      {pc}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 space-y-2">
                      <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Emergency Contact</div>
                      <div className="grid grid-cols-3 gap-3 text-slate-700">
                        <div>
                          <span className="text-slate-400 block">Contact Name</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">{u.emergencyContact?.name || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Relationship</span>
                          <span className="font-semibold text-slate-900 mt-0.5 block">{u.emergencyContact?.relation || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Phone</span>
                          <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{u.emergencyContact?.phone || '—'}</span>
                        </div>
                      </div>
                    </div>

                    {resolveUserStatus(u) !== 'active' && u.statusReason && (
                      <div className="pt-4">
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                          Account {resolveUserStatus(u)} — {u.statusReason}
                        </div>
                      </div>
                    )}

                    {resolveUserStatus(u) !== 'dismissed' && (
                      <div className="pt-4 flex flex-wrap items-center justify-end gap-2">
                        {resolveUserStatus(u) === 'active' ? (
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'user',
                                id: u._id,
                                name: u.name,
                                subtitle: String(u.role || '').replace('_', ' '),
                                action: 'suspend',
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                          >
                            <Ban size={13} strokeWidth={1.75} />
                            <span>Suspend Account</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              openGovernanceModal({
                                entityType: 'user',
                                id: u._id,
                                name: u.name,
                                subtitle: String(u.role || '').replace('_', ' '),
                                action: 'reactivate',
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw size={13} strokeWidth={1.75} />
                            <span>Reactivate Account</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            openGovernanceModal({
                              entityType: 'user',
                              id: u._id,
                              name: u.name,
                              subtitle: String(u.role || '').replace('_', ' '),
                              action: 'dismiss',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                        >
                          <UserX size={13} strokeWidth={1.75} />
                          <span>Dismiss Account</span>
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}

              {drawerItem.type === 'sup_qc' && (() => {
                const b = drawerItem.data;
                const techName = b.assignedTechId?.name || b.technicianId?.name || 'Unassigned';
                const vehicle = b.vehicleSnapshot || b.vehicleId || {};
                const deliveryMode = b.serviceMode || b.deliveryMode || 'shop_visit';
                const amount = Number(b.totalAmount || b.price || 0);
                return (
                  <>
                    <div className="pb-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-sans font-bold text-base text-[#0F294A]">{b.bookingCode}</div>
                        <div className="text-slate-500 mt-0.5">{b.serviceId?.serviceName || b.serviceName || 'Car Service'}</div>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="py-4 grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-slate-400 block">Franchise Workshop</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">{b.franchiseId?.garageName || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Assigned Technician</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">{techName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Customer</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">{b.customerId?.name || b.customerName || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Vehicle</span>
                        <span className="font-sans font-semibold text-slate-900 mt-0.5 block">
                          {vehicle.regNumber ? `${vehicle.regNumber}${vehicle.make ? ` (${vehicle.make} ${vehicle.model || ''})` : ''}` : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Delivery Mode</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block capitalize">{String(deliveryMode).replace(/_/g, ' ')}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Booking Total</span>
                        <span className="font-bold text-slate-900 tabular-nums mt-0.5 block">₹{amount.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                    <div className="pt-4 space-y-1.5">
                      <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">Supervisor &amp; QC Remarks</span>
                      <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                        {b.serviceSupRemarks || b.qcNotes || 'QC reviewed and approved by Service Supervisor.'}
                      </p>
                    </div>
                  </>
                );
              })()}

              {drawerItem.type === 'sup_ins' && (() => {
                const l = drawerItem.data;
                const regNo = l.vehicleReg || l.vehicleRegNo || 'N/A';
                const insurer = l.insurerName || l.policyDetails?.insurerPartner || 'Pending';
                const policyNo = l.policyNumber || l.policyDetails?.policyNumber || 'Pending';
                const premium = Number(l.quotedPremium || l.policyDetails?.finalPremium || 0);
                const rewardAmt = Number(l.lockedRewardAmount || 0);
                return (
                  <>
                    <div className="pb-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-sans font-bold text-base text-[#0F294A]">{l.leadCode || l._id}</div>
                        <div className="text-slate-500 mt-0.5">{l.customerName} • {l.customerPhone || 'No phone'}</div>
                      </div>
                      <StatusBadge status={l.status} />
                    </div>
                    <div className="py-4 grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-slate-400 block">Vehicle Registration</span>
                        <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{regNo}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Insurer Partner</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">{insurer}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Policy Number</span>
                        <span className="font-sans font-semibold text-slate-900 mt-0.5 block">{policyNo}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Quoted / Final Premium</span>
                        <span className="font-bold text-slate-900 tabular-nums mt-0.5 block">
                          {premium > 0 ? `₹${premium.toLocaleString('en-IN')}` : 'Pending'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Lead Source / Referrer</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">
                          {l.referredByTechId?.name || l.referredByName || l.source || 'Customer Website'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Locked Tech Referral Reward</span>
                        <span className="font-bold text-emerald-700 tabular-nums mt-0.5 block">
                          {rewardAmt > 0 ? `₹${rewardAmt.toLocaleString('en-IN')}` : 'N/A'}
                        </span>
                      </div>
                    </div>
                    {l.notes && (
                      <div className="pt-4 space-y-1.5">
                        <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">Lead Notes</span>
                        <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">{l.notes}</p>
                      </div>
                    )}
                  </>
                );
              })()}

              {drawerItem.type === 'service' && (
                <>
                  <div className="pb-4 space-y-1">
                    <div className="font-bold text-base text-slate-900">{drawerItem.data.serviceName}</div>
                    <p className="text-slate-600 text-xs leading-relaxed">{drawerItem.data.description || 'Standard FIC CCCP service package.'}</p>
                  </div>
                  <div className="py-4 grid grid-cols-3 gap-4">
                    <div>
                      <span className="text-slate-400 block">Base Price</span>
                      <span className="font-bold text-slate-900 tabular-nums text-sm mt-0.5 block">₹{Number(drawerItem.data.basePrice || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Doorstep Add-on</span>
                      <span className="font-bold text-slate-900 tabular-nums text-sm mt-0.5 block">+₹{Number(drawerItem.data.doorstepCharge || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Est. Duration</span>
                      <span className="font-semibold text-slate-900 tabular-nums text-sm mt-0.5 block">{drawerItem.data.estimatedDurationMins || 90} mins</span>
                    </div>
                  </div>
                  <div className="pt-4 space-y-2">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 block">
                      Available FIC Franchises ({drawerItem.data.availFranchises?.length || 0})
                    </span>
                    <div className="space-y-1.5">
                      {(drawerItem.data.availFranchises || []).map((f) => (
                        <div key={f._id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                          <span className="font-semibold text-[#0F294A]">{f.garageName}</span>
                          <span className="text-slate-500 font-sans text-[11px]">{f.franchiseCode} • {f.city}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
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

      {/* ADD STAFF / TECHNICIAN REGISTRATION MODAL */}
      {showAddStaff && (() => {
        const verifiedFranchises = franchises.filter((f) => f.kycStatus === 'verified');
        const liveCategories = Array.from(
          new Set([
            ...catalog.map((c) => c.categoryName).filter(Boolean),
            'Periodic Maintenance',
            'Engine Diagnostics',
            'AC & Cooling',
            'Brake & Suspension',
            'Electrical & Battery',
            'Foam & Interior Detailing',
            'Roadside Emergency',
          ])
        );
        const liveZoneSuggestions = Array.from(
          new Set([
            'Bengaluru South',
            'Bengaluru East',
            'Bengaluru Metro',
            ...pincodes.map((p) => `${p.city || p.district || ''} (${p.pincode})`.trim()).filter(Boolean),
          ])
        );
        const passwordMismatch = Boolean(newStaff.confirmPassword && newStaff.password !== newStaff.confirmPassword);

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleAddStaff}
              className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/80 shrink-0">
                <div>
                  <h3 className="font-bold text-base text-slate-900">Register Staff / Technician</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Onboard verified supervisors and workshop technicians with operational assignments, KYC, and login access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddStaff(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
                  aria-label="Close registration modal"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <div className="p-6 overflow-y-auto space-y-6">
                {staffFormError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
                    <span>{staffFormError}</span>
                  </div>
                )}

                {/* SECTION 1: ROLE & OPERATIONAL ASSIGNMENT */}
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                      1. Role &amp; Operational Assignment
                    </h4>
                    <span className="font-sans text-[11px] font-semibold text-slate-500">
                      Code: {newStaff.employeeCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { value: 'service_sup', label: 'Service Supervisor', hint: 'Zone QC, bookings & escalations' },
                      { value: 'insurance_sup', label: 'Insurance Supervisor', hint: 'OTP leads, quotes & claims desk' },
                      { value: 'technician', label: 'Workshop Technician', hint: 'Field & bay service execution' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleRoleSwitch(opt.value)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          newStaff.role === opt.value
                            ? 'bg-indigo-50/90 border-[#5B52F0] ring-1 ring-[#5B52F0] dark:bg-indigo-500/15'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-xs font-bold ${newStaff.role === opt.value ? 'text-[#4F46E5] dark:text-indigo-300' : 'text-slate-900'}`}>
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{opt.hint}</div>
                      </button>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Employee Code *</label>
                      <input
                        value={newStaff.employeeCode}
                        onChange={(e) => setNewStaff({ ...newStaff, employeeCode: e.target.value.toUpperCase().slice(0, 24) })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Designation / Title *</label>
                      <input
                        placeholder="e.g. Senior Car Technician"
                        value={newStaff.designation}
                        onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })}
                        maxLength={60}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    {newStaff.role === 'technician' ? (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Franchise Hub *</label>
                        <select
                          value={newStaff.franchiseId}
                          onChange={(e) => setNewStaff({ ...newStaff, franchiseId: e.target.value })}
                          required={verifiedFranchises.length > 0}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option value="">Select verified workshop...</option>
                          {verifiedFranchises.map((f) => (
                            <option key={f._id} value={f._id}>
                              {f.garageName} ({f.franchiseCode || f.city})
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Operating Zone *</label>
                        <input
                          list="fic-zone-options"
                          placeholder="e.g. Bengaluru South"
                          value={newStaff.assignedZone}
                          onChange={(e) => setNewStaff({ ...newStaff, assignedZone: e.target.value })}
                          maxLength={50}
                          required
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <datalist id="fic-zone-options">
                          {liveZoneSuggestions.map((z) => (
                            <option key={z} value={z} />
                          ))}
                        </datalist>
                      </div>
                    )}
                  </div>

                  {/* Role-specific dynamic fields */}
                  {newStaff.role === 'technician' && (
                    <div className="space-y-3 pt-1">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Payout UPI ID (for referral rewards)
                          </label>
                          <input
                            placeholder="e.g. rajesh.tech@okicici"
                            value={newStaff.payoutUpiId}
                            onChange={(e) => setNewStaff({ ...newStaff, payoutUpiId: e.target.value })}
                            maxLength={60}
                            pattern="^[\w.\-]{2,50}@[a-zA-Z]{2,20}$"
                            title="Valid UPI ID (e.g. name@okicici)"
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Driving License Number (for doorstep visits)
                          </label>
                          <input
                            placeholder="e.g. KA0320180044120"
                            value={newStaff.drivingLicenseNo}
                            onChange={(e) => setNewStaff({ ...newStaff, drivingLicenseNo: e.target.value.toUpperCase().slice(0, 24) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans uppercase"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Service Specializations * (select all applicable)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {liveCategories.map((skill) => {
                            const selected = newStaff.skills.includes(skill);
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => toggleStaffSkill(skill)}
                                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#5B52F0] text-white border-[#5B52F0]'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                                }`}
                              >
                                {skill}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {newStaff.role === 'service_sup' && (
                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Reporting Manager</label>
                        <input
                          placeholder="e.g. Rajeshwari Iyer"
                          value={newStaff.reportingManager}
                          onChange={(e) => setNewStaff({ ...newStaff, reportingManager: e.target.value })}
                          maxLength={60}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Coverage Pincodes (from active zones)
                        </label>
                        <div className="flex flex-wrap gap-1.5 min-h-[38px] p-1.5 rounded-xl border border-slate-200 bg-slate-50/70">
                          {pincodes.length === 0 ? (
                            <span className="text-[11px] text-slate-400 px-1.5 py-1">No active pincodes configured</span>
                          ) : (
                            pincodes.map((pc) => {
                              const picked = newStaff.assignedPincodes.includes(pc.pincode);
                              return (
                                <button
                                  key={pc._id || pc.pincode}
                                  type="button"
                                  onClick={() => toggleStaffPincode(pc.pincode)}
                                  className={`font-sans px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    picked
                                      ? 'bg-[#5B52F0] text-white border-[#5B52F0]'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                                  }`}
                                >
                                  {pc.pincode}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {newStaff.role === 'insurance_sup' && (
                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          IRDAI / POSP License Number *
                        </label>
                        <input
                          placeholder="e.g. POSP-2026-44812"
                          value={newStaff.irdaiLicenseNo}
                          onChange={(e) => setNewStaff({ ...newStaff, irdaiLicenseNo: e.target.value.toUpperCase().slice(0, 30) })}
                          required
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans uppercase"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Reporting Manager</label>
                        <input
                          placeholder="e.g. Rajeshwari Iyer"
                          value={newStaff.reportingManager}
                          onChange={(e) => setNewStaff({ ...newStaff, reportingManager: e.target.value })}
                          maxLength={60}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* SECTION 2: PERSONAL, ADDRESS & EMERGENCY CONTACT */}
                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 border-b border-slate-100 pb-2">
                    2. Personal, Address &amp; Emergency Contact
                  </h4>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                      <input
                        placeholder="e.g. Karthik Nair"
                        value={newStaff.name}
                        onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                        minLength={3}
                        maxLength={50}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email Address *</label>
                      <input
                        type="email"
                        placeholder="name@ficcccp.in"
                        value={newStaff.email}
                        onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                        maxLength={80}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                      <input
                        type="date"
                        value={newStaff.dob}
                        onChange={(e) => setNewStaff({ ...newStaff, dob: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                      <select
                        value={newStaff.gender}
                        onChange={(e) => setNewStaff({ ...newStaff, gender: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                      <input
                        placeholder="e.g. Bengaluru"
                        value={newStaff.city}
                        onChange={(e) => setNewStaff({ ...newStaff, city: e.target.value })}
                        maxLength={50}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit PIN Code *</label>
                      <input
                        placeholder="560038"
                        value={newStaff.pincode}
                        onChange={(e) => setNewStaff({ ...newStaff, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                        maxLength={6}
                        pattern="^\d{6}$"
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Address *</label>
                      <input
                        placeholder="House / Flat, Street, Locality"
                        value={newStaff.address}
                        onChange={(e) => setNewStaff({ ...newStaff, address: e.target.value })}
                        maxLength={180}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                      <input
                        placeholder="Karnataka"
                        value={newStaff.state}
                        onChange={(e) => setNewStaff({ ...newStaff, state: e.target.value })}
                        maxLength={50}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Name *</label>
                      <input
                        placeholder="e.g. Ramesh Nair"
                        value={newStaff.emergencyContactName}
                        onChange={(e) => setNewStaff({ ...newStaff, emergencyContactName: e.target.value })}
                        maxLength={50}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship</label>
                      <select
                        value={newStaff.emergencyContactRelation}
                        onChange={(e) => setNewStaff({ ...newStaff, emergencyContactRelation: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>Family</option>
                        <option>Spouse</option>
                        <option>Parent</option>
                        <option>Sibling</option>
                        <option>Friend</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Phone *</label>
                      <input
                        placeholder="10-digit mobile"
                        value={newStaff.emergencyContactPhone}
                        onChange={(e) =>
                          setNewStaff({ ...newStaff, emergencyContactPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                        }
                        maxLength={10}
                        pattern="^[6-9][0-9]{9}$"
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 3: EMPLOYMENT & GOVERNMENT KYC */}
                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 border-b border-slate-100 pb-2">
                    3. Employment Terms &amp; Government KYC
                  </h4>

                  <div className="grid sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
                      <select
                        value={newStaff.employmentType}
                        onChange={(e) => setNewStaff({ ...newStaff, employmentType: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>Full-Time</option>
                        <option>Contract</option>
                        <option>Part-Time</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Work Shift</label>
                      <select
                        value={newStaff.workShift}
                        onChange={(e) => setNewStaff({ ...newStaff, workShift: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>General (9 AM - 6 PM)</option>
                        <option>Morning (8 AM - 5 PM)</option>
                        <option>Evening (12 PM - 9 PM)</option>
                        <option>Rotational</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Joining Date *</label>
                      <input
                        type="date"
                        value={newStaff.joiningDate}
                        onChange={(e) => setNewStaff({ ...newStaff, joiningDate: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years) *</label>
                      <input
                        type="number"
                        min={0}
                        max={45}
                        value={newStaff.experienceYears}
                        onChange={(e) => setNewStaff({ ...newStaff, experienceYears: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Government ID Type *</label>
                      <select
                        value={newStaff.idProofType}
                        onChange={(e) => setNewStaff({ ...newStaff, idProofType: e.target.value, idProofNumber: '' })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="Aadhaar">Aadhaar Card (12 Digits)</option>
                        <option value="PAN">PAN Card (10 Characters)</option>
                        <option value="Driving License">Driving License</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {newStaff.idProofType} Number *
                      </label>
                      <input
                        placeholder={
                          newStaff.idProofType === 'Aadhaar'
                            ? '12-digit Aadhaar number'
                            : newStaff.idProofType === 'PAN'
                            ? 'e.g. ABCDE1234F'
                            : 'e.g. KA0320180044120'
                        }
                        value={newStaff.idProofNumber}
                        onChange={(e) =>
                          setNewStaff({
                            ...newStaff,
                            idProofNumber:
                              newStaff.idProofType === 'Aadhaar'
                                ? e.target.value.replace(/\D/g, '').slice(0, 12)
                                : e.target.value.toUpperCase().slice(0, 20),
                          })
                        }
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-sans uppercase"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 4: PORTAL LOGIN CREDENTIALS */}
                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 border-b border-slate-100 pb-2">
                    4. Portal Login Credentials
                  </h4>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Password * (8–32 chars)</label>
                      <div className="relative">
                        <input
                          type={showStaffPwd ? 'text' : 'password'}
                          placeholder="Min 8 chars, 1 letter & 1 number"
                          value={newStaff.password}
                          onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                          minLength={8}
                          maxLength={32}
                          pattern="^(?=.*[A-Za-z])(?=.*\d).{8,32}$"
                          title="8-32 characters with at least 1 letter and 1 number"
                          required
                          className="w-full px-3 pr-9 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowStaffPwd((s) => !s)}
                          className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                          aria-label={showStaffPwd ? 'Hide password' : 'Show password'}
                        >
                          {showStaffPwd ? <EyeOff size={15} strokeWidth={1.75} /> : <Eye size={15} strokeWidth={1.75} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                      <input
                        type={showStaffPwd ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        value={newStaff.confirmPassword}
                        onChange={(e) => setNewStaff({ ...newStaff, confirmPassword: e.target.value })}
                        required
                        className={`w-full px-3 py-2 rounded-xl border text-sm ${
                          passwordMismatch ? 'border-rose-400 focus:ring-rose-500' : 'border-slate-300'
                        }`}
                      />
                      {passwordMismatch && (
                        <p className="text-[11px] text-rose-600 mt-1 font-medium">Passwords do not match.</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Account Status</label>
                      <select
                        value={newStaff.isActive ? 'active' : 'inactive'}
                        onChange={(e) => setNewStaff({ ...newStaff, isActive: e.target.value === 'active' })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="active">Active (Immediate Portal Access)</option>
                        <option value="inactive">Suspended (Hold Access)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer Actions */}
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddStaff(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={staffSubmitting || passwordMismatch}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B52F0] to-[#6E3FF3] hover:from-[#4F46E5] hover:to-[#5B21B6] disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
                >
                  {staffSubmitting ? 'Creating Account...' : 'Create Staff Account'}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* ACCOUNT GOVERNANCE CONFIRMATION MODAL (SUSPEND / REACTIVATE / DISMISS) */}
      {governanceModal && (
        <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmGovernance}
            className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                    governanceModal.action === 'dismiss'
                      ? 'bg-rose-100 text-rose-700'
                      : governanceModal.action === 'suspend'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {governanceModal.action === 'dismiss' ? (
                    <UserX size={18} strokeWidth={1.75} />
                  ) : governanceModal.action === 'suspend' ? (
                    <Ban size={18} strokeWidth={1.75} />
                  ) : (
                    <RotateCcw size={18} strokeWidth={1.75} />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 capitalize">
                    {governanceModal.action === 'dismiss'
                      ? 'Dismiss Account'
                      : governanceModal.action === 'suspend'
                      ? 'Suspend Account'
                      : 'Reactivate Account'}
                  </h3>
                  <p className="text-[11px] text-slate-500">{governanceModal.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGovernanceModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-sm text-slate-900">{governanceModal.name}</div>
                <p className="text-slate-600 leading-relaxed">
                  {governanceModal.action === 'dismiss'
                    ? 'Dismissing permanently revokes portal login and marks this account as terminated in the audit log.'
                    : governanceModal.action === 'suspend'
                    ? 'Suspending immediately blocks portal login and active sessions until you reactivate the account.'
                    : 'Reactivating restores portal login access immediately for this account.'}
                </p>
              </div>

              {governanceError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {governanceError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  {governanceModal.action === 'reactivate' ? 'Remarks (Optional)' : 'Reason / Remarks *'}
                </label>
                <textarea
                  rows={3}
                  value={governanceReason}
                  onChange={(e) => setGovernanceReason(e.target.value)}
                  maxLength={240}
                  required={governanceModal.action !== 'reactivate'}
                  placeholder={
                    governanceModal.action === 'dismiss'
                      ? 'e.g. Contract terminated / repeated SLA breach'
                      : governanceModal.action === 'suspend'
                      ? 'e.g. Pending compliance review / customer escalation'
                      : 'e.g. Compliance cleared, restoring access'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/80 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setGovernanceModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={governanceBusy}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 cursor-pointer ${
                  governanceModal.action === 'dismiss'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : governanceModal.action === 'suspend'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {governanceBusy
                  ? 'Updating...'
                  : governanceModal.action === 'dismiss'
                  ? 'Confirm Dismiss'
                  : governanceModal.action === 'suspend'
                  ? 'Confirm Suspend'
                  : 'Confirm Reactivate'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
