import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  PermissionsAndroid,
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
  Award,
  Bell,
  Building2,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  FileText,
  Headphones,
  Home,
  IndianRupee,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  User,
  Wrench,
  X,
} from 'lucide-react-native';
import {
  API_BASE_URL,
  adjustProductStockApi,
  clearLocalCollections,
  clearSession,
  dispatchOrderApi,
  fetchLiveBookings,
  fetchLiveDailyReports,
  fetchLiveEscalations,
  fetchLiveNotifications,
  fetchLiveStoreOrders,
  fetchLiveStoreProducts,
  loadLocalCollection,
  loadLocalNotificationPrefs,
  loadPreferences,
  loadSession,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  registerPushTokenApi,
  removePushTokenApi,
  saveLocalCollection,
  saveLocalNotificationPrefs,
  saveNotificationPreferencesApi,
  savePreferences,
  saveProfileLocal,
  saveStoreProductApi,
  sendTestPushApi,
  submitDailyReportApi,
  submitDelayUpdateApi,
  submitEscalationApi,
  submitQcReviewApi,
  updateSupervisorPassword,
  updateSupervisorProfile,
} from './api/serviceApi';
import {
  BookingInspectorModal,
  DailyReportModal,
  EscalationModal,
  LogDelayModal,
} from './components/BookingModals';
import { FicServiceLogo } from './components/BrandVisuals';
import {
  AddServiceModal,
  ProductDetailModal,
  ProductFormModal,
} from './components/StoreServiceModals';
import {
  REVENUE_TREND_7D,
  SEED_BOOKINGS,
  SEED_DAILY_REPORTS,
  SEED_ESCALATIONS,
  SEED_FRANCHISES,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_QUERIES,
  SEED_SERVICES,
  SEED_TECHNICIANS,
} from './data/seedData';
import {
  BookingsView,
  CustomerQueriesView,
  DashboardView,
  QcPhotoQueueView,
} from './screens/CoreViews';
import { LoginScreen } from './screens/LoginScreen';
import {
  DailyReportsView,
  FranchiseSlaView,
  ProcurementStoreView,
  ProfileView,
  ServiceRevenueView,
  ServicesListingView,
  TechnicianScorecardView,
} from './screens/ManagementViews';
import { darkTheme, lightTheme } from './theme/tokens';
import {
  AppPreferences,
  Booking,
  BookingStatus,
  CustomerQuery,
  DELAY_REASONS,
  DailyReport,
  DelayReasonCode,
  EscalationDraft,
  EscalationReport,
  EscalationSeverity,
  FranchiseSLA,
  GarageService,
  NavTabId,
  DEFAULT_NOTIFICATION_PREFS,
  NotificationCategory,
  NotificationItem,
  NotificationPreferences,
  SERVICE_NOTIFICATION_CATEGORIES,
  StoreOrder,
  StoreProduct,
  SupervisorProfile,
  Technician,
} from './types/portal';
import { getTodayDateShort, nowTimeLabel } from './utils/format';
import {
  OsPermissionState,
  getNotificationPermissionState,
  initPushMessagingBridge,
  requestNotificationPermission,
} from './utils/pushNotifications';

const NAV_META: Record<
  NavTabId,
  { label: string; shortLabel: string; subtitle: string; icon: React.ComponentType<any> }
> = {
  dashboard: {
    label: 'Dashboard',
    shortLabel: 'Home',
    subtitle: 'Service Operations',
    icon: Home,
  },
  bookings: {
    label: 'Service Bookings',
    shortLabel: 'Bookings',
    subtitle: 'Live jobs & SLA tracking',
    icon: CalendarCheck2,
  },
  qc: {
    label: 'QC Photo Queue',
    shortLabel: 'QC',
    subtitle: 'Before/after verification',
    icon: Camera,
  },
  queries: {
    label: 'SOS & Estimates',
    shortLabel: 'SOS',
    subtitle: 'Extra-estimate approvals',
    icon: Headphones,
  },
  franchises: {
    label: 'Franchise SLA',
    shortLabel: 'SLA',
    subtitle: 'Hub compliance & bays',
    icon: Building2,
  },
  services: {
    label: 'Services Directory',
    shortLabel: 'Services',
    subtitle: 'Basic & specialized matrix',
    icon: Wrench,
  },
  revenue: {
    label: 'Revenue & Royalty',
    shortLabel: 'Revenue',
    subtitle: '15% royalty settlement',
    icon: IndianRupee,
  },
  scorecard: {
    label: 'Tech Scorecard',
    shortLabel: 'Techs',
    subtitle: 'QC pass & rework rates',
    icon: Award,
  },
  store: {
    label: 'Procurement Store',
    shortLabel: 'Store',
    subtitle: 'Equipment & orders',
    icon: ShoppingBag,
  },
  reports: {
    label: 'Daily Reports',
    shortLabel: 'Reports',
    subtitle: 'EOD handover & escalations',
    icon: FileText,
  },
  profile: {
    label: 'Profile & Settings',
    shortLabel: 'Profile',
    subtitle: 'Account & preferences',
    icon: User,
  },
};

const DRAWER_ORDER: NavTabId[] = [
  'dashboard',
  'bookings',
  'qc',
  'queries',
  'franchises',
  'services',
  'revenue',
  'scorecard',
  'store',
  'reports',
  'profile',
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<SupervisorProfile | null>(null);
  const [prefs, setPrefs] = useState<AppPreferences>({
    darkMode: false,
    compact: false,
    dutyStatus: 'on_duty',
  });

  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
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
  const [refreshing, setRefreshing] = useState(false);

  // Domain state
  const [bookings, setBookings] = useState<Booking[]>(SEED_BOOKINGS);
  const [queries, setQueries] = useState<CustomerQuery[]>(SEED_QUERIES);
  const [franchises, setFranchises] = useState<FranchiseSLA[]>(SEED_FRANCHISES);
  const [technicians, setTechnicians] = useState<Technician[]>(SEED_TECHNICIANS);
  const [products, setProducts] = useState<StoreProduct[]>(SEED_PRODUCTS);
  const [orders, setOrders] = useState<StoreOrder[]>(SEED_ORDERS);
  const [escalations, setEscalations] = useState<EscalationReport[]>(SEED_ESCALATIONS);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>(SEED_DAILY_REPORTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);
  const [services, setServices] = useState<GarageService[]>(SEED_SERVICES);

  // Cross-view filters
  const [bookingFranchiseFilter, setBookingFranchiseFilter] = useState('all');
  const [selectedServiceFranchiseId, setSelectedServiceFranchiseId] = useState('all');

  // Modals state
  const [inspectedBookingId, setInspectedBookingId] = useState<string | null>(null);
  const [delayBookingId, setDelayBookingId] = useState<string | null>(null);
  const [escalationDraft, setEscalationDraft] = useState<EscalationDraft | null>(null);
  const [dailyReportModalOpen, setDailyReportModalOpen] = useState(false);
  const [productFormTarget, setProductFormTarget] = useState<StoreProduct | null | 'new'>(null);
  const [productDetailTarget, setProductDetailTarget] = useState<StoreProduct | null>(null);
  const [addServiceOpen, setAddServiceOpen] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800);
  }, []);

  const theme = prefs.darkMode ? darkTheme : lightTheme;

  // Boot session + local cache
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [session, storedPrefs, b, q, f, t, p, o, e, dr, n, s] = await Promise.all([
        loadSession(),
        loadPreferences(),
        loadLocalCollection<Booking[]>('bookings', SEED_BOOKINGS),
        loadLocalCollection<CustomerQuery[]>('queries', SEED_QUERIES),
        loadLocalCollection<FranchiseSLA[]>('franchises', SEED_FRANCHISES),
        loadLocalCollection<Technician[]>('technicians', SEED_TECHNICIANS),
        loadLocalCollection<StoreProduct[]>('products', SEED_PRODUCTS),
        loadLocalCollection<StoreOrder[]>('orders', SEED_ORDERS),
        loadLocalCollection<EscalationReport[]>('escalations', SEED_ESCALATIONS),
        loadLocalCollection<DailyReport[]>('dailyReports', SEED_DAILY_REPORTS),
        loadLocalCollection<NotificationItem[]>('notifications', SEED_NOTIFICATIONS),
        loadLocalCollection<GarageService[]>('services', SEED_SERVICES),
      ]);
      if (!mounted) return;
      setPrefs(storedPrefs);
      setToken(session.token);
      setProfile(session.profile);
      setBookings(b);
      setQueries(q);
      setFranchises(f);
      setTechnicians(t);
      setProducts(p);
      setOrders(o);
      setEscalations(e);
      setDailyReports(dr);
      setNotifications(n);
      setServices(s);
      setBooting(false);
    })();
    return () => {
      mounted = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    loadLocalNotificationPrefs().then(setNotifPrefs).catch(() => {});
    getNotificationPermissionState().then(setOsPermState).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    let cleanupPush: (() => void) | null = null;
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      requestNotificationPermission(
        'Enable Operations Notifications',
        'Allow FIC Service to notify you about SLA breaches, QC reviews, and SOS requests.',
      )
        .then(setOsPermState)
        .catch(() => {});
    }
    initPushMessagingBridge({
      onToken: async t => {
        pushTokenRef.current = t;
        const regRes = await registerPushTokenApi(t);
        if (regRes.success && regRes.data?.registeredDeviceCount !== undefined) {
          setPushDeviceCount(Number(regRes.data.registeredDeviceCount));
          setPushConfigured(Boolean(regRes.data.pushConfigured));
        }
      },
      onForegroundMessage: msg => {
        const cat = (msg.category || 'notice') as NotificationCategory;
        setNotifications(prev => [
          {
            id: `push-${Date.now()}`,
            title: msg.title,
            detail: msg.body,
            time: 'Just now',
            severity: msg.priority === 'urgent' ? 'critical' : msg.priority === 'high' ? 'warning' : 'info',
            category: cat,
            fromBackend: true,
            targetTab: 'dashboard',
            read: false,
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
  }, [token, showToast]);

  // Persist collections on change (after boot)
  useEffect(() => {
    if (!booting) saveLocalCollection('bookings', bookings);
  }, [booting, bookings]);
  useEffect(() => {
    if (!booting) saveLocalCollection('queries', queries);
  }, [booting, queries]);
  useEffect(() => {
    if (!booting) saveLocalCollection('franchises', franchises);
  }, [booting, franchises]);
  useEffect(() => {
    if (!booting) saveLocalCollection('technicians', technicians);
  }, [booting, technicians]);
  useEffect(() => {
    if (!booting) saveLocalCollection('products', products);
  }, [booting, products]);
  useEffect(() => {
    if (!booting) saveLocalCollection('orders', orders);
  }, [booting, orders]);
  useEffect(() => {
    if (!booting) saveLocalCollection('escalations', escalations);
  }, [booting, escalations]);
  useEffect(() => {
    if (!booting) saveLocalCollection('dailyReports', dailyReports);
  }, [booting, dailyReports]);
  useEffect(() => {
    if (!booting) saveLocalCollection('notifications', notifications);
  }, [booting, notifications]);
  useEffect(() => {
    if (!booting) saveLocalCollection('services', services);
  }, [booting, services]);

  // Live API sync (gracefully keeps local data if API returns empty array)
  const syncAll = useCallback(
    async (silent = false) => {
      if (!token) return;
      if (!silent) setRefreshing(true);
      const [bRes, pRes, oRes, eRes, dRes, nRes] = await Promise.all([
        fetchLiveBookings(),
        fetchLiveStoreProducts(),
        fetchLiveStoreOrders(),
        fetchLiveEscalations(),
        fetchLiveDailyReports(),
        fetchLiveNotifications(),
      ]);

      let syncedAny = false;
      if (bRes.success && bRes.data.length > 0) {
        setBookings(bRes.data);
        syncedAny = true;
      }
      if (pRes.success && pRes.data.length > 0) {
        setProducts(pRes.data);
        syncedAny = true;
      }
      if (oRes.success && oRes.data.length > 0) {
        setOrders(oRes.data);
        syncedAny = true;
      }
      if (eRes.success && eRes.data.length > 0) {
        setEscalations(eRes.data);
        syncedAny = true;
      }
      if (dRes.success && dRes.data.length > 0) {
        setDailyReports(dRes.data);
        syncedAny = true;
      }
      if (nRes.success) {
        setNotifBackendLive(true);
        setNotifBackendSource(nRes.meta?.backendSource || 'live_api');
        if (nRes.meta?.preferences) {
          setNotifPrefs(nRes.meta.preferences);
          saveLocalNotificationPrefs(nRes.meta.preferences);
        }
        setPushConfigured(Boolean(nRes.meta?.pushConfigured));
        setPushDeviceCount(Number(nRes.meta?.registeredDeviceCount ?? 0));
        if (nRes.data.length > 0) {
          setNotifications(nRes.data);
          seenNotifIdsRef.current = new Set(nRes.data.map(item => item.id));
          syncedAny = true;
        }
      } else {
        setNotifBackendLive(false);
        setNotifBackendSource('local_cache');
      }
      if (!silent) {
        setRefreshing(false);
        showToast(syncedAny ? 'Live operations synced.' : 'Up to date.');
      }
    },
    [token, showToast],
  );

  useEffect(() => {
    if (token && !booting) {
      syncAll(true);
    }
  }, [token, booting, syncAll]);

  // Poll backend notifications every 30s while app is active
  useEffect(() => {
    if (!token || booting) return;
    const interval = setInterval(async () => {
      const nRes = await fetchLiveNotifications();
      if (!nRes.success) {
        setNotifBackendLive(false);
        setNotifBackendSource('local_cache');
        return;
      }
      setNotifBackendLive(true);
      setNotifBackendSource(nRes.meta?.backendSource || 'live_api');
      setPushConfigured(Boolean(nRes.meta?.pushConfigured));
      setPushDeviceCount(Number(nRes.meta?.registeredDeviceCount ?? 0));
      if (nRes.data.length > 0) {
        const newlyArrived = nRes.data.filter(
          item =>
            !item.read &&
            !seenNotifIdsRef.current.has(item.id) &&
            notifPrefs.categories[item.category] !== false,
        );
        if (seenNotifIdsRef.current.size > 0 && newlyArrived.length > 0) {
          showToast(`New alert: ${newlyArrived[0].title}`);
        }
        seenNotifIdsRef.current = new Set(nRes.data.map(item => item.id));
        setNotifications(nRes.data);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [token, booting, notifPrefs.categories, showToast]);

  // Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (searchOpen) {
        setSearchOpen(false);
        return true;
      }
      if (notifOpen) {
        setNotifOpen(false);
        return true;
      }
      if (inspectedBookingId) {
        setInspectedBookingId(null);
        return true;
      }
      if (delayBookingId) {
        setDelayBookingId(null);
        return true;
      }
      if (escalationDraft) {
        setEscalationDraft(null);
        return true;
      }
      if (dailyReportModalOpen) {
        setDailyReportModalOpen(false);
        return true;
      }
      if (productFormTarget) {
        setProductFormTarget(null);
        return true;
      }
      if (productDetailTarget) {
        setProductDetailTarget(null);
        return true;
      }
      if (addServiceOpen) {
        setAddServiceOpen(false);
        return true;
      }
      if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [
    drawerOpen,
    searchOpen,
    notifOpen,
    inspectedBookingId,
    delayBookingId,
    escalationDraft,
    dailyReportModalOpen,
    productFormTarget,
    productDetailTarget,
    addServiceOpen,
    activeTab,
  ]);

  const updatePrefs = useCallback((patch: Partial<AppPreferences>) => {
    setPrefs(prev => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const enabledNotifications = useMemo(
    () => notifications.filter(n => notifPrefs.categories[n.category] !== false),
    [notifications, notifPrefs.categories],
  );

  const visibleNotifications = useMemo(
    () =>
      notifCategoryFilter === 'all'
        ? enabledNotifications
        : enabledNotifications.filter(n => n.category === notifCategoryFilter),
    [enabledNotifications, notifCategoryFilter],
  );

  const unreadCount = useMemo(
    () => enabledNotifications.filter(n => !n.read).length,
    [enabledNotifications],
  );

  const handleUpdateNotifPrefs = useCallback(
    async (next: NotificationPreferences) => {
      setNotifPrefs(next);
      setSavingNotifPrefs(true);
      const res = await saveNotificationPreferencesApi(next);
      setSavingNotifPrefs(false);
      if (res.success) {
        showToast('Notification settings synced.');
      } else {
        showToast('Saved locally (sync pending).');
      }
    },
    [showToast],
  );

  const handleSendTestPush = useCallback(async () => {
    setTestingPush(true);
    const res = await sendTestPushApi('notice');
    setTestingPush(false);
    showToast(res.message || (res.success ? 'Test notification sent.' : 'Test failed.'));
    if (res.success) {
      const nRes = await fetchLiveNotifications();
      if (nRes.success && nRes.data.length > 0) {
        setNotifBackendLive(true);
        setNotifications(nRes.data);
        seenNotifIdsRef.current = new Set(nRes.data.map(i => i.id));
      }
    }
  }, [showToast]);

  const liveMetrics = useMemo(() => {
    const completed = bookings.filter(b => b.status === 'completed');
    const active = bookings.filter(b => b.status !== 'completed');
    const overdue = bookings.filter(b => b.status === 'overdue');
    const qcPending = bookings.filter(b => b.status === 'qc_pending');
    const qcApproved = bookings.filter(
      b => b.qcStatus === 'approved' || b.status === 'completed',
    );
    const qcRework = bookings.filter(b => b.status === 'qc_rework');
    const openQueries = queries.filter(
      q => q.status === 'pending_customer' || q.status === 'follow_up_sent',
    );
    const pendingOrders = orders.filter(
      o => o.paymentStatus === 'pending_verification',
    );
    return {
      completedCount: completed.length,
      pendingActiveCount: active.length,
      overdueCount: overdue.length,
      qcPendingCount: qcPending.length,
      qcApprovedCount: qcApproved.length,
      qcReworkCount: qcRework.length,
      openQueriesCount: openQueries.length,
      pendingOrdersCount: pendingOrders.length,
      completedRevenue: completed.reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0),
      pendingRevenue: active.reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0),
    };
  }, [bookings, queries, orders]);

  const supervisorName = profile?.displayName || 'Service Supervisor';
  const initials =
    supervisorName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0].toUpperCase())
      .join('') || 'SS';

  /* ---------------- MUTATION HANDLERS ---------------- */
  const handleUpdateBookingStatus = (bookingId: string, status: BookingStatus) => {
    const stamp = nowTimeLabel();
    setBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              status,
              qcStatus:
                status === 'completed'
                  ? 'approved'
                  : status === 'qc_rework'
                  ? 'rework'
                  : status === 'qc_pending'
                  ? 'pending'
                  : b.qcStatus,
              timeline: b.timeline.map((step, idx) => {
                if ((status === 'in_progress' || status === 'qc_pending') && idx <= 2) {
                  return { ...step, completed: true, time: step.completed ? step.time : stamp };
                }
                if (status === 'completed') {
                  return { ...step, completed: true, time: step.completed ? step.time : stamp };
                }
                return step;
              }),
            }
          : b,
      ),
    );
    showToast(`Booking stage updated to ${status.replace('_', ' ')}.`);
  };

  const handleToggleQcChecklist = (bookingId: string, itemId: string) => {
    setBookings(prev =>
      prev.map(b => {
        if (b.id !== bookingId || b.status === 'completed') return b;
        const baseChecklist = b.qcChecklist?.length
          ? b.qcChecklist
          : [
              { id: 'c1', label: 'Exterior finish free of swirls, dust & streaks', checked: false },
              { id: 'c2', label: 'Interior cabin vacuumed, sanitized & odour-free', checked: false },
              { id: 'c3', label: 'Wheels, tyres & wheel arches dressed cleanly', checked: false },
              { id: 'c4', label: 'Glass, mirrors & windscreen spotless', checked: false },
              { id: 'c5', label: 'Tools cleared & customer handover sheet ready', checked: false },
            ];
        return {
          ...b,
          qcChecklist: baseChecklist.map(item =>
            item.id === itemId ? { ...item, checked: !item.checked } : item,
          ),
        };
      }),
    );
  };

  const handleReassignTech = (bookingId: string, technicianId: string) => {
    const tech = technicians.find(t => t.id === technicianId);
    if (!tech) return;
    setBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? { ...b, technicianId: tech.id, technicianName: tech.name }
          : b,
      ),
    );
    showToast(`Assigned ${tech.name} to booking.`);
  };

  const handleLogDelay = async (
    bookingId: string,
    reasonCode: DelayReasonCode,
    note: string,
    etaExtensionMins: number,
  ) => {
    const target = bookings.find(b => b.id === bookingId);
    setBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              slaVarianceMins: b.slaVarianceMins + etaExtensionMins,
              delayLogs: [
                {
                  id: `dl-${Date.now()}`,
                  reasonCode,
                  note,
                  etaExtensionMins,
                  loggedBy: supervisorName,
                  loggedAt: nowTimeLabel(),
                },
                ...b.delayLogs,
              ],
            }
          : b,
      ),
    );
    if (target?.fromApi) {
      await submitDelayUpdateApi(bookingId, {
        delayReasonCode: reasonCode,
        delayRemarks: `${DELAY_REASONS[reasonCode].shortLabel}: ${note} (+${etaExtensionMins}m)`,
      });
    }
    showToast(`Delay audit logged (+${etaExtensionMins}m ETA).`);
  };

  const handleQcDecision = async (
    bookingId: string,
    decision: 'approved' | 'rework',
    remarks: string,
    checklist: Booking['qcChecklist'],
  ) => {
    const target = bookings.find(b => b.id === bookingId);
    const stamp = nowTimeLabel();
    setBookings(prev =>
      prev.map(b => {
        if (b.id !== bookingId) return b;
        if (decision === 'approved') {
          return {
            ...b,
            status: 'completed',
            qcStatus: 'approved',
            qcRemarks: remarks,
            qcChecklist: checklist,
            qcReviewedAt: stamp,
            timeline: b.timeline.map((step, idx) =>
              idx <= 4 ? { ...step, completed: true, time: step.completed ? step.time : stamp } : step,
            ),
          };
        }
        const reworkEntry = {
          id: `dl-qc-${Date.now()}`,
          reasonCode: 'qc_rework' as DelayReasonCode,
          note: remarks.trim() || 'QC rework requested by supervisor.',
          etaExtensionMins: 45,
          loggedBy: supervisorName,
          loggedAt: stamp,
        };
        return {
          ...b,
          status: 'qc_rework',
          qcStatus: 'rework',
          qcRemarks: remarks,
          qcChecklist: checklist,
          qcReviewedAt: stamp,
          delayLogs: [reworkEntry, ...b.delayLogs],
        };
      }),
    );
    if (target?.fromApi) {
      await submitQcReviewApi(
        bookingId,
        decision === 'approved' ? 'approve' : 'reject',
        remarks,
      );
    }
    showToast(
      decision === 'approved'
        ? 'QC approved — booking cleared for delivery.'
        : 'QC rework flagged and delay logged (+45m).',
    );
  };

  const handleUpdateQueryStatus = (
    queryId: string,
    status: CustomerQuery['status'],
    customNote?: string,
  ) => {
    setQueries(prev =>
      prev.map(q =>
        q.id === queryId
          ? {
              ...q,
              status,
              lastContactedAt: nowTimeLabel(),
              followUpNotes: [
                {
                  id: `fn-${Date.now()}`,
                  channel: 'System',
                  note:
                    customNote ||
                    `Status marked as ${status.replace('_', ' ')} by ${supervisorName}.`,
                  timestamp: nowTimeLabel(),
                },
                ...q.followUpNotes,
              ],
            }
          : q,
      ),
    );
    showToast(`Estimate marked ${status.replace('_', ' ')}.`);
  };

  const handleAddQueryFollowUp = (
    queryId: string,
    channel: 'Call' | 'WhatsApp',
    note: string,
  ) => {
    setQueries(prev =>
      prev.map(q =>
        q.id === queryId
          ? {
              ...q,
              status: q.status === 'pending_customer' ? 'follow_up_sent' : q.status,
              lastContactedAt: nowTimeLabel(),
              followUpNotes: [
                { id: `fn-${Date.now()}`, channel, note, timestamp: nowTimeLabel() },
                ...q.followUpNotes,
              ],
            }
          : q,
      ),
    );
    showToast(`${channel} follow-up logged.`);
  };

  const handleToggleService = (serviceId: string, franchiseId: string) => {
    setServices(prev =>
      prev.map(s => {
        if (s.id !== serviceId) return s;
        const exists = s.franchiseIds.includes(franchiseId);
        return {
          ...s,
          franchiseIds: exists
            ? s.franchiseIds.filter(id => id !== franchiseId)
            : [...s.franchiseIds, franchiseId],
        };
      }),
    );
    showToast('Service availability updated.');
  };

  const handleEnableAllBasic = (franchiseId: string) => {
    setServices(prev =>
      prev.map(s =>
        s.isBasicGarageService && !s.franchiseIds.includes(franchiseId)
          ? { ...s, franchiseIds: [...s.franchiseIds, franchiseId] }
          : s,
      ),
    );
    showToast('Enabled all missing basic services.');
  };

  const handleAddService = (service: Omit<GarageService, 'id'>) => {
    setServices(prev => [{ ...service, id: `srv-${Date.now()}` }, ...prev]);
    showToast(`Added ${service.name} to catalog.`);
  };

  const handleSaveProduct = async (
    product: Omit<StoreProduct, 'id'>,
    existingId?: string,
    fromApi?: boolean,
  ) => {
    if (existingId) {
      setProducts(prev =>
        prev.map(p => (p.id === existingId ? { ...p, ...product } : p)),
      );
      showToast(`Updated ${product.name}.`);
    } else {
      setProducts(prev => [{ ...product, id: `prod-${Date.now()}` }, ...prev]);
      showToast(`Created ${product.name}.`);
    }
    if (token) {
      await saveStoreProductApi(product, existingId, fromApi);
    }
  };

  const handleAdjustStock = async (productId: string, delta: number) => {
    const target = products.find(p => p.id === productId);
    setProducts(prev =>
      prev.map(p =>
        p.id === productId ? { ...p, stockQty: Math.max(0, p.stockQty + delta) } : p,
      ),
    );
    if (target?.fromApi) {
      await adjustProductStockApi(productId, delta);
    }
  };

  const handleDispatchOrder = async (orderId: string, courierRef: string) => {
    const target = orders.find(o => o.id === orderId);
    if (target) {
      setProducts(prev =>
        prev.map(p => {
          const line = target.items.find(i => i.productId === p.id);
          return line ? { ...p, stockQty: Math.max(0, p.stockQty - line.qty) } : p;
        }),
      );
    }
    setOrders(prev =>
      prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              paymentStatus: 'verified',
              fulfillmentStatus: 'dispatched',
              courierRef,
              dispatchedAt: nowTimeLabel(),
            }
          : o,
      ),
    );
    if (target?.fromApi) {
      await dispatchOrderApi(orderId);
    }
    showToast(`Inventory adjusted & order dispatched (${courierRef}).`);
  };

  const handleSubmitEscalation = async (payload: {
    targetType: EscalationDraft['targetType'];
    targetName: string;
    franchiseName: string;
    relatedBookingCode?: string;
    severity: EscalationSeverity;
    category: string;
    summary: string;
  }) => {
    const entry: EscalationReport = {
      id: `esc-${Date.now()}`,
      reportCode: `ESC-${Math.floor(1000 + Math.random() * 8999)}`,
      ...payload,
      submittedBy: supervisorName,
      submittedAt: getTodayDateShort(),
      adminStatus: 'Open',
    };
    setEscalations(prev => [entry, ...prev]);
    setFranchises(prev =>
      prev.map(f =>
        f.name === payload.franchiseName
          ? { ...f, openEscalations: f.openEscalations + 1 }
          : f,
      ),
    );
    if (token) {
      await submitEscalationApi({
        category: payload.category,
        severity: payload.severity,
        summary: `${payload.targetName} — ${payload.franchiseName}`,
        details: payload.summary,
      });
    }
    showToast(`Escalation ${entry.reportCode} sent to Main Admin.`);
  };

  const handleSubmitDailyReport = async (payload: {
    shift: 'Morning & Day Shift' | 'Full Day Operations';
    handoverNotes: string;
    keyBlockers: string;
    checklistVerified: boolean;
  }) => {
    const entry: DailyReport = {
      id: `dr-${Date.now()}`,
      reportDate: getTodayDateShort(),
      shift: payload.shift,
      submittedBy: supervisorName,
      submittedAt: nowTimeLabel(),
      completedJobs: liveMetrics.completedCount,
      pendingJobs: liveMetrics.pendingActiveCount,
      overdueJobs: liveMetrics.overdueCount,
      qcApproved: liveMetrics.qcApprovedCount,
      qcRework: liveMetrics.qcReworkCount,
      completedRevenue: liveMetrics.completedRevenue,
      pendingRevenue: liveMetrics.pendingRevenue,
      handoverNotes: payload.handoverNotes,
      keyBlockers: payload.keyBlockers,
      checklistVerified: payload.checklistVerified,
    };
    setDailyReports(prev => [entry, ...prev]);
    if (token) {
      await submitDailyReportApi({
        shiftSlot: payload.shift,
        metrics: {
          completedJobs: entry.completedJobs,
          pendingJobs: entry.pendingJobs,
          overdueJobs: entry.overdueJobs,
          qcApproved: entry.qcApproved,
          qcRework: entry.qcRework,
          completedRevenue: entry.completedRevenue,
          pendingRevenue: entry.pendingRevenue,
        },
        highlights: payload.handoverNotes,
        adminActionRequired: payload.keyBlockers,
      });
    }
    showToast('Daily report transmitted to Main Admin.');
  };

  const handleSaveProfile = async (name: string, phone: string) => {
    if (!profile) return;
    const res = await updateSupervisorProfile({ name, phone });
    const nextProfile = { ...profile, displayName: name || profile.displayName, phone };
    setProfile(nextProfile);
    await saveProfileLocal(nextProfile);
    showToast(res.success ? 'Profile updated.' : 'Profile saved locally.');
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<boolean> => {
    const res = await updateSupervisorPassword({ currentPassword, newPassword });
    showToast(res.success ? 'Password updated.' : res.message || 'Password update failed.');
    return res.success;
  };

  const handleResetLocalCache = async () => {
    await clearLocalCollections();
    setBookings(SEED_BOOKINGS);
    setQueries(SEED_QUERIES);
    setFranchises(SEED_FRANCHISES);
    setTechnicians(SEED_TECHNICIANS);
    setProducts(SEED_PRODUCTS);
    setOrders(SEED_ORDERS);
    setEscalations(SEED_ESCALATIONS);
    setDailyReports(SEED_DAILY_REPORTS);
    setNotifications(SEED_NOTIFICATIONS);
    setServices(SEED_SERVICES);
    showToast('Local cache reset.');
  };

  const handleSignOut = async () => {
    if (pushTokenRef.current) {
      await removePushTokenApi(pushTokenRef.current).catch(() => {});
      pushTokenRef.current = null;
    }
    await clearSession();
    setToken(null);
    setProfile(null);
    setDrawerOpen(false);
    setActiveTab('dashboard');
  };

  const navigateToTab = useCallback((tabId: NavTabId) => {
    if (tabId === 'bookings') {
      setBookingFranchiseFilter('all');
    }
    setActiveTab(tabId);
  }, []);

  // Global Quick Jump Search results (5 entity types, with defaults when query is empty)
  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const out: { key: string; tag: string; title: string; sub: string; onPress: () => void }[] = [];

    const matchedBookings = q
      ? bookings.filter(
          b =>
            b.code.toLowerCase().includes(q) ||
            b.customerName.toLowerCase().includes(q) ||
            b.vehicleReg.toLowerCase().includes(q) ||
            b.vehicleModel.toLowerCase().includes(q) ||
            b.franchiseName.toLowerCase().includes(q),
        )
      : bookings.slice(0, 3);
    matchedBookings.forEach(b => {
      out.push({
        key: `b-${b.id}`,
        tag: 'Booking',
        title: `${b.code} · ${b.customerName}`,
        sub: `${b.vehicleModel} (${b.vehicleReg}) · ${b.franchiseName}`,
        onPress: () => {
          setInspectedBookingId(b.id);
          setSearchOpen(false);
        },
      });
    });

    const matchedFranchises = q
      ? franchises.filter(
          f =>
            f.name.toLowerCase().includes(q) ||
            f.cityZone.toLowerCase().includes(q) ||
            f.managerName.toLowerCase().includes(q),
        )
      : franchises.slice(0, 2);
    matchedFranchises.forEach(f => {
      out.push({
        key: `f-${f.id}`,
        tag: 'Franchise',
        title: f.name,
        sub: `${f.cityZone} · ${f.slaCompliancePct}% SLA`,
        onPress: () => {
          setBookingFranchiseFilter(f.id);
          setActiveTab('bookings');
          setSearchOpen(false);
        },
      });
    });

    const matchedTechs = q
      ? technicians.filter(
          t =>
            t.name.toLowerCase().includes(q) ||
            t.employeeCode.toLowerCase().includes(q) ||
            t.specialization.toLowerCase().includes(q) ||
            t.franchiseName.toLowerCase().includes(q),
        )
      : technicians.slice(0, 2);
    matchedTechs.forEach(t => {
      out.push({
        key: `t-${t.id}`,
        tag: 'Technician',
        title: `${t.name} (${t.employeeCode})`,
        sub: `${t.franchiseName} · ${t.status} · ${t.firstTimeQcPassPct}% QC`,
        onPress: () => {
          setActiveTab('scorecard');
          setSearchOpen(false);
        },
      });
    });

    const matchedProducts = q
      ? products.filter(
          p =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q),
        )
      : products.slice(0, 2);
    matchedProducts.forEach(p => {
      out.push({
        key: `p-${p.id}`,
        tag: 'Product',
        title: `${p.sku} · ${p.name}`,
        sub: `${p.brand} · ${p.stockQty} ${p.unit} in stock`,
        onPress: () => {
          setProductDetailTarget(p);
          setActiveTab('store');
          setSearchOpen(false);
        },
      });
    });

    const matchedServices = q
      ? services.filter(
          s =>
            s.name.toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q),
        )
      : services.slice(0, 2);
    matchedServices.forEach(s => {
      out.push({
        key: `s-${s.id}`,
        tag: 'Service',
        title: `${s.code} · ${s.name}`,
        sub: `${s.category} · ${s.isBasicGarageService ? 'Basic' : 'Specialized'}`,
        onPress: () => {
          setActiveTab('services');
          setSearchOpen(false);
        },
      });
    });

    return out.slice(0, 16);
  }, [searchTerm, bookings, franchises, technicians, products, services]);

  if (booting) {
    return (
      <View style={[styles.bootScreen, { backgroundColor: lightTheme.bg }]}>
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  if (!token || !profile) {
    return (
      <LoginScreen
        theme={theme}
        onAuthenticated={(newToken, newProfile) => {
          setToken(newToken);
          setProfile(newProfile);
          setActiveTab('dashboard');
          showToast(`Welcome back, ${newProfile.displayName.split(' ')[0]}.`);
        }}
      />
    );
  }

  const inspectedBooking = bookings.find(b => b.id === inspectedBookingId) || null;
  const delayBooking = bookings.find(b => b.id === delayBookingId) || null;
  const activeMeta = NAV_META[activeTab];

  // Exact confirmed 5-slot Bottom Bar: Home, Bookings, QC, SOS, More
  const bottomTabs: { id: NavTabId | 'more'; label: string; icon: React.ComponentType<any>; badge?: number }[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
    { id: 'qc', label: 'QC', icon: Camera, badge: liveMetrics.qcPendingCount || undefined },
    {
      id: 'queries',
      label: 'SOS',
      icon: Headphones,
      badge: liveMetrics.openQueriesCount || undefined,
    },
    { id: 'more', label: 'More', icon: MoreHorizontal },
  ];

  const drawerBadges: Partial<Record<NavTabId, { count: number; urgent?: boolean }>> = {
    bookings: { count: liveMetrics.overdueCount, urgent: true },
    qc: { count: liveMetrics.qcPendingCount },
    queries: { count: liveMetrics.openQueriesCount, urgent: true },
    store: { count: liveMetrics.pendingOrdersCount },
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.headerBg }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.headerBg}
      />

      {/* TOP HEADER BAR */}
      <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          style={[styles.headerIconBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
        >
          <Menu size={18} color={theme.text} strokeWidth={1.75} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          {activeTab === 'dashboard' ? (
            <FicServiceLogo compact subtitle="Service Operations" isDark={theme.isDark} />
          ) : (
            <View>
              <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
                {activeMeta.label}
              </Text>
              <Text style={[styles.headerSub, { color: theme.textSubtle }]} numberOfLines={1}>
                {activeMeta.subtitle}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setDailyReportModalOpen(true)}
            style={styles.headerAction}
          >
            <FileText size={18} color={theme.brandEnd} strokeWidth={1.75} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setSearchTerm('');
              setSearchOpen(true);
            }}
            style={styles.headerAction}
          >
            <Search size={19} color={theme.textMuted} strokeWidth={1.75} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setNotifOpen(true)} style={styles.headerAction}>
            <Bell size={19} color={theme.textMuted} strokeWidth={1.75} />
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => updatePrefs({ darkMode: !prefs.darkMode })}
            style={styles.headerAction}
          >
            {theme.isDark ? (
              <Sun size={18} color="#FBBF24" strokeWidth={1.75} />
            ) : (
              <Moon size={18} color={theme.textMuted} strokeWidth={1.75} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('profile')}
            style={[styles.avatar, { backgroundColor: theme.brandEnd }]}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN CONTENT */}
      <ScrollView
        style={[styles.body, { backgroundColor: theme.bg }]}
        contentContainerStyle={styles.bodyContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => syncAll(false)}
            tintColor={theme.brandEnd}
            colors={[theme.brand, theme.brandEnd]}
          />
        }
      >
        {activeTab === 'dashboard' ? (
          <DashboardView
            theme={theme}
            compact={prefs.compact}
            supervisorName={supervisorName}
            dutyStatus={prefs.dutyStatus}
            onToggleDuty={() =>
              updatePrefs({
                dutyStatus: prefs.dutyStatus === 'on_duty' ? 'on_break' : 'on_duty',
              })
            }
            bookings={bookings}
            queries={queries}
            franchises={franchises}
            products={products}
            orders={orders}
            revenueSeries={REVENUE_TREND_7D}
            onNavigate={navigateToTab}
            onFilterBookingsByFranchise={id => {
              setBookingFranchiseFilter(id);
              setActiveTab('bookings');
            }}
            onInspectBooking={setInspectedBookingId}
            onOpenDelay={setDelayBookingId}
            onEscalate={setEscalationDraft}
            onOpenDailyReport={() => setDailyReportModalOpen(true)}
          />
        ) : activeTab === 'bookings' ? (
          <BookingsView
            theme={theme}
            compact={prefs.compact}
            bookings={bookings}
            franchises={franchises}
            franchiseFilter={bookingFranchiseFilter}
            onFranchiseFilterChange={setBookingFranchiseFilter}
            onInspectBooking={setInspectedBookingId}
            onOpenDelay={setDelayBookingId}
            onEscalate={setEscalationDraft}
            onToast={showToast}
          />
        ) : activeTab === 'qc' ? (
          <QcPhotoQueueView
            theme={theme}
            bookings={bookings}
            onToggleChecklist={handleToggleQcChecklist}
            onQcDecision={handleQcDecision}
          />
        ) : activeTab === 'queries' ? (
          <CustomerQueriesView
            theme={theme}
            queries={queries}
            onInspectBooking={setInspectedBookingId}
            onUpdateStatus={handleUpdateQueryStatus}
            onAddFollowUp={handleAddQueryFollowUp}
            onToast={showToast}
          />
        ) : activeTab === 'franchises' ? (
          <FranchiseSlaView
            theme={theme}
            franchises={franchises}
            bookings={bookings}
            onViewServices={id => {
              setSelectedServiceFranchiseId(id);
              setActiveTab('services');
            }}
            onViewBookings={id => {
              setBookingFranchiseFilter(id);
              setActiveTab('bookings');
            }}
            onEscalate={setEscalationDraft}
          />
        ) : activeTab === 'services' ? (
          <ServicesListingView
            theme={theme}
            services={services}
            franchises={franchises}
            selectedFranchiseId={selectedServiceFranchiseId}
            onSelectFranchise={setSelectedServiceFranchiseId}
            onToggleService={handleToggleService}
            onEnableAllBasic={handleEnableAllBasic}
            onOpenAddService={() => setAddServiceOpen(true)}
            onToast={showToast}
          />
        ) : activeTab === 'revenue' ? (
          <ServiceRevenueView
            theme={theme}
            bookings={bookings}
            franchises={franchises}
            onInspectBooking={setInspectedBookingId}
            onToast={showToast}
          />
        ) : activeTab === 'scorecard' ? (
          <TechnicianScorecardView
            theme={theme}
            technicians={technicians}
            franchises={franchises}
            onEscalate={setEscalationDraft}
          />
        ) : activeTab === 'store' ? (
          <ProcurementStoreView
            theme={theme}
            products={products}
            orders={orders}
            onOpenProductForm={setProductFormTarget}
            onViewProduct={setProductDetailTarget}
            onAdjustStock={handleAdjustStock}
            onDispatchOrder={handleDispatchOrder}
            onToast={showToast}
          />
        ) : activeTab === 'reports' ? (
          <DailyReportsView
            theme={theme}
            dailyReports={dailyReports}
            escalations={escalations}
            liveMetrics={liveMetrics}
            onSubmitDailyReport={handleSubmitDailyReport}
            onOpenEscalation={() =>
              setEscalationDraft({
                targetType: 'franchise',
                targetName: 'Cluster Operations Escalation',
                franchiseName: 'All Assigned Hubs',
              })
            }
            onToast={showToast}
          />
        ) : (
          <ProfileView
            theme={theme}
            profile={profile}
            prefs={prefs}
            apiBaseUrl={API_BASE_URL}
            onUpdatePrefs={updatePrefs}
            onSaveProfile={handleSaveProfile}
            onChangePassword={handleChangePassword}
            onResetLocalCache={handleResetLocalCache}
            onOpenNotifSettings={() => {
              setNotifModalTab('settings');
              setNotifOpen(true);
            }}
            onSignOut={handleSignOut}
          />
        )}
      </ScrollView>

      {/* ROUNDED 5-SLOT BOTTOM NAVIGATION BAR */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.bottomBarBg,
            borderTopColor: theme.border,
            shadowColor: theme.shadow,
          },
        ]}
      >
        {bottomTabs.map(tab => {
          const isMore = tab.id === 'more';
          const isActive = isMore
            ? !['dashboard', 'bookings', 'qc', 'queries'].includes(activeTab)
            : activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.8}
              onPress={() => {
                if (isMore) {
                  setDrawerOpen(true);
                } else {
                  navigateToTab(tab.id as NavTabId);
                }
              }}
              style={styles.bottomTab}
            >
              {isActive ? (
                <View style={[styles.activeTopIndicator, { backgroundColor: theme.brandEnd }]} />
              ) : null}
              <View style={styles.tabIconWrap}>
                <Icon
                  size={20}
                  color={isActive ? theme.brandEnd : theme.textSubtle}
                  strokeWidth={isActive ? 2.1 : 1.75}
                />
                {tab.badge ? (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>{tab.badge > 9 ? '9+' : tab.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  styles.bottomTabLabel,
                  {
                    color: isActive ? theme.brandEnd : theme.textSubtle,
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* SLIDE-OUT NAVIGATION DRAWER */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={[styles.drawerOverlay, { backgroundColor: theme.overlay }]}>
          <View
            style={[
              styles.drawerPanel,
              { backgroundColor: theme.drawerBg, borderRightColor: theme.border },
            ]}
          >
            <View style={[styles.drawerHeader, { borderBottomColor: theme.border }]}>
              <FicServiceLogo compact subtitle="Service Operations" isDark={theme.isDark} />
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <X size={20} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.drawerList}>
              {DRAWER_ORDER.map(tabId => {
                const meta = NAV_META[tabId];
                const Icon = meta.icon;
                const active = activeTab === tabId;
                const badgeInfo = drawerBadges[tabId];
                return (
                  <TouchableOpacity
                    key={tabId}
                    onPress={() => {
                      navigateToTab(tabId);
                      setDrawerOpen(false);
                    }}
                    style={[
                      styles.drawerItem,
                      active && { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
                    ]}
                  >
                    <Icon
                      size={18}
                      color={active ? theme.brandEnd : theme.textMuted}
                      strokeWidth={1.75}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.drawerLabel,
                          { color: active ? theme.brandEnd : theme.text },
                        ]}
                      >
                        {meta.label}
                      </Text>
                      <Text style={[styles.drawerSub, { color: theme.textSubtle }]}>
                        {meta.subtitle}
                      </Text>
                    </View>
                    {badgeInfo && badgeInfo.count > 0 ? (
                      <View
                        style={[
                          styles.drawerBadge,
                          {
                            backgroundColor: badgeInfo.urgent
                              ? theme.isDark
                                ? 'rgba(225,29,72,0.22)'
                                : '#FFE4E6'
                              : theme.brandSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.drawerBadgeText,
                            { color: badgeInfo.urgent ? '#E11D48' : theme.brandEnd },
                          ]}
                        >
                          {badgeInfo.count > 99 ? '99+' : badgeInfo.count}
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={[styles.drawerFooter, { borderTopColor: theme.border }]}>
              <TouchableOpacity onPress={handleSignOut} style={styles.drawerSignOut}>
                <LogOut size={16} color="#DC2626" strokeWidth={1.75} />
                <Text style={{ color: '#DC2626', fontSize: 13, fontWeight: '700' }}>
                  Sign Out
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setDrawerOpen(false)} />
        </View>
      </Modal>

      {/* QUICK JUMP SEARCH MODAL */}
      <Modal
        visible={searchOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSearchOpen(false)}
      >
        <View style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}>
          <View
            style={[
              styles.popupCard,
              { backgroundColor: theme.modalBg, borderColor: theme.border },
            ]}
          >
            <View style={[styles.searchRow, { borderBottomColor: theme.border }]}>
              <Search size={17} color={theme.brandEnd} strokeWidth={1.75} />
              <TextInput
                autoFocus
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="Search booking, tech, hub, service, SKU..."
                placeholderTextColor={theme.textSubtle}
                style={[styles.popupSearchInput, { color: theme.text }]}
              />
              <TouchableOpacity onPress={() => setSearchOpen(false)}>
                <X size={18} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {searchTerm.trim() === '' ? (
                <Text style={[styles.popupHintSub, { color: theme.textSubtle, borderBottomColor: theme.border }]}>
                  Quick Jump suggestions — type to filter bookings, hubs, technicians, services, or store SKUs.
                </Text>
              ) : null}
              {searchResults.length === 0 ? (
                <Text style={[styles.popupHint, { color: theme.textSubtle }]}>
                  No matches found for "{searchTerm}".
                </Text>
              ) : (
                searchResults.map(r => (
                  <TouchableOpacity
                    key={r.key}
                    onPress={r.onPress}
                    style={[styles.searchResultRow, { borderBottomColor: theme.border }]}
                  >
                    <Text style={[styles.resultTag, { color: theme.brandEnd }]}>{r.tag}</Text>
                    <Text style={[styles.resultTitle, { color: theme.text }]}>{r.title}</Text>
                    <Text style={[styles.resultSub, { color: theme.textSubtle }]}>{r.sub}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* NOTIFICATIONS MODAL */}
      <Modal
        visible={notifOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifOpen(false)}
      >
        <View style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}>
          <View
            style={[
              styles.popupCard,
              { backgroundColor: theme.modalBg, borderColor: theme.border },
            ]}
          >
            <View style={[styles.searchRow, { borderBottomColor: theme.border }]}>
              <Text style={[styles.popupTitle, { color: theme.text }]}>
                {notifModalTab === 'inbox'
                  ? `Notifications (${unreadCount} unread)`
                  : 'Notification Settings'}
              </Text>
              <View
                style={[
                  styles.sourceBadge,
                  { backgroundColor: notifBackendLive ? '#DCFCE7' : '#FEF3C7' },
                ]}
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
              <TouchableOpacity onPress={() => setNotifOpen(false)}>
                <X size={18} color={theme.textMuted} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>

            {/* Inbox / Settings tab bar */}
            <View style={[styles.notifTabBar, { borderBottomColor: theme.border }]}>
              <TouchableOpacity
                onPress={() => setNotifModalTab('inbox')}
                style={[
                  styles.notifTabBtn,
                  notifModalTab === 'inbox' && { borderBottomColor: theme.brandEnd, borderBottomWidth: 2 },
                ]}
              >
                <Bell
                  size={14}
                  color={notifModalTab === 'inbox' ? theme.brandEnd : theme.textMuted}
                  strokeWidth={1.75}
                />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: notifModalTab === 'inbox' ? theme.brandEnd : theme.textMuted,
                  }}
                >
                  Inbox ({enabledNotifications.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setNotifModalTab('settings')}
                style={[
                  styles.notifTabBtn,
                  notifModalTab === 'settings' && { borderBottomColor: theme.brandEnd, borderBottomWidth: 2 },
                ]}
              >
                <SlidersHorizontal
                  size={14}
                  color={notifModalTab === 'settings' ? theme.brandEnd : theme.textMuted}
                  strokeWidth={1.75}
                />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: notifModalTab === 'settings' ? theme.brandEnd : theme.textMuted,
                  }}
                >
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
                    style={[
                      styles.notifChip,
                      {
                        backgroundColor: notifCategoryFilter === 'all' ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: notifCategoryFilter === 'all' ? theme.brandEnd : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: notifCategoryFilter === 'all' ? '#FFFFFF' : theme.textMuted,
                      }}
                    >
                      All
                    </Text>
                  </TouchableOpacity>
                  {SERVICE_NOTIFICATION_CATEGORIES.map(cat => {
                    const active = notifCategoryFilter === cat.key;
                    const enabled = notifPrefs.categories[cat.key] !== false;
                    return (
                      <TouchableOpacity
                        key={cat.key}
                        onPress={() => setNotifCategoryFilter(cat.key)}
                        style={[
                          styles.notifChip,
                          {
                            backgroundColor: active ? cat.color : theme.surfaceAlt,
                            borderColor: active ? cat.color : theme.border,
                            opacity: enabled ? 1 : 0.45,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: active ? '#FFFFFF' : theme.textMuted,
                          }}
                        >
                          {cat.label.split(' ')[0]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {unreadCount > 0 ? (
                  <View style={{ paddingHorizontal: 14, paddingBottom: 6, alignItems: 'flex-end' }}>
                    <TouchableOpacity
                      onPress={async () => {
                        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                        if (token) await markAllNotificationsReadApi();
                      }}
                    >
                      <Text style={{ color: theme.brandEnd, fontSize: 11.5, fontWeight: '700' }}>
                        Mark all read
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                <ScrollView style={{ maxHeight: 340 }}>
                  {visibleNotifications.length === 0 ? (
                    <Text style={[styles.popupHint, { color: theme.textSubtle }]}>
                      No notifications match the current category filter.
                    </Text>
                  ) : (
                    visibleNotifications.map(n => {
                      const catMeta =
                        SERVICE_NOTIFICATION_CATEGORIES.find(c => c.key === n.category) ||
                        SERVICE_NOTIFICATION_CATEGORIES[4];
                      const titleColor = !n.read
                        ? n.severity === 'critical'
                          ? '#DC2626'
                          : n.severity === 'warning'
                          ? '#B45309'
                          : theme.text
                        : theme.text;
                      return (
                        <TouchableOpacity
                          key={n.id}
                          onPress={async () => {
                            setNotifications(prev =>
                              prev.map(x => (x.id === n.id ? { ...x, read: true } : x)),
                            );
                            if (token && !n.id.startsWith('nt-') && !n.id.startsWith('push-')) {
                              await markNotificationReadApi(n.id);
                            }
                            const targetBooking = n.targetEntityId
                              ? bookings.find(b => b.id === n.targetEntityId)
                              : undefined;
                            if (targetBooking) {
                              setInspectedBookingId(targetBooking.id);
                            } else {
                              navigateToTab(n.targetTab);
                            }
                            setNotifOpen(false);
                          }}
                          style={[
                            styles.notifRow,
                            {
                              borderBottomColor: theme.border,
                              backgroundColor: n.read ? 'transparent' : theme.brandSoft,
                            },
                          ]}
                        >
                          <View style={styles.notifTop}>
                            <Text style={[styles.resultTitle, { color: titleColor, flex: 1 }]}>
                              {n.title}
                            </Text>
                            <Text style={[styles.resultSub, { color: theme.textSubtle }]}>
                              {n.time}
                            </Text>
                          </View>
                          <Text style={[styles.resultSub, { color: theme.textMuted }]}>
                            {n.detail}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                            <View
                              style={[
                                styles.catMiniTag,
                                { backgroundColor: `${catMeta.color}18` },
                              ]}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '700', color: catMeta.color }}>
                                {catMeta.label}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 10, color: theme.textSubtle }}>
                              {n.fromBackend ? (n.isSystemLive ? 'Live Queue' : n.senderName || 'Backend') : 'Local'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </>
            ) : (
              <ScrollView style={{ maxHeight: 410 }} contentContainerStyle={{ padding: 14, gap: 10 }}>
                {/* Backend & Push Status Summary */}
                <View
                  style={[
                    styles.notifStatusCard,
                    { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                  ]}
                >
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
                            'Enable Operations Notifications',
                            'Allow FIC Service to notify you about SLA breaches, QC reviews, and SOS requests.',
                          );
                          setOsPermState(next);
                        }}
                        style={[styles.notifSmallBtn, { borderColor: theme.brandEnd }]}
                      >
                        <Text style={{ color: theme.brandEnd, fontSize: 11.5, fontWeight: '700' }}>
                          Allow OS Alerts
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      disabled={testingPush}
                      onPress={handleSendTestPush}
                      style={[styles.notifSmallBtn, { backgroundColor: theme.brandEnd, borderColor: theme.brandEnd }]}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                        {testingPush ? 'Testing...' : 'Send Test Alert'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Master Push Toggle */}
                <View style={[styles.notifPrefRow, { borderColor: theme.border, backgroundColor: theme.surface }]}>
                  <View style={{ flex: 1 }}>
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
                    trackColor={{ true: theme.brandEnd, false: theme.borderStrong }}
                  />
                </View>

                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSubtle, marginTop: 2 }}>
                  Choose Notification Categories {savingNotifPrefs ? '(Saving...)' : ''}
                </Text>

                {SERVICE_NOTIFICATION_CATEGORIES.map(cat => (
                  <View
                    key={cat.key}
                    style={[styles.notifPrefRow, { borderColor: theme.border, backgroundColor: theme.surface }]}
                  >
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cat.color, marginRight: 8 }} />
                    <View style={{ flex: 1 }}>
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

      {/* OPERATIONAL MODALS */}
      <BookingInspectorModal
        theme={theme}
        booking={inspectedBooking}
        technicians={technicians}
        onClose={() => setInspectedBookingId(null)}
        onUpdateStatus={handleUpdateBookingStatus}
        onReassignTech={handleReassignTech}
        onOpenDelay={id => {
          setInspectedBookingId(null);
          setDelayBookingId(id);
        }}
        onOpenQc={() => setActiveTab('qc')}
        onEscalate={draft => {
          setInspectedBookingId(null);
          setEscalationDraft(draft);
        }}
      />
      <LogDelayModal
        theme={theme}
        booking={delayBooking}
        onClose={() => setDelayBookingId(null)}
        onSubmit={handleLogDelay}
      />
      <EscalationModal
        theme={theme}
        draft={escalationDraft}
        onClose={() => setEscalationDraft(null)}
        onSubmit={handleSubmitEscalation}
      />
      <DailyReportModal
        theme={theme}
        visible={dailyReportModalOpen}
        metrics={liveMetrics}
        onClose={() => setDailyReportModalOpen(false)}
        onSubmit={handleSubmitDailyReport}
      />
      <ProductFormModal
        theme={theme}
        editingProduct={productFormTarget}
        onClose={() => setProductFormTarget(null)}
        onSave={handleSaveProduct}
      />
      <ProductDetailModal
        theme={theme}
        product={productDetailTarget}
        onClose={() => setProductDetailTarget(null)}
        onEdit={p => setProductFormTarget(p)}
      />
      <AddServiceModal
        theme={theme}
        visible={addServiceOpen}
        franchises={franchises}
        defaultFranchiseId={selectedServiceFranchiseId}
        onClose={() => setAddServiceOpen(false)}
        onSubmit={handleAddService}
      />

      {/* TOAST BANNER */}
      {toastMsg ? (
        <View style={styles.toastWrap} pointerEvents="none">
          <View style={styles.toast}>
            <CheckCircle2 size={15} color="#38BDF8" strokeWidth={2} />
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bootScreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  safe: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  header: {
    height: 58,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, justifyContent: 'center' },
  headerTitle: { fontSize: 15.5, fontWeight: '800' },
  headerSub: { fontSize: 10.5, fontWeight: '500' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerAction: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  badge: {
    position: 'absolute',
    top: 1,
    right: 1,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  avatarText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  body: { flex: 1 },
  bodyContent: { padding: 14, paddingBottom: 28 },
  bottomBar: {
    flexDirection: 'row',
    height: 64,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 10,
    paddingHorizontal: 6,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    position: 'relative',
  },
  activeTopIndicator: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  tabIconWrap: { position: 'relative' },
  tabBadge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: { color: '#FFFFFF', fontSize: 8.5, fontWeight: '800' },
  bottomTabLabel: { fontSize: 10.5 },
  drawerOverlay: { flex: 1, flexDirection: 'row' },
  drawerPanel: { width: '78%', maxWidth: 310, borderRightWidth: 1 },
  drawerHeader: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawerList: { padding: 10, gap: 4 },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  drawerLabel: { fontSize: 13.5, fontWeight: '700' },
  drawerSub: { fontSize: 10.5 },
  drawerBadge: {
    minWidth: 22,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerBadgeText: { fontSize: 10.5, fontWeight: '800' },
  drawerFooter: { borderTopWidth: 1, padding: 14 },
  drawerSignOut: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  centerOverlay: { flex: 1, justifyContent: 'center', padding: 16 },
  popupCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  popupSearchInput: { flex: 1, fontSize: 13.5, paddingVertical: 0 },
  popupTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  popupHint: { padding: 18, fontSize: 12.5, textAlign: 'center' },
  popupHintSub: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 11,
    borderBottomWidth: 1,
  },
  searchResultRow: { paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, gap: 2 },
  resultTag: { fontSize: 9.5, fontWeight: '800', textTransform: 'uppercase' },
  resultTitle: { fontSize: 13, fontWeight: '700' },
  resultSub: { fontSize: 11.5 },
  notifRow: { paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, gap: 3 },
  notifTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sourceBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  notifTabBar: { flexDirection: 'row', borderBottomWidth: 1 },
  notifTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  notifChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  catMiniTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  notifStatusCard: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  notifSmallBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  notifPrefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  toastWrap: {
    position: 'absolute',
    bottom: 78,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toast: {
    backgroundColor: '#0E1F38',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '600' },
});
