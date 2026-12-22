import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Clipboard,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calculator,
  Car,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  FileCheck2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sun,
  Trash2,
  Upload,
  UserCircle,
  Users,
  X,
} from 'lucide-react-native';
import {
  clearSession,
  createLead,
  fetchDailyReports,
  fetchLeads,
  fetchNotifications,
  loadSession,
  submitDailyReport,
  updateLead,
  uploadPolicyDocument,
} from './api/insuranceApi';
import {
  SEED_CLAIMS,
  SEED_GARAGE_LEADS,
  SEED_PROFILE,
  SEED_REFERRALS,
} from './data/seedData';
import { LoginScreen } from './screens/LoginScreen';
import { darkTheme, formatINR, lightTheme } from './theme/tokens';
import {
  ADD_ONS,
  CLAIM_STAGES,
  ClaimStage,
  ClaimType,
  DailyReport,
  DeskHealth,
  DeskNotification,
  FuelType,
  GarageCrossLead,
  INSPECTION_STATUSES,
  InspectionStatus,
  InsuranceClaim,
  InsuranceLead,
  LeadStage,
  PARTNER_INSURERS,
  PLAN_TYPES,
  PlanType,
  PolicyType,
  STAGE_META,
  STAGE_ORDER,
  ScreenKey,
  SharedVia,
  StaffReferral,
  SupervisorProfile,
  getDaysUntil,
} from './types/insurance';

const SCREEN_META: Record<ScreenKey, { title: string; subtitle: string }> = {
  overview: { title: 'Dashboard', subtitle: 'Live Insurance Desk' },
  leads: { title: 'Insurance Leads', subtitle: 'Queue & Workspace' },
  policies: { title: 'Issued Policies', subtitle: 'Active Car Policies' },
  renewals: { title: 'Renewals', subtitle: 'Expiring & Lapsed' },
  claims: { title: 'Claims', subtitle: 'Assistance Desk' },
  referrals: { title: 'Staff Referrals', subtitle: 'Technician Rewards' },
  'service-leads': { title: 'Garage Leads', subtitle: 'Workshop Cross-Leads' },
  advisor: { title: 'Price Calculator', subtitle: 'IDV & Premium Estimator' },
  reports: { title: 'Daily Reports', subtitle: 'Admin Sync & Metrics' },
  profile: { title: 'My Profile', subtitle: 'Supervisor Account' },
};

const DRAWER_SECTIONS: { heading: string; items: { key: ScreenKey; label: string; icon: any }[] }[] = [
  {
    heading: 'Overview',
    items: [{ key: 'overview', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Policies',
    items: [
      { key: 'leads', label: 'Insurance Leads', icon: ClipboardList },
      { key: 'policies', label: 'Issued Policies', icon: FileCheck2 },
      { key: 'renewals', label: 'Renewals', icon: Clock },
    ],
  },
  {
    heading: 'Claims & Referrals',
    items: [
      { key: 'claims', label: 'Claims', icon: Shield },
      { key: 'referrals', label: 'Staff Referrals', icon: Users },
      { key: 'service-leads', label: 'Garage Leads', icon: Car },
    ],
  },
  {
    heading: 'Tools & Reports',
    items: [
      { key: 'advisor', label: 'Price Calculator', icon: Calculator },
      { key: 'reports', label: 'Daily Reports', icon: BarChart3 },
    ],
  },
  {
    heading: 'Account',
    items: [{ key: 'profile', label: 'My Profile', icon: UserCircle }],
  },
];

const OTP_CHECKLIST = [
  'Greet customer',
  'Inform about OTP',
  'Confirm plan & price',
  'Entered in insurer app',
];

const BOTTLENECK_TAGS = [
  'Inspection Pending',
  'OTP Delayed',
  'Payment Pending',
  'Insurer Portal Slow',
  'Docs Incomplete',
];

const INITIAL_NEW_LEAD = {
  customerName: '',
  phone: '',
  regNumber: '',
  carMake: '',
  carModel: '',
  carVariant: '',
  fuelType: 'Petrol' as FuelType,
  regYear: '2023',
  rtoCode: 'KA-01',
  policyType: 'Renewal' as PolicyType,
  previousExpiryDate: '2026-12-30',
  claimMadeLastYear: false,
  ncbPercent: '20',
  source: 'Website Quote Form',
  notes: '',
};

const INITIAL_NEW_CLAIM = {
  customerName: '',
  phone: '',
  regNumber: '',
  policyNumber: '',
  insurer: 'ICICI Lombard',
  claimType: 'Cashless' as ClaimType,
  incidentDate: '2026-12-22',
  workshop: 'FIC Hub Indiranagar',
  estimatedAmount: '',
  description: '',
  stage: 'Intimated' as ClaimStage,
};

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const theme = isDark ? darkTheme : lightTheme;

  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<SupervisorProfile>(SEED_PROFILE);
  const [offlineMode, setOfflineMode] = useState(false);

  const [activeScreen, setActiveScreen] = useState<ScreenKey>('overview');
  const [history, setHistory] = useState<ScreenKey[]>([]);
  const lastBackPressRef = useRef(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');

  const [leads, setLeads] = useState<InsuranceLead[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>(SEED_CLAIMS);
  const [referrals] = useState<StaffReferral[]>(SEED_REFERRALS);
  const [garageLeads, setGarageLeads] = useState<GarageCrossLead[]>(SEED_GARAGE_LEADS);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [notifications, setNotifications] = useState<DeskNotification[]>([]);

  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState('');

  // Leads screen state
  const [leadSearch, setLeadSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [leadsViewMode, setLeadsViewMode] = useState<'list' | 'board'>('list');

  // Policies search
  const [policySearch, setPolicySearch] = useState('');

  // Lead workspace drawer
  const [selectedLead, setSelectedLead] = useState<InsuranceLead | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'details' | 'quote' | 'otp' | 'issue'>('details');
  const [otpChecks, setOtpChecks] = useState<boolean[]>([false, false, false, false]);
  const [otpNoteDraft, setOtpNoteDraft] = useState('');
  const [policyNoDraft, setPolicyNoDraft] = useState('');
  const [earningsDraft, setEarningsDraft] = useState('');
  const [nextExpiryDraft, setNextExpiryDraft] = useState('2027-12-22');
  const [sharedViaDraft, setSharedViaDraft] = useState<SharedVia>('WhatsApp');
  const [quoteInsurer, setQuoteInsurer] = useState(PARTNER_INSURERS[0]);
  const [quotePlan, setQuotePlan] = useState<PlanType>('Zero-Dep');
  const [quoteIdv, setQuoteIdv] = useState('850000');
  const [quotePremium, setQuotePremium] = useState('');
  const [quoteInspection, setQuoteInspection] = useState<InspectionStatus>('Not Required');
  const [quoteAddOns, setQuoteAddOns] = useState<string[]>(['Zero Depreciation']);

  // Modals
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState(INITIAL_NEW_LEAD);
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const [newClaimForm, setNewClaimForm] = useState(INITIAL_NEW_CLAIM);

  // Price calculator state
  const [calcValue, setCalcValue] = useState('900000');
  const [calcAge, setCalcAge] = useState('2');
  const [calcNcb, setCalcNcb] = useState('20');
  const [calcAddOns, setCalcAddOns] = useState<string[]>(['Zero Depreciation', 'Roadside Assistance']);

  // Daily report draft
  const [deskHealth, setDeskHealth] = useState<DeskHealth>('On Track');
  const [selectedBottlenecks, setSelectedBottlenecks] = useState<string[]>([]);
  const [highlights, setHighlights] = useState('');
  const [adminAction, setAdminAction] = useState('');
  const [urgentReview, setUrgentReview] = useState(false);
  const [nextDayPlan, setNextDayPlan] = useState('');
  const [remarks, setRemarks] = useState('');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  // Profile edit state
  const [editName, setEditName] = useState(SEED_PROFILE.displayName);
  const [editPhone, setEditPhone] = useState(SEED_PROFILE.phone);
  const [editHub, setEditHub] = useState(SEED_PROFILE.hubName);
  const [editCode, setEditCode] = useState(SEED_PROFILE.employeeCode);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const syncAll = useCallback(async () => {
    setSyncing(true);
    try {
      const [leadsRes, reportsRes, notifRes] = await Promise.all([
        fetchLeads(),
        fetchDailyReports(),
        fetchNotifications(),
      ]);
      setLeads(leadsRes.data);
      setReports(reportsRes.data);
      setNotifications(notifRes.data);
      setOfflineMode(Boolean(leadsRes.offline));
      showToast(leadsRes.offline ? 'Synced with local cache (offline).' : 'Live desk synced.');
    } finally {
      setSyncing(false);
    }
  }, [showToast]);

  useEffect(() => {
    (async () => {
      const session = await loadSession();
      if (session.token && session.profile) {
        setToken(session.token);
        setProfile(session.profile);
        setEditName(session.profile.displayName);
        setEditPhone(session.profile.phone);
        setEditHub(session.profile.hubName);
        setEditCode(session.profile.employeeCode);
      }
      setBooting(false);
    })();
  }, []);

  useEffect(() => {
    if (token) {
      syncAll();
    }
  }, [token, syncAll]);

  const navigateTo = useCallback((screen: ScreenKey) => {
    setDrawerOpen(false);
    setSearchModalOpen(false);
    if (screen === activeScreen) return;
    setHistory(prev => [...prev.slice(-8), activeScreen]);
    setActiveScreen(screen);
  }, [activeScreen]);

  // Smart Android BackHandler: close modals -> previous tab -> double-back quit on Dashboard
  useEffect(() => {
    const onBack = () => {
      if (selectedLead) {
        setSelectedLead(null);
        return true;
      }
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (searchModalOpen) {
        setSearchModalOpen(false);
        return true;
      }
      if (notifModalOpen) {
        setNotifModalOpen(false);
        return true;
      }
      if (newLeadOpen) {
        setNewLeadOpen(false);
        return true;
      }
      if (newClaimOpen) {
        setNewClaimOpen(false);
        return true;
      }
      if (history.length > 0) {
        const prev = history[history.length - 1];
        setHistory(h => h.slice(0, -1));
        setActiveScreen(prev);
        return true;
      }
      if (activeScreen !== 'overview') {
        setActiveScreen('overview');
        return true;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        Alert.alert('Exit App', 'Do you want to quit the Insurance Supervisor app?', [
          { text: 'No', style: 'cancel' },
          { text: 'Yes', style: 'destructive', onPress: () => BackHandler.exitApp() },
        ]);
        return true;
      }
      lastBackPressRef.current = now;
      showToast('Press back again to exit.');
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [
    selectedLead,
    drawerOpen,
    searchModalOpen,
    notifModalOpen,
    newLeadOpen,
    newClaimOpen,
    history,
    activeScreen,
    showToast,
  ]);

  const openLeadWorkspace = (lead: InsuranceLead, initialTab: 'details' | 'quote' | 'otp' | 'issue' = 'details') => {
    setSelectedLead(lead);
    setWorkspaceTab(initialTab);
    setOtpChecks([false, false, false, false]);
    setOtpNoteDraft(lead.otpCallNote || '');
    setPolicyNoDraft(lead.policyNumber || '');
    setEarningsDraft(lead.ficEarnings ? String(lead.ficEarnings) : '');
    setNextExpiryDraft(lead.nextExpiryDate || '2027-12-22');
    setSharedViaDraft(lead.sharedVia || 'WhatsApp');
    setQuoteInsurer(lead.insurer || PARTNER_INSURERS[0]);
    setQuotePlan(lead.planType || 'Zero-Dep');
    setQuoteIdv(lead.idvAmount ? String(lead.idvAmount) : '850000');
    setQuotePremium(lead.quotedPremium ? String(lead.quotedPremium) : '');
    setQuoteInspection(lead.inspectionStatus || 'Not Required');
    setQuoteAddOns(lead.addOns || ['Zero Depreciation']);
  };

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Insurance Desk?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await clearSession();
          setToken(null);
          setDrawerOpen(false);
          setActiveScreen('overview');
          setHistory([]);
        },
      },
    ]);
  };

  const dialCustomer = (phone: string) => {
    const clean = phone.replace(/[^0-9+]/g, '');
    if (!clean) return;
    Linking.openURL(`tel:${clean}`).catch(() => showToast('Unable to open dialer.'));
  };

  const openWhatsApp = (phone: string, text?: string) => {
    const clean = phone.replace(/[^0-9]/g, '');
    const withCode = clean.length === 10 ? `91${clean}` : clean;
    const msg = text ? `?text=${encodeURIComponent(text)}` : '';
    Linking.openURL(`https://wa.me/${withCode}${msg}`).catch(() => showToast('Unable to open WhatsApp.'));
  };

  const copyText = (text: string, label = 'Copied to clipboard') => {
    Clipboard.setString(text);
    showToast(label);
  };

  // KPI calculations
  const activeLeads = useMemo(() => leads.filter(l => l.stage !== 'policy_issued'), [leads]);
  const issuedPolicies = useMemo(() => leads.filter(l => l.stage === 'policy_issued'), [leads]);
  const renewalLeads = useMemo(
    () => leads.filter(l => l.policyType === 'Renewal' || l.policyType === 'Expired'),
    [leads],
  );
  const totalEarnings = useMemo(
    () => issuedPolicies.reduce((sum, l) => sum + (l.ficEarnings || 0), 0),
    [issuedPolicies],
  );
  const totalPremium = useMemo(
    () => issuedPolicies.reduce((sum, l) => sum + (l.quotedPremium || 0), 0),
    [issuedPolicies],
  );
  const unreadNotifs = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter(l => {
      if (stageFilter !== 'all' && l.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.regNumber.toLowerCase().includes(q) ||
        `${l.carMake} ${l.carModel}`.toLowerCase().includes(q)
      );
    });
  }, [leads, leadSearch, stageFilter]);

  const filteredPolicies = useMemo(() => {
    const q = policySearch.trim().toLowerCase();
    return issuedPolicies.filter(l => {
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.regNumber.toLowerCase().includes(q) ||
        (l.policyNumber || '').toLowerCase().includes(q) ||
        (l.insurer || '').toLowerCase().includes(q)
      );
    });
  }, [issuedPolicies, policySearch]);

  // Save Lead updates helper
  const patchSelectedLead = async (updates: Partial<InsuranceLead>, msg: string) => {
    if (!selectedLead) return;
    const updated: InsuranceLead = { ...selectedLead, ...updates, updatedAt: new Date().toISOString() };
    setLeads(prev => prev.map(l => (l.id === selectedLead.id ? updated : l)));
    setSelectedLead(updated);
    await updateLead(selectedLead.id, updates);
    showToast(msg);
  };

  const handleDeleteLead = (lead: InsuranceLead) => {
    Alert.alert('Delete Lead', `Remove ${lead.customerName} (${lead.regNumber}) from the queue?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setLeads(prev => prev.filter(l => l.id !== lead.id));
          setSelectedLead(null);
          showToast('Lead removed.');
        },
      },
    ]);
  };

  const handleCreateLead = async () => {
    if (!newLeadForm.customerName.trim() || !newLeadForm.phone.trim() || !newLeadForm.regNumber.trim()) {
      Alert.alert('Missing Details', 'Enter customer name, 10-digit phone, and registration number.');
      return;
    }
    const ncb = newLeadForm.claimMadeLastYear ? 0 : Number(newLeadForm.ncbPercent || 0);
    const res = await createLead({
      customerName: newLeadForm.customerName.trim(),
      phone: newLeadForm.phone.trim(),
      regNumber: newLeadForm.regNumber.trim().toUpperCase(),
      carMake: newLeadForm.carMake.trim() || 'Car',
      carModel: newLeadForm.carModel.trim() || 'Model',
      carVariant: newLeadForm.carVariant.trim(),
      fuelType: newLeadForm.fuelType,
      regYear: newLeadForm.regYear,
      rtoCode: newLeadForm.rtoCode.toUpperCase(),
      policyType: newLeadForm.policyType,
      previousExpiryDate: newLeadForm.previousExpiryDate,
      claimMadeLastYear: newLeadForm.claimMadeLastYear,
      ncbPercent: ncb,
      source: newLeadForm.source,
      stage: 'new_details',
      notes: newLeadForm.notes,
    });
    setLeads(prev => [res.data, ...prev]);
    setNewLeadOpen(false);
    setNewLeadForm(INITIAL_NEW_LEAD);
    showToast(res.message);
  };

  const handleCreateClaim = () => {
    if (!newClaimForm.customerName.trim() || !newClaimForm.regNumber.trim()) {
      Alert.alert('Missing Details', 'Enter customer name and registration number.');
      return;
    }
    const claim: InsuranceClaim = {
      id: `CLM-${Math.floor(210 + Math.random() * 789)}`,
      customerName: newClaimForm.customerName.trim(),
      phone: newClaimForm.phone.trim(),
      regNumber: newClaimForm.regNumber.trim().toUpperCase(),
      policyNumber: newClaimForm.policyNumber.trim() || 'PENDING',
      insurer: newClaimForm.insurer,
      claimType: newClaimForm.claimType,
      stage: newClaimForm.stage,
      incidentDate: newClaimForm.incidentDate,
      workshop: newClaimForm.workshop,
      estimatedAmount: Number(newClaimForm.estimatedAmount || 0),
      description: newClaimForm.description,
      createdAt: new Date().toISOString(),
    };
    setClaims(prev => [claim, ...prev]);
    setNewClaimOpen(false);
    setNewClaimForm(INITIAL_NEW_CLAIM);
    showToast('Claim logged.');
  };

  const handleConvertGarageLead = async (gl: GarageCrossLead) => {
    const res = await createLead({
      customerName: gl.customerName,
      phone: gl.phone,
      regNumber: gl.regNumber,
      carMake: gl.carMake,
      carModel: gl.carModel,
      fuelType: 'Petrol',
      regYear: '2022',
      rtoCode: gl.regNumber.slice(0, 5),
      policyType: gl.daysUntilExpiry <= 0 ? 'Expired' : 'Renewal',
      previousExpiryDate: gl.policyExpiryDate,
      claimMadeLastYear: false,
      ncbPercent: 20,
      source: 'Service-to-Insurance',
      stage: 'new_details',
      notes: `Converted from ${gl.garageName} service on ${gl.serviceDate}.`,
    });
    setLeads(prev => [res.data, ...prev]);
    setGarageLeads(prev => prev.map(g => (g.id === gl.id ? { ...g, converted: true } : g)));
    showToast('Garage lead moved to Insurance Leads.');
  };

  const handleSubmitReport = async () => {
    const refCredits = referrals.filter(r => r.payoutStatus === 'credited').reduce((s, r) => s + r.rewardAmount, 0);
    const report: DailyReport = {
      id: `RPT-${new Date().toISOString().slice(0, 10)}-${Math.floor(Math.random() * 90 + 10)}`,
      reportDate: new Date().toISOString().slice(0, 10),
      leadsHandled: leads.length,
      otpCallsCompleted: leads.reduce((s, l) => s + (l.otpCallCount || 0), 0),
      quotesShared: leads.filter(l => ['quote_shared', 'payment_completed', 'policy_issued'].includes(l.stage)).length,
      policiesIssued: issuedPolicies.length,
      claimsAssisted: claims.length,
      cashlessClaims: claims.filter(c => c.claimType === 'Cashless').length,
      reimbursementClaims: claims.filter(c => c.claimType === 'Reimbursement').length,
      serviceCrossLeadsContacted: garageLeads.filter(g => g.converted).length,
      lapsedInspectionsPending: leads.filter(l => l.inspectionStatus === 'Photos Requested' || l.inspectionStatus === 'Awaiting Insurer Photo Approval').length,
      renewalsExpiring7Days: renewalLeads.filter(l => {
        const d = getDaysUntil(l.previousExpiryDate);
        return d !== null && d <= 7;
      }).length,
      totalPremium,
      totalFicEarnings: totalEarnings,
      referralRewardsCredited: refCredits,
      netFicEarnings: totalEarnings - refCredits,
      deskHealth,
      bottleneckTags: selectedBottlenecks,
      highlights: highlights || 'Daily insurance desk update.',
      adminActionRequired: adminAction || 'None',
      urgentReview,
      nextDayPlan: nextDayPlan || 'Follow up pending OTP calls and renewals.',
      remarks,
      submittedAt: new Date().toISOString(),
    };
    const res = await submitDailyReport(report);
    setReports(prev => [report, ...prev]);
    setHighlights('');
    setAdminAction('');
    setNextDayPlan('');
    setRemarks('');
    showToast(res.message);
  };

  // Price Calculator math
  const calcResult = useMemo(() => {
    const val = Number(calcValue || 0);
    const age = Number(calcAge || 0);
    const ncb = Number(calcNcb || 0);
    const dep = Math.min(0.5, age * 0.1);
    const idv = Math.round(val * (1 - dep));
    const baseOd = Math.round(idv * 0.021);
    const ncbDiscount = Math.round(baseOd * (ncb / 100));
    const addOnCost = calcAddOns.length * 1450;
    const tp = 3416;
    const low = Math.max(4500, baseOd - ncbDiscount + addOnCost + tp - 1200);
    const high = low + 3400;
    return { idv, baseOd, ncbDiscount, addOnCost, tp, low, high };
  }, [calcValue, calcAge, calcNcb, calcAddOns]);

  if (booting) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.brand} />
      </View>
    );
  }

  if (!token) {
    return (
      <>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />
        <LoginScreen
          theme={theme}
          onLoginSuccess={(tok, prof, off) => {
            setToken(tok);
            setProfile(prof);
            setEditName(prof.displayName);
            setEditPhone(prof.phone);
            setEditHub(prof.hubName);
            setEditCode(prof.employeeCode);
            setOfflineMode(Boolean(off));
          }}
        />
      </>
    );
  }

  const initials = (profile.displayName || 'IS')
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderActionBar = () => (
    <View style={[styles.actionBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.actionBarSummary, { color: theme.textMuted }]}>
        Live Desk · <Text style={styles.mono}>{leads.length}</Text> leads ·{' '}
        <Text style={styles.mono}>{issuedPolicies.length}</Text> issued ·{' '}
        <Text style={styles.mono}>{claims.length}</Text> claims
        {offlineMode ? ' · Offline' : ''}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actionRow}>
        <TouchableOpacity
          onPress={syncAll}
          style={[styles.actionChip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
        >
          <RefreshCw size={14} color={theme.text} strokeWidth={1.75} />
          <Text style={[styles.actionChipText, { color: theme.text }]}>Sync Queue</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigateTo('reports')}
          style={[styles.actionChip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
        >
          <BarChart3 size={14} color={theme.text} strokeWidth={1.75} />
          <Text style={[styles.actionChipText, { color: theme.text }]}>Daily Report</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setNewClaimOpen(true)}
          style={[styles.actionChip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
        >
          <Shield size={14} color={theme.text} strokeWidth={1.75} />
          <Text style={[styles.actionChipText, { color: theme.text }]}>Log Claim</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setNewLeadOpen(true)}
          style={[styles.actionChipPrimary, { backgroundColor: theme.brand }]}
        >
          <Plus size={14} color="#FFFFFF" strokeWidth={2} />
          <Text style={styles.actionChipPrimaryText}>New Lead</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );

  const renderOverview = () => (
    <View style={styles.sectionGap}>
      {renderActionBar()}

      {/* 2x2 Colored KPI Cards */}
      <View style={styles.kpiGrid}>
        <TouchableOpacity
          onPress={() => navigateTo('leads')}
          style={[styles.kpiCard, { backgroundColor: theme.kpi.indigo.bg, borderColor: theme.kpi.indigo.border }]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.indigo.iconBg }]}>
            <ClipboardList size={18} color="#FFFFFF" strokeWidth={1.75} />
          </View>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.indigo.text }]}>{activeLeads.length}</Text>
          <Text style={[styles.kpiLabel, { color: theme.kpi.indigo.text }]}>Active Leads</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigateTo('policies')}
          style={[styles.kpiCard, { backgroundColor: theme.kpi.emerald.bg, borderColor: theme.kpi.emerald.border }]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.emerald.iconBg }]}>
            <FileCheck2 size={18} color="#FFFFFF" strokeWidth={1.75} />
          </View>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.emerald.text }]}>{issuedPolicies.length}</Text>
          <Text style={[styles.kpiLabel, { color: theme.kpi.emerald.text }]}>
            Issued Policies · {formatINR(totalEarnings)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigateTo('renewals')}
          style={[styles.kpiCard, { backgroundColor: theme.kpi.amber.bg, borderColor: theme.kpi.amber.border }]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.amber.iconBg }]}>
            <Clock size={18} color="#FFFFFF" strokeWidth={1.75} />
          </View>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.amber.text }]}>{renewalLeads.length}</Text>
          <Text style={[styles.kpiLabel, { color: theme.kpi.amber.text }]}>
            Renewals & Expiry · {garageLeads.length} garage
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigateTo('claims')}
          style={[styles.kpiCard, { backgroundColor: theme.kpi.rose.bg, borderColor: theme.kpi.rose.border }]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.rose.iconBg }]}>
            <Shield size={18} color="#FFFFFF" strokeWidth={1.75} />
          </View>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.rose.text }]}>{claims.length}</Text>
          <Text style={[styles.kpiLabel, { color: theme.kpi.rose.text }]}>
            Claims & Referrals · {referrals.length} refs
          </Text>
        </TouchableOpacity>
      </View>

      {/* Leads Waiting for Follow-Up */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: theme.text }]}>Leads Waiting for Follow-Up</Text>
          <TouchableOpacity onPress={() => navigateTo('leads')}>
            <Text style={[styles.linkText, { color: theme.brand }]}>Open Leads</Text>
          </TouchableOpacity>
        </View>
        {activeLeads.slice(0, 5).map((lead, idx) => {
          const meta = STAGE_META[lead.stage];
          return (
            <View key={lead.id} style={[styles.listRow, { borderTopColor: theme.border }]}>
              <View style={[styles.indexBadge, { backgroundColor: theme.brandSoft }]}>
                <Text style={[styles.indexText, styles.mono, { color: theme.brand }]}>{idx + 1}</Text>
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{lead.customerName}</Text>
                <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                  {lead.regNumber} · {lead.carMake} {lead.carModel}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSubtle }]}>
                  {lead.phone} · {lead.source}
                </Text>
                <View style={[styles.stageBadge, { backgroundColor: meta.bg, marginTop: 4 }]}>
                  <Text style={[styles.stageBadgeText, { color: meta.color }]}>{meta.label}</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => openLeadWorkspace(lead)}
                style={[styles.smallBtn, { backgroundColor: theme.brand }]}
              >
                <Text style={styles.smallBtnText}>Open</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      {/* Garage Cars With Expiring Insurance */}
      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.panelHeader}>
          <Text style={[styles.panelTitle, { color: theme.text }]}>Garage Cars With Expiring Insurance</Text>
          <TouchableOpacity onPress={() => navigateTo('service-leads')}>
            <Text style={[styles.linkText, { color: theme.brand }]}>View All</Text>
          </TouchableOpacity>
        </View>
        {garageLeads.slice(0, 3).map(gl => (
          <View key={gl.id} style={[styles.listRow, { borderTopColor: theme.border }]}>
            <View style={styles.flex1}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{gl.customerName}</Text>
              <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                {gl.regNumber} · {gl.carMake} {gl.carModel}
              </Text>
              <Text style={[styles.rowSub, { color: '#D97706' }]}>
                Expires in {gl.daysUntilExpiry} days · {gl.garageName}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigateTo('service-leads')}
              style={[styles.smallBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Text style={[styles.smallBtnOutlineText, { color: theme.text }]}>Review</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Quick Shortcuts 2x2 */}
      <View style={styles.kpiGrid}>
        {[
          { key: 'claims' as ScreenKey, label: 'Claims Desk', icon: Shield },
          { key: 'referrals' as ScreenKey, label: 'Staff Referrals', icon: Users },
          { key: 'service-leads' as ScreenKey, label: 'Garage Leads', icon: Car },
          { key: 'reports' as ScreenKey, label: 'Daily Reports', icon: BarChart3 },
        ].map(sc => {
          const Icon = sc.icon;
          return (
            <TouchableOpacity
              key={sc.key}
              onPress={() => navigateTo(sc.key)}
              style={[styles.shortcutCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Icon size={18} color={theme.brand} strokeWidth={1.75} />
              <Text style={[styles.shortcutText, { color: theme.text }]}>{sc.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderLeads = () => (
    <View style={styles.sectionGap}>
      {renderActionBar()}

      {/* Search & Queue/Board toggle */}
      <View style={styles.rowGap}>
        <View style={[styles.searchBox, styles.flex1, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
          <TextInput
            value={leadSearch}
            onChangeText={setLeadSearch}
            placeholder="Search name, phone, reg no, car..."
            placeholderTextColor={theme.textSubtle}
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>
        <TouchableOpacity
          onPress={() => setLeadsViewMode(v => (v === 'list' ? 'board' : 'list'))}
          style={[styles.toggleBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.toggleBtnText, { color: theme.brand }]}>
            {leadsViewMode === 'list' ? 'Board' : 'Queue'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stage Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {[
          { key: 'all' as const, label: 'All Leads' },
          { key: 'payment_completed' as const, label: 'Paid — Upload Policy' },
          { key: 'new_details' as const, label: 'New Details' },
          { key: 'filling_in_app' as const, label: 'Filling in App' },
          { key: 'call_for_otp' as const, label: 'Call for OTP' },
          { key: 'quote_shared' as const, label: 'Quote Shared' },
          { key: 'policy_issued' as const, label: 'Policy Issued' },
        ].map(chip => {
          const active = stageFilter === chip.key;
          return (
            <TouchableOpacity
              key={chip.key}
              onPress={() => setStageFilter(chip.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {leadsViewMode === 'list' ? (
        filteredLeads.map(lead => {
          const meta = STAGE_META[lead.stage];
          return (
            <TouchableOpacity
              key={lead.id}
              activeOpacity={0.85}
              onPress={() => openLeadWorkspace(lead)}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={styles.between}>
                <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                  {lead.id} · {lead.regNumber}
                </Text>
                <View style={[styles.stageBadge, { backgroundColor: meta.bg }]}>
                  <Text style={[styles.stageBadgeText, { color: meta.color }]}>{meta.label}</Text>
                </View>
              </View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>{lead.customerName}</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                {lead.carMake} {lead.carModel} {lead.carVariant || ''} · {lead.fuelType} · {lead.policyType}
              </Text>
              {lead.quotedPremium ? (
                <Text style={[styles.rowSub, styles.mono, { color: theme.brand, marginTop: 4 }]}>
                  Quote: {formatINR(lead.quotedPremium)} ({lead.insurer || 'Partner'})
                </Text>
              ) : null}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  onPress={() => dialCustomer(lead.phone)}
                  style={[styles.actionBtn, { backgroundColor: theme.brand }]}
                >
                  <Phone size={14} color="#FFFFFF" strokeWidth={1.75} />
                  <Text style={styles.actionBtnText}>Call</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openWhatsApp(lead.phone, `Hello ${lead.customerName}, regarding your car insurance for ${lead.regNumber}.`)}
                  style={[styles.actionBtn, { backgroundColor: '#059669' }]}
                >
                  <MessageCircle size={14} color="#FFFFFF" strokeWidth={1.75} />
                  <Text style={styles.actionBtnText}>WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openLeadWorkspace(lead)}
                  style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
                >
                  <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Workspace</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.boardRow}>
          {STAGE_ORDER.map(st => {
            const colLeads = leads.filter(l => l.stage === st);
            const meta = STAGE_META[st];
            return (
              <View key={st} style={[styles.boardCol, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.between}>
                  <Text style={[styles.panelTitle, { color: meta.color }]}>{meta.short}</Text>
                  <Text style={[styles.mono, { color: theme.textSubtle, fontWeight: '700' }]}>{colLeads.length}</Text>
                </View>
                {colLeads.map(l => (
                  <TouchableOpacity
                    key={l.id}
                    onPress={() => openLeadWorkspace(l)}
                    style={[styles.boardItem, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                  >
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{l.customerName}</Text>
                    <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>{l.regNumber}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );

  const renderPolicies = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
        <TextInput
          value={policySearch}
          onChangeText={setPolicySearch}
          placeholder="Search policy no, customer, insurer..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>
      {filteredPolicies.map(p => (
        <View key={p.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.between}>
            <Text style={[styles.rowSub, styles.mono, { color: theme.brand, fontWeight: '700' }]}>
              {p.policyNumber || 'ISSUED'}
            </Text>
            <View style={[styles.stageBadge, { backgroundColor: '#ECFDF5' }]}>
              <Text style={[styles.stageBadgeText, { color: '#059669' }]}>Issued</Text>
            </View>
          </View>
          <Text style={[styles.cardTitle, { color: theme.text }]}>{p.customerName}</Text>
          <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted }]}>
            {p.regNumber} · {p.carMake} {p.carModel}
          </Text>
          <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 4 }]}>
            {p.insurer} · {p.planType} · NCB {p.ncbPercent}%
          </Text>
          <Text style={[styles.rowSub, styles.mono, { color: theme.text, marginTop: 4 }]}>
            IDV: {formatINR(p.idvAmount || 0)} · Premium: {formatINR(p.quotedPremium || 0)} · FIC: {formatINR(p.ficEarnings || 0)}
          </Text>
          <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 4 }]}>
            Next Expiry: {p.nextExpiryDate || '-'} · Delivery: {p.sharedVia || 'Pending'}
          </Text>
          <View style={styles.cardActions}>
            <TouchableOpacity
              onPress={() => openWhatsApp(p.phone, `Your policy ${p.policyNumber} for ${p.regNumber} is issued.`)}
              style={[styles.actionBtn, { backgroundColor: theme.brand }]}
            >
              <Send size={14} color="#FFFFFF" strokeWidth={1.75} />
              <Text style={styles.actionBtnText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openLeadWorkspace(p, 'issue')}
              style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>View PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );

  const renderRenewals = () => (
    <View style={styles.sectionGap}>
      {renewalLeads.map(r => {
        const days = getDaysUntil(r.previousExpiryDate);
        const urgent = days !== null && days <= 5;
        return (
          <View key={r.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.between}>
              <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>{r.regNumber}</Text>
              <View style={[styles.stageBadge, { backgroundColor: urgent ? '#FFE4E6' : '#FEF3C7' }]}>
                <Text style={[styles.stageBadgeText, { color: urgent ? '#E11D48' : '#D97706' }]}>
                  {days === null ? r.policyType : days < 0 ? `Expired ${Math.abs(days)}d ago` : `${days}d left`}
                </Text>
              </View>
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{r.customerName}</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              {r.carMake} {r.carModel} · Expiry: {r.previousExpiryDate || '-'}
            </Text>
            <View style={styles.cardActions}>
              <TouchableOpacity
                onPress={() => dialCustomer(r.phone)}
                style={[styles.actionBtn, { backgroundColor: theme.brand }]}
              >
                <Phone size={14} color="#FFFFFF" strokeWidth={1.75} />
                <Text style={styles.actionBtnText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openLeadWorkspace(r)}
                style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Open Workspace</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );

  const renderClaims = () => (
    <View style={styles.sectionGap}>
      <TouchableOpacity
        onPress={() => setNewClaimOpen(true)}
        style={[styles.actionChipPrimary, { backgroundColor: theme.brand, alignSelf: 'flex-start' }]}
      >
        <Plus size={15} color="#FFFFFF" strokeWidth={2} />
        <Text style={styles.actionChipPrimaryText}>New Claim</Text>
      </TouchableOpacity>
      {claims.map(c => (
        <View key={c.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.between}>
            <Text style={[styles.rowSub, styles.mono, { color: theme.brand, fontWeight: '700' }]}>
              {c.id} · {c.claimType}
            </Text>
            <View style={[styles.stageBadge, { backgroundColor: '#EEF2FF' }]}>
              <Text style={[styles.stageBadgeText, { color: '#4F46E5' }]}>{c.stage}</Text>
            </View>
          </View>
          <Text style={[styles.cardTitle, { color: theme.text }]}>{c.customerName}</Text>
          <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted }]}>
            {c.regNumber} · {c.policyNumber} · {c.insurer}
          </Text>
          <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 4 }]}>
            {c.workshop} · Est: {formatINR(c.estimatedAmount)} · {c.incidentDate}
          </Text>
          <Text style={[styles.rowSub, { color: theme.textMuted, marginTop: 4 }]}>{c.description}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipsRow, { marginTop: 10 }]}>
            {CLAIM_STAGES.map(st => {
              const active = c.stage === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => {
                    setClaims(prev => prev.map(x => (x.id === c.id ? { ...x, stage: st } : x)));
                    showToast(`Claim moved to ${st}`);
                  }}
                  style={[
                    styles.filterChip,
                    { backgroundColor: active ? theme.brand : theme.surfaceAlt, borderColor: active ? theme.brand : theme.border },
                  ]}
                >
                  <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{st}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ))}
    </View>
  );

  const renderReferrals = () => (
    <View style={styles.sectionGap}>
      {referrals.map(ref => (
        <View key={ref.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.between}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>{ref.technicianName}</Text>
            <View
              style={[
                styles.stageBadge,
                { backgroundColor: ref.payoutStatus === 'credited' ? '#ECFDF5' : '#FEF3C7' },
              ]}
            >
              <Text
                style={[
                  styles.stageBadgeText,
                  { color: ref.payoutStatus === 'credited' ? '#059669' : '#D97706' },
                ]}
              >
                {ref.payoutStatus.toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            {ref.garageName} · {ref.technicianPhone}
          </Text>
          <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle, marginTop: 4 }]}>
            Lead: {ref.customerName} ({ref.regNumber}) · Stage: {STAGE_META[ref.leadStage].short}
          </Text>
          <Text style={[styles.rowSub, styles.mono, { color: theme.brand, marginTop: 4, fontWeight: '700' }]}>
            Reward: {formatINR(ref.rewardAmount)}
            {ref.creditedDate ? ` · Credited ${ref.creditedDate}` : ''}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderGarageLeads = () => (
    <View style={styles.sectionGap}>
      {garageLeads.map(gl => (
        <View key={gl.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.between}>
            <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>{gl.regNumber}</Text>
            <View style={[styles.stageBadge, { backgroundColor: '#FEF3C7' }]}>
              <Text style={[styles.stageBadgeText, { color: '#D97706' }]}>{gl.daysUntilExpiry}d left</Text>
            </View>
          </View>
          <Text style={[styles.cardTitle, { color: theme.text }]}>{gl.customerName}</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            {gl.carMake} {gl.carModel} · {gl.garageName}
          </Text>
          <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 2 }]}>
            Service: {gl.serviceDate} · Policy Expiry: {gl.policyExpiryDate}
          </Text>
          <View style={styles.cardActions}>
            <TouchableOpacity
              onPress={() => dialCustomer(gl.phone)}
              style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Phone size={14} color={theme.text} strokeWidth={1.75} />
              <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={gl.converted}
              onPress={() => handleConvertGarageLead(gl)}
              style={[
                styles.actionBtn,
                { backgroundColor: gl.converted ? '#059669' : theme.brand },
              ]}
            >
              <Check size={14} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.actionBtnText}>{gl.converted ? 'Converted' : 'Move to Leads'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );

  const renderAdvisor = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 10 }]}>Simple Car Insurance Estimator</Text>
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Car Showroom / Current Value (INR)</Text>
        <TextInput
          value={calcValue}
          onChangeText={setCalcValue}
          keyboardType="numeric"
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <View style={styles.rowGap}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Car Age (Years)</Text>
            <TextInput
              value={calcAge}
              onChangeText={setCalcAge}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>NCB %</Text>
            <TextInput
              value={calcNcb}
              onChangeText={setCalcNcb}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Recommended Add-Ons</Text>
        <View style={styles.wrapRow}>
          {ADD_ONS.map(ao => {
            const active = calcAddOns.includes(ao);
            return (
              <TouchableOpacity
                key={ao}
                onPress={() =>
                  setCalcAddOns(prev => (prev.includes(ao) ? prev.filter(x => x !== ao) : [...prev, ao]))
                }
                style={[
                  styles.filterChip,
                  { backgroundColor: active ? theme.brand : theme.surfaceAlt, borderColor: active ? theme.brand : theme.border },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ao}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder }]}>
        <Text style={[styles.fieldLabel, { color: theme.brand }]}>Estimated Car Value (IDV)</Text>
        <Text style={[styles.bigStat, styles.mono, { color: theme.text }]}>{formatINR(calcResult.idv)}</Text>
        <Text style={[styles.fieldLabel, { color: theme.brand, marginTop: 10 }]}>Estimated Price Range</Text>
        <Text style={[styles.bigStat, styles.mono, { color: theme.brand }]}>
          {formatINR(calcResult.low)} – {formatINR(calcResult.high)}
        </Text>
        <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted, marginTop: 8 }]}>
          OD: {formatINR(calcResult.baseOd)} · NCB Saving: -{formatINR(calcResult.ncbDiscount)} · Add-ons: {formatINR(calcResult.addOnCost)} · TP: {formatINR(calcResult.tp)}
        </Text>
      </View>
    </View>
  );

  const renderReports = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 8 }]}>Auto-Calculated Today</Text>
        <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted }]}>
          Leads: {leads.length} · Issued: {issuedPolicies.length} · Claims: {claims.length}
        </Text>
        <Text style={[styles.rowSub, styles.mono, { color: theme.brand, marginTop: 4 }]}>
          Premium: {formatINR(totalPremium)} · FIC Earnings: {formatINR(totalEarnings)}
        </Text>

        <Text style={[styles.fieldLabel, { color: theme.textMuted, marginTop: 12 }]}>Desk Health</Text>
        <View style={styles.wrapRow}>
          {(['On Track', 'Needs Attention', 'Urgent'] as DeskHealth[]).map(h => {
            const active = deskHealth === h;
            return (
              <TouchableOpacity
                key={h}
                onPress={() => setDeskHealth(h)}
                style={[
                  styles.filterChip,
                  { backgroundColor: active ? theme.brand : theme.surfaceAlt, borderColor: active ? theme.brand : theme.border },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{h}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Bottlenecks</Text>
        <View style={styles.wrapRow}>
          {BOTTLENECK_TAGS.map(tag => {
            const active = selectedBottlenecks.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                onPress={() =>
                  setSelectedBottlenecks(prev => (prev.includes(tag) ? prev.filter(x => x !== tag) : [...prev, tag]))
                }
                style={[
                  styles.filterChip,
                  { backgroundColor: active ? '#D97706' : theme.surfaceAlt, borderColor: active ? '#D97706' : theme.border },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{tag}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Highlights</Text>
        <TextInput
          value={highlights}
          onChangeText={setHighlights}
          placeholder="Key closures & progress..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Admin Action Required</Text>
        <TextInput
          value={adminAction}
          onChangeText={setAdminAction}
          placeholder="Any escalation or approval needed"
          placeholderTextColor={theme.textSubtle}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <View style={[styles.between, { marginVertical: 8 }]}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Flag Urgent Review</Text>
          <Switch value={urgentReview} onValueChange={setUrgentReview} trackColor={{ true: '#E11D48' }} />
        </View>
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Next-Day Plan</Text>
        <TextInput
          value={nextDayPlan}
          onChangeText={setNextDayPlan}
          placeholder="Tomorrow's priorities..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Remarks</Text>
        <TextInput
          value={remarks}
          onChangeText={setRemarks}
          placeholder="Additional notes..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <TouchableOpacity
          onPress={handleSubmitReport}
          style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
        >
          <Text style={styles.primaryBtnText}>Submit Daily Report</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.panelTitle, { color: theme.text }]}>Submitted History</Text>
      {reports.map(r => {
        const expanded = expandedReportId === r.id;
        return (
          <TouchableOpacity
            key={r.id}
            onPress={() => setExpandedReportId(expanded ? null : r.id)}
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={styles.between}>
              <Text style={[styles.rowTitle, styles.mono, { color: theme.text }]}>{r.reportDate}</Text>
              <Text style={[styles.stageBadgeText, { color: theme.brand }]}>{r.deskHealth}</Text>
            </View>
            <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle, marginTop: 2 }]}>
              Issued: {r.policiesIssued} · Net FIC: {formatINR(r.netFicEarnings)}
            </Text>
            {expanded ? (
              <View style={{ marginTop: 8 }}>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>Highlights: {r.highlights}</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>Next Day: {r.nextDayPlan}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderProfile = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.avatarLg, { backgroundColor: theme.brand }]}>
          <Text style={styles.avatarLgText}>{initials}</Text>
        </View>
        <Text style={[styles.cardTitle, { color: theme.text, textAlign: 'center' }]}>{profile.displayName}</Text>
        <Text style={[styles.rowSub, { color: theme.textSubtle, textAlign: 'center', marginBottom: 14 }]}>
          {profile.email} · {profile.employeeCode}
        </Text>

        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Display Name</Text>
        <TextInput
          value={editName}
          onChangeText={setEditName}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Phone</Text>
        <TextInput
          value={editPhone}
          onChangeText={setEditPhone}
          keyboardType="phone-pad"
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Hub Name</Text>
        <TextInput
          value={editHub}
          onChangeText={setEditHub}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Employee Code</Text>
        <TextInput
          value={editCode}
          onChangeText={setEditCode}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <TouchableOpacity
          onPress={() => {
            setProfile(p => ({ ...p, displayName: editName, phone: editPhone, hubName: editHub, employeeCode: editCode }));
            showToast('Profile saved.');
          }}
          style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 10 }]}
        >
          <Text style={styles.primaryBtnText}>Save Profile</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 8 }]}>Change Password</Text>
        <TextInput
          value={oldPass}
          onChangeText={setOldPass}
          placeholder="Current password"
          placeholderTextColor={theme.textSubtle}
          secureTextEntry
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <TextInput
          value={newPass}
          onChangeText={setNewPass}
          placeholder="New password"
          placeholderTextColor={theme.textSubtle}
          secureTextEntry
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, marginTop: 8 }]}
        />
        <TouchableOpacity
          onPress={() => {
            if (!oldPass || !newPass) {
              Alert.alert('Password', 'Enter both current and new password.');
              return;
            }
            setOldPass('');
            setNewPass('');
            showToast('Password updated.');
          }}
          style={[styles.actionBtnOutline, { borderColor: theme.borderStrong, marginTop: 10, justifyContent: 'center', height: 42 }]}
        >
          <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Update Password</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={handleLogout} style={[styles.logoutBtn, { borderColor: '#FECDD3', backgroundColor: '#FFF1F2' }]}>
        <LogOut size={16} color="#E11D48" strokeWidth={1.75} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );

  const renderScreen = () => {
    switch (activeScreen) {
      case 'overview':
        return renderOverview();
      case 'leads':
        return renderLeads();
      case 'policies':
        return renderPolicies();
      case 'renewals':
        return renderRenewals();
      case 'claims':
        return renderClaims();
      case 'referrals':
        return renderReferrals();
      case 'service-leads':
        return renderGarageLeads();
      case 'advisor':
        return renderAdvisor();
      case 'reports':
        return renderReports();
      case 'profile':
        return renderProfile();
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.headerBg} />

      {/* Top Header Bar */}
      <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.iconBtn}>
          <Menu size={22} color={theme.text} strokeWidth={1.75} />
        </TouchableOpacity>
        <View style={styles.flex1}>
          <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
            {SCREEN_META[activeScreen].title}
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.textSubtle }]} numberOfLines={1}>
            {SCREEN_META[activeScreen].subtitle}
          </Text>
        </View>
        <TouchableOpacity onPress={() => setSearchModalOpen(true)} style={styles.iconBtn}>
          <Search size={19} color={theme.text} strokeWidth={1.75} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setNotifModalOpen(true)} style={styles.iconBtn}>
          <Bell size={19} color={theme.text} strokeWidth={1.75} />
          {unreadNotifs > 0 ? <View style={styles.notifDot} /> : null}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setIsDark(d => !d)} style={styles.iconBtn}>
          {isDark ? (
            <Sun size={19} color="#FBBF24" strokeWidth={1.75} />
          ) : (
            <Moon size={19} color={theme.text} strokeWidth={1.75} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigateTo('profile')}
          style={[styles.avatar, { backgroundColor: theme.brand }]}
        >
          <Text style={styles.avatarText}>{initials}</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={syncing} onRefresh={syncAll} tintColor={theme.brand} />}
      >
        {renderScreen()}
      </ScrollView>

      {/* Toast */}
      {toast ? (
        <View style={[styles.toast, { backgroundColor: '#0F172A' }]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* Fixed 5-Item Bottom Navigation Bar */}
      <View style={[styles.bottomBar, { backgroundColor: theme.bottomBarBg, borderTopColor: theme.border }]}>
        {[
          { key: 'overview' as ScreenKey, label: 'Dashboard', icon: LayoutDashboard },
          { key: 'leads' as ScreenKey, label: 'Leads', icon: ClipboardList },
          { key: 'policies' as ScreenKey, label: 'Policies', icon: FileCheck2 },
          { key: 'renewals' as ScreenKey, label: 'Renewals', icon: Clock },
          { key: 'more' as const, label: 'More', icon: UserCircle },
        ].map(item => {
          const isMore = item.key === 'more';
          const active = !isMore && activeScreen === item.key;
          const Icon = item.icon;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => (isMore ? setDrawerOpen(true) : navigateTo(item.key))}
              style={styles.bottomItem}
            >
              <Icon size={20} color={active ? theme.brand : theme.textSubtle} strokeWidth={1.75} />
              <Text style={[styles.bottomLabel, { color: active ? theme.brand : theme.textSubtle }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Slide-out Sidebar Drawer */}
      <Modal visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setDrawerOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setDrawerOpen(false)}
          style={[styles.overlay, { backgroundColor: theme.overlay }]}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[styles.drawer, { backgroundColor: theme.drawerBg, borderRightColor: theme.border }]}
          >
            <View style={[styles.between, { marginBottom: 16 }]}>
              <Text style={[styles.headerTitle, { color: theme.brand }]}>FIC Insurance</Text>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <X size={20} color={theme.text} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {DRAWER_SECTIONS.map(sec => (
                <View key={sec.heading} style={{ marginBottom: 16 }}>
                  <Text style={[styles.drawerHeading, { color: theme.textSubtle }]}>{sec.heading}</Text>
                  {sec.items.map(item => {
                    const active = activeScreen === item.key;
                    const Icon = item.icon;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        onPress={() => navigateTo(item.key)}
                        style={[
                          styles.drawerItem,
                          active ? { backgroundColor: theme.brandSoft } : null,
                        ]}
                      >
                        <Icon size={18} color={active ? theme.brand : theme.textMuted} strokeWidth={1.75} />
                        <Text style={[styles.drawerItemText, { color: active ? theme.brand : theme.text }]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
              <TouchableOpacity onPress={handleLogout} style={[styles.drawerItem, { marginTop: 8 }]}>
                <LogOut size={18} color="#E11D48" strokeWidth={1.75} />
                <Text style={[styles.drawerItemText, { color: '#E11D48' }]}>Logout</Text>
              </TouchableOpacity>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Quick Search Modal */}
      <Modal visible={searchModalOpen} transparent animationType="fade" onRequestClose={() => setSearchModalOpen(false)}>
        <View style={[styles.modalCenter, { backgroundColor: theme.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
            <View style={styles.between}>
              <Text style={[styles.panelTitle, { color: theme.text }]}>Quick Jump</Text>
              <TouchableOpacity onPress={() => setSearchModalOpen(false)}>
                <X size={20} color={theme.text} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={quickSearchQuery}
              onChangeText={setQuickSearchQuery}
              placeholder="Jump to screen..."
              placeholderTextColor={theme.textSubtle}
              autoFocus
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, marginVertical: 10 }]}
            />
            {(Object.keys(SCREEN_META) as ScreenKey[])
              .filter(k => SCREEN_META[k].title.toLowerCase().includes(quickSearchQuery.trim().toLowerCase()))
              .map(k => (
                <TouchableOpacity
                  key={k}
                  onPress={() => {
                    setQuickSearchQuery('');
                    navigateTo(k);
                  }}
                  style={[styles.listRow, { borderTopColor: theme.border }]}
                >
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{SCREEN_META[k].title}</Text>
                </TouchableOpacity>
              ))}
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal visible={notifModalOpen} transparent animationType="fade" onRequestClose={() => setNotifModalOpen(false)}>
        <View style={[styles.modalCenter, { backgroundColor: theme.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
            <View style={styles.between}>
              <Text style={[styles.panelTitle, { color: theme.text }]}>Notifications</Text>
              <TouchableOpacity onPress={() => setNotifModalOpen(false)}>
                <X size={20} color={theme.text} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            {notifications.map(n => (
              <TouchableOpacity
                key={n.id}
                onPress={() => setNotifications(prev => prev.map(x => (x.id === n.id ? { ...x, read: true } : x)))}
                style={[styles.listRow, { borderTopColor: theme.border }]}
              >
                <View style={styles.flex1}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{n.title}</Text>
                  <Text style={[styles.rowSub, { color: theme.textMuted }]}>{n.message}</Text>
                  <Text style={[styles.rowSub, { color: theme.textSubtle }]}>{n.time}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Lead Workspace Sheet */}
      <Modal visible={Boolean(selectedLead)} transparent animationType="slide" onRequestClose={() => setSelectedLead(null)}>
        <View style={[styles.sheetOverlay, { backgroundColor: theme.overlay }]}>
          {selectedLead ? (
            <View style={[styles.sheet, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
              <View style={[styles.sheetHeader, { backgroundColor: '#0F172A' }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.rowSub, styles.mono, { color: '#A5B4FC' }]}>
                    {selectedLead.regNumber} · {STAGE_META[selectedLead.stage].label}
                  </Text>
                  <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>{selectedLead.customerName}</Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedLead(null)}>
                  <X size={22} color="#FFFFFF" strokeWidth={1.75} />
                </TouchableOpacity>
              </View>

              {/* 4 Sub-tabs */}
              <View style={[styles.tabRow, { borderBottomColor: theme.border }]}>
                {[
                  { key: 'details' as const, label: 'Details' },
                  { key: 'quote' as const, label: 'Lookup & Quote' },
                  { key: 'otp' as const, label: 'OTP Call' },
                  { key: 'issue' as const, label: 'Issue Policy' },
                ].map(t => (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => setWorkspaceTab(t.key)}
                    style={[
                      styles.wsTab,
                      workspaceTab === t.key ? { borderBottomColor: theme.brand, borderBottomWidth: 2 } : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.wsTabText,
                        { color: workspaceTab === t.key ? theme.brand : theme.textSubtle },
                      ]}
                      numberOfLines={1}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ScrollView style={styles.sheetBody} contentContainerStyle={{ paddingBottom: 28 }}>
                {workspaceTab === 'details' ? (
                  <View style={styles.sectionGap}>
                    <View style={styles.between}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{selectedLead.phone}</Text>
                      <TouchableOpacity onPress={() => copyText(selectedLead.phone, 'Phone copied')}>
                        <Copy size={16} color={theme.brand} strokeWidth={1.75} />
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                      {selectedLead.carMake} {selectedLead.carModel} {selectedLead.carVariant || ''} · {selectedLead.fuelType} · {selectedLead.regYear} · RTO {selectedLead.rtoCode}
                    </Text>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                      Policy: {selectedLead.policyType} · Previous Expiry: {selectedLead.previousExpiryDate || '-'} · NCB: {selectedLead.ncbPercent}%
                    </Text>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Stage Pipeline</Text>
                    <View style={styles.wrapRow}>
                      {STAGE_ORDER.map(st => {
                        const active = selectedLead.stage === st;
                        return (
                          <TouchableOpacity
                            key={st}
                            onPress={() => patchSelectedLead({ stage: st }, `Moved to ${STAGE_META[st].label}`)}
                            style={[
                              styles.filterChip,
                              { backgroundColor: active ? theme.brand : theme.surfaceAlt, borderColor: active ? theme.brand : theme.border },
                            ]}
                          >
                            <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                              {STAGE_META[st].short}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteLead(selectedLead)}
                      style={[styles.logoutBtn, { borderColor: '#FECDD3', backgroundColor: '#FFF1F2', marginTop: 8 }]}
                    >
                      <Trash2 size={15} color="#E11D48" strokeWidth={1.75} />
                      <Text style={styles.logoutText}>Delete Lead</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {workspaceTab === 'quote' ? (
                  <View style={styles.sectionGap}>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Partner Insurer</Text>
                    <View style={styles.wrapRow}>
                      {PARTNER_INSURERS.map(ins => (
                        <TouchableOpacity
                          key={ins}
                          onPress={() => setQuoteInsurer(ins)}
                          style={[
                            styles.filterChip,
                            { backgroundColor: quoteInsurer === ins ? theme.brand : theme.surfaceAlt, borderColor: quoteInsurer === ins ? theme.brand : theme.border },
                          ]}
                        >
                          <Text style={[styles.filterChipText, { color: quoteInsurer === ins ? '#FFFFFF' : theme.textMuted }]}>
                            {ins}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Plan Type</Text>
                    <View style={styles.wrapRow}>
                      {PLAN_TYPES.map(pt => (
                        <TouchableOpacity
                          key={pt}
                          onPress={() => setQuotePlan(pt)}
                          style={[
                            styles.filterChip,
                            { backgroundColor: quotePlan === pt ? theme.brand : theme.surfaceAlt, borderColor: quotePlan === pt ? theme.brand : theme.border },
                          ]}
                        >
                          <Text style={[styles.filterChipText, { color: quotePlan === pt ? '#FFFFFF' : theme.textMuted }]}>
                            {pt}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={styles.rowGap}>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>IDV Amount</Text>
                        <TextInput
                          value={quoteIdv}
                          onChangeText={setQuoteIdv}
                          keyboardType="numeric"
                          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                        />
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Quoted Premium</Text>
                        <TextInput
                          value={quotePremium}
                          onChangeText={setQuotePremium}
                          keyboardType="numeric"
                          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                        />
                      </View>
                    </View>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Inspection Status</Text>
                    <View style={styles.wrapRow}>
                      {INSPECTION_STATUSES.map(st => (
                        <TouchableOpacity
                          key={st}
                          onPress={() => setQuoteInspection(st)}
                          style={[
                            styles.filterChip,
                            { backgroundColor: quoteInspection === st ? theme.brand : theme.surfaceAlt, borderColor: quoteInspection === st ? theme.brand : theme.border },
                          ]}
                        >
                          <Text style={[styles.filterChipText, { color: quoteInspection === st ? '#FFFFFF' : theme.textMuted }]}>
                            {st}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Add-Ons</Text>
                    <View style={styles.wrapRow}>
                      {ADD_ONS.map(ao => {
                        const active = quoteAddOns.includes(ao);
                        return (
                          <TouchableOpacity
                            key={ao}
                            onPress={() =>
                              setQuoteAddOns(prev => (prev.includes(ao) ? prev.filter(x => x !== ao) : [...prev, ao]))
                            }
                            style={[
                              styles.filterChip,
                              { backgroundColor: active ? theme.brand : theme.surfaceAlt, borderColor: active ? theme.brand : theme.border },
                            ]}
                          >
                            <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ao}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <TouchableOpacity
                      onPress={() =>
                        copyText(
                          `Quote for ${selectedLead.regNumber}: ${quoteInsurer} ${quotePlan}, IDV ${formatINR(Number(quoteIdv))}, Premium ${formatINR(Number(quotePremium))}. Add-ons: ${quoteAddOns.join(', ')}.`,
                          'Quote copied for WhatsApp',
                        )
                      }
                      style={[styles.actionBtnOutline, { borderColor: theme.borderStrong, justifyContent: 'center', height: 42 }]}
                    >
                      <Copy size={14} color={theme.text} strokeWidth={1.75} />
                      <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Copy Quote Text</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        patchSelectedLead(
                          {
                            insurer: quoteInsurer,
                            planType: quotePlan,
                            idvAmount: Number(quoteIdv || 0),
                            quotedPremium: Number(quotePremium || 0),
                            inspectionStatus: quoteInspection,
                            addOns: quoteAddOns,
                            stage: selectedLead.stage === 'new_details' ? 'quote_shared' : selectedLead.stage,
                          },
                          'Quote saved & synced.',
                        )
                      }
                      style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
                    >
                      <Text style={styles.primaryBtnText}>Save & Sync Quote</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {workspaceTab === 'otp' ? (
                  <View style={styles.sectionGap}>
                    <TouchableOpacity
                      onPress={() => dialCustomer(selectedLead.phone)}
                      style={[styles.primaryBtn, { backgroundColor: '#059669', flexDirection: 'row', gap: 8 }]}
                    >
                      <Phone size={16} color="#FFFFFF" strokeWidth={1.75} />
                      <Text style={styles.primaryBtnText}>Call {selectedLead.phone}</Text>
                    </TouchableOpacity>
                    <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted }]}>
                      OTP Calls Logged: {selectedLead.otpCallCount || 0}
                    </Text>
                    {OTP_CHECKLIST.map((item, idx) => (
                      <TouchableOpacity
                        key={item}
                        onPress={() => setOtpChecks(prev => prev.map((v, i) => (i === idx ? !v : v)))}
                        style={[styles.listRow, { borderTopColor: theme.border }]}
                      >
                        <CheckCircle2
                          size={18}
                          color={otpChecks[idx] ? '#059669' : theme.borderStrong}
                          strokeWidth={1.75}
                        />
                        <Text style={[styles.rowTitle, { color: theme.text }]}>{item}</Text>
                      </TouchableOpacity>
                    ))}
                    <TextInput
                      value={otpNoteDraft}
                      onChangeText={setOtpNoteDraft}
                      placeholder="OTP call note..."
                      placeholderTextColor={theme.textSubtle}
                      style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    />
                    <TouchableOpacity
                      onPress={() =>
                        patchSelectedLead(
                          {
                            otpCallCount: (selectedLead.otpCallCount || 0) + 1,
                            otpCallNote: otpNoteDraft,
                            stage: 'quote_shared',
                          },
                          'OTP call logged & stage advanced.',
                        )
                      }
                      style={[styles.primaryBtn, { backgroundColor: '#D97706' }]}
                    >
                      <Text style={styles.primaryBtnText}>Log OTP Call & Proceed</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {workspaceTab === 'issue' ? (
                  <View style={styles.sectionGap}>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Policy Number</Text>
                    <TextInput
                      value={policyNoDraft}
                      onChangeText={setPolicyNoDraft}
                      placeholder="e.g. ICICI-2026-99102"
                      placeholderTextColor={theme.textSubtle}
                      style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                    />
                    <View style={styles.rowGap}>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>FIC Earnings (INR)</Text>
                        <TextInput
                          value={earningsDraft}
                          onChangeText={setEarningsDraft}
                          keyboardType="numeric"
                          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                        />
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Next Expiry</Text>
                        <TextInput
                          value={nextExpiryDraft}
                          onChangeText={setNextExpiryDraft}
                          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                        />
                      </View>
                    </View>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Shared Via</Text>
                    <View style={styles.wrapRow}>
                      {(['Pending', 'WhatsApp', 'Email', 'WhatsApp & Email'] as SharedVia[]).map(sv => (
                        <TouchableOpacity
                          key={sv}
                          onPress={() => setSharedViaDraft(sv)}
                          style={[
                            styles.filterChip,
                            { backgroundColor: sharedViaDraft === sv ? theme.brand : theme.surfaceAlt, borderColor: sharedViaDraft === sv ? theme.brand : theme.border },
                          ]}
                        >
                          <Text style={[styles.filterChipText, { color: sharedViaDraft === sv ? '#FFFFFF' : theme.textMuted }]}>
                            {sv}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TouchableOpacity
                      onPress={async () => {
                        const fileName = `${policyNoDraft || selectedLead.regNumber}.pdf`;
                        const doc = { fileName, mimeType: 'application/pdf', uploadedAt: new Date().toISOString() };
                        await uploadPolicyDocument(selectedLead.id, doc);
                        await patchSelectedLead({ policyDocument: doc }, `Attached ${fileName}`);
                      }}
                      style={[styles.actionBtnOutline, { borderColor: theme.borderStrong, justifyContent: 'center', height: 42 }]}
                    >
                      <Upload size={14} color={theme.text} strokeWidth={1.75} />
                      <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>
                        {selectedLead.policyDocument?.fileName || 'Attach Policy PDF'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        patchSelectedLead(
                          {
                            policyNumber: policyNoDraft || `POL-${Date.now().toString().slice(-6)}`,
                            ficEarnings: Number(earningsDraft || 0),
                            nextExpiryDate: nextExpiryDraft,
                            sharedVia: sharedViaDraft,
                            stage: 'policy_issued',
                          },
                          'Policy issued & synced.',
                        )
                      }
                      style={[styles.primaryBtn, { backgroundColor: '#059669' }]}
                    >
                      <Text style={styles.primaryBtnText}>Mark Policy Issued</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* New Lead Modal */}
      <Modal visible={newLeadOpen} transparent animationType="slide" onRequestClose={() => setNewLeadOpen(false)}>
        <View style={[styles.sheetOverlay, { backgroundColor: theme.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
            <View style={[styles.sheetHeader, { backgroundColor: theme.brand }]}>
              <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>New Insurance Lead</Text>
              <TouchableOpacity onPress={() => setNewLeadOpen(false)}>
                <X size={22} color="#FFFFFF" strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody} contentContainerStyle={{ paddingBottom: 28 }}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Customer Name *</Text>
              <TextInput
                value={newLeadForm.customerName}
                onChangeText={v => setNewLeadForm(f => ({ ...f, customerName: v }))}
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              <View style={styles.rowGap}>
                <View style={styles.flex1}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Phone *</Text>
                  <TextInput
                    value={newLeadForm.phone}
                    onChangeText={v => setNewLeadForm(f => ({ ...f, phone: v }))}
                    keyboardType="phone-pad"
                    style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Reg Number *</Text>
                  <TextInput
                    value={newLeadForm.regNumber}
                    onChangeText={v => setNewLeadForm(f => ({ ...f, regNumber: v }))}
                    autoCapitalize="characters"
                    style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                  />
                </View>
              </View>
              <View style={styles.rowGap}>
                <View style={styles.flex1}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Car Make</Text>
                  <TextInput
                    value={newLeadForm.carMake}
                    onChangeText={v => setNewLeadForm(f => ({ ...f, carMake: v }))}
                    style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Car Model</Text>
                  <TextInput
                    value={newLeadForm.carModel}
                    onChangeText={v => setNewLeadForm(f => ({ ...f, carModel: v }))}
                    style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                  />
                </View>
              </View>
              <View style={[styles.between, { marginVertical: 10 }]}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Claim Made Last Year (resets NCB)</Text>
                <Switch
                  value={newLeadForm.claimMadeLastYear}
                  onValueChange={v => setNewLeadForm(f => ({ ...f, claimMadeLastYear: v, ncbPercent: v ? '0' : f.ncbPercent }))}
                />
              </View>
              <TouchableOpacity
                onPress={handleCreateLead}
                style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 8 }]}
              >
                <Text style={styles.primaryBtnText}>Create Lead</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* New Claim Modal */}
      <Modal visible={newClaimOpen} transparent animationType="slide" onRequestClose={() => setNewClaimOpen(false)}>
        <View style={[styles.sheetOverlay, { backgroundColor: theme.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
            <View style={[styles.sheetHeader, { backgroundColor: '#E11D48' }]}>
              <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>Log New Claim</Text>
              <TouchableOpacity onPress={() => setNewClaimOpen(false)}>
                <X size={22} color="#FFFFFF" strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody} contentContainerStyle={{ paddingBottom: 28 }}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Customer Name *</Text>
              <TextInput
                value={newClaimForm.customerName}
                onChangeText={v => setNewClaimForm(f => ({ ...f, customerName: v }))}
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Reg Number *</Text>
              <TextInput
                value={newClaimForm.regNumber}
                onChangeText={v => setNewClaimForm(f => ({ ...f, regNumber: v }))}
                autoCapitalize="characters"
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Claim Type</Text>
              <View style={styles.wrapRow}>
                {(['Cashless', 'Reimbursement'] as ClaimType[]).map(ct => (
                  <TouchableOpacity
                    key={ct}
                    onPress={() => setNewClaimForm(f => ({ ...f, claimType: ct }))}
                    style={[
                      styles.filterChip,
                      { backgroundColor: newClaimForm.claimType === ct ? '#E11D48' : theme.surfaceAlt, borderColor: newClaimForm.claimType === ct ? '#E11D48' : theme.border },
                    ]}
                  >
                    <Text style={[styles.filterChipText, { color: newClaimForm.claimType === ct ? '#FFFFFF' : theme.textMuted }]}>
                      {ct}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Description</Text>
              <TextInput
                value={newClaimForm.description}
                onChangeText={v => setNewClaimForm(f => ({ ...f, description: v }))}
                placeholder="Incident summary..."
                placeholderTextColor={theme.textSubtle}
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              <TouchableOpacity
                onPress={handleCreateClaim}
                style={[styles.primaryBtn, { backgroundColor: '#E11D48', marginTop: 12 }]}
              >
                <Text style={styles.primaryBtnText}>Save Claim</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex1: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mono: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontVariant: ['tabular-nums'] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSubtitle: { fontSize: 11 },
  iconBtn: { padding: 6, position: 'relative' },
  notifDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E11D48',
  },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  avatarLg: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 10 },
  avatarLgText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  scrollContent: { padding: 14, paddingBottom: 24 },
  sectionGap: { gap: 12 },
  rowGap: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  actionBar: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  actionBarSummary: { fontSize: 12, fontWeight: '600' },
  actionRow: { gap: 8 },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  actionChipText: { fontSize: 12, fontWeight: '600' },
  actionChipPrimary: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  actionChipPrimaryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', borderWidth: 1, borderRadius: 14, padding: 12, gap: 6 },
  kpiIconBox: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 24, fontWeight: '800' },
  kpiLabel: { fontSize: 11, fontWeight: '600' },
  panel: { borderWidth: 1, borderRadius: 14, padding: 12 },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  panelTitle: { fontSize: 14, fontWeight: '700' },
  linkText: { fontSize: 12, fontWeight: '700' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
  indexBadge: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  indexText: { fontSize: 12, fontWeight: '700' },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  rowSub: { fontSize: 12 },
  stageBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  stageBadgeText: { fontSize: 10, fontWeight: '700' },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  smallBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  smallBtnOutline: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  smallBtnOutlineText: { fontSize: 12, fontWeight: '600' },
  shortcutCard: { width: '48%', borderWidth: 1, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  shortcutText: { fontSize: 13, fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, height: 42, gap: 8 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  toggleBtn: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, height: 42, alignItems: 'center', justifyContent: 'center' },
  toggleBtnText: { fontSize: 12, fontWeight: '700' },
  chipsRow: { gap: 8, paddingVertical: 2 },
  filterChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  filterChipText: { fontSize: 11, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 14, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 8 },
  actionBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  actionBtnOutline: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 8 },
  actionBtnOutlineText: { fontSize: 12, fontWeight: '600' },
  boardRow: { gap: 10 },
  boardCol: { width: 220, borderWidth: 1, borderRadius: 14, padding: 10, gap: 8 },
  boardItem: { borderWidth: 1, borderRadius: 10, padding: 10 },
  fieldLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4, marginTop: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 42, fontSize: 13 },
  bigStat: { fontSize: 22, fontWeight: '800' },
  primaryBtn: { height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: 12, height: 44 },
  logoutText: { color: '#E11D48', fontSize: 13, fontWeight: '700' },
  bottomBar: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 8 },
  bottomItem: { flex: 1, alignItems: 'center', gap: 3 },
  bottomLabel: { fontSize: 10, fontWeight: '600' },
  overlay: { flex: 1, flexDirection: 'row' },
  drawer: { width: 270, height: '100%', padding: 16, borderRightWidth: 1 },
  drawerHeading: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 10 },
  drawerItemText: { fontSize: 13, fontWeight: '600' },
  modalCenter: { flex: 1, justifyContent: 'center', padding: 18 },
  modalCard: { borderWidth: 1, borderRadius: 16, padding: 16, maxHeight: '80%' },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, maxHeight: '88%', overflow: 'hidden' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  sheetBody: { padding: 16 },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1 },
  wsTab: { flex: 1, alignItems: 'center', paddingVertical: 11 },
  wsTabText: { fontSize: 11, fontWeight: '700' },
  toast: { position: 'absolute', bottom: 70, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999 },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
});
