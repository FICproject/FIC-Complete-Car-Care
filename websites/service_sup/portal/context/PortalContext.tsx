import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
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
} from '../data/seedData';
import {
  ApiResponse,
  Booking,
  BookingStatus,
  CustomerQuery,
  DailyReport,
  DelayReasonCode,
  EscalationReport,
  EscalationSeverity,
  EscalationTargetType,
  FranchiseSLA,
  GarageService,
  NavTabId,
  NotificationItem,
  QueryStatus,
  StoreOrder,
  StoreProduct,
  Technician,
} from '../types/portal';
import { nowTimeLabel } from '../utils/format';

const STORAGE_KEY = 'fic_cccp_service_sup_portal_v2';

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'info';
  title: string;
  detail?: string;
}

export interface EscalationDraft {
  targetType: EscalationTargetType;
  targetName: string;
  franchiseName: string;
  relatedBookingCode?: string;
}

interface PersistedState {
  bookings: Booking[];
  queries: CustomerQuery[];
  franchises: FranchiseSLA[];
  technicians: Technician[];
  products: StoreProduct[];
  orders: StoreOrder[];
  escalations: EscalationReport[];
  dailyReports: DailyReport[];
  notifications: NotificationItem[];
  services: GarageService[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.bookings && parsed.products && parsed.franchises) {
        return {
          bookings: parsed.bookings,
          queries: parsed.queries ?? SEED_QUERIES,
          franchises: parsed.franchises,
          technicians: parsed.technicians ?? SEED_TECHNICIANS,
          products: parsed.products,
          orders: parsed.orders ?? SEED_ORDERS,
          escalations: parsed.escalations ?? SEED_ESCALATIONS,
          dailyReports: parsed.dailyReports ?? SEED_DAILY_REPORTS,
          notifications: parsed.notifications ?? SEED_NOTIFICATIONS,
          services: parsed.services ?? SEED_SERVICES,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    bookings: SEED_BOOKINGS,
    queries: SEED_QUERIES,
    franchises: SEED_FRANCHISES,
    technicians: SEED_TECHNICIANS,
    products: SEED_PRODUCTS,
    orders: SEED_ORDERS,
    escalations: SEED_ESCALATIONS,
    dailyReports: SEED_DAILY_REPORTS,
    notifications: SEED_NOTIFICATIONS,
    services: SEED_SERVICES,
  };
}

interface PortalContextValue {
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  mobileNavOpen: boolean;
  setMobileNavOpen: React.Dispatch<React.SetStateAction<boolean>>;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;

  // Core operational records
  bookings: Booking[];
  queries: CustomerQuery[];
  franchises: FranchiseSLA[];
  technicians: Technician[];
  products: StoreProduct[];
  orders: StoreOrder[];
  escalations: EscalationReport[];
  dailyReports: DailyReport[];
  notifications: NotificationItem[];
  services: GarageService[];
  toasts: ToastMessage[];

  // Contextual navigation filters (e.g. jump from Franchise SLA to Bookings or Services filtered by franchise)
  bookingFranchiseFilter: string;
  setBookingFranchiseFilter: (franchiseId: string) => void;
  selectedServiceFranchiseId: string;
  setSelectedServiceFranchiseId: (franchiseId: string) => void;

  // Modals & Inspector Drawer state
  inspectedBookingId: string | null;
  openBookingInspector: (bookingId: string) => void;
  closeBookingInspector: () => void;

  delayModalBookingId: string | null;
  openDelayModal: (bookingId: string) => void;
  closeDelayModal: () => void;

  escalationDraft: EscalationDraft | null;
  openEscalationModal: (draft: EscalationDraft) => void;
  closeEscalationModal: () => void;

  dailyReportModalOpen: boolean;
  setDailyReportModalOpen: React.Dispatch<React.SetStateAction<boolean>>;

  editingProduct: StoreProduct | null | 'new';
  setEditingProduct: React.Dispatch<React.SetStateAction<StoreProduct | null | 'new'>>;
  viewingProduct: StoreProduct | null;
  setViewingProduct: React.Dispatch<React.SetStateAction<StoreProduct | null>>;

  // API-contract aligned mutation handlers
  logDelayReason: (
    bookingId: string,
    reasonCode: DelayReasonCode,
    note: string,
    etaExtensionMins: number
  ) => ApiResponse<Booking | null>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => ApiResponse<Booking | null>;
  reassignBookingTechnician: (bookingId: string, technicianId: string) => ApiResponse<Booking | null>;
  toggleQcChecklistItem: (bookingId: string, itemId: string) => void;
  approveQcBooking: (bookingId: string, remarks: string) => ApiResponse<Booking | null>;
  requestQcRework: (bookingId: string, remarks: string) => ApiResponse<Booking | null>;
  updateQueryStatus: (queryId: string, status: QueryStatus, note?: string) => ApiResponse<CustomerQuery | null>;
  addQueryFollowUp: (queryId: string, channel: 'Call' | 'WhatsApp', note: string) => ApiResponse<CustomerQuery | null>;
  saveStoreProduct: (product: Omit<StoreProduct, 'id'>, existingId?: string) => ApiResponse<StoreProduct>;
  adjustProductStock: (productId: string, delta: number) => ApiResponse<StoreProduct | null>;
  verifyAndDispatchOrder: (orderId: string, courierRef: string) => ApiResponse<StoreOrder | null>;
  submitEscalation: (payload: {
    targetType: EscalationTargetType;
    targetName: string;
    franchiseName: string;
    relatedBookingCode?: string;
    severity: EscalationSeverity;
    category: string;
    summary: string;
  }) => ApiResponse<EscalationReport>;
  submitDailyReport: (payload: {
    shift: 'Morning & Day Shift' | 'Full Day Operations';
    handoverNotes: string;
    keyBlockers: string;
    checklistVerified: boolean;
  }) => ApiResponse<DailyReport>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toggleFranchiseService: (serviceId: string, franchiseId: string) => ApiResponse<GarageService | null>;
  enableAllBasicServicesForFranchise: (franchiseId: string) => ApiResponse<number>;
  addGarageService: (service: Omit<GarageService, 'id'>) => ApiResponse<GarageService>;
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], title: string, detail?: string) => void;
  resetDemoData: () => void;

  // Derived operational metrics
  metrics: {
    completedCount: number;
    pendingActiveCount: number;
    overdueCount: number;
    qcPendingCount: number;
    qcReworkCount: number;
    openQueriesCount: number;
    completedRevenue: number;
    pendingRevenue: number;
    lowStockCount: number;
    pendingOrdersCount: number;
    unreadNotificationsCount: number;
  };
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [bookingFranchiseFilter, setBookingFranchiseFilter] = useState<string>('all');
  const [selectedServiceFranchiseId, setSelectedServiceFranchiseId] = useState<string>(
    SEED_FRANCHISES[0]?.id ?? 'all'
  );

  const [inspectedBookingId, setInspectedBookingId] = useState<string | null>(null);
  const [delayModalBookingId, setDelayModalBookingId] = useState<string | null>(null);
  const [escalationDraft, setEscalationDraft] = useState<EscalationDraft | null>(null);
  const [dailyReportModalOpen, setDailyReportModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null | 'new'>(null);
  const [viewingProduct, setViewingProduct] = useState<StoreProduct | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Global keyboard shortcut Cmd/Ctrl + K for Quick Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushToast = (type: ToastMessage['type'], title: string, detail?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, title, detail }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const logDelayReason: PortalContextValue['logDelayReason'] = (
    bookingId,
    reasonCode,
    note,
    etaExtensionMins
  ) => {
    let updated: Booking | null = null;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        const entry = {
          id: `dl-${Date.now()}`,
          reasonCode,
          note: note.trim() || 'Delay reason recorded by Service Supervisor.',
          etaExtensionMins,
          loggedBy: 'Karthik',
          loggedAt: nowTimeLabel(),
        };
        updated = {
          ...b,
          delayLogs: [entry, ...b.delayLogs],
          slaVarianceMins: b.slaVarianceMins + etaExtensionMins,
        };
        return updated;
      }),
    }));
    pushToast('success', 'Delay reason logged', `Audit entry saved (+${etaExtensionMins}m ETA buffer).`);
    return { success: true, message: 'Delay logged', data: updated };
  };

  const updateBookingStatus: PortalContextValue['updateBookingStatus'] = (bookingId, status) => {
    let updated: Booking | null = null;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        updated = {
          ...b,
          status,
          qcStatus: status === 'qc_pending' ? 'pending' : status === 'completed' ? 'approved' : b.qcStatus,
          timeline: b.timeline.map((step, idx) => {
            if (status === 'in_progress' && idx <= 2) return { ...step, completed: true, time: step.completed ? step.time : nowTimeLabel() };
            if (status === 'qc_pending' && idx <= 2) return { ...step, completed: true, time: step.completed ? step.time : nowTimeLabel() };
            if (status === 'completed') return { ...step, completed: true, time: step.completed ? step.time : nowTimeLabel() };
            return step;
          }),
        };
        return updated;
      }),
    }));
    pushToast('info', 'Booking status updated', `Moved to ${status.replace('_', ' ')}.`);
    return { success: true, message: 'Booking updated', data: updated };
  };

  const reassignBookingTechnician: PortalContextValue['reassignBookingTechnician'] = (
    bookingId,
    technicianId
  ) => {
    const tech = state.technicians.find((t) => t.id === technicianId);
    if (!tech) return { success: false, message: 'Technician not found', data: null };
    let updated: Booking | null = null;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        updated = { ...b, technicianId: tech.id, technicianName: tech.name };
        return updated;
      }),
    }));
    pushToast('success', 'Technician reassigned', `Assigned to ${tech.name} (${tech.employeeCode}).`);
    return { success: true, message: 'Technician reassigned', data: updated };
  };

  const toggleQcChecklistItem = (bookingId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId || !b.qcChecklist) return b;
        return {
          ...b,
          qcChecklist: b.qcChecklist.map((item) =>
            item.id === itemId ? { ...item, checked: !item.checked } : item
          ),
        };
      }),
    }));
  };

  const approveQcBooking: PortalContextValue['approveQcBooking'] = (bookingId, remarks) => {
    let updated: Booking | null = null;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        updated = {
          ...b,
          status: 'completed',
          qcStatus: 'approved',
          qcRemarks: remarks.trim() || 'Passed 5-point QC photo audit. Cleared for customer delivery.',
          qcReviewedAt: nowTimeLabel(),
          timeline: b.timeline.map((step, idx) =>
            idx <= 4 ? { ...step, completed: true, time: step.completed ? step.time : nowTimeLabel() } : step
          ),
        };
        return updated;
      }),
    }));
    pushToast('success', 'QC approved for delivery', 'Booking marked completed and cleared for handover.');
    return { success: true, message: 'QC approved', data: updated };
  };

  const requestQcRework: PortalContextValue['requestQcRework'] = (bookingId, remarks) => {
    let updated: Booking | null = null;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        const entry = {
          id: `dl-qc-${Date.now()}`,
          reasonCode: 'qc_rework' as DelayReasonCode,
          note: remarks.trim() || 'QC rework requested by supervisor.',
          etaExtensionMins: 45,
          loggedBy: 'Karthik',
          loggedAt: nowTimeLabel(),
        };
        updated = {
          ...b,
          status: 'qc_rework',
          qcStatus: 'rework',
          qcRemarks: remarks.trim() || 'Returned to bay for finish touch-up.',
          qcReviewedAt: nowTimeLabel(),
          delayLogs: [entry, ...b.delayLogs],
        };
        return updated;
      }),
    }));
    pushToast('warning', 'QC rework requested', 'Technician notified with inspection remarks.');
    return { success: true, message: 'QC rework requested', data: updated };
  };

  const updateQueryStatus: PortalContextValue['updateQueryStatus'] = (queryId, status, note) => {
    let updated: CustomerQuery | null = null;
    setState((prev) => ({
      ...prev,
      queries: prev.queries.map((q) => {
        if (q.id !== queryId) return q;
        const logEntry = {
          id: `fn-${Date.now()}`,
          channel: 'System' as const,
          note: note || `Query marked as ${status.replace('_', ' ')}.`,
          timestamp: nowTimeLabel(),
        };
        updated = {
          ...q,
          status,
          lastContactedAt: nowTimeLabel(),
          followUpNotes: [logEntry, ...q.followUpNotes],
        };
        return updated;
      }),
    }));
    pushToast('success', 'Customer query updated', `Status changed to ${status.replace('_', ' ')}.`);
    return { success: true, message: 'Query updated', data: updated };
  };

  const addQueryFollowUp: PortalContextValue['addQueryFollowUp'] = (queryId, channel, note) => {
    let updated: CustomerQuery | null = null;
    setState((prev) => ({
      ...prev,
      queries: prev.queries.map((q) => {
        if (q.id !== queryId) return q;
        const logEntry = {
          id: `fn-${Date.now()}`,
          channel,
          note,
          timestamp: nowTimeLabel(),
        };
        updated = {
          ...q,
          status: q.status === 'pending_customer' ? 'follow_up_sent' : q.status,
          lastContactedAt: nowTimeLabel(),
          followUpNotes: [logEntry, ...q.followUpNotes],
        };
        return updated;
      }),
    }));
    pushToast('info', `${channel} follow-up logged`, 'Customer communication timeline updated.');
    return { success: true, message: 'Follow-up recorded', data: updated };
  };

  const saveStoreProduct: PortalContextValue['saveStoreProduct'] = (product, existingId) => {
    let saved: StoreProduct;
    if (existingId) {
      saved = { ...product, id: existingId };
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === existingId ? saved : p)),
      }));
      pushToast('success', 'Product updated', `${saved.name} (${saved.sku}) saved.`);
    } else {
      saved = { ...product, id: `prd-${Date.now()}` };
      setState((prev) => ({
        ...prev,
        products: [saved, ...prev.products],
      }));
      pushToast('success', 'Product added to catalog', `${saved.name} (${saved.sku}) is now live.`);
    }
    return { success: true, message: 'Product saved', data: saved };
  };

  const adjustProductStock: PortalContextValue['adjustProductStock'] = (productId, delta) => {
    let updated: StoreProduct | null = null;
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== productId) return p;
        const nextQty = Math.max(0, p.stockQty + delta);
        updated = { ...p, stockQty: nextQty };
        return updated;
      }),
    }));
    return { success: true, message: 'Stock updated', data: updated };
  };

  const verifyAndDispatchOrder: PortalContextValue['verifyAndDispatchOrder'] = (
    orderId,
    courierRef
  ) => {
    let updated: StoreOrder | null = null;
    setState((prev) => {
      const targetOrder = prev.orders.find((o) => o.id === orderId);
      const nextProducts = targetOrder
        ? prev.products.map((p) => {
            const line = targetOrder.items.find((i) => i.productId === p.id);
            return line ? { ...p, stockQty: Math.max(0, p.stockQty - line.qty) } : p;
          })
        : prev.products;

      return {
        ...prev,
        products: nextProducts,
        orders: prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          updated = {
            ...o,
            paymentStatus: 'verified',
            fulfillmentStatus: 'dispatched',
            dispatchedAt: `Today, ${nowTimeLabel()}`,
            courierRef: courierRef.trim() || `FIC-DISPATCH-${Math.floor(10000 + Math.random() * 89999)}`,
          };
          return updated;
        }),
      };
    });
    pushToast('success', 'Payment verified & order dispatched', 'Inventory adjusted and franchise notified.');
    return { success: true, message: 'Order verified and dispatched', data: updated };
  };

  const submitEscalation: PortalContextValue['submitEscalation'] = (payload) => {
    const newReport: EscalationReport = {
      id: `esc-${Date.now()}`,
      reportCode: `ESC-${413 + state.escalations.length}`,
      targetType: payload.targetType,
      targetName: payload.targetName,
      franchiseName: payload.franchiseName,
      relatedBookingCode: payload.relatedBookingCode,
      severity: payload.severity,
      category: payload.category,
      summary: payload.summary,
      submittedBy: 'Karthik',
      submittedAt: `Today, ${nowTimeLabel()}`,
      adminStatus: 'Open',
    };
    setState((prev) => ({
      ...prev,
      escalations: [newReport, ...prev.escalations],
      franchises: prev.franchises.map((f) =>
        f.name === payload.franchiseName ? { ...f, openEscalations: f.openEscalations + 1 } : f
      ),
    }));
    pushToast('warning', `Escalation ${newReport.reportCode} sent to Main Admin`, payload.targetName);
    return { success: true, message: 'Escalation submitted', data: newReport };
  };

  const metrics = useMemo(() => {
    const completedBookings = state.bookings.filter((b) => b.status === 'completed');
    const pendingActiveBookings = state.bookings.filter((b) => b.status !== 'completed');
    const overdueBookings = state.bookings.filter((b) => b.status === 'overdue');
    const qcPendingBookings = state.bookings.filter((b) => b.status === 'qc_pending');
    const qcReworkBookings = state.bookings.filter((b) => b.status === 'qc_rework');
    const openQueries = state.queries.filter(
      (q) => q.status === 'pending_customer' || q.status === 'follow_up_sent'
    );
    const completedRevenue = completedBookings.reduce((sum, b) => sum + b.amount + b.extraEstimateAmount, 0);
    const pendingRevenue = pendingActiveBookings.reduce((sum, b) => sum + b.amount + b.extraEstimateAmount, 0);
    const lowStockCount = state.products.filter((p) => p.stockQty <= p.reorderLevel).length;
    const pendingOrdersCount = state.orders.filter((o) => o.paymentStatus === 'pending_verification').length;
    const unreadNotificationsCount = state.notifications.filter((n) => !n.read).length;

    return {
      completedCount: completedBookings.length,
      pendingActiveCount: pendingActiveBookings.length,
      overdueCount: overdueBookings.length,
      qcPendingCount: qcPendingBookings.length,
      qcReworkCount: qcReworkBookings.length,
      openQueriesCount: openQueries.length,
      completedRevenue,
      pendingRevenue,
      lowStockCount,
      pendingOrdersCount,
      unreadNotificationsCount,
    };
  }, [state]);

  const submitDailyReport: PortalContextValue['submitDailyReport'] = (payload) => {
    const report: DailyReport = {
      id: `dr-${Date.now()}`,
      reportDate: '09 Dec 2026',
      shift: payload.shift,
      submittedBy: 'Karthik',
      submittedAt: `Today, ${nowTimeLabel()}`,
      completedJobs: metrics.completedCount,
      pendingJobs: metrics.pendingActiveCount,
      overdueJobs: metrics.overdueCount,
      qcApproved: state.bookings.filter((b) => b.qcStatus === 'approved').length,
      qcRework: metrics.qcReworkCount,
      completedRevenue: metrics.completedRevenue,
      pendingRevenue: metrics.pendingRevenue,
      handoverNotes: payload.handoverNotes,
      keyBlockers: payload.keyBlockers,
      checklistVerified: payload.checklistVerified,
    };
    setState((prev) => ({
      ...prev,
      dailyReports: [report, ...prev.dailyReports],
    }));
    pushToast('success', 'Daily report submitted to Main Admin', `Handover logged for ${report.reportDate}.`);
    return { success: true, message: 'Daily report submitted', data: report };
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const toggleFranchiseService: PortalContextValue['toggleFranchiseService'] = (
    serviceId,
    franchiseId
  ) => {
    const franchise = state.franchises.find((f) => f.id === franchiseId);
    const service = state.services.find((s) => s.id === serviceId);
    if (!franchise || !service) {
      return { success: false, message: 'Service or franchise not found', data: null };
    }
    const isEnabled = service.franchiseIds.includes(franchiseId);
    let updated: GarageService | null = null;
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => {
        if (s.id !== serviceId) return s;
        updated = {
          ...s,
          franchiseIds: isEnabled
            ? s.franchiseIds.filter((id) => id !== franchiseId)
            : [...s.franchiseIds, franchiseId],
        };
        return updated;
      }),
    }));
    pushToast(
      isEnabled ? 'warning' : 'success',
      isEnabled ? 'Service disabled for franchise' : 'Service enabled for franchise',
      `${service.name} · ${franchise.name}`
    );
    return { success: true, message: 'Franchise service updated', data: updated };
  };

  const enableAllBasicServicesForFranchise: PortalContextValue['enableAllBasicServicesForFranchise'] = (
    franchiseId
  ) => {
    const franchise = state.franchises.find((f) => f.id === franchiseId);
    if (!franchise) return { success: false, message: 'Franchise not found', data: 0 };
    let enabledCount = 0;
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) => {
        if (s.isBasicGarageService && !s.franchiseIds.includes(franchiseId)) {
          enabledCount += 1;
          return { ...s, franchiseIds: [...s.franchiseIds, franchiseId] };
        }
        return s;
      }),
    }));
    pushToast(
      'success',
      'Core basic services synced',
      `All standard garage services are now active at ${franchise.name}.`
    );
    return { success: true, message: 'Basic services enabled', data: enabledCount };
  };

  const addGarageService: PortalContextValue['addGarageService'] = (service) => {
    const created: GarageService = {
      ...service,
      id: `srv-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      services: [created, ...prev.services],
    }));
    pushToast(
      'success',
      'Service added to catalog',
      `${created.name} (${created.code}) assigned to ${created.franchiseIds.length} franchise(s).`
    );
    return { success: true, message: 'Service created', data: created };
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      bookings: SEED_BOOKINGS,
      queries: SEED_QUERIES,
      franchises: SEED_FRANCHISES,
      technicians: SEED_TECHNICIANS,
      products: SEED_PRODUCTS,
      orders: SEED_ORDERS,
      escalations: SEED_ESCALATIONS,
      dailyReports: SEED_DAILY_REPORTS,
      notifications: SEED_NOTIFICATIONS,
      services: SEED_SERVICES,
    });
    pushToast('info', 'Operational data reset', 'Restored initial shift dataset.');
  };

  return (
    <PortalContext.Provider
      value={{
        activeTab,
        setActiveTab,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileNavOpen,
        setMobileNavOpen,
        commandOpen,
        setCommandOpen,
        bookings: state.bookings,
        queries: state.queries,
        franchises: state.franchises,
        technicians: state.technicians,
        products: state.products,
        orders: state.orders,
        escalations: state.escalations,
        dailyReports: state.dailyReports,
        notifications: state.notifications,
        services: state.services,
        toasts,
        bookingFranchiseFilter,
        setBookingFranchiseFilter,
        selectedServiceFranchiseId,
        setSelectedServiceFranchiseId,
        inspectedBookingId,
        openBookingInspector: (id) => setInspectedBookingId(id),
        closeBookingInspector: () => setInspectedBookingId(null),
        delayModalBookingId,
        openDelayModal: (id) => setDelayModalBookingId(id),
        closeDelayModal: () => setDelayModalBookingId(null),
        escalationDraft,
        openEscalationModal: (draft) => setEscalationDraft(draft),
        closeEscalationModal: () => setEscalationDraft(null),
        dailyReportModalOpen,
        setDailyReportModalOpen,
        editingProduct,
        setEditingProduct,
        viewingProduct,
        setViewingProduct,
        logDelayReason,
        updateBookingStatus,
        reassignBookingTechnician,
        toggleQcChecklistItem,
        approveQcBooking,
        requestQcRework,
        updateQueryStatus,
        addQueryFollowUp,
        saveStoreProduct,
        adjustProductStock,
        verifyAndDispatchOrder,
        submitEscalation,
        submitDailyReport,
        markNotificationRead,
        markAllNotificationsRead,
        toggleFranchiseService,
        enableAllBasicServicesForFranchise,
        addGarageService,
        dismissToast,
        pushToast,
        resetDemoData,
        metrics,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
