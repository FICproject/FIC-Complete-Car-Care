import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';
import {
  ApiResult,
  AppPreferences,
  Booking,
  BookingStatus,
  CustomerQuery,
  DailyReport,
  DelayReasonCode,
  EscalationReport,
  EscalationSeverity,
  FranchiseSLA,
  GarageService,
  NavTabId,
  DEFAULT_NOTIFICATION_PREFS,
  NotificationCategory,
  NotificationItem,
  NotificationPreferences,
  StoreCategory,
  STORE_CATEGORIES,
  StoreOrder,
  StoreProduct,
  SupervisorProfile,
  Technician,
} from '../types/portal';

export { API_BASE_URL };

const STORAGE_KEYS = {
  token: '@fic_svc_token',
  profile: '@fic_svc_profile',
  preferences: '@fic_svc_preferences',
  bookings: '@fic_svc_bookings',
  queries: '@fic_svc_queries',
  franchises: '@fic_svc_franchises',
  technicians: '@fic_svc_technicians',
  products: '@fic_svc_products',
  orders: '@fic_svc_orders',
  escalations: '@fic_svc_escalations',
  dailyReports: '@fic_svc_daily_reports',
  notifications: '@fic_svc_notifications',
  notificationPrefs: '@fic_svc_notification_prefs',
  services: '@fic_svc_services',
};

export type PersistedCollectionKey =
  | 'bookings'
  | 'queries'
  | 'franchises'
  | 'technicians'
  | 'products'
  | 'orders'
  | 'escalations'
  | 'dailyReports'
  | 'notifications'
  | 'services';

async function getToken(): Promise<string | null> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.token);
    if (!token || token.startsWith('offline-')) return null;
    return token;
  } catch {
    return null;
  }
}

export async function saveSession(token: string, profile: SupervisorProfile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.token, token);
  await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
}

export async function saveProfileLocal(profile: SupervisorProfile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.token);
  await AsyncStorage.removeItem(STORAGE_KEYS.profile);
}

export async function loadSession(): Promise<{
  token: string | null;
  profile: SupervisorProfile | null;
}> {
  try {
    const [token, rawProfile] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.token),
      AsyncStorage.getItem(STORAGE_KEYS.profile),
    ]);
    const validToken = token && !token.startsWith('offline-') ? token : null;
    return {
      token: validToken,
      profile: rawProfile ? (JSON.parse(rawProfile) as SupervisorProfile) : null,
    };
  } catch {
    return { token: null, profile: null };
  }
}

export async function loadPreferences(): Promise<AppPreferences> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.preferences);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        darkMode: Boolean(p?.darkMode),
        compact: Boolean(p?.compact),
        dutyStatus: p?.dutyStatus === 'on_break' ? 'on_break' : 'on_duty',
      };
    }
  } catch {
    // ignore corrupt cache
  }
  return { darkMode: false, compact: false, dutyStatus: 'on_duty' };
}

export async function savePreferences(prefs: AppPreferences): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(prefs)).catch(() => {});
}

export async function loadLocalCollection<T>(
  key: PersistedCollectionKey,
  fallback: T,
): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS[key]);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // ignore corrupt cache
  }
  return fallback;
}

export async function saveLocalCollection<T>(
  key: PersistedCollectionKey,
  value: T,
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value)).catch(() => {});
}

export async function clearLocalCollections(): Promise<void> {
  const keys = Object.keys(STORAGE_KEYS)
    .filter(k => k !== 'token' && k !== 'profile' && k !== 'preferences')
    .map(k => STORAGE_KEYS[k as PersistedCollectionKey]);
  await AsyncStorage.multiRemove(keys).catch(() => {});
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: Record<string, unknown>;
    timeoutMs?: number;
    auth?: boolean;
    retries?: number;
  } = {},
): Promise<ApiResult<T>> {
  const { method = 'GET', body, timeoutMs = 20000, auth = true, retries = 0 } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = await getToken();
    if (!token) {
      return {
        success: false,
        message: 'Session expired. Please sign in again.',
        data: null as unknown as T,
        offline: false,
        status: 401,
      };
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const isTransientGateway = (status: number) => status === 502 || status === 503 || status === 504;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const text = await res.text();
      let json: any = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      if (!res.ok || (json && json.success === false)) {
        if (isTransientGateway(res.status) && attempt < retries) {
          clearTimeout(timer);
          await new Promise(resolve => setTimeout(resolve, 1500));
          continue;
        }
        const fallbackMsg = isTransientGateway(res.status)
          ? `Server is waking up or temporarily unavailable (${res.status}). Please wait a few seconds and try again.`
          : `Request failed (${res.status})`;
        return {
          success: false,
          message: json?.message || fallbackMsg,
          data: (json?.data ?? null) as T,
          status: res.status,
        };
      }
      return {
        success: true,
        message: json?.message || 'OK',
        data: (json?.data ?? json) as T,
        status: res.status,
      };
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError';
      if (isAbort && attempt < retries) {
        clearTimeout(timer);
        await new Promise(resolve => setTimeout(resolve, 1500));
        continue;
      }
      return {
        success: false,
        message: isAbort
          ? 'Server took too long to respond. Please retry.'
          : 'Unable to reach the FIC server. Check your internet connection.',
        data: null as unknown as T,
        offline: true,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    success: false,
    message: 'Unable to reach the FIC server. Please retry.',
    data: null as unknown as T,
    offline: true,
  };
}

/* ---------------- REAL AUTH ONLY ---------------- */
export async function loginSupervisor(
  identifier: string,
  password: string,
): Promise<ApiResult<{ token: string; profile: SupervisorProfile }>> {
  const cleanId = identifier.trim();
  const cleanPass = password;
  if (!cleanId || !cleanPass) {
    return {
      success: false,
      message: 'Please enter your email or mobile number and password.',
      data: null as any,
    };
  }

  const isEmail = cleanId.includes('@');
  const normalizedId = isEmail ? cleanId.toLowerCase() : cleanId;
  const payload = {
    identifier: normalizedId,
    ...(isEmail ? { email: normalizedId } : { phone: normalizedId }),
    password: cleanPass,
  };

  const res = await apiRequest<any>('/auth/login', {
    method: 'POST',
    body: payload,
    auth: false,
    timeoutMs: 25000,
    retries: 1,
  });

  if (!res.success || !res.data) {
    return {
      success: false,
      message: res.message || 'Invalid credentials.',
      data: null as any,
      offline: res.offline,
      status: res.status,
    };
  }

  const token: string = res.data.token || res.data.accessToken || '';
  const user = res.data.user || res.data.profile || res.data;
  const role: string = String(user?.role || '').toLowerCase();

  if (!token) {
    return {
      success: false,
      message: 'Server did not return a valid sign-in token.',
      data: null as any,
    };
  }

  if (role && !['service_sup', 'admin'].includes(role)) {
    return {
      success: false,
      message: 'This app is restricted to Service Supervisor and Main Admin accounts.',
      data: null as any,
      status: 403,
    };
  }

  const profile: SupervisorProfile = {
    id: String(user?._id || user?.id || 'sup'),
    displayName: String(user?.name || user?.displayName || 'Service Supervisor'),
    email: String(user?.email || (isEmail ? cleanId : '')),
    phone: String(user?.phone || (!isEmail ? cleanId : '')),
    role: role || 'service_sup',
    cluster: String(user?.cluster || user?.city || 'Bengaluru Operations Cluster'),
  };

  await saveSession(token, profile);
  return {
    success: true,
    message: 'Signed in successfully.',
    data: { token, profile },
  };
}

export async function updateSupervisorProfile(payload: {
  name: string;
  phone: string;
}): Promise<ApiResult<any>> {
  return apiRequest('/auth/me/profile', { method: 'PUT', body: payload });
}

export async function updateSupervisorPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<ApiResult<any>> {
  return apiRequest('/auth/me/password', { method: 'PUT', body: payload });
}

/* ---------------- MAPPERS FOR LIVE BACKEND DATA ---------------- */
function mapBackendBookingStatus(status: string): BookingStatus {
  const s = String(status || '').toLowerCase();
  if (s === 'completed' || s === 'delivered') return 'completed';
  if (s === 'qc_pending' || s === 'awaiting_qc') return 'qc_pending';
  if (s === 'rework_required' || s === 'qc_rework') return 'qc_rework';
  if (s === 'in_progress' || s === 'assigned' || s === 'started') return 'in_progress';
  if (s === 'overdue' || s === 'delayed') return 'overdue';
  return 'pending';
}

function mapVisualType(category: string): StoreProduct['visualType'] {
  const c = category.toLowerCase();
  if (c.includes('washer') || c.includes('vacuum')) return 'pressure_washer';
  if (c.includes('polish') || c.includes('detail')) return 'polisher';
  if (c.includes('diag') || c.includes('air')) return 'diagnostics';
  if (c.includes('tool') || c.includes('lift')) return 'toolkit';
  return 'chemical';
}

function mapStoreCategory(raw: string): StoreCategory {
  const match = STORE_CATEGORIES.find(c => c.toLowerCase() === String(raw || '').toLowerCase());
  return match || STORE_CATEGORIES[0];
}

function mapTargetTab(raw?: string): NavTabId {
  const s = String(raw || '').toLowerCase();
  if (s.includes('qc')) return 'qc';
  if (s.includes('store') || s.includes('order')) return 'store';
  if (s.includes('quer') || s.includes('est')) return 'queries';
  if (s.includes('report') || s.includes('esc')) return 'reports';
  if (s.includes('fran') || s.includes('sla')) return 'franchises';
  if (s.includes('rev')) return 'revenue';
  if (s.includes('tech') || s.includes('score')) return 'scorecard';
  if (s.includes('serv')) return 'services';
  return 'bookings';
}

export async function fetchLiveBookings(): Promise<ApiResult<Booking[]>> {
  const res = await apiRequest<any[]>('/bookings');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: Booking[] = res.data.map((b: any) => {
    const status = mapBackendBookingStatus(b.status);
    const franchiseObj = b.franchiseId && typeof b.franchiseId === 'object' ? b.franchiseId : null;
    const customerObj = b.customerId && typeof b.customerId === 'object' ? b.customerId : null;
    const techObj = b.assignedTechId && typeof b.assignedTechId === 'object' ? b.assignedTechId : null;
    const vehicleObj = b.vehicleId && typeof b.vehicleId === 'object' ? b.vehicleId : null;
    const extraAmt = Array.isArray(b.estimates)
      ? b.estimates.reduce((sum: number, e: any) => sum + Number(e?.amount || 0), 0)
      : 0;
    const scheduledDate = b.scheduledAt ? new Date(b.scheduledAt) : null;
    const slaTargetDate = b.revisedEta ? new Date(b.revisedEta) : null;
    const now = Date.now();
    const variance = slaTargetDate
      ? Math.round((slaTargetDate.getTime() - now) / 60000)
      : status === 'overdue'
      ? -45
      : status === 'completed'
      ? 15
      : 90;

    return {
      id: String(b._id || b.id),
      code: String(b.bookingCode || b.code || `FIC-${String(b._id || '').slice(-4).toUpperCase()}`),
      customerName: String(customerObj?.name || b.customerName || 'Customer'),
      customerPhone: String(customerObj?.phone || b.customerPhone || ''),
      vehicleModel: String(
        [vehicleObj?.make, vehicleObj?.model].filter(Boolean).join(' ') || b.vehicleModel || 'Vehicle',
      ),
      vehicleReg: String(vehicleObj?.registrationNumber || b.vehicleReg || '—'),
      servicePackage: String(b.serviceName || b.servicePackage || 'Scheduled Service'),
      serviceMode: String(b.mode || b.serviceMode || 'garage').toLowerCase() === 'doorstep' ? 'doorstep' : 'garage',
      franchiseId: String(franchiseObj?._id || b.franchiseId || 'fr-01'),
      franchiseName: String(franchiseObj?.garageName || franchiseObj?.workshopName || b.franchiseName || 'Service Hub'),
      bayOrVan: String(b.bayOrVan || (b.mode === 'doorstep' ? 'Van 01' : 'Bay 01')),
      technicianId: String(techObj?._id || b.assignedTechId || ''),
      technicianName: String(techObj?.name || b.technicianName || 'Unassigned'),
      status,
      amount: Number(b.price ?? b.amount ?? 0),
      extraEstimateAmount: extraAmt,
      scheduledAt: scheduledDate
        ? scheduledDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
        : 'Today',
      slaTargetAt: slaTargetDate
        ? slaTargetDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
        : 'Today',
      slaVarianceMins: variance,
      delayLogs: b.delayReasonCode
        ? [
            {
              id: `dl-api-${b._id}`,
              reasonCode: (b.delayReasonCode as DelayReasonCode) || 'other',
              note: String(b.delayRemarks || 'Delay recorded'),
              etaExtensionMins: 30,
              loggedBy: 'Supervisor',
              loggedAt: 'Synced',
            },
          ]
        : [],
      qcStatus:
        status === 'completed' ? 'approved' : status === 'qc_rework' ? 'rework' : status === 'qc_pending' ? 'pending' : undefined,
      qcRemarks: b.serviceSupRemarks ? String(b.serviceSupRemarks) : undefined,
      qcTechnicianNote: b.technicianRemarks ? String(b.technicianRemarks) : undefined,
      qcPhotos:
        b.beforePhotoUrl || b.afterPhotoUrl
          ? [
              {
                label: 'Service Photo Set',
                beforeUrl: String(b.beforePhotoUrl || ''),
                afterUrl: String(b.afterPhotoUrl || ''),
                uploadedAt: 'Synced',
              },
            ]
          : undefined,
      qcChecklist: [
        { id: 'c1', label: 'Exterior finish free of swirls, dust & streaks', checked: status === 'completed' },
        { id: 'c2', label: 'Interior cabin vacuumed, sanitized & odour-free', checked: status === 'completed' },
        { id: 'c3', label: 'Wheels, tyres & wheel arches dressed cleanly', checked: status === 'completed' },
        { id: 'c4', label: 'Glass, mirrors & windscreen spotless', checked: status === 'completed' },
        { id: 'c5', label: 'Tools cleared & customer handover sheet ready', checked: status === 'completed' },
      ],
      timeline: [
        { step: 'Booking Confirmed', time: 'Done', completed: true },
        { step: 'Vehicle Check-In & Inspection', time: 'Done', completed: status !== 'pending' },
        { step: 'Service In Progress', time: status === 'pending' ? 'Pending' : 'Active', completed: status !== 'pending' },
        { step: 'QC Photo Verification', time: status === 'completed' ? 'Approved' : 'Pending', completed: status === 'completed' },
        { step: 'Ready & Delivered', time: status === 'completed' ? 'Delivered' : 'Pending', completed: status === 'completed' },
      ],
      fromApi: true,
    };
  });
  return { success: true, message: res.message, data: mapped };
}

export async function fetchLiveStoreProducts(): Promise<ApiResult<StoreProduct[]>> {
  const res = await apiRequest<any[]>('/store/products');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: StoreProduct[] = res.data.map((p: any) => {
    const cat = mapStoreCategory(p.category);
    return {
      id: String(p._id || p.id),
      sku: String(p.sku || `SKU-${String(p._id || '').slice(-4).toUpperCase()}`),
      name: String(p.name || 'Equipment'),
      brand: String(p.brand || 'FIC Industrial'),
      category: cat,
      unitPrice: Number(p.unitPrice ?? p.price ?? 0),
      gstPct: Number(p.gstPct ?? 18),
      stockQty: Number(p.stockQty ?? 0),
      reorderLevel: Number(p.minStockQty ?? p.reorderLevel ?? 5),
      unit: String(p.unit || 'Unit'),
      imageUrl: p.imageUrl ? String(p.imageUrl) : undefined,
      visualType: mapVisualType(cat),
      warrantyMonths: Number(p.warrantyMonths ?? 12),
      description: String(p.description || ''),
      specs: Array.isArray(p.specs) ? p.specs.map(String) : ['Commercial Duty'],
      active: p.isActive !== false,
      fromApi: true,
    };
  });
  return { success: true, message: res.message, data: mapped };
}

export async function fetchLiveStoreOrders(): Promise<ApiResult<StoreOrder[]>> {
  const res = await apiRequest<any[]>('/store/orders');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: StoreOrder[] = res.data.map((o: any) => {
    const total = Number(o.totalAmount ?? 0);
    const subtotal = Math.round(total / 1.18);
    const gstAmount = total - subtotal;
    const fr = o.franchiseId && typeof o.franchiseId === 'object' ? o.franchiseId : null;
    const pending = String(o.status || '') === 'pending_verification';
    return {
      id: String(o._id || o.id),
      orderNumber: String(o.orderCode || o.orderNumber || 'ORD'),
      franchiseId: String(fr?._id || o.franchiseId || ''),
      franchiseName: String(fr?.garageName || o.franchiseName || 'Franchise'),
      placedBy: String(o.placedBy || 'Franchise Owner'),
      placedAt: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN') : 'Today',
      items: Array.isArray(o.items)
        ? o.items.map((it: any) => ({
            productId: String(it.productId || ''),
            sku: String(it.sku || ''),
            name: String(it.name || 'Item'),
            qty: Number(it.qty || 1),
            unitPrice: Number(it.unitPrice || 0),
          }))
        : [],
      subtotal,
      gstAmount,
      totalAmount: total,
      utrReference: String(o.paymentRef || ''),
      paymentStatus: pending ? 'pending_verification' : 'verified',
      fulfillmentStatus:
        o.status === 'delivered' ? 'delivered' : o.status === 'dispatched' ? 'dispatched' : 'awaiting_payment',
      fromApi: true,
    };
  });
  return { success: true, message: res.message, data: mapped };
}

export async function fetchLiveEscalations(): Promise<ApiResult<EscalationReport[]>> {
  const res = await apiRequest<any[]>('/reports');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: EscalationReport[] = res.data.map((r: any) => ({
    id: String(r._id || r.id),
    reportCode: String(r.reportCode || 'ESC'),
    targetType: r.bookingId ? 'booking' : r.franchiseId ? 'franchise' : 'technician',
    targetName: String(r.summary || r.category || 'Escalation'),
    franchiseName: String(r.franchiseName || 'Cluster'),
    severity: (['critical', 'high', 'medium'].includes(r.severity) ? r.severity : 'medium') as EscalationSeverity,
    category: String(r.category || 'SLA'),
    summary: String(r.details || r.summary || ''),
    submittedBy: String(r.submittedBy?.name || 'Service Supervisor'),
    submittedAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : 'Today',
    adminStatus:
      r.status === 'resolved' ? 'Resolved' : r.status === 'under_review' ? 'Under Review' : 'Open',
    adminRemark: r.adminDirective ? String(r.adminDirective) : undefined,
    fromApi: true,
  }));
  return { success: true, message: res.message, data: mapped };
}

export async function fetchLiveDailyReports(): Promise<ApiResult<DailyReport[]>> {
  const res = await apiRequest<any[]>('/service-sup/daily-reports');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: DailyReport[] = res.data.map((d: any) => ({
    id: String(d._id || d.id),
    reportDate: String(d.reportDate || ''),
    shift: String(d.shiftSlot || '').toLowerCase().includes('morning')
      ? 'Morning & Day Shift'
      : 'Full Day Operations',
    submittedBy: String(d.supervisorId?.name || 'Service Supervisor'),
    submittedAt: d.createdAt ? new Date(d.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : 'Today',
    completedJobs: Number(d.metrics?.completedJobs ?? 0),
    pendingJobs: Number(d.metrics?.pendingJobs ?? 0),
    overdueJobs: Number(d.metrics?.overdueJobs ?? 0),
    qcApproved: Number(d.metrics?.qcApproved ?? 0),
    qcRework: Number(d.metrics?.qcRework ?? 0),
    completedRevenue: Number(d.metrics?.completedRevenue ?? 0),
    pendingRevenue: Number(d.metrics?.pendingRevenue ?? 0),
    handoverNotes: String(d.highlights || d.supervisorNotes || ''),
    keyBlockers: String(d.adminActionRequired || ''),
    checklistVerified: true,
    fromApi: true,
  }));
  return { success: true, message: res.message, data: mapped };
}

const VALID_NOTIF_CATEGORIES: NotificationCategory[] = [
  'alert',
  'service',
  'approval',
  'payout',
  'notice',
  'insurance',
];

function mapNotifCategory(raw: any): NotificationCategory {
  const c = String(raw?.category || '').toLowerCase();
  if (VALID_NOTIF_CATEGORIES.includes(c as NotificationCategory)) {
    return c as NotificationCategory;
  }
  const t = String(raw?.type || raw?.title || '').toLowerCase();
  if (t.includes('sos') || t.includes('breach') || t.includes('overdue') || t.includes('urgent')) return 'alert';
  if (t.includes('qc') || t.includes('service') || t.includes('booking')) return 'service';
  if (t.includes('approv') || t.includes('kyc') || t.includes('estimate')) return 'approval';
  if (t.includes('utr') || t.includes('pay') || t.includes('reward') || t.includes('order')) return 'payout';
  if (t.includes('insur') || t.includes('policy')) return 'insurance';
  return 'notice';
}

export interface LiveNotificationsPayload {
  items: NotificationItem[];
  preferences?: NotificationPreferences;
  pushConfigured?: boolean;
  registeredDeviceCount?: number;
  backendSource?: string;
}

export async function loadLocalNotificationPrefs(): Promise<NotificationPreferences> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.notificationPrefs);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        pushEnabled: typeof parsed?.pushEnabled === 'boolean' ? parsed.pushEnabled : true,
        categories: {
          ...DEFAULT_NOTIFICATION_PREFS.categories,
          ...(parsed?.categories || {}),
        },
      };
    }
  } catch {
    // ignore corrupt cache
  }
  return { ...DEFAULT_NOTIFICATION_PREFS, categories: { ...DEFAULT_NOTIFICATION_PREFS.categories } };
}

export async function saveLocalNotificationPrefs(prefs: NotificationPreferences): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.notificationPrefs, JSON.stringify(prefs)).catch(() => {});
}

export async function fetchLiveNotifications(): Promise<ApiResult<NotificationItem[]> & {
  meta?: Omit<LiveNotificationsPayload, 'items'>;
}> {
  const res = await apiRequest<any>('/notifications?includeAll=true');
  const rawList: any[] | null = Array.isArray(res.data)
    ? res.data
    : Array.isArray(res.data?.items)
    ? res.data.items
    : null;
  if (!res.success || !rawList) {
    return { ...res, data: [] };
  }
  const mapped: NotificationItem[] = rawList.map((n: any) => {
    const rawPriority = String(n.priority || 'normal').toLowerCase();
    const severity: NotificationItem['severity'] =
      rawPriority === 'urgent' || rawPriority === 'critical'
        ? 'critical'
        : rawPriority === 'high' || rawPriority === 'medium'
        ? 'warning'
        : 'info';
    const category = mapNotifCategory(n);
    return {
      id: String(n._id || n.id),
      title: String(n.title || 'Update'),
      detail: String(n.body || n.message || ''),
      time: n.createdAt
        ? new Date(n.createdAt).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
        : 'Now',
      severity,
      category,
      priority: rawPriority === 'urgent' ? 'urgent' : rawPriority === 'high' ? 'high' : 'normal',
      senderName: n.senderName ? String(n.senderName) : undefined,
      isSystemLive: Boolean(n.isSystemLive),
      actionPath: n.actionPath ? String(n.actionPath) : undefined,
      fromBackend: true,
      targetTab: mapTargetTab(n.actionPath || n.category || n.type || n.title),
      read: Boolean(n.isRead ?? n.read),
    };
  });
  return {
    success: true,
    message: res.message,
    data: mapped,
    meta: {
      preferences: res.data?.preferences,
      pushConfigured: Boolean(res.data?.pushConfigured),
      registeredDeviceCount: Number(res.data?.registeredDeviceCount ?? 0),
      backendSource: String(res.data?.backendSource || 'live_api'),
    },
  };
}

/* ---------------- LIVE MUTATIONS ---------------- */
export async function submitQcReviewApi(
  bookingId: string,
  decision: 'approve' | 'reject',
  remarks: string,
): Promise<ApiResult<any>> {
  return apiRequest(`/bookings/${bookingId}/qc-review`, {
    method: 'PATCH',
    body: { decision, serviceSupRemarks: remarks },
  });
}

export async function submitDelayUpdateApi(
  bookingId: string,
  payload: { delayReasonCode: DelayReasonCode; delayRemarks: string; revisedEta?: string },
): Promise<ApiResult<any>> {
  return apiRequest(`/bookings/${bookingId}/delay-update`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function submitEscalationApi(payload: {
  category: string;
  severity: EscalationSeverity;
  summary: string;
  details: string;
}): Promise<ApiResult<any>> {
  return apiRequest('/reports', {
    method: 'POST',
    body: payload,
  });
}

export async function submitDailyReportApi(payload: {
  shiftSlot: string;
  metrics: Record<string, number>;
  highlights: string;
  adminActionRequired: string;
}): Promise<ApiResult<any>> {
  return apiRequest('/service-sup/daily-reports', {
    method: 'POST',
    body: {
      reportDate: new Date().toISOString().slice(0, 10),
      shiftSlot: payload.shiftSlot,
      hubScope: 'All Assigned Hubs',
      slaHealth: payload.metrics.overdueJobs > 0 ? 'attention_needed' : 'on_track',
      metrics: payload.metrics,
      highlights: payload.highlights,
      adminActionRequired: payload.adminActionRequired,
      supervisorNotes: payload.highlights,
    },
  });
}

export async function saveStoreProductApi(
  product: Omit<StoreProduct, 'id'>,
  existingId?: string,
  fromApi?: boolean,
): Promise<ApiResult<any>> {
  const body = {
    name: product.name,
    sku: product.sku,
    category: product.category,
    description: product.description,
    unitPrice: product.unitPrice,
    price: product.unitPrice,
    stockQty: product.stockQty,
    minStockQty: product.reorderLevel,
    unit: product.unit,
    imageUrl: product.imageUrl,
    isActive: product.active,
  };
  if (existingId && fromApi) {
    return apiRequest(`/store/products/${existingId}`, { method: 'PUT', body });
  }
  return apiRequest('/store/products', { method: 'POST', body });
}

export async function adjustProductStockApi(
  productId: string,
  adjustment: number,
): Promise<ApiResult<any>> {
  return apiRequest(`/store/products/${productId}/stock`, {
    method: 'PATCH',
    body: { adjustment },
  });
}

export async function dispatchOrderApi(orderId: string): Promise<ApiResult<any>> {
  return apiRequest(`/store/orders/${orderId}`, {
    method: 'PATCH',
    body: { status: 'dispatched' },
  });
}

export async function markNotificationReadApi(id: string): Promise<ApiResult<any>> {
  return apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsReadApi(): Promise<ApiResult<any>> {
  return apiRequest('/notifications/read-all', { method: 'PATCH' });
}

export async function saveNotificationPreferencesApi(
  preferences: NotificationPreferences,
): Promise<ApiResult<any>> {
  await saveLocalNotificationPrefs(preferences);
  return apiRequest('/notifications/preferences', {
    method: 'PATCH',
    body: {
      pushEnabled: preferences.pushEnabled,
      categories: preferences.categories,
    },
  });
}

export async function registerPushTokenApi(token: string): Promise<ApiResult<any>> {
  return apiRequest('/notifications/device-token', {
    method: 'POST',
    body: { token, platform: 'android', app: 'service_sup' },
  });
}

export async function removePushTokenApi(token: string): Promise<ApiResult<any>> {
  return apiRequest('/notifications/device-token', {
    method: 'DELETE',
    body: { token },
  });
}

export async function sendTestPushApi(category: NotificationCategory = 'notice'): Promise<ApiResult<any>> {
  return apiRequest('/notifications/test-push', {
    method: 'POST',
    body: { category },
  });
}

export type { FranchiseSLA, GarageService, CustomerQuery, Technician };
