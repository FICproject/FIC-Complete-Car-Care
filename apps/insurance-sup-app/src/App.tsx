import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Share,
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
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Database,
  Download,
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
  ShieldCheck,
  SlidersHorizontal,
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
  deleteLead,
  downloadPolicyDocument,
  fetchDailyReportMetrics,
  fetchDailyReports,
  fetchLeads,
  fetchNotifications,
  loadLocalCollection,
  loadLocalNotificationPrefs,
  loadPreferences,
  loadSession,
  markAllNotificationsRead,
  markNotificationRead,
  registerPushToken,
  removePushToken,
  resetSampleOperationsData,
  saveLocalCollection,
  saveLocalNotificationPrefs,
  saveNotificationPreferences,
  savePreferences,
  sendTestPush,
  submitDailyReport,
  updateLead,
  updateSupervisorPassword,
  updateSupervisorProfile,
  uploadPolicyDocument,
} from './api/insuranceApi';
import { BrandGradientButton } from './components/BrandButton';
import {
  DashboardHeroBanner,
  FicShieldLogo,
  PolicyProgressStepper,
} from './components/BrandVisuals';
import { NewClaimFormState, NewClaimModal } from './components/NewClaimModal';
import { NewLeadFormState, NewLeadModal } from './components/NewLeadModal';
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
  CLAIM_DOC_CHECKLIST,
  CLAIM_STAGES,
  ClaimStage,
  ClaimType,
  DEFAULT_NOTIFICATION_PREFS,
  DailyReport,
  DeskHealth,
  DeskNotification,
  GarageCrossLead,
  INSPECTION_STATUSES,
  INSURANCE_NOTIFICATION_CATEGORIES,
  InspectionStatus,
  InsuranceClaim,
  InsuranceLead,
  LeadStage,
  NotificationCategory,
  NotificationPreferences,
  PARTNER_INSURERS,
  PLAN_TYPES,
  PlanType,
  QUICK_PRICE_PRESETS,
  ReferralPayoutStatus,
  SOP_STEPS,
  STAGE_META,
  STAGE_ORDER,
  ScreenKey,
  SharedVia,
  StaffReferral,
  SupervisorProfile,
  formatDateShort,
  getDaysUntil,
  getTodayISO,
  shiftISODate,
} from './types/insurance';
import {
  pickPolicyDocument,
  setClipboardString,
  shareTextExport,
} from './utils/fileUtils';
import {
  OsPermissionState,
  getNotificationPermissionState,
  initPushMessagingBridge,
  requestNotificationPermission,
} from './utils/pushNotifications';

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

type ExpiryCalcStatus = 'active' | 'expired_recent' | 'expired_long';

const INITIAL_NEW_LEAD: NewLeadFormState = {
  customerName: '',
  phone: '',
  regNumber: '',
  carMake: '',
  carModel: '',
  carVariant: '',
  fuelType: 'Petrol',
  regYear: String(new Date().getFullYear() - 3),
  rtoCode: 'KA-01',
  policyType: 'Renewal',
  previousExpiryDate: getTodayISO(),
  planType: 'Zero-Dep',
  claimMadeLastYear: false,
  ncbPercent: '20',
  source: 'Website Quote Form',
  lockedRewardAmount: '400',
  referrerName: '',
  referrerGarage: '',
  referrerPhone: '',
  notes: '',
};

const INITIAL_NEW_CLAIM: NewClaimFormState = {
  leadId: undefined,
  policyNumber: '',
  insurer: 'ICICI Lombard',
  customerName: '',
  phone: '',
  regNumber: '',
  vehicleSummary: '',
  claimType: 'Cashless',
  incidentDate: getTodayISO(),
  workshop: 'FIC Hub Indiranagar',
  estimatedAmount: '',
  description: '',
  stage: 'Intimated',
};

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [compact, setCompact] = useState(false);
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
  const [notifModalTab, setNotifModalTab] = useState<'inbox' | 'settings'>('inbox');
  const [notifCategoryFilter, setNotifCategoryFilter] = useState<'all' | NotificationCategory>('all');
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  const [notifBackendLive, setNotifBackendLive] = useState<boolean>(false);
  const [notifBackendSource, setNotifBackendSource] = useState<string>('local_cache');
  const [pushConfigured, setPushConfigured] = useState<boolean>(false);
  const [pushDeviceCount, setPushDeviceCount] = useState<number>(0);
  const [osPermState, setOsPermState] = useState<OsPermissionState>('unavailable');
  const [testingPush, setTestingPush] = useState(false);
  const [savingNotifPrefs, setSavingNotifPrefs] = useState(false);
  const pushTokenRef = useRef<string | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const [quickSearchQuery, setQuickSearchQuery] = useState('');

  const [leads, setLeads] = useState<InsuranceLead[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>(SEED_CLAIMS);
  const [referrals, setReferrals] = useState<StaffReferral[]>(SEED_REFERRALS);
  const [garageLeads, setGarageLeads] = useState<GarageCrossLead[]>(SEED_GARAGE_LEADS);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [notifications, setNotifications] = useState<DeskNotification[]>([]);

  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  // Leads screen state
  const [leadSearch, setLeadSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [leadsViewMode, setLeadsViewMode] = useState<'list' | 'board'>('list');

  // Policies screen state
  const [policySearch, setPolicySearch] = useState('');
  const [policyInsurerFilter, setPolicyInsurerFilter] = useState<string>('all');
  const [editingPolicyMeta, setEditingPolicyMeta] = useState<InsuranceLead | null>(null);
  const [metaSharedVia, setMetaSharedVia] = useState<SharedVia>('WhatsApp');
  const [metaFileName, setMetaFileName] = useState('');

  // Claims screen state
  const [claimTypeFilter, setClaimTypeFilter] = useState<'all' | ClaimType>('all');
  const [claimNoteDrafts, setClaimNoteDrafts] = useState<Record<string, string>>({});

  // Referrals screen state
  const [referralFilter, setReferralFilter] = useState<'all' | ReferralPayoutStatus>('all');
  const [referralSearch, setReferralSearch] = useState('');

  // Garage cross-leads state
  const [garageFilter, setGarageFilter] = useState<'active' | 'expired' | 'expiring' | 'converted'>('active');

  // Lead workspace drawer
  const [selectedLead, setSelectedLead] = useState<InsuranceLead | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'details' | 'quote' | 'otp' | 'issue'>('details');
  const [leadNotesDraft, setLeadNotesDraft] = useState('');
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
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Modals
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState<NewLeadFormState>(INITIAL_NEW_LEAD);
  const [creatingLead, setCreatingLead] = useState(false);
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const [newClaimForm, setNewClaimForm] = useState<NewClaimFormState>(INITIAL_NEW_CLAIM);

  // Price calculator state
  const [calcCustomer, setCalcCustomer] = useState('Customer');
  const [calcCarNo, setCalcCarNo] = useState('KA-03-MN-4410');
  const [calcValue, setCalcValue] = useState('1200000');
  const [calcAge, setCalcAge] = useState('3');
  const [calcClaimFreeYears, setCalcClaimFreeYears] = useState('2');
  const [calcClaimedLastYear, setCalcClaimedLastYear] = useState(false);
  const [calcExpiryStatus, setCalcExpiryStatus] = useState<ExpiryCalcStatus>('active');
  const [calcAddOns, setCalcAddOns] = useState<string[]>(['Zero Depreciation', 'Roadside Assistance']);

  // Daily report draft
  const [reportDate, setReportDate] = useState(getTodayISO());
  const [liveReportMetrics, setLiveReportMetrics] = useState<Partial<DailyReport> | null>(null);
  const [deskHealth, setDeskHealth] = useState<DeskHealth>('On Track');
  const [selectedBottlenecks, setSelectedBottlenecks] = useState<string[]>([]);
  const [highlights, setHighlights] = useState('');
  const [adminAction, setAdminAction] = useState('');
  const [urgentReview, setUrgentReview] = useState(false);
  const [nextDayPlan, setNextDayPlan] = useState('');
  const [remarks, setRemarks] = useState('');
  const [reportSearch, setReportSearch] = useState('');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  // Profile edit state
  const [editName, setEditName] = useState(SEED_PROFILE.displayName);
  const [editPhone, setEditPhone] = useState(SEED_PROFILE.phone);
  const [editHub, setEditHub] = useState(SEED_PROFILE.hubName);
  const [editCode, setEditCode] = useState(SEED_PROFILE.employeeCode);
  const [editPartners, setEditPartners] = useState<string[]>(SEED_PROFILE.preferredPartners);
  const [savingProfile, setSavingProfile] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [updatingPass, setUpdatingPass] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 2800);
  }, []);

  const persistClaims = useCallback((next: InsuranceClaim[]) => {
    setClaims(next);
    saveLocalCollection('claims', next);
  }, []);

  const persistReferrals = useCallback((next: StaffReferral[]) => {
    setReferrals(next);
    saveLocalCollection('referrals', next);
  }, []);

  const persistGarageLeads = useCallback((next: GarageCrossLead[]) => {
    setGarageLeads(next);
    saveLocalCollection('garageLeads', next);
  }, []);

  const persistLeads = useCallback((next: InsuranceLead[]) => {
    setLeads(next);
    saveLocalCollection('leads', next);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setIsDark(prev => {
      const next = !prev;
      savePreferences({ darkMode: next, compact });
      return next;
    });
  }, [compact]);

  const toggleCompact = useCallback(() => {
    setCompact(prev => {
      const next = !prev;
      savePreferences({ darkMode: isDark, compact: next });
      return next;
    });
  }, [isDark]);

  const syncAll = useCallback(async () => {
    setSyncing(true);
    try {
      const [leadsRes, reportsRes, notifRes, metricsRes] = await Promise.all([
        fetchLeads(),
        fetchDailyReports(),
        fetchNotifications(),
        fetchDailyReportMetrics(reportDate),
      ]);
      setLeads(leadsRes.data);
      setReports(reportsRes.data);
      setNotifications(notifRes.data);
      if (notifRes.success) {
        setNotifBackendLive(true);
        setNotifBackendSource(notifRes.meta?.backendSource || 'live_api');
        if (notifRes.meta?.preferences) {
          setNotifPrefs(notifRes.meta.preferences);
          saveLocalNotificationPrefs(notifRes.meta.preferences);
        }
        setPushConfigured(Boolean(notifRes.meta?.pushConfigured));
        setPushDeviceCount(Number(notifRes.meta?.registeredDeviceCount ?? 0));
        seenNotifIdsRef.current = new Set(notifRes.data.map(item => item.id));
      } else {
        setNotifBackendLive(false);
        setNotifBackendSource('local_cache');
      }
      if (metricsRes.success && metricsRes.data) {
        setLiveReportMetrics(metricsRes.data);
      }
      const isOffline = Boolean(leadsRes.offline);
      setOfflineMode(isOffline);
      if (isOffline) {
        showToast('Offline: loaded cached desk data.');
      } else if (!leadsRes.success) {
        showToast(leadsRes.message || 'Live sync returned an error.');
      } else {
        showToast('Live desk synced.');
      }
    } finally {
      setSyncing(false);
    }
  }, [reportDate, showToast]);

  // Boot session + preferences + local collections
  useEffect(() => {
    (async () => {
      const [session, prefs, storedClaims, storedRefs, storedGarage] = await Promise.all([
        loadSession(),
        loadPreferences(),
        loadLocalCollection<InsuranceClaim[]>('claims', SEED_CLAIMS),
        loadLocalCollection<StaffReferral[]>('referrals', SEED_REFERRALS),
        loadLocalCollection<GarageCrossLead[]>('garageLeads', SEED_GARAGE_LEADS),
      ]);
      setIsDark(prefs.darkMode);
      setCompact(prefs.compact);
      setClaims(storedClaims);
      setReferrals(storedRefs);
      setGarageLeads(storedGarage);
      if (session.token && session.profile) {
        setToken(session.token);
        setProfile(session.profile);
        setEditName(session.profile.displayName);
        setEditPhone(session.profile.phone);
        setEditHub(session.profile.hubName);
        setEditCode(session.profile.employeeCode);
        setEditPartners(session.profile.preferredPartners || []);
      }
      setBooting(false);
    })();
  }, []);

  useEffect(() => {
    loadLocalNotificationPrefs().then(setNotifPrefs).catch(() => {});
    getNotificationPermissionState().then(setOsPermState).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    let cleanupPush: (() => void) | null = null;
    syncAll();
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      requestNotificationPermission(
        'Enable Desk Notifications',
        'Allow FIC Insurance to notify you about new leads, payments, and admin updates.',
      )
        .then(setOsPermState)
        .catch(() => {});
    }
    initPushMessagingBridge({
      onToken: async t => {
        pushTokenRef.current = t;
        const regRes = await registerPushToken(t);
        if (regRes.success && regRes.data?.registeredDeviceCount !== undefined) {
          setPushDeviceCount(Number(regRes.data.registeredDeviceCount));
          setPushConfigured(Boolean(regRes.data.pushConfigured));
        }
      },
      onForegroundMessage: msg => {
        const cat = (msg.category || 'insurance') as NotificationCategory;
        setNotifications(prev => [
          {
            id: `push-${Date.now()}`,
            title: msg.title,
            message: msg.body,
            time: 'Just now',
            read: false,
            category: cat,
            priority: msg.priority === 'urgent' ? 'urgent' : msg.priority === 'high' ? 'high' : 'normal',
            fromBackend: true,
          },
          ...prev,
        ]);
        showToast(msg.title);
      },
    })
      .then(res => {
        cleanupPush = res.unsubscribe;
      })
      .catch(() => {});
    return () => {
      if (cleanupPush) cleanupPush();
    };
  }, [token, syncAll, showToast]);

  // Poll backend notifications every 30s while app is active
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(async () => {
      const notifRes = await fetchNotifications();
      if (!notifRes.success) {
        setNotifBackendLive(false);
        setNotifBackendSource('local_cache');
        return;
      }
      setNotifBackendLive(true);
      setNotifBackendSource(notifRes.meta?.backendSource || 'live_api');
      setPushConfigured(Boolean(notifRes.meta?.pushConfigured));
      setPushDeviceCount(Number(notifRes.meta?.registeredDeviceCount ?? 0));
      const newlyArrived = notifRes.data.filter(
        item =>
          !item.read &&
          !seenNotifIdsRef.current.has(item.id) &&
          notifPrefs.categories[item.category] !== false,
      );
      if (seenNotifIdsRef.current.size > 0 && newlyArrived.length > 0) {
        showToast(`New alert: ${newlyArrived[0].title}`);
      }
      seenNotifIdsRef.current = new Set(notifRes.data.map(item => item.id));
      setNotifications(notifRes.data);
    }, 30000);
    return () => clearInterval(interval);
  }, [token, notifPrefs.categories, showToast]);

  // Refresh live report metrics whenever user opens Daily Reports or changes date
  useEffect(() => {
    if (!token || activeScreen !== 'reports') return;
    fetchDailyReportMetrics(reportDate).then(res => {
      if (res.success && res.data) {
        setLiveReportMetrics(res.data);
      }
    });
  }, [token, activeScreen, reportDate]);

  const navigateTo = useCallback(
    (screen: ScreenKey) => {
      setDrawerOpen(false);
      setSearchModalOpen(false);
      if (screen === activeScreen) return;
      setHistory(prev => [...prev.slice(-8), activeScreen]);
      setActiveScreen(screen);
    },
    [activeScreen],
  );

  // Smart Android BackHandler
  useEffect(() => {
    const onBack = () => {
      if (editingPolicyMeta) {
        setEditingPolicyMeta(null);
        return true;
      }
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
    editingPolicyMeta,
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

  const openLeadWorkspace = (
    lead: InsuranceLead,
    initialTab: 'details' | 'quote' | 'otp' | 'issue' = 'details',
  ) => {
    setSelectedLead(lead);
    setWorkspaceTab(initialTab);
    setLeadNotesDraft(lead.notes || '');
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
          if (pushTokenRef.current) {
            await removePushToken(pushTokenRef.current).catch(() => {});
            pushTokenRef.current = null;
          }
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
    setClipboardString(text);
    showToast(label);
  };

  // Core KPIs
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
  const upcomingVaultRenewals = useMemo(
    () =>
      issuedPolicies.filter(p => {
        const days = getDaysUntil(p.nextExpiryDate);
        return days !== null && days <= 45;
      }).length,
    [issuedPolicies],
  );
  const enabledNotifs = useMemo(
    () => notifications.filter(n => notifPrefs.categories[n.category] !== false),
    [notifications, notifPrefs.categories],
  );
  const visibleNotifs = useMemo(
    () =>
      notifCategoryFilter === 'all'
        ? enabledNotifs
        : enabledNotifs.filter(n => n.category === notifCategoryFilter),
    [enabledNotifs, notifCategoryFilter],
  );
  const unreadNotifs = useMemo(() => enabledNotifs.filter(n => !n.read).length, [enabledNotifs]);

  const handleUpdateNotifPrefs = useCallback(
    async (next: NotificationPreferences) => {
      setNotifPrefs(next);
      setSavingNotifPrefs(true);
      const res = await saveNotificationPreferences(next);
      setSavingNotifPrefs(false);
      showToast(res.success ? 'Notification settings synced.' : 'Saved locally (sync pending).');
    },
    [showToast],
  );

  const handleSendTestPush = useCallback(async () => {
    setTestingPush(true);
    const res = await sendTestPush('insurance');
    setTestingPush(false);
    showToast(res.message || (res.success ? 'Test notification sent.' : 'Test failed.'));
    if (res.success) {
      const notifRes = await fetchNotifications();
      if (notifRes.success) {
        setNotifBackendLive(true);
        setNotifications(notifRes.data);
        seenNotifIdsRef.current = new Set(notifRes.data.map(i => i.id));
      }
    }
  }, [showToast]);

  // Filters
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
      if (policyInsurerFilter !== 'all' && l.insurer !== policyInsurerFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.regNumber.toLowerCase().includes(q) ||
        (l.policyNumber || '').toLowerCase().includes(q) ||
        (l.insurer || '').toLowerCase().includes(q)
      );
    });
  }, [issuedPolicies, policySearch, policyInsurerFilter]);

  const filteredClaims = useMemo(
    () => claims.filter(c => claimTypeFilter === 'all' || c.claimType === claimTypeFilter),
    [claims, claimTypeFilter],
  );

  const claimStats = useMemo(() => {
    const active = claims.filter(c => c.stage !== 'Settled').length;
    const cashless = claims.filter(c => c.claimType === 'Cashless').length;
    const settled = claims.filter(c => c.stage === 'Settled').length;
    const totalEst = claims.reduce((s, c) => s + c.estimatedAmount, 0);
    return { active, cashless, settled, totalEst };
  }, [claims]);

  const filteredReferrals = useMemo(() => {
    const q = referralSearch.trim().toLowerCase();
    return referrals.filter(r => {
      if (referralFilter !== 'all' && r.payoutStatus !== referralFilter) return false;
      if (!q) return true;
      return (
        r.technicianName.toLowerCase().includes(q) ||
        r.garageName.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.regNumber.toLowerCase().includes(q)
      );
    });
  }, [referrals, referralFilter, referralSearch]);

  const referralStats = useMemo(() => {
    const locked = referrals.filter(r => r.payoutStatus === 'locked').reduce((s, r) => s + r.rewardAmount, 0);
    const credited = referrals.filter(r => r.payoutStatus === 'credited').reduce((s, r) => s + r.rewardAmount, 0);
    const disbursed = referrals.filter(r => r.payoutStatus === 'disbursed').reduce((s, r) => s + r.rewardAmount, 0);
    return { locked, credited, disbursed };
  }, [referrals]);

  const filteredGarageLeads = useMemo(() => {
    return garageLeads
      .filter(s => {
        if (garageFilter === 'active') return s.status === 'open' || s.status === 'contacted';
        if (garageFilter === 'expired') return s.daysUntilExpiry < 0 && s.status !== 'converted';
        if (garageFilter === 'expiring')
          return s.daysUntilExpiry >= 0 && s.daysUntilExpiry <= 30 && s.status !== 'converted';
        return s.status === 'converted';
      })
      .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);
  }, [garageLeads, garageFilter]);

  const garageStats = useMemo(() => {
    const expired = garageLeads.filter(s => s.daysUntilExpiry < 0 && s.status !== 'converted').length;
    const within30 = garageLeads.filter(
      s => s.daysUntilExpiry >= 0 && s.daysUntilExpiry <= 30 && s.status !== 'converted',
    ).length;
    const converted = garageLeads.filter(s => s.status === 'converted').length;
    return { expired, within30, converted };
  }, [garageLeads]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      r =>
        r.reportDate.toLowerCase().includes(q) ||
        r.highlights.toLowerCase().includes(q) ||
        r.adminActionRequired.toLowerCase().includes(q) ||
        r.deskHealth.toLowerCase().includes(q),
    );
  }, [reports, reportSearch]);

  // Lead mutations with honest server error feedback
  const patchSelectedLead = async (updates: Partial<InsuranceLead>, successMsg: string) => {
    if (!selectedLead) return;
    const res = await updateLead(selectedLead.id, updates);
    if (!res.success && !res.offline) {
      Alert.alert('Update Failed', res.message || 'Could not save changes to server.');
      return;
    }
    const merged: InsuranceLead = {
      ...selectedLead,
      ...updates,
      ...(res.data && !res.offline ? res.data : {}),
      updatedAt: new Date().toISOString(),
    };
    persistLeads(leads.map(l => (l.id === selectedLead.id ? merged : l)));
    setSelectedLead(merged);
    if (res.offline) {
      setOfflineMode(true);
      showToast(res.message);
    } else {
      showToast(successMsg);
    }
  };

  const handleDeleteLead = (lead: InsuranceLead) => {
    Alert.alert('Delete Lead', `Remove ${lead.customerName} (${lead.regNumber}) permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await deleteLead(lead.id);
          if (!res.success) {
            Alert.alert('Delete Failed', res.message || 'Could not delete lead on server.');
            return;
          }
          persistLeads(leads.filter(l => l.id !== lead.id));
          setSelectedLead(null);
          showToast('Lead deleted.');
        },
      },
    ]);
  };

  const handleCreateLead = async () => {
    const cleanPhone = newLeadForm.phone.replace(/\D/g, '').slice(-10);
    if (!newLeadForm.customerName.trim() || cleanPhone.length < 10 || !newLeadForm.regNumber.trim()) {
      Alert.alert('Missing Details', 'Enter customer name, 10-digit mobile number, and registration number.');
      return;
    }
    setCreatingLead(true);
    try {
      const ncb = newLeadForm.claimMadeLastYear ? 0 : Number(newLeadForm.ncbPercent || 0);
      const res = await createLead({
        customerName: newLeadForm.customerName.trim(),
        phone: cleanPhone,
        regNumber: newLeadForm.regNumber.trim().toUpperCase(),
        carMake: newLeadForm.carMake.trim() || 'Car',
        carModel: newLeadForm.carModel.trim() || 'Model',
        carVariant: newLeadForm.carVariant.trim(),
        fuelType: newLeadForm.fuelType,
        regYear: newLeadForm.regYear,
        rtoCode: (newLeadForm.rtoCode || newLeadForm.regNumber.slice(0, 5)).toUpperCase(),
        policyType: newLeadForm.policyType,
        planType: newLeadForm.planType,
        previousExpiryDate: newLeadForm.previousExpiryDate,
        claimMadeLastYear: newLeadForm.claimMadeLastYear,
        ncbPercent: ncb,
        source: newLeadForm.source,
        lockedRewardAmount: Number(newLeadForm.lockedRewardAmount || 0) || undefined,
        referrerName: newLeadForm.referrerName.trim(),
        referrerGarage: newLeadForm.referrerGarage.trim(),
        referrerPhone: newLeadForm.referrerPhone.trim(),
        stage: 'new_details',
        notes: newLeadForm.notes.trim(),
      });
      if (!res.success && !res.offline) {
        Alert.alert('Could Not Create Lead', res.message || 'Server rejected this lead.');
        return;
      }
      if (res.data) {
        persistLeads([res.data, ...leads]);
      }
      setNewLeadOpen(false);
      setNewLeadForm(INITIAL_NEW_LEAD);
      showToast(res.message);
    } finally {
      setCreatingLead(false);
    }
  };

  const handlePickAndUploadPolicyDoc = async () => {
    if (!selectedLead) return;
    const picked = await pickPolicyDocument();
    if (picked.cancelled) return;
    if (picked.error || !picked.file) {
      Alert.alert('Document Picker', picked.error || 'Unable to read selected file.');
      return;
    }
    setUploadingDoc(true);
    try {
      const res = await uploadPolicyDocument(selectedLead.id, {
        fileName: picked.file.fileName,
        mimeType: picked.file.mimeType,
        base64Data: picked.file.base64Data,
        policyNumber: policyNoDraft.trim() || undefined,
        insurerName: quoteInsurer || selectedLead.insurer,
        nextExpiryDate: nextExpiryDraft || undefined,
        quotedPremium: Number(quotePremium || selectedLead.quotedPremium || 0) || undefined,
        ficEarnings: Number(earningsDraft || 0) || undefined,
        markIssued: selectedLead.stage === 'policy_issued',
      });
      if (!res.success) {
        Alert.alert('Upload Failed', res.message || 'Unable to upload policy document.');
        return;
      }
      const docMeta = {
        fileName: picked.file.fileName,
        mimeType: picked.file.mimeType,
        sizeBytes: picked.file.sizeBytes,
        uploadedAt: new Date().toISOString(),
      };
      const updated: InsuranceLead = res.data
        ? { ...selectedLead, ...res.data, policyDocument: docMeta, hasPolicyDocument: true, hasUploadedDocument: true }
        : { ...selectedLead, policyDocument: docMeta, hasPolicyDocument: true, hasUploadedDocument: true };
      persistLeads(leads.map(l => (l.id === selectedLead.id ? updated : l)));
      setSelectedLead(updated);
      showToast('Policy document uploaded to live server.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleViewPolicyPdf = async (lead: InsuranceLead) => {
    setBusyId(lead.id);
    try {
      const res = await downloadPolicyDocument(
        lead.id,
        lead.policyDocument?.fileName || `${lead.regNumber}_Insurance_Policy.pdf`,
      );
      if (!res.success || !res.data) {
        Alert.alert('Policy Document', res.message || 'No document available for this policy.');
        return;
      }
      await Share.share({
        title: res.data.fileName,
        message: `Policy document: ${res.data.fileName}`,
        url: `file://${res.data.filePath}`,
      });
      showToast(`Opened ${res.data.fileName}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadVaultCertificate = async (policy: InsuranceLead) => {
    const textContent = [
      'FORGE INDIA CONNECT PVT. LTD. - FIC CCCP',
      'ISSUED MOTOR INSURANCE POLICY VAULT RECORD',
      '========================================',
      `Policy Number     : ${policy.policyNumber || '-'}`,
      `Insurer / Partner : ${policy.insurer || '-'}`,
      `Plan Type         : ${policy.planType || '-'}`,
      `Next Expiry Date  : ${formatDateShort(policy.nextExpiryDate)}`,
      '----------------------------------------',
      `Policyholder      : ${policy.customerName} (${policy.phone})`,
      `Registration No.  : ${policy.regNumber}`,
      `Vehicle           : ${policy.carMake} ${policy.carModel} ${policy.carVariant || ''}`,
      `IDV               : ${formatINR(policy.idvAmount || 0)}`,
      `NCB Protected     : ${policy.ncbPercent}%`,
      `Add-On Covers     : ${(policy.addOns || []).join(', ') || 'Standard'}`,
      '----------------------------------------',
      `Customer Premium  : ${formatINR(policy.quotedPremium || 0)}`,
      `FIC Earnings      : ${formatINR(policy.ficEarnings || 0)}`,
      `PDF File Ref      : ${policy.policyDocument?.fileName || '-'}`,
      `Shared Via        : ${policy.sharedVia || 'Pending'}`,
      '========================================',
    ].join('\n');
    await shareTextExport(
      `${policy.regNumber}_${policy.policyNumber || 'Policy'}_VaultSummary.txt`,
      textContent,
      'Policy Vault Summary',
    );
    showToast('Vault summary ready to save/share.');
  };

  const handleCreateClaim = () => {
    if (!newClaimForm.customerName.trim() || !newClaimForm.regNumber.trim()) {
      Alert.alert('Missing Details', 'Enter customer name and registration number.');
      return;
    }
    const claim: InsuranceClaim = {
      id: `CLM-${Math.floor(210 + Math.random() * 789)}`,
      leadId: newClaimForm.leadId,
      customerName: newClaimForm.customerName.trim(),
      phone: newClaimForm.phone.trim(),
      regNumber: newClaimForm.regNumber.trim().toUpperCase(),
      vehicleSummary: newClaimForm.vehicleSummary.trim(),
      policyNumber: newClaimForm.policyNumber.trim() || 'PENDING',
      insurer: newClaimForm.insurer,
      claimType: newClaimForm.claimType,
      stage: newClaimForm.stage,
      incidentDate: newClaimForm.incidentDate || getTodayISO(),
      workshop: newClaimForm.workshop || 'FIC Partner Network',
      estimatedAmount: Number(newClaimForm.estimatedAmount || 0),
      description: newClaimForm.description.trim(),
      surveyorNote: '',
      docPolicyCopy: false,
      docRc: false,
      docDrivingLicence: false,
      docDamagePhotos: false,
      docRepairEstimate: false,
      createdAt: new Date().toISOString(),
    };
    persistClaims([claim, ...claims]);
    setNewClaimOpen(false);
    setNewClaimForm(INITIAL_NEW_CLAIM);
    showToast('Claim logged and saved.');
  };

  const handleToggleClaimDoc = (
    claim: InsuranceClaim,
    field: 'docPolicyCopy' | 'docRc' | 'docDrivingLicence' | 'docDamagePhotos' | 'docRepairEstimate',
  ) => {
    if (claim.stage === 'Settled') return;
    const updatedClaim: InsuranceClaim = { ...claim, [field]: !claim[field] };
    const allComplete =
      updatedClaim.docPolicyCopy &&
      updatedClaim.docRc &&
      updatedClaim.docDrivingLicence &&
      updatedClaim.docDamagePhotos &&
      updatedClaim.docRepairEstimate;
    if (allComplete && updatedClaim.stage === 'Docs Pending') {
      updatedClaim.stage = 'Survey Scheduled';
      showToast('All 5 docs verified — moved to Survey Scheduled.');
    }
    persistClaims(claims.map(c => (c.id === claim.id ? updatedClaim : c)));
  };

  const handleCopyClaimChecklist = (claim: InsuranceClaim) => {
    const missing: string[] = [];
    if (!claim.docPolicyCopy) missing.push('- Policy Copy');
    if (!claim.docRc) missing.push('- Vehicle RC');
    if (!claim.docDrivingLicence) missing.push('- Driving Licence');
    if (!claim.docDamagePhotos) missing.push('- Clear Damage Photos');
    if (!claim.docRepairEstimate) missing.push('- Garage Repair Estimate');
    const msg = [
      `Hello ${claim.customerName}, FIC Complete Car Care Claim Support (${claim.id} for ${claim.regNumber}):`,
      missing.length > 0
        ? `Please share these pending documents for your ${claim.claimType} claim:\n${missing.join('\n')}`
        : `All 5 claim documents are verified! Your ${claim.claimType} claim is moving forward with ${claim.insurer}.`,
      `Assigned Garage: ${claim.workshop || 'FIC Partner Network'}`,
    ].join('\n');
    copyText(msg, 'WhatsApp claim checklist copied.');
  };

  const handleMarkGarageContacted = (gl: GarageCrossLead) => {
    persistGarageLeads(garageLeads.map(g => (g.id === gl.id ? { ...g, status: 'contacted' } : g)));
    showToast(`${gl.customerName} marked contacted.`);
  };

  const handleConvertGarageLead = async (gl: GarageCrossLead) => {
    const res = await createLead({
      customerName: gl.customerName,
      phone: gl.phone,
      regNumber: gl.regNumber,
      carMake: gl.carMake,
      carModel: gl.carModel,
      fuelType: gl.fuelType,
      regYear: gl.regYear,
      rtoCode: gl.regNumber.slice(0, 5),
      policyType: gl.daysUntilExpiry <= 0 ? 'Expired' : 'Renewal',
      previousExpiryDate: gl.policyExpiryDate,
      claimMadeLastYear: false,
      ncbPercent: 20,
      source: 'Service-to-Insurance',
      stage: 'new_details',
      notes: `Converted from ${gl.garageName} service (${gl.bookingRef}) on ${gl.serviceDate}.`,
    });
    if (!res.success && !res.offline) {
      Alert.alert('Conversion Failed', res.message || 'Could not pull garage car into queue.');
      return;
    }
    if (res.data) {
      persistLeads([res.data, ...leads]);
    }
    persistGarageLeads(garageLeads.map(g => (g.id === gl.id ? { ...g, status: 'converted' } : g)));
    showToast('Garage lead pulled into Insurance Leads.');
  };

  const handleSubmitReport = async () => {
    setSubmittingReport(true);
    try {
      const refCredits = referrals
        .filter(r => r.payoutStatus === 'credited')
        .reduce((s, r) => s + r.rewardAmount, 0);
      const report: DailyReport = {
        id: `RPT-${reportDate}-${Math.floor(Math.random() * 90 + 10)}`,
        reportDate,
        leadsHandled: liveReportMetrics?.leadsHandled ?? leads.length,
        otpCallsCompleted:
          liveReportMetrics?.otpCallsCompleted ?? leads.reduce((s, l) => s + (l.otpCallCount || 0), 0),
        quotesShared:
          liveReportMetrics?.quotesShared ??
          leads.filter(l => ['quote_shared', 'payment_completed', 'policy_issued'].includes(l.stage)).length,
        policiesIssued: liveReportMetrics?.policiesIssued ?? issuedPolicies.length,
        claimsAssisted: liveReportMetrics?.claimsAssisted ?? claims.length,
        cashlessClaims: liveReportMetrics?.cashlessClaims ?? claims.filter(c => c.claimType === 'Cashless').length,
        reimbursementClaims:
          liveReportMetrics?.reimbursementClaims ?? claims.filter(c => c.claimType === 'Reimbursement').length,
        serviceCrossLeadsContacted:
          liveReportMetrics?.serviceCrossLeadsContacted ??
          garageLeads.filter(g => g.status === 'contacted' || g.status === 'converted').length,
        lapsedInspectionsPending:
          liveReportMetrics?.lapsedInspectionsPending ??
          leads.filter(
            l =>
              l.inspectionStatus === 'Photos Requested' ||
              l.inspectionStatus === 'Awaiting Insurer Photo Approval',
          ).length,
        renewalsExpiring7Days:
          liveReportMetrics?.renewalsExpiring7Days ??
          renewalLeads.filter(l => {
            const d = getDaysUntil(l.previousExpiryDate);
            return d !== null && d <= 7;
          }).length,
        totalPremium: liveReportMetrics?.totalPremium ?? totalPremium,
        totalFicEarnings: liveReportMetrics?.totalFicEarnings ?? totalEarnings,
        referralRewardsCredited: liveReportMetrics?.referralRewardsCredited ?? refCredits,
        netFicEarnings: (liveReportMetrics?.totalFicEarnings ?? totalEarnings) - refCredits,
        deskHealth,
        bottleneckTags: selectedBottlenecks,
        highlights: highlights.trim() || 'Daily insurance desk update.',
        adminActionRequired: adminAction.trim() || 'None',
        urgentReview,
        nextDayPlan: nextDayPlan.trim() || 'Follow up pending OTP calls and renewals.',
        remarks: remarks.trim(),
        submittedAt: new Date().toISOString(),
      };
      const res = await submitDailyReport(report);
      if (!res.success && !res.offline) {
        Alert.alert('Report Failed', res.message || 'Server rejected the daily report.');
        return;
      }
      const savedReport = res.data || report;
      const nextReports = [savedReport, ...reports.filter(r => r.reportDate !== savedReport.reportDate)];
      setReports(nextReports);
      saveLocalCollection('reports', nextReports);
      setHighlights('');
      setAdminAction('');
      setNextDayPlan('');
      setRemarks('');
      setSelectedBottlenecks([]);
      setUrgentReview(false);
      showToast(res.message);
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleExportReportsCsv = async () => {
    const header = [
      'Date',
      'Desk Health',
      'Leads Handled',
      'OTP Calls',
      'Quotes Shared',
      'Policies Issued',
      'Total Premium',
      'FIC Earnings',
      'Net FIC Earnings',
      'Highlights',
      'Admin Action',
    ].join(',');
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredReports.map(r =>
      [
        esc(r.reportDate),
        esc(r.deskHealth),
        r.leadsHandled,
        r.otpCallsCompleted,
        r.quotesShared,
        r.policiesIssued,
        r.totalPremium,
        r.totalFicEarnings,
        r.netFicEarnings,
        esc(r.highlights),
        esc(r.adminActionRequired),
      ].join(','),
    );
    await shareTextExport(
      `FIC_Insurance_Reports_${getTodayISO()}.csv`,
      [header, ...rows].join('\n'),
      'Insurance Daily Reports CSV',
    );
    showToast('CSV export ready.');
  };

  const handleSaveProfile = async () => {
    if (editName.trim().length < 2) {
      Alert.alert('Profile', 'Enter a valid full name.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateSupervisorProfile(profile, {
        displayName: editName.trim(),
        phone: editPhone.trim(),
        hubName: editHub.trim(),
        employeeCode: editCode.trim(),
        preferredPartners: editPartners,
      });
      if (!res.success && !res.offline) {
        Alert.alert('Profile Save Failed', res.message);
        return;
      }
      setProfile(res.data);
      showToast(res.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!oldPass || !newPass) {
      Alert.alert('Password', 'Enter both current and new password.');
      return;
    }
    if (newPass.length < 8 || !/[A-Za-z]/.test(newPass) || !/\d/.test(newPass)) {
      Alert.alert(
        'Weak Password',
        'New password must be at least 8 characters and include both letters and numbers.',
      );
      return;
    }
    setUpdatingPass(true);
    try {
      const res = await updateSupervisorPassword(oldPass, newPass);
      if (!res.success) {
        Alert.alert('Password Update Failed', res.message || 'Unable to update password.');
        return;
      }
      setOldPass('');
      setNewPass('');
      showToast('Password updated successfully.');
    } finally {
      setUpdatingPass(false);
    }
  };

  const handleResetSampleData = () => {
    Alert.alert(
      'Reset Sample Operations Data',
      'This replaces local device caches (claims, referrals, garage leads, and offline queues) with sample operations data. Live server records are unaffected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Local Data',
          style: 'destructive',
          onPress: async () => {
            setSeedingSample(true);
            try {
              const seeded = await resetSampleOperationsData();
              setLeads(seeded.leads);
              setClaims(seeded.claims);
              setReferrals(seeded.referrals);
              setGarageLeads(seeded.garageLeads);
              setReports(seeded.reports);
              setNotifications(seeded.notifications);
              showToast('Sample operations data loaded locally.');
            } finally {
              setSeedingSample(false);
            }
          },
        },
      ],
    );
  };

  const handleTapNotification = async (item: DeskNotification) => {
    const next = notifications.map(x => (x.id === item.id ? { ...x, read: true } : x));
    setNotifications(next);
    saveLocalCollection('notifications', next);
    if (!item.read) {
      await markNotificationRead(item.id);
    }
  };

  // Price Calculator math (matching website AdvisorToolView)
  const calcResult = useMemo(() => {
    const newCarPrice = Math.max(0, Number(calcValue || 0));
    const age = Math.max(0, Number(calcAge || 0));
    const claimFree = Math.max(0, Number(calcClaimFreeYears || 0));

    let dropRate = 0.05;
    if (age === 0) dropRate = 0.05;
    else if (age === 1) dropRate = 0.15;
    else if (age === 2) dropRate = 0.2;
    else if (age === 3) dropRate = 0.3;
    else if (age === 4) dropRate = 0.4;
    else if (age === 5) dropRate = 0.5;
    else dropRate = Math.min(0.7, 0.5 + (age - 5) * 0.05);

    const fairCarValue = Math.round(newCarPrice * (1 - dropRate));
    const minValue = Math.round(fairCarValue * 0.9);
    const maxValue = Math.round(fairCarValue * 1.1);

    const discountTable = [0, 20, 25, 35, 45, 50];
    const lostDiscount = calcExpiryStatus === 'expired_long';
    const discountPercent =
      calcClaimedLastYear || lostDiscount ? 0 : discountTable[Math.min(5, claimFree)];

    const baseRate = Math.round(fairCarValue * 0.0185);
    const discountedBase = Math.round(baseRate * (1 - discountPercent / 100));
    const addOnCost = calcAddOns.length * 1250;
    const estimatedYearly = Math.max(4500, discountedBase + 2500 + addOnCost);

    const suggestedCovers: { title: string; meaning: string }[] = [];
    if (age <= 5) {
      suggestedCovers.push({
        title: 'Full Parts Replacement (Zero-Dep)',
        meaning: 'Insurance pays the full cost of new parts during accident repairs.',
      });
    }
    if (age <= 3) {
      suggestedCovers.push({
        title: 'Return to Invoice',
        meaning: 'Pays back the full new car price if stolen or damaged beyond repair.',
      });
    }
    if (age <= 7) {
      suggestedCovers.push({
        title: 'Engine Rain & Flood Safety',
        meaning: 'Covers engine damage if rainwater enters during waterlogging.',
      });
    }
    suggestedCovers.push({
      title: '24/7 Road Breakdown Help',
      meaning: 'Free towing, flat tyre change, and battery jump-start anywhere.',
    });

    return {
      fairCarValue,
      minValue,
      maxValue,
      discountPercent,
      lostDiscount,
      estimatedYearly,
      baseRate,
      addOnCost,
      suggestedCovers,
      needsPhotos: calcExpiryStatus !== 'active',
      needsFullPhotos: calcExpiryStatus === 'expired_long',
    };
  }, [calcValue, calcAge, calcClaimFreeYears, calcClaimedLastYear, calcExpiryStatus, calcAddOns]);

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
            setEditPartners(prof.preferredPartners || []);
            setOfflineMode(Boolean(off));
          }}
        />
      </>
    );
  }

  const cardPad = compact ? 10 : 14;
  const initials = (profile.displayName || 'IS')
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderActionBar = () => (
    <View style={[styles.actionBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.between}>
        <Text style={[styles.actionBarSummary, { color: theme.textMuted }]}>
          {activeLeads.length} active · {issuedPolicies.length} issued · {claims.length} claims
        </Text>
        {offlineMode ? (
          <View style={[styles.stageBadge, { backgroundColor: '#FEF3C7' }]}>
            <Text style={[styles.stageBadgeText, { color: '#92400E' }]}>Offline</Text>
          </View>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actionRow}>
        <TouchableOpacity
          onPress={syncAll}
          style={[styles.actionChip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
        >
          <RefreshCw size={14} color={theme.text} strokeWidth={1.75} />
          <Text style={[styles.actionChipText, { color: theme.text }]}>
            {syncing ? 'Syncing...' : 'Sync Queue'}
          </Text>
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
        <BrandGradientButton
          small
          height={34}
          label="New Lead"
          onPress={() => setNewLeadOpen(true)}
          icon={<Plus size={14} color="#FFFFFF" strokeWidth={2} />}
        />
      </ScrollView>
    </View>
  );

  const renderOverview = () => {
    const waitingPdfCount = activeLeads.filter(l => l.stage === 'payment_completed').length;
    const priorityLeadsList = [...activeLeads]
      .sort(
        (a, b) =>
          (a.stage === 'payment_completed' ? 0 : 1) -
          (b.stage === 'payment_completed' ? 0 : 1),
      )
      .slice(0, 2);
    const progressLead = priorityLeadsList[0] || null;
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const getRegBadgeParts = (reg: string) => {
      const clean = (reg || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      return {
        state: clean.slice(0, 2) || 'IN',
        rto: clean.slice(2, 4) || '--',
      };
    };

    return (
      <View style={styles.sectionGap}>
        <DashboardHeroBanner
          theme={theme}
          supervisorName={profile.displayName}
          dateLabel={todayLabel}
        />

        <View style={[styles.kpiGrid, styles.kpiGridHero]}>
          <TouchableOpacity
            onPress={() => navigateTo('leads')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.indigo.bg,
                borderColor: theme.kpi.indigo.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.indigo.iconBg }]}>
              <ClipboardList size={18} color={theme.kpi.indigo.icon} strokeWidth={1.75} />
            </View>
            <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.indigo.text }]}>
              {activeLeads.length}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Active Enquiries</Text>
            {waitingPdfCount > 0 ? (
              <Text style={[styles.kpiHintText, { color: '#D97706' }]}>
                {waitingPdfCount} Paid · Waiting PDF
              </Text>
            ) : null}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigateTo('policies')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.emerald.bg,
                borderColor: theme.kpi.emerald.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.emerald.iconBg }]}>
              <FileCheck2 size={18} color={theme.kpi.emerald.icon} strokeWidth={1.75} />
            </View>
            <Text
              style={[styles.kpiValue, styles.mono, { color: theme.kpi.emerald.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatINR(totalEarnings)}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>FIC Earnings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigateTo('renewals')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.amber.bg,
                borderColor: theme.kpi.amber.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.amber.iconBg }]}>
              <Clock size={18} color={theme.kpi.amber.icon} strokeWidth={1.75} />
            </View>
            <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.amber.text }]}>
              {renewalLeads.length}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Upcoming Renewals</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigateTo('claims')}
            activeOpacity={0.85}
            style={[
              styles.kpiCard,
              {
                backgroundColor: theme.kpi.rose.bg,
                borderColor: theme.kpi.rose.border,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: theme.kpi.rose.iconBg }]}>
              <Shield size={18} color={theme.kpi.rose.icon} strokeWidth={1.75} />
            </View>
            <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.rose.text }]}>
              {claimStats.active}
            </Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Active Claims</Text>
          </TouchableOpacity>
        </View>

        {renderActionBar()}

        {priorityLeadsList.length > 0 ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionHeading, { color: theme.text }]}>Priority Leads</Text>
              <TouchableOpacity onPress={() => navigateTo('leads')} style={styles.sectionLinkRow}>
                <Text style={[styles.linkText, { color: theme.brand }]}>View All</Text>
                <ChevronRight size={14} color={theme.brand} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            {priorityLeadsList.map(lead => {
              const st = STAGE_META[lead.stage];
              const isUrgent = lead.stage === 'payment_completed';
              const regParts = getRegBadgeParts(lead.regNumber);
              return (
                <View
                  key={lead.id}
                  style={[
                    styles.priorityCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isUrgent ? theme.brandBorder : theme.border,
                      shadowColor: theme.shadow,
                    },
                  ]}
                >
                  <View style={styles.priorityTopRow}>
                    <View
                      style={[
                        styles.regTile,
                        {
                          backgroundColor: isUrgent ? theme.brandSoft : theme.surfaceAlt,
                          borderColor: isUrgent ? theme.brandBorder : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.regTileState, { color: theme.brand }]}>
                        {regParts.state}
                      </Text>
                      <Text style={[styles.regTileRto, styles.mono, { color: theme.text }]}>
                        {regParts.rto}
                      </Text>
                    </View>
                    <View style={styles.flex1}>
                      <View style={styles.between}>
                        <Text style={[styles.priorityName, { color: theme.text }]} numberOfLines={1}>
                          {lead.customerName}
                        </Text>
                        <Text
                          style={[
                            styles.priorityCueText,
                            { color: isUrgent ? '#D97706' : st.color },
                          ]}
                          numberOfLines={1}
                        >
                          {isUrgent ? 'Waiting PDF' : st.short}
                        </Text>
                      </View>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={1}>
                        {lead.carMake} {lead.carModel}
                      </Text>
                      <Text
                        style={[styles.priorityRegText, styles.mono, { color: theme.textSubtle }]}
                        numberOfLines={1}
                      >
                        {lead.regNumber}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.priorityBtnRow}>
                    <TouchableOpacity
                      onPress={() => dialCustomer(lead.phone)}
                      style={[styles.priorityCallBtn, { backgroundColor: theme.brand }]}
                    >
                      <Phone size={13} color="#FFFFFF" strokeWidth={1.75} />
                      <Text style={styles.priorityCallText}>Call</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        openWhatsApp(
                          lead.phone,
                          `Hello ${lead.customerName}, regarding your car insurance for ${lead.regNumber}.`,
                        )
                      }
                      style={[
                        styles.priorityWaBtn,
                        {
                          backgroundColor: theme.isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
                          borderColor: theme.isDark ? 'rgba(16, 185, 129, 0.4)' : '#A7F3D0',
                        },
                      ]}
                    >
                      <MessageCircle size={13} color="#059669" strokeWidth={1.75} />
                      <Text style={styles.priorityWaText}>WhatsApp</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => openLeadWorkspace(lead)}
                      style={[
                        styles.priorityViewBtn,
                        { borderColor: theme.brandBorder, backgroundColor: theme.surface },
                      ]}
                    >
                      <Text style={[styles.priorityViewText, { color: theme.brand }]}>View</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {progressLead ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeadingRow}>
              <Text style={[styles.sectionHeading, { color: theme.text }]}>Policy Progress</Text>
              <TouchableOpacity onPress={() => navigateTo('leads')} style={styles.sectionLinkRow}>
                <Text style={[styles.linkText, { color: theme.brand }]}>View All</Text>
                <ChevronRight size={14} color={theme.brand} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <PolicyProgressStepper
              theme={theme}
              stage={progressLead.stage}
              customerName={progressLead.customerName}
              regNumber={progressLead.regNumber}
              onPress={() => openLeadWorkspace(progressLead)}
            />
          </View>
        ) : null}

        <View
          style={[
            styles.panel,
            { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: theme.text }]}>Leads Waiting for Follow-Up</Text>
            <TouchableOpacity onPress={() => navigateTo('leads')}>
              <Text style={[styles.linkText, { color: theme.brand }]}>View All</Text>
            </TouchableOpacity>
          </View>
          {activeLeads.slice(0, 5).map((lead, idx) => {
            const st = STAGE_META[lead.stage];
            return (
              <TouchableOpacity
                key={lead.id}
                onPress={() => openLeadWorkspace(lead)}
                style={[styles.listRow, { borderTopColor: theme.border }]}
              >
                <View style={[styles.indexBadge, { backgroundColor: theme.brandSoft }]}>
                  <Text style={[styles.indexText, styles.mono, { color: theme.brand }]}>{idx + 1}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                    {lead.customerName}
                  </Text>
                  <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]} numberOfLines={1}>
                    {lead.regNumber} · {lead.carMake} {lead.carModel}
                  </Text>
                </View>
                <View style={[styles.stageBadge, { backgroundColor: st.bg }]}>
                  <Text style={[styles.stageBadgeText, { color: st.color }]}>{st.short}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={[
            styles.panel,
            { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: theme.text }]}>Garage Cars Expiring Soon</Text>
            <TouchableOpacity onPress={() => navigateTo('service-leads')}>
              <Text style={[styles.linkText, { color: theme.brand }]}>See All</Text>
            </TouchableOpacity>
          </View>
          {garageLeads
            .filter(g => g.status !== 'converted')
            .slice(0, 3)
            .map(gl => (
              <View key={gl.id} style={[styles.listRow, { borderTopColor: theme.border }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{gl.customerName}</Text>
                  <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                    {gl.regNumber} · {gl.daysUntilExpiry < 0 ? `Expired ${Math.abs(gl.daysUntilExpiry)}d ago` : `${gl.daysUntilExpiry}d left`} · {gl.garageName}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleConvertGarageLead(gl)}
                  style={[styles.smallBtn, { backgroundColor: theme.brand }]}
                >
                  <Text style={styles.smallBtnText}>Pull</Text>
                </TouchableOpacity>
              </View>
            ))}
        </View>

        <View style={styles.kpiGrid}>
          <TouchableOpacity
            onPress={() => navigateTo('advisor')}
            style={[
              styles.shortcutCard,
              { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
            ]}
          >
            <Calculator size={18} color={theme.brand} strokeWidth={1.75} />
            <Text style={[styles.shortcutText, { color: theme.text }]}>Price Calculator</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigateTo('referrals')}
            style={[
              styles.shortcutCard,
              { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
            ]}
          >
            <Users size={18} color={theme.brand} strokeWidth={1.75} />
            <Text style={[styles.shortcutText, { color: theme.text }]}>Staff Referrals</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigateTo('reports')}
            style={[
              styles.shortcutCard,
              { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
            ]}
          >
            <BarChart3 size={18} color={theme.brand} strokeWidth={1.75} />
            <Text style={[styles.shortcutText, { color: theme.text }]}>Daily Reports</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigateTo('policies')}
            style={[
              styles.shortcutCard,
              { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
            ]}
          >
            <FileCheck2 size={18} color={theme.brand} strokeWidth={1.75} />
            <Text style={[styles.shortcutText, { color: theme.text }]}>Issued Policies</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderLeads = () => (
    <View style={styles.sectionGap}>
      <View style={styles.rowGap}>
        <View style={[styles.searchBox, styles.flex1, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
          <TextInput
            value={leadSearch}
            onChangeText={setLeadSearch}
            placeholder="Search name, phone, reg..."
            placeholderTextColor={theme.textSubtle}
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>
        <TouchableOpacity
          onPress={() => setLeadsViewMode(m => (m === 'list' ? 'board' : 'list'))}
          style={[styles.toggleBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.toggleBtnText, { color: theme.brand }]}>
            {leadsViewMode === 'list' ? 'Board' : 'Queue'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        <TouchableOpacity
          onPress={() => setStageFilter('all')}
          style={[
            styles.filterChip,
            {
              backgroundColor: stageFilter === 'all' ? theme.brand : theme.surface,
              borderColor: stageFilter === 'all' ? theme.brand : theme.border,
            },
          ]}
        >
          <Text style={[styles.filterChipText, { color: stageFilter === 'all' ? '#FFFFFF' : theme.textMuted }]}>
            All ({leads.length})
          </Text>
        </TouchableOpacity>
        {STAGE_ORDER.map(st => {
          const count = leads.filter(l => l.stage === st).length;
          const active = stageFilter === st;
          return (
            <TouchableOpacity
              key={st}
              onPress={() => setStageFilter(st)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {STAGE_META[st].short} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {leadsViewMode === 'list' ? (
        filteredLeads.length === 0 ? (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}>
            <Text style={[styles.rowSub, { color: theme.textSubtle, textAlign: 'center' }]}>
              No leads match your current filter.
            </Text>
          </View>
        ) : (
          filteredLeads.map(lead => {
            const st = STAGE_META[lead.stage];
            return (
              <TouchableOpacity
                key={lead.id}
                onPress={() => openLeadWorkspace(lead)}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}
              >
                <View style={styles.between}>
                  <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                    {lead.leadCode || lead.id} · {lead.regNumber}
                  </Text>
                  <View style={[styles.stageBadge, { backgroundColor: st.bg }]}>
                    <Text style={[styles.stageBadgeText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>{lead.customerName}</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  {lead.carMake} {lead.carModel} {lead.carVariant || ''} · {lead.fuelType} · {lead.regYear}
                </Text>
                <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle, marginTop: 4 }]}>
                  {lead.phone} · NCB {lead.ncbPercent}%
                  {lead.quotedPremium ? ` · ${formatINR(lead.quotedPremium)}` : ''}
                </Text>
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    onPress={() => dialCustomer(lead.phone)}
                    style={[styles.actionBtn, { backgroundColor: theme.brand }]}
                  >
                    <Phone size={14} color="#FFFFFF" strokeWidth={1.75} />
                    <Text style={styles.actionBtnText}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      openWhatsApp(
                        lead.phone,
                        `Hello ${lead.customerName}, regarding your car insurance for ${lead.regNumber}.`,
                      )
                    }
                    style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
                  >
                    <MessageCircle size={14} color="#059669" strokeWidth={1.75} />
                    <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openLeadWorkspace(lead)}
                    style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
                  >
                    <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Open</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })
        )
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.boardRow}>
          {STAGE_ORDER.map(st => {
            const colLeads = leads.filter(l => l.stage === st);
            return (
              <View key={st} style={[styles.boardCol, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.panelTitle, { color: STAGE_META[st].color, marginBottom: 8 }]}>
                  {STAGE_META[st].short} ({colLeads.length})
                </Text>
                {colLeads.map(lead => (
                  <TouchableOpacity
                    key={lead.id}
                    onPress={() => openLeadWorkspace(lead)}
                    style={[styles.boardItem, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                  >
                    <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                      {lead.customerName}
                    </Text>
                    <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                      {lead.regNumber}
                    </Text>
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
      {/* 3 Policy Vault KPIs */}
      <View style={styles.miniKpiRow}>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.indigo.bg, borderColor: theme.kpi.indigo.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.indigo.text }]}>Vault Premium</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.indigo.text }]}>
            {formatINR(totalPremium)}
          </Text>
          <Text style={[styles.miniKpiSub, { color: theme.kpi.indigo.text }]}>
            {issuedPolicies.length} policies
          </Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.emerald.bg, borderColor: theme.kpi.emerald.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.emerald.text }]}>FIC Commission</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.emerald.text }]}>
            {formatINR(totalEarnings)}
          </Text>
          <Text style={[styles.miniKpiSub, { color: theme.kpi.emerald.text }]}>Total earned</Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.amber.bg, borderColor: theme.kpi.amber.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.amber.text }]}>45d Watch</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.amber.text }]}>
            {upcomingVaultRenewals}
          </Text>
          <Text style={[styles.miniKpiSub, { color: theme.kpi.amber.text }]}>Expiring soon</Text>
        </View>
      </View>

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

      {/* Insurer filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {['all', ...PARTNER_INSURERS].map(ins => {
          const active = policyInsurerFilter === ins;
          return (
            <TouchableOpacity
              key={ins}
              onPress={() => setPolicyInsurerFilter(ins)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {ins === 'all' ? 'All Insurers' : ins}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredPolicies.map(p => (
        <View key={p.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}>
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
            {p.insurer || '-'} · {p.planType || '-'} · NCB {p.ncbPercent}%
          </Text>
          <Text style={[styles.rowSub, styles.mono, { color: theme.text, marginTop: 4 }]}>
            IDV: {formatINR(p.idvAmount || 0)} · Prem: {formatINR(p.quotedPremium || 0)} · FIC: {formatINR(p.ficEarnings || 0)}
          </Text>
          <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 4 }]}>
            Next Expiry: {formatDateShort(p.nextExpiryDate)} · Shared: {p.sharedVia || 'Pending'}
          </Text>
          <View style={styles.wrapActions}>
            <TouchableOpacity
              onPress={() => handleViewPolicyPdf(p)}
              disabled={busyId === p.id}
              style={[styles.actionBtn, { backgroundColor: theme.brand }]}
            >
              <FileText size={14} color="#FFFFFF" strokeWidth={1.75} />
              <Text style={styles.actionBtnText}>{busyId === p.id ? 'Loading...' : 'View PDF'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDownloadVaultCertificate(p)}
              style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Download size={14} color={theme.text} strokeWidth={1.75} />
              <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Summary</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const msg = `Hello ${p.customerName}, your FIC Complete Car Care motor insurance policy (${p.policyNumber || '-'}) for ${p.regNumber} (${p.insurer || '-'} - ${p.planType || '-'}) is active until ${formatDateShort(p.nextExpiryDate)}. Document: ${p.policyDocument?.fileName || 'Attached'}`;
                copyText(msg, 'Share message copied.');
              }}
              style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Copy size={14} color={theme.text} strokeWidth={1.75} />
              <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Copy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openWhatsApp(p.phone, `Your policy ${p.policyNumber} for ${p.regNumber} is issued.`)}
              style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Send size={14} color="#059669" strokeWidth={1.75} />
              <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setEditingPolicyMeta(p);
                setMetaSharedVia(p.sharedVia || 'WhatsApp');
                setMetaFileName(p.policyDocument?.fileName || `${p.regNumber}_Policy.pdf`);
              }}
              style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
            >
              <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Edit Delivery</Text>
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
          <View key={r.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}>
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
              {r.carMake} {r.carModel} · Expiry: {formatDateShort(r.previousExpiryDate)}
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
      {/* 4 Claims KPIs */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { backgroundColor: theme.kpi.rose.bg, borderColor: theme.kpi.rose.border }]}>
          <Text style={[styles.kpiLabel, { color: theme.kpi.rose.text }]}>Active Cases</Text>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.rose.text }]}>{claimStats.active}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: theme.kpi.indigo.bg, borderColor: theme.kpi.indigo.border }]}>
          <Text style={[styles.kpiLabel, { color: theme.kpi.indigo.text }]}>Cashless Repairs</Text>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.indigo.text }]}>{claimStats.cashless}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: theme.kpi.emerald.bg, borderColor: theme.kpi.emerald.border }]}>
          <Text style={[styles.kpiLabel, { color: theme.kpi.emerald.text }]}>Settled Claims</Text>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.emerald.text }]}>{claimStats.settled}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: theme.kpi.amber.bg, borderColor: theme.kpi.amber.border }]}>
          <Text style={[styles.kpiLabel, { color: theme.kpi.amber.text }]}>Est. Value</Text>
          <Text style={[styles.kpiValue, styles.mono, { color: theme.kpi.amber.text, fontSize: 18 }]}>
            {formatINR(claimStats.totalEst)}
          </Text>
        </View>
      </View>

      <View style={styles.between}>
        <View style={styles.rowGap}>
          {(['all', 'Cashless', 'Reimbursement'] as const).map(t => {
            const active = claimTypeFilter === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setClaimTypeFilter(t)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.brand : theme.surface,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                  {t === 'all' ? 'All Claims' : t}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <BrandGradientButton
          small
          height={34}
          label="New Claim"
          onPress={() => setNewClaimOpen(true)}
          icon={<Plus size={14} color="#FFFFFF" strokeWidth={2} />}
        />
      </View>

      {filteredClaims.map(c => {
        const docsDone = CLAIM_DOC_CHECKLIST.filter(d => c[d.key]).length;
        const noteVal = claimNoteDrafts[c.id] ?? c.surveyorNote ?? '';
        return (
          <View key={c.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}>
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
            {c.vehicleSummary ? (
              <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 2 }]}>{c.vehicleSummary}</Text>
            ) : null}
            <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 4 }]}>
              {c.workshop} · Est: {formatINR(c.estimatedAmount)} · {formatDateShort(c.incidentDate)}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textMuted, marginTop: 4 }]}>{c.description}</Text>

            {/* 5-Document SOP Checklist */}
            <View style={[styles.dividerTop, { borderTopColor: theme.border }]}>
              <View style={styles.between}>
                <Text style={[styles.fieldLabel, { color: theme.text, marginTop: 0 }]}>
                  5-Document Checklist ({docsDone}/5)
                </Text>
                <TouchableOpacity onPress={() => handleCopyClaimChecklist(c)}>
                  <Text style={[styles.linkText, { color: theme.brand }]}>Copy WhatsApp Checklist</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.wrapRow}>
                {CLAIM_DOC_CHECKLIST.map(docItem => {
                  const checked = c[docItem.key];
                  return (
                    <TouchableOpacity
                      key={docItem.key}
                      disabled={c.stage === 'Settled'}
                      onPress={() => handleToggleClaimDoc(c, docItem.key)}
                      style={[
                        styles.checkChip,
                        {
                          backgroundColor: checked ? '#ECFDF5' : theme.surfaceAlt,
                          borderColor: checked ? '#10B981' : theme.border,
                        },
                      ]}
                    >
                      <Check
                        size={12}
                        color={checked ? '#059669' : theme.textSubtle}
                        strokeWidth={2}
                      />
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: checked ? '#065F46' : theme.textMuted },
                        ]}
                      >
                        {docItem.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Stage Switcher */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted, marginTop: 10 }]}>Claim Stage</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {CLAIM_STAGES.map(st => {
                const active = c.stage === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => {
                      persistClaims(claims.map(x => (x.id === c.id ? { ...x, stage: st } : x)));
                      showToast(`Claim moved to ${st}.`);
                    }}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? theme.brand : theme.surfaceAlt,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Surveyor & Garage Coordination Note */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted, marginTop: 8 }]}>
              Surveyor & Garage Coordination Note
            </Text>
            <TextInput
              value={noteVal}
              editable={c.stage !== 'Settled'}
              onChangeText={v => setClaimNoteDrafts(prev => ({ ...prev, [c.id]: v }))}
              placeholder="Add surveyor visit time or garage note..."
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
            {c.stage !== 'Settled' ? (
              <TouchableOpacity
                onPress={() => {
                  persistClaims(
                    claims.map(x => (x.id === c.id ? { ...x, surveyorNote: noteVal.trim() } : x)),
                  );
                  showToast('Surveyor note saved.');
                }}
                style={[styles.smallBtn, { backgroundColor: '#0F172A', alignSelf: 'flex-end', marginTop: 8 }]}
              >
                <Text style={styles.smallBtnText}>Save Note</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        );
      })}
    </View>
  );

  const renderReferrals = () => (
    <View style={styles.sectionGap}>
      {/* 3 Referral KPIs */}
      <View style={styles.miniKpiRow}>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.amber.bg, borderColor: theme.kpi.amber.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.amber.text }]}>Locked</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.amber.text }]}>
            {formatINR(referralStats.locked)}
          </Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.indigo.bg, borderColor: theme.kpi.indigo.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.indigo.text }]}>Credited</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.indigo.text }]}>
            {formatINR(referralStats.credited)}
          </Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.emerald.bg, borderColor: theme.kpi.emerald.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.emerald.text }]}>Disbursed</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.emerald.text }]}>
            {formatINR(referralStats.disbursed)}
          </Text>
        </View>
      </View>

      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
        <TextInput
          value={referralSearch}
          onChangeText={setReferralSearch}
          placeholder="Search technician, garage, reg no..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {(['all', 'locked', 'credited', 'disbursed'] as const).map(st => {
          const active = referralFilter === st;
          return (
            <TouchableOpacity
              key={st}
              onPress={() => setReferralFilter(st)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {st === 'all' ? 'All Referrals' : st.charAt(0).toUpperCase() + st.slice(1)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredReferrals.map(ref => (
        <View key={ref.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}>
          <View style={styles.between}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>{ref.technicianName}</Text>
            <View
              style={[
                styles.stageBadge,
                {
                  backgroundColor:
                    ref.payoutStatus === 'disbursed'
                      ? '#ECFDF5'
                      : ref.payoutStatus === 'credited'
                      ? '#EEF2FF'
                      : '#FEF3C7',
                },
              ]}
            >
              <Text
                style={[
                  styles.stageBadgeText,
                  {
                    color:
                      ref.payoutStatus === 'disbursed'
                        ? '#059669'
                        : ref.payoutStatus === 'credited'
                        ? '#4F46E5'
                        : '#D97706',
                  },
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
          <View style={[styles.between, { marginTop: 8 }]}>
            <Text style={[styles.rowSub, styles.mono, { color: theme.brand, fontWeight: '700' }]}>
              Reward: {formatINR(ref.rewardAmount)}
              {ref.creditedDate ? ` · ${formatDateShort(ref.creditedDate)}` : ''}
            </Text>
            {ref.payoutStatus === 'credited' ? (
              <TouchableOpacity
                onPress={() => {
                  persistReferrals(
                    referrals.map(x =>
                      x.id === ref.id ? { ...x, payoutStatus: 'disbursed' } : x,
                    ),
                  );
                  showToast(`${ref.technicianName} payout marked disbursed.`);
                }}
                style={[styles.smallBtn, { backgroundColor: '#059669' }]}
              >
                <Text style={styles.smallBtnText}>Mark Disbursed</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );

  const renderGarageLeads = () => (
    <View style={styles.sectionGap}>
      {/* 3 Garage Lead KPIs */}
      <View style={styles.miniKpiRow}>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.rose.bg, borderColor: theme.kpi.rose.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.rose.text }]}>Expired</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.rose.text }]}>
            {garageStats.expired}
          </Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.amber.bg, borderColor: theme.kpi.amber.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.amber.text }]}>≤ 30 Days</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.amber.text }]}>
            {garageStats.within30}
          </Text>
        </View>
        <View style={[styles.miniKpi, { backgroundColor: theme.kpi.emerald.bg, borderColor: theme.kpi.emerald.border }]}>
          <Text style={[styles.miniKpiLabel, { color: theme.kpi.emerald.text }]}>Pulled</Text>
          <Text style={[styles.miniKpiVal, styles.mono, { color: theme.kpi.emerald.text }]}>
            {garageStats.converted}
          </Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {[
          { id: 'active' as const, label: 'Actionable Cars' },
          { id: 'expired' as const, label: 'Already Expired' },
          { id: 'expiring' as const, label: 'Expiring ≤ 30 Days' },
          { id: 'converted' as const, label: 'Pulled to Queue' },
        ].map(tab => {
          const active = garageFilter === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setGarageFilter(tab.id)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredGarageLeads.map(gl => {
        const isExpired = gl.daysUntilExpiry < 0;
        const isLapsed90 = gl.daysUntilExpiry < -90;
        return (
          <View key={gl.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}>
            <View style={styles.between}>
              <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle }]}>
                {gl.bookingRef} · {gl.regNumber}
              </Text>
              <View style={[styles.stageBadge, { backgroundColor: isExpired ? '#FFE4E6' : '#FEF3C7' }]}>
                <Text style={[styles.stageBadgeText, { color: isExpired ? '#E11D48' : '#D97706' }]}>
                  {isExpired ? `Expired ${Math.abs(gl.daysUntilExpiry)}d ago` : `${gl.daysUntilExpiry}d left`}
                </Text>
              </View>
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{gl.customerName}</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              {gl.carMake} {gl.carModel} ({gl.fuelType}, {gl.regYear}) · {gl.garageName}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSubtle, marginTop: 2 }]}>
              Advisor: {gl.serviceAdvisor} · Service: {formatDateShort(gl.serviceDate)} · Expiry:{' '}
              {formatDateShort(gl.policyExpiryDate)}
            </Text>
            {isLapsed90 ? (
              <View style={[styles.warningBanner, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' }]}>
                <AlertTriangle size={14} color="#BE123C" strokeWidth={1.75} />
                <Text style={styles.warningText}>&gt;90d lapse: 6-angle inspection required</Text>
              </View>
            ) : null}
            <View style={styles.wrapActions}>
              <TouchableOpacity
                onPress={() => dialCustomer(gl.phone)}
                style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
              >
                <Phone size={14} color={theme.text} strokeWidth={1.75} />
                <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Call</Text>
              </TouchableOpacity>
              {gl.status === 'open' ? (
                <TouchableOpacity
                  onPress={() => handleMarkGarageContacted(gl)}
                  style={[styles.actionBtnOutline, { borderColor: theme.brand }]}
                >
                  <Text style={[styles.actionBtnOutlineText, { color: theme.brand }]}>Mark Contacted</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                disabled={gl.status === 'converted'}
                onPress={() => handleConvertGarageLead(gl)}
                style={[
                  styles.actionBtn,
                  { backgroundColor: gl.status === 'converted' ? '#059669' : theme.brand },
                ]}
              >
                <Check size={14} color="#FFFFFF" strokeWidth={2} />
                <Text style={styles.actionBtnText}>
                  {gl.status === 'converted' ? 'In OTP Queue' : 'Pull to Queue'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );

  const renderAdvisor = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 8 }]}>
          Simple Car Insurance Estimator
        </Text>
        <View style={styles.rowGap}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Customer Name</Text>
            <TextInput
              value={calcCustomer}
              onChangeText={setCalcCustomer}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Car Number</Text>
            <TextInput
              value={calcCarNo}
              onChangeText={v => setCalcCarNo(v.toUpperCase())}
              autoCapitalize="characters"
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>New Car Price (INR)</Text>
        <TextInput
          value={calcValue}
          onChangeText={v => setCalcValue(v.replace(/\D/g, ''))}
          keyboardType="numeric"
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <View style={[styles.wrapRow, { marginTop: 8 }]}>
          {QUICK_PRICE_PRESETS.map(p => {
            const active = Number(calcValue) === p.value;
            return (
              <TouchableOpacity
                key={p.label}
                onPress={() => setCalcValue(String(p.value))}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.brand : theme.surfaceAlt,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.rowGap}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Car Age (Years)</Text>
            <TextInput
              value={calcAge}
              onChangeText={v => setCalcAge(v.replace(/\D/g, ''))}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Claim-Free Years</Text>
            <TextInput
              value={calcClaimFreeYears}
              onChangeText={v => setCalcClaimFreeYears(v.replace(/\D/g, ''))}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>

        <View style={[styles.between, { marginVertical: 10 }]}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Claimed Last Year (resets discount)</Text>
          <Switch value={calcClaimedLastYear} onValueChange={setCalcClaimedLastYear} />
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Previous Policy Status</Text>
        <View style={styles.wrapRow}>
          {[
            { id: 'active' as const, label: 'Active' },
            { id: 'expired_recent' as const, label: 'Expired < 90d' },
            { id: 'expired_long' as const, label: 'Expired > 90d' },
          ].map(opt => {
            const active = calcExpiryStatus === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => setCalcExpiryStatus(opt.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.brand : theme.surfaceAlt,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Add-On Covers</Text>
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
                  {
                    backgroundColor: active ? theme.brand : theme.surfaceAlt,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ao}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder }]}>
        <Text style={[styles.fieldLabel, { color: theme.brand }]}>Fair Car Cover Value (IDV)</Text>
        <Text style={[styles.bigStat, styles.mono, { color: theme.text }]}>
          {formatINR(calcResult.fairCarValue)}
        </Text>
        <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted }]}>
          Range: {formatINR(calcResult.minValue)} – {formatINR(calcResult.maxValue)}
        </Text>
        <Text style={[styles.fieldLabel, { color: theme.brand, marginTop: 10 }]}>
          Estimated Yearly Price · Safe-Driver Discount {calcResult.discountPercent}%
        </Text>
        <Text style={[styles.bigStat, styles.mono, { color: theme.brand }]}>
          ~{formatINR(calcResult.estimatedYearly)} / yr
        </Text>
        {calcResult.needsPhotos ? (
          <View style={[styles.warningBanner, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
            <AlertTriangle size={14} color="#B45309" strokeWidth={1.75} />
            <Text style={[styles.warningText, { color: '#92400E' }]}>
              {calcResult.needsFullPhotos
                ? 'Expired > 90 days: NCB reset to 0% and full 6-angle photo + RC inspection required.'
                : 'Policy expired: quick photo inspection of the car is required before issuing.'}
            </Text>
          </View>
        ) : null}

        <BrandGradientButton
          label="Copy WhatsApp Estimate"
          onPress={() => {
            const lines = [
              `Hello ${calcCustomer}, here is your simple car insurance estimate for ${calcCarNo}:`,
              `- Car Cover Value: ${formatINR(calcResult.fairCarValue)} (${formatINR(calcResult.minValue)} - ${formatINR(calcResult.maxValue)})`,
              `- Safe-Driver Discount: ${calcResult.discountPercent}% off`,
              `- Estimated Yearly Price: ~${formatINR(calcResult.estimatedYearly)} / year`,
              `- Suggested Covers: ${calcResult.suggestedCovers.map(c => c.title).join(', ')}`,
            ];
            if (calcResult.needsPhotos) {
              lines.push(
                calcResult.needsFullPhotos
                  ? 'Note: Full photo inspection (all sides + RC) is required before starting the policy.'
                  : 'Note: Quick phone photo check is required before starting the policy.',
              );
            }
            copyText(lines.join('\n'), 'WhatsApp estimate copied.');
          }}
          style={{ marginTop: 12 }}
          icon={<Copy size={15} color="#FFFFFF" strokeWidth={1.75} />}
        />
      </View>

      <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 8 }]}>
          Recommended Covers Explained
        </Text>
        {calcResult.suggestedCovers.map(item => (
          <View key={item.title} style={[styles.listRow, { borderTopColor: theme.border }]}>
            <ShieldCheck size={18} color={theme.brand} strokeWidth={1.75} />
            <View style={styles.flex1}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>{item.meaning}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const renderReports = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.between}>
          <Text style={[styles.panelTitle, { color: theme.text }]}>Daily Report Date</Text>
          <TouchableOpacity
            onPress={handleExportReportsCsv}
            style={[styles.actionBtnOutline, { borderColor: theme.borderStrong }]}
          >
            <Download size={14} color={theme.text} strokeWidth={1.75} />
            <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Export CSV</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.rowGap, { marginTop: 8 }]}>
          <TouchableOpacity
            onPress={() => setReportDate(d => shiftISODate(d, -1))}
            style={[styles.toggleBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
          >
            <ChevronLeft size={16} color={theme.text} strokeWidth={1.75} />
          </TouchableOpacity>
          <TextInput
            value={reportDate}
            onChangeText={setReportDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={theme.textSubtle}
            style={[
              styles.input,
              styles.flex1,
              styles.mono,
              { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, textAlign: 'center' },
            ]}
          />
          <TouchableOpacity
            onPress={() => setReportDate(d => shiftISODate(d, 1))}
            style={[styles.toggleBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
          >
            <ChevronRight size={16} color={theme.text} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.panelTitle, { color: theme.text, marginTop: 14, marginBottom: 6 }]}>
          {liveReportMetrics ? 'Live Server Metrics' : 'Auto-Calculated Today'}
        </Text>
        <Text style={[styles.rowSub, styles.mono, { color: theme.textMuted }]}>
          Leads: {liveReportMetrics?.leadsHandled ?? leads.length} · Issued:{' '}
          {liveReportMetrics?.policiesIssued ?? issuedPolicies.length} · Claims: {claims.length}
        </Text>
        <Text style={[styles.rowSub, styles.mono, { color: theme.brand, marginTop: 4 }]}>
          Premium: {formatINR(liveReportMetrics?.totalPremium ?? totalPremium)} · FIC:{' '}
          {formatINR(liveReportMetrics?.totalFicEarnings ?? totalEarnings)}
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
                  {
                    backgroundColor: active ? theme.brand : theme.surfaceAlt,
                    borderColor: active ? theme.brand : theme.border,
                  },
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
                  setSelectedBottlenecks(prev =>
                    prev.includes(tag) ? prev.filter(x => x !== tag) : [...prev, tag],
                  )
                }
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? '#D97706' : theme.surfaceAlt,
                    borderColor: active ? '#D97706' : theme.border,
                  },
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
        <BrandGradientButton
          label={submittingReport ? 'Submitting...' : 'Submit Daily Report'}
          onPress={handleSubmitReport}
          disabled={submittingReport}
          style={{ marginTop: 12 }}
        />
      </View>

      <Text style={[styles.panelTitle, { color: theme.text }]}>Submitted History</Text>
      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Search size={16} color={theme.textSubtle} strokeWidth={1.75} />
        <TextInput
          value={reportSearch}
          onChangeText={setReportSearch}
          placeholder="Search history by date or note..."
          placeholderTextColor={theme.textSubtle}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      {filteredReports.map(r => {
        const expanded = expandedReportId === r.id;
        return (
          <TouchableOpacity
            key={r.id}
            onPress={() => setExpandedReportId(expanded ? null : r.id)}
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: cardPad }]}
          >
            <View style={styles.between}>
              <Text style={[styles.rowTitle, styles.mono, { color: theme.text }]}>{r.reportDate}</Text>
              <Text style={[styles.stageBadgeText, { color: theme.brand }]}>{r.deskHealth}</Text>
            </View>
            <Text style={[styles.rowSub, styles.mono, { color: theme.textSubtle, marginTop: 2 }]}>
              Issued: {r.policiesIssued} · Net FIC: {formatINR(r.netFicEarnings)}
            </Text>
            {expanded ? (
              <View style={{ marginTop: 8, gap: 4 }}>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>Highlights: {r.highlights || '-'}</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Admin Action: {r.adminActionRequired || 'None'}
                </Text>
                {r.nextDayPlan ? (
                  <Text style={[styles.rowSub, { color: theme.textMuted }]}>Next Day: {r.nextDayPlan}</Text>
                ) : null}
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
        <Text style={[styles.cardTitle, { color: theme.text, textAlign: 'center' }]}>
          {profile.displayName}
        </Text>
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
          onChangeText={v => setEditPhone(v.replace(/\D/g, '').slice(0, 10))}
          keyboardType="phone-pad"
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
        />
        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Assigned FIC Hub</Text>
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

        <Text style={[styles.fieldLabel, { color: theme.textMuted, marginTop: 10 }]}>
          Authorized Partner Apps on This Device (up to 6)
        </Text>
        <View style={styles.wrapRow}>
          {PARTNER_INSURERS.map(ins => {
            const active = editPartners.includes(ins);
            return (
              <TouchableOpacity
                key={ins}
                onPress={() =>
                  setEditPartners(prev =>
                    prev.includes(ins) ? prev.filter(p => p !== ins) : [...prev, ins].slice(0, 6),
                  )
                }
                style={[
                  styles.checkChip,
                  {
                    backgroundColor: active ? theme.brandSoft : theme.surfaceAlt,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Check size={12} color={active ? theme.brand : theme.textSubtle} strokeWidth={2} />
                <Text style={[styles.filterChipText, { color: active ? theme.brand : theme.textMuted }]}>
                  {ins}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <BrandGradientButton
          label={savingProfile ? 'Saving Profile...' : 'Save Profile'}
          onPress={handleSaveProfile}
          disabled={savingProfile}
          style={{ marginTop: 14 }}
        />
      </View>

      {/* Workspace Preferences */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 8 }]}>Workspace Preferences</Text>
        <View style={[styles.listRow, { borderTopColor: theme.border }]}>
          <View style={styles.flex1}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Color Theme</Text>
            <Text style={[styles.rowSub, { color: theme.textSubtle }]}>
              {isDark ? 'Dark slate workspace' : 'Light crisp workspace'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={toggleDarkMode}
            style={[styles.smallBtnOutline, { borderColor: theme.borderStrong }]}
          >
            <Text style={[styles.smallBtnOutlineText, { color: theme.text }]}>
              Switch to {isDark ? 'Light' : 'Dark'}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.listRow, { borderTopColor: theme.border }]}>
          <View style={styles.flex1}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Row Density</Text>
            <Text style={[styles.rowSub, { color: theme.textSubtle }]}>
              {compact ? 'High-density compact cards' : 'Comfortable spaced cards'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={toggleCompact}
            style={[styles.smallBtnOutline, { borderColor: theme.borderStrong }]}
          >
            <Text style={[styles.smallBtnOutlineText, { color: theme.text }]}>
              Switch to {compact ? 'Comfortable' : 'Compact'}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.listRow, { borderTopColor: theme.border }]}>
          <View style={styles.flex1}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Notification Categories & Push</Text>
            <Text style={[styles.rowSub, { color: theme.textSubtle }]}>
              {Object.values(notifPrefs.categories).filter(Boolean).length} of 6 categories enabled ·{' '}
              {notifPrefs.pushEnabled ? 'Push ON' : 'Push OFF'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setNotifModalTab('settings');
              setNotifModalOpen(true);
            }}
            style={[styles.smallBtnOutline, { borderColor: theme.brand }]}
          >
            <Text style={[styles.smallBtnOutlineText, { color: theme.brand }]}>Configure</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Change Password */}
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
          placeholder="New password (min 8 chars, letters + numbers)"
          placeholderTextColor={theme.textSubtle}
          secureTextEntry
          style={[
            styles.input,
            { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text, marginTop: 8 },
          ]}
        />
        <TouchableOpacity
          disabled={updatingPass}
          onPress={handleUpdatePassword}
          style={[
            styles.actionBtnOutline,
            { borderColor: theme.borderStrong, marginTop: 10, justifyContent: 'center', height: 42 },
          ]}
        >
          <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>
            {updatingPass ? 'Updating...' : 'Update Password'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 4-Step SOP Quick Guide + Sample Reset */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.panelTitle, { color: theme.text, marginBottom: 8 }]}>
          4-Step Operational SOP Quick Guide
        </Text>
        {SOP_STEPS.map((step, i) => (
          <View key={step.title} style={[styles.listRow, { borderTopColor: theme.border }]}>
            <View style={[styles.indexBadge, { backgroundColor: theme.brandSoft }]}>
              <Text style={[styles.indexText, styles.mono, { color: theme.brand }]}>{i + 1}</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{step.title}</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>{step.detail}</Text>
            </View>
          </View>
        ))}
        <TouchableOpacity
          disabled={seedingSample}
          onPress={handleResetSampleData}
          style={[
            styles.actionBtnOutline,
            { borderColor: theme.brand, justifyContent: 'center', height: 42, marginTop: 10 },
          ]}
        >
          <Database size={15} color={theme.brand} strokeWidth={1.75} />
          <Text style={[styles.actionBtnOutlineText, { color: theme.brand }]}>
            {seedingSample ? 'Resetting...' : 'Reset to Sample Operations Data'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={handleLogout}
        style={[styles.logoutBtn, { borderColor: '#FECDD3', backgroundColor: '#FFF1F2' }]}
      >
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
      default:
        return renderOverview();
    }
  };

  const quickSearchItems = (Object.keys(SCREEN_META) as ScreenKey[]).filter(k =>
    `${SCREEN_META[k].title} ${SCREEN_META[k].subtitle}`
      .toLowerCase()
      .includes(quickSearchQuery.trim().toLowerCase()),
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.headerBg} />

      {/* Top App Bar */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.headerBg, borderBottomColor: theme.border, shadowColor: theme.shadow },
        ]}
      >
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.iconBtn}>
          <Menu size={22} color={theme.text} strokeWidth={1.75} />
        </TouchableOpacity>
        <View style={styles.flex1}>
          {activeScreen === 'overview' ? (
            <FicShieldLogo compact subtitle="Insurance Operations" isDark={isDark} />
          ) : (
            <>
              <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
                {SCREEN_META[activeScreen].title}
              </Text>
              <Text style={[styles.headerSubtitle, { color: theme.textSubtle }]} numberOfLines={1}>
                {SCREEN_META[activeScreen].subtitle}
              </Text>
            </>
          )}
        </View>
        <TouchableOpacity onPress={() => setSearchModalOpen(true)} style={styles.iconBtn}>
          <Search size={20} color={theme.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setNotifModalOpen(true)} style={styles.iconBtn}>
          <Bell size={20} color={theme.textMuted} strokeWidth={1.75} />
          {unreadNotifs > 0 ? (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>
                {unreadNotifs > 99 ? '99+' : unreadNotifs}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity onPress={toggleDarkMode} style={styles.iconBtn}>
          {isDark ? (
            <Sun size={20} color="#F59E0B" strokeWidth={1.75} />
          ) : (
            <Moon size={20} color={theme.textMuted} strokeWidth={1.75} />
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigateTo('profile')} style={[styles.avatar, { backgroundColor: theme.brand }]}>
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

      {/* Fixed Bottom Navigation */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: theme.bottomBarBg, borderTopColor: theme.border, shadowColor: theme.shadow },
        ]}
      >
        {[
          { key: 'overview' as ScreenKey, label: 'Dashboard', icon: LayoutDashboard },
          { key: 'leads' as ScreenKey, label: 'Leads', icon: ClipboardList },
          { key: 'policies' as ScreenKey, label: 'Policies', icon: FileCheck2 },
          { key: 'renewals' as ScreenKey, label: 'Renewals', icon: Clock },
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeScreen === tab.key;
          return (
            <TouchableOpacity key={tab.key} onPress={() => navigateTo(tab.key)} style={styles.bottomItem}>
              <View
                style={[
                  styles.bottomActiveIndicator,
                  { backgroundColor: active ? theme.brand : 'transparent' },
                ]}
              />
              <Icon size={20} color={active ? theme.brand : theme.textSubtle} strokeWidth={1.75} />
              <Text
                style={[
                  styles.bottomLabel,
                  { color: active ? theme.brand : theme.textSubtle, fontWeight: active ? '700' : '600' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={() => setDrawerOpen(true)} style={styles.bottomItem}>
          <View
            style={[
              styles.bottomActiveIndicator,
              { backgroundColor: drawerOpen ? theme.brand : 'transparent' },
            ]}
          />
          <Menu size={20} color={drawerOpen ? theme.brand : theme.textSubtle} strokeWidth={1.75} />
          <Text
            style={[
              styles.bottomLabel,
              { color: drawerOpen ? theme.brand : theme.textSubtle, fontWeight: drawerOpen ? '700' : '600' },
            ]}
          >
            More
          </Text>
        </TouchableOpacity>
      </View>

      {/* Toast */}
      {toast ? (
        <View style={[styles.toast, { backgroundColor: '#0F172A' }]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* Slide-Out Drawer */}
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
              <FicShieldLogo compact subtitle="Insurance Desk" isDark={isDark} />
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <X size={20} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.flex1}>
              {DRAWER_SECTIONS.map(sec => (
                <View key={sec.heading} style={{ marginBottom: 14 }}>
                  <Text style={[styles.drawerHeading, { color: theme.textSubtle }]}>{sec.heading}</Text>
                  {sec.items.map(item => {
                    const Icon = item.icon;
                    const active = activeScreen === item.key;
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
                        <Text
                          style={[
                            styles.drawerItemText,
                            { color: active ? theme.brand : theme.text },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={handleLogout} style={[styles.drawerItem, { borderTopWidth: 1, borderTopColor: theme.border }]}>
              <LogOut size={18} color="#E11D48" strokeWidth={1.75} />
              <Text style={[styles.drawerItemText, { color: '#E11D48' }]}>Sign Out</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Quick Jump Search Modal */}
      <Modal visible={searchModalOpen} transparent animationType="fade" onRequestClose={() => setSearchModalOpen(false)}>
        <View style={[styles.modalCenter, { backgroundColor: theme.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
            <View style={[styles.between, { marginBottom: 10 }]}>
              <Text style={[styles.panelTitle, { color: theme.text }]}>Jump to Page</Text>
              <TouchableOpacity onPress={() => setSearchModalOpen(false)}>
                <X size={20} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={quickSearchQuery}
              onChangeText={setQuickSearchQuery}
              placeholder="Search screens..."
              placeholderTextColor={theme.textSubtle}
              autoFocus
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
            <ScrollView style={{ maxHeight: 300, marginTop: 10 }}>
              {quickSearchItems.map(key => (
                <TouchableOpacity
                  key={key}
                  onPress={() => {
                    setQuickSearchQuery('');
                    navigateTo(key);
                  }}
                  style={[styles.listRow, { borderTopColor: theme.border }]}
                >
                  <View style={styles.flex1}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{SCREEN_META[key].title}</Text>
                    <Text style={[styles.rowSub, { color: theme.textSubtle }]}>{SCREEN_META[key].subtitle}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal visible={notifModalOpen} transparent animationType="fade" onRequestClose={() => setNotifModalOpen(false)}>
        <View style={[styles.modalCenter, { backgroundColor: theme.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border, padding: 0, overflow: 'hidden' }]}>
            <View style={[styles.between, { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border }]}>
              <Text style={[styles.panelTitle, { color: theme.text, flex: 1 }]}>
                {notifModalTab === 'inbox'
                  ? `Notifications (${unreadNotifs} unread)`
                  : 'Notification Settings'}
              </Text>
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 999,
                  backgroundColor: notifBackendLive ? '#DCFCE7' : '#FEF3C7',
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: notifBackendLive ? '#15803D' : '#B45309',
                  }}
                >
                  {notifBackendLive ? 'Backend Live' : 'Local Cache'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setNotifModalOpen(false)}>
                <X size={20} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>

            {/* Inbox / Settings Tab Bar */}
            <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.border }}>
              <TouchableOpacity
                onPress={() => setNotifModalTab('inbox')}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderBottomWidth: notifModalTab === 'inbox' ? 2 : 0,
                  borderBottomColor: theme.brand,
                }}
              >
                <Bell
                  size={14}
                  color={notifModalTab === 'inbox' ? theme.brand : theme.textMuted}
                  strokeWidth={1.75}
                />
                <Text style={{ fontSize: 12, fontWeight: '700', color: notifModalTab === 'inbox' ? theme.brand : theme.textMuted }}>
                  Inbox ({enabledNotifs.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setNotifModalTab('settings')}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderBottomWidth: notifModalTab === 'settings' ? 2 : 0,
                  borderBottomColor: theme.brand,
                }}
              >
                <SlidersHorizontal
                  size={14}
                  color={notifModalTab === 'settings' ? theme.brand : theme.textMuted}
                  strokeWidth={1.75}
                />
                <Text style={{ fontSize: 12, fontWeight: '700', color: notifModalTab === 'settings' ? theme.brand : theme.textMuted }}>
                  Settings
                </Text>
              </TouchableOpacity>
            </View>

            {notifModalTab === 'inbox' ? (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6 }}
                >
                  <TouchableOpacity
                    onPress={() => setNotifCategoryFilter('all')}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      borderWidth: 1,
                      backgroundColor: notifCategoryFilter === 'all' ? theme.brand : theme.surfaceAlt,
                      borderColor: notifCategoryFilter === 'all' ? theme.brand : theme.border,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: notifCategoryFilter === 'all' ? '#FFFFFF' : theme.textMuted }}>
                      All
                    </Text>
                  </TouchableOpacity>
                  {INSURANCE_NOTIFICATION_CATEGORIES.map(cat => {
                    const active = notifCategoryFilter === cat.key;
                    const enabled = notifPrefs.categories[cat.key] !== false;
                    return (
                      <TouchableOpacity
                        key={cat.key}
                        onPress={() => setNotifCategoryFilter(cat.key)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 999,
                          borderWidth: 1,
                          backgroundColor: active ? cat.color : theme.surfaceAlt,
                          borderColor: active ? cat.color : theme.border,
                          opacity: enabled ? 1 : 0.45,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : theme.textMuted }}>
                          {cat.label.split(' ')[0]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {unreadNotifs > 0 ? (
                  <View style={{ paddingHorizontal: 14, paddingBottom: 6, alignItems: 'flex-end' }}>
                    <TouchableOpacity
                      onPress={async () => {
                        const next = notifications.map(x => ({ ...x, read: true }));
                        setNotifications(next);
                        saveLocalCollection('notifications', next);
                        if (token) await markAllNotificationsRead();
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brand }}>
                        Mark all read
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                <ScrollView style={{ maxHeight: 330 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }}>
                  {visibleNotifs.length === 0 ? (
                    <Text style={[styles.rowSub, { color: theme.textSubtle, textAlign: 'center', paddingVertical: 24 }]}>
                      No notifications match the selected category.
                    </Text>
                  ) : (
                    visibleNotifs.map(n => {
                      const catMeta =
                        INSURANCE_NOTIFICATION_CATEGORIES.find(c => c.key === n.category) ||
                        INSURANCE_NOTIFICATION_CATEGORIES[4];
                      return (
                        <TouchableOpacity
                          key={n.id}
                          onPress={() => handleTapNotification(n)}
                          style={[
                            styles.listRow,
                            {
                              borderTopColor: theme.border,
                              backgroundColor: n.read ? 'transparent' : theme.brandSoft,
                              paddingHorizontal: 10,
                              borderRadius: 8,
                            },
                          ]}
                        >
                          <View style={styles.flex1}>
                            <Text style={[styles.rowTitle, { color: theme.text }]}>{n.title}</Text>
                            <Text style={[styles.rowSub, { color: theme.textMuted }]}>{n.message}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                              <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: `${catMeta.color}18` }}>
                                <Text style={{ fontSize: 10, fontWeight: '700', color: catMeta.color }}>
                                  {catMeta.label}
                                </Text>
                              </View>
                              <Text style={{ fontSize: 10, color: theme.textSubtle }}>
                                {n.fromBackend ? (n.isSystemLive ? 'Live Queue' : n.senderName || 'Backend') : 'Local'} · {n.time}
                              </Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </>
            ) : (
              <ScrollView style={{ maxHeight: 410 }} contentContainerStyle={{ padding: 14, gap: 10 }}>
                <View style={{ borderWidth: 1, borderRadius: 12, padding: 12, gap: 4, backgroundColor: theme.surfaceAlt, borderColor: theme.border }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>
                    Delivery Status
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    Backend Feed:{' '}
                    <Text style={{ fontWeight: '700', color: notifBackendLive ? '#15803D' : '#B45309' }}>
                      {notifBackendLive
                        ? notifBackendSource === 'demo_memory'
                          ? 'Connected (Demo Store)'
                          : 'Connected (Live API)'
                        : 'Offline (Local Cache)'}
                    </Text>
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    Android Permission:{' '}
                    <Text style={{ fontWeight: '700', color: osPermState === 'granted' ? '#15803D' : '#B45309' }}>
                      {osPermState === 'granted' ? 'Allowed' : osPermState === 'denied' ? 'Blocked' : 'Not Required'}
                    </Text>
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    Mobile Push Server:{' '}
                    <Text style={{ fontWeight: '700', color: pushConfigured ? '#15803D' : '#B45309' }}>
                      {pushConfigured
                        ? `FCM Ready (${pushDeviceCount} device${pushDeviceCount === 1 ? '' : 's'})`
                        : 'Pending Firebase FCM Keys'}
                    </Text>
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    {osPermState !== 'granted' ? (
                      <TouchableOpacity
                        onPress={async () => {
                          const next = await requestNotificationPermission(
                            'Enable Desk Notifications',
                            'Allow FIC Insurance to notify you about new leads, payments, and admin updates.',
                          );
                          setOsPermState(next);
                        }}
                        style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: theme.brand }}
                      >
                        <Text style={{ color: theme.brand, fontSize: 11.5, fontWeight: '700' }}>
                          Allow OS Alerts
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      disabled={testingPush}
                      onPress={handleSendTestPush}
                      style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: theme.brand }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                        {testingPush ? 'Testing...' : 'Send Test Alert'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, padding: 12, gap: 8, borderColor: theme.border, backgroundColor: theme.surface }}>
                  <View style={styles.flex1}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                      Mobile Push Notifications
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      Deliver enabled alerts to your phone notification tray
                    </Text>
                  </View>
                  <Switch
                    value={notifPrefs.pushEnabled}
                    onValueChange={val => handleUpdateNotifPrefs({ ...notifPrefs, pushEnabled: val })}
                    trackColor={{ true: theme.brand, false: theme.borderStrong }}
                  />
                </View>

                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSubtle, marginTop: 2 }}>
                  Choose Notification Categories {savingNotifPrefs ? '(Saving...)' : ''}
                </Text>

                {INSURANCE_NOTIFICATION_CATEGORIES.map(cat => (
                  <View
                    key={cat.key}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 12,
                      gap: 8,
                      borderColor: theme.border,
                      backgroundColor: theme.surface,
                    }}
                  >
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cat.color }} />
                    <View style={styles.flex1}>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                        {cat.label}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>{cat.description}</Text>
                    </View>
                    <Switch
                      value={notifPrefs.categories[cat.key] !== false}
                      onValueChange={val =>
                        handleUpdateNotifPrefs({
                          ...notifPrefs,
                          categories: { ...notifPrefs.categories, [cat.key]: val },
                        })
                      }
                      trackColor={{ true: cat.color, false: theme.borderStrong }}
                    />
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Policy Delivery Metadata Modal */}
      <Modal
        visible={Boolean(editingPolicyMeta)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingPolicyMeta(null)}
      >
        <View style={[styles.modalCenter, { backgroundColor: theme.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
            <View style={[styles.between, { marginBottom: 10 }]}>
              <Text style={[styles.panelTitle, { color: theme.text }]}>Update Delivery Metadata</Text>
              <TouchableOpacity onPress={() => setEditingPolicyMeta(null)}>
                <X size={20} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Shared Via</Text>
            <View style={styles.wrapRow}>
              {(['Pending', 'WhatsApp', 'Email', 'WhatsApp & Email'] as SharedVia[]).map(sv => (
                <TouchableOpacity
                  key={sv}
                  onPress={() => setMetaSharedVia(sv)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: metaSharedVia === sv ? theme.brand : theme.surfaceAlt,
                      borderColor: metaSharedVia === sv ? theme.brand : theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.filterChipText, { color: metaSharedVia === sv ? '#FFFFFF' : theme.textMuted }]}>
                    {sv}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>PDF File Reference</Text>
            <TextInput
              value={metaFileName}
              onChangeText={setMetaFileName}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />
            <BrandGradientButton
              label="Save Delivery Info"
              onPress={async () => {
                if (!editingPolicyMeta) return;
                const updates: Partial<InsuranceLead> = {
                  sharedVia: metaSharedVia,
                  policyDocument: {
                    ...(editingPolicyMeta.policyDocument || { mimeType: 'application/pdf' }),
                    fileName: metaFileName.trim() || `${editingPolicyMeta.regNumber}_Policy.pdf`,
                  },
                };
                const res = await updateLead(editingPolicyMeta.id, updates);
                if (!res.success && !res.offline) {
                  Alert.alert('Save Failed', res.message);
                  return;
                }
                persistLeads(
                  leads.map(l => (l.id === editingPolicyMeta.id ? { ...l, ...updates } : l)),
                );
                setEditingPolicyMeta(null);
                showToast('Delivery metadata saved.');
              }}
              style={{ marginTop: 12 }}
            />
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

              <ScrollView style={styles.sheetBody} contentContainerStyle={{ paddingBottom: 30 }}>
                {workspaceTab === 'details' ? (
                  <View style={styles.sectionGap}>
                    <View style={styles.between}>
                      <Text style={[styles.rowTitle, styles.mono, { color: theme.text }]}>{selectedLead.phone}</Text>
                      <TouchableOpacity onPress={() => copyText(selectedLead.phone, 'Phone copied')}>
                        <Copy size={16} color={theme.brand} strokeWidth={1.75} />
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                      {selectedLead.carMake} {selectedLead.carModel} {selectedLead.carVariant || ''} ·{' '}
                      {selectedLead.fuelType} · {selectedLead.regYear} · RTO {selectedLead.rtoCode}
                    </Text>
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                      Policy: {selectedLead.policyType} · Expiry: {formatDateShort(selectedLead.previousExpiryDate)} ·
                      NCB: {selectedLead.ncbPercent}%
                    </Text>
                    <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Operational Notes</Text>
                    <TextInput
                      value={leadNotesDraft}
                      onChangeText={setLeadNotesDraft}
                      placeholder="Customer preferences or follow-up details..."
                      placeholderTextColor={theme.textSubtle}
                      multiline
                      style={[
                        styles.input,
                        styles.multiline,
                        { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
                      ]}
                    />
                    <TouchableOpacity
                      onPress={() => patchSelectedLead({ notes: leadNotesDraft.trim() }, 'Notes saved.')}
                      style={[styles.smallBtn, { backgroundColor: theme.brand, alignSelf: 'flex-start' }]}
                    >
                      <Text style={styles.smallBtnText}>Save Notes</Text>
                    </TouchableOpacity>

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
                              {
                                backgroundColor: active ? theme.brand : theme.surfaceAlt,
                                borderColor: active ? theme.brand : theme.border,
                              },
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
                            {
                              backgroundColor: quoteInsurer === ins ? theme.brand : theme.surfaceAlt,
                              borderColor: quoteInsurer === ins ? theme.brand : theme.border,
                            },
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
                            {
                              backgroundColor: quotePlan === pt ? theme.brand : theme.surfaceAlt,
                              borderColor: quotePlan === pt ? theme.brand : theme.border,
                            },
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
                            {
                              backgroundColor: quoteInspection === st ? theme.brand : theme.surfaceAlt,
                              borderColor: quoteInspection === st ? theme.brand : theme.border,
                            },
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
                              {
                                backgroundColor: active ? theme.brand : theme.surfaceAlt,
                                borderColor: active ? theme.brand : theme.border,
                              },
                            ]}
                          >
                            <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                              {ao}
                            </Text>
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
                      style={[
                        styles.actionBtnOutline,
                        { borderColor: theme.borderStrong, justifyContent: 'center', height: 42 },
                      ]}
                    >
                      <Copy size={14} color={theme.text} strokeWidth={1.75} />
                      <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>Copy Quote Text</Text>
                    </TouchableOpacity>
                    <BrandGradientButton
                      label="Save & Sync Quote"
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
                    />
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
                            {
                              backgroundColor: sharedViaDraft === sv ? theme.brand : theme.surfaceAlt,
                              borderColor: sharedViaDraft === sv ? theme.brand : theme.border,
                            },
                          ]}
                        >
                          <Text style={[styles.filterChipText, { color: sharedViaDraft === sv ? '#FFFFFF' : theme.textMuted }]}>
                            {sv}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TouchableOpacity
                      disabled={uploadingDoc}
                      onPress={handlePickAndUploadPolicyDoc}
                      style={[
                        styles.actionBtnOutline,
                        { borderColor: theme.borderStrong, justifyContent: 'center', height: 42 },
                      ]}
                    >
                      <Upload size={14} color={theme.text} strokeWidth={1.75} />
                      <Text style={[styles.actionBtnOutlineText, { color: theme.text }]}>
                        {uploadingDoc
                          ? 'Uploading...'
                          : selectedLead.policyDocument?.fileName || 'Upload Policy PDF / Image (max 5MB)'}
                      </Text>
                    </TouchableOpacity>
                    {selectedLead.hasPolicyDocument ? (
                      <TouchableOpacity
                        disabled={busyId === selectedLead.id}
                        onPress={() => handleViewPolicyPdf(selectedLead)}
                        style={[
                          styles.actionBtnOutline,
                          { borderColor: theme.brand, justifyContent: 'center', height: 42 },
                        ]}
                      >
                        <FileText size={14} color={theme.brand} strokeWidth={1.75} />
                        <Text style={[styles.actionBtnOutlineText, { color: theme.brand }]}>
                          {busyId === selectedLead.id ? 'Downloading...' : 'Download / Open Policy PDF'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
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

      {/* Modular New Lead & New Claim Modals */}
      <NewLeadModal
        visible={newLeadOpen}
        theme={theme}
        form={newLeadForm}
        submitting={creatingLead}
        onChange={setNewLeadForm}
        onClose={() => setNewLeadOpen(false)}
        onSubmit={handleCreateLead}
      />

      <NewClaimModal
        visible={newClaimOpen}
        theme={theme}
        issuedPolicies={issuedPolicies}
        form={newClaimForm}
        onChange={setNewClaimForm}
        onClose={() => setNewClaimOpen(false)}
        onSubmit={handleCreateClaim}
      />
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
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
  notifBadge: {
    position: 'absolute',
    top: 2,
    right: 1,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notifBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  avatarLg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 10,
  },
  avatarLgText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  scrollContent: { padding: 14, paddingBottom: 24 },
  sectionGap: { gap: 12 },
  sectionBlock: { gap: 8 },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionHeading: { fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  sectionLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 4 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  actionBar: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  actionBarSummary: { fontSize: 12, fontWeight: '600' },
  actionRow: { gap: 8, alignItems: 'center' },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionChipText: { fontSize: 12, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiGridHero: { marginTop: -22, paddingHorizontal: 4 },
  kpiCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    gap: 5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  kpiIconBox: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 22, fontWeight: '800' },
  kpiLabel: { fontSize: 11, fontWeight: '600' },
  kpiHintText: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  priorityCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    gap: 11,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  priorityTopRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  regTile: {
    width: 48,
    height: 48,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regTileState: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  regTileRto: { fontSize: 15, fontWeight: '800', marginTop: -2 },
  priorityName: { fontSize: 14, fontWeight: '800', flex: 1 },
  priorityCueText: { fontSize: 10.5, fontWeight: '700' },
  priorityRegText: { fontSize: 11, marginTop: 1 },
  priorityBtnRow: { flexDirection: 'row', gap: 8 },
  priorityCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    borderRadius: 999,
  },
  priorityCallText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  priorityWaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
  },
  priorityWaText: { color: '#059669', fontSize: 12, fontWeight: '700' },
  priorityViewBtn: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityViewText: { fontSize: 12, fontWeight: '700' },
  miniKpiRow: { flexDirection: 'row', gap: 8 },
  miniKpi: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 10, gap: 2 },
  miniKpiLabel: { fontSize: 10, fontWeight: '700' },
  miniKpiVal: { fontSize: 15, fontWeight: '800' },
  miniKpiSub: { fontSize: 10 },
  panel: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 7,
    elevation: 2,
  },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  panelTitle: { fontSize: 14, fontWeight: '800' },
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
  smallBtnOutline: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  smallBtnOutlineText: { fontSize: 11, fontWeight: '600' },
  shortcutCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  shortcutText: { fontSize: 13, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  toggleBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnText: { fontSize: 12, fontWeight: '700' },
  chipsRow: { gap: 8, paddingVertical: 2 },
  filterChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  checkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  filterChipText: { fontSize: 11, fontWeight: '600' },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  wrapActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  actionBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionBtnOutlineText: { fontSize: 12, fontWeight: '600' },
  dividerTop: { marginTop: 10, paddingTop: 10, borderTopWidth: 1 },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 9,
    padding: 8,
    marginTop: 8,
  },
  warningText: { color: '#BE123C', fontSize: 11, fontWeight: '600', flex: 1 },
  boardRow: { gap: 10 },
  boardCol: { width: 220, borderWidth: 1, borderRadius: 14, padding: 10, gap: 8 },
  boardItem: { borderWidth: 1, borderRadius: 10, padding: 10 },
  fieldLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4, marginTop: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 42, fontSize: 13 },
  multiline: { height: 74, paddingTop: 10, textAlignVertical: 'top' },
  bigStat: { fontSize: 22, fontWeight: '800' },
  primaryBtn: { height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
  },
  logoutText: { color: '#E11D48', fontSize: 13, fontWeight: '700' },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 0,
    paddingBottom: 9,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 6,
  },
  bottomItem: { flex: 1, alignItems: 'center', gap: 3, paddingTop: 0 },
  bottomActiveIndicator: { width: 32, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, marginBottom: 5 },
  bottomLabel: { fontSize: 10, fontWeight: '600' },
  overlay: { flex: 1, flexDirection: 'row' },
  drawer: { width: 270, height: '100%', padding: 16, borderRightWidth: 1 },
  drawerHeading: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 10 },
  drawerItemText: { fontSize: 13, fontWeight: '600' },
  modalCenter: { flex: 1, justifyContent: 'center', padding: 18 },
  modalCard: { borderWidth: 1, borderRadius: 16, padding: 16, maxHeight: '85%' },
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
