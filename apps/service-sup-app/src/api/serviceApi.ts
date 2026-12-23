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
  NotificationItem,
  ServiceCategory,
  SERVICE_CATEGORIES,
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
  const res = await apiRequest<any>('/bookings');
  const rawBookings = Array.isArray(res.data)
    ? res.data
    : Array.isArray(res.data?.bookings)
    ? res.data.bookings
    : null;
  if (!res.success || !rawBookings) {
    return { ...res, data: [] };
  }
  const mapped: Booking[] = rawBookings.map((b: any) => {
    const status = mapBackendBookingStatus(b.status);
    const franchiseObj = b.franchiseId && typeof b.franchiseId === 'object' ? b.franchiseId : null;
    const customerObj = b.customerId && typeof b.customerId === 'object' ? b.customerId : null;
    const techObj = b.assignedTechId && typeof b.assignedTechId === 'object' ? b.assignedTechId : null;
    const vehicleObj = b.vehicleId && typeof b.vehicleId === 'object' ? b.vehicleId : null;
    const extraAmt = Array.isArray(b.estimates)
      ? b.estimates.reduce((sum: number, e: any) => sum + Number(e?.totalAmount ?? e?.amount ?? 0), 0)
      : 0;
    const scheduledDate = b.scheduledAt ? new Date(b.scheduledAt) : b.preferredDate ? new Date(b.preferredDate) : null;
    const slaTargetRaw = b.revisedEta || b.slaDeadline;
    const slaTargetDate = slaTargetRaw ? new Date(slaTargetRaw) : null;
    const now = Date.now();
    const variance = slaTargetDate
      ? Math.round((slaTargetDate.getTime() - now) / 60000)
      : status === 'overdue'
      ? -45
      : status === 'completed'
      ? 15
      : 90;
    const vSnap = b.vehicleSnapshot && typeof b.vehicleSnapshot === 'object' ? b.vehicleSnapshot : null;

    return {
      id: String(b._id || b.id),
      code: String(b.bookingCode || b.code || `FIC-${String(b._id || '').slice(-4).toUpperCase()}`),
      customerName: String(customerObj?.name || b.customerName || 'Customer'),
      customerPhone: String(customerObj?.phone || b.customerPhone || ''),
      vehicleModel: String(
        [vSnap?.make || vehicleObj?.make, vSnap?.model || vehicleObj?.model].filter(Boolean).join(' ') ||
          b.vehicleModel ||
          'Vehicle',
      ),
      vehicleReg: String(vSnap?.registrationNumber || vehicleObj?.registrationNumber || b.vehicleReg || '—'),
      servicePackage: String(b.serviceName || b.servicePackage || b.serviceSnapshot?.name || 'Scheduled Service'),
      serviceMode: String(b.serviceMode || b.mode || 'garage').toLowerCase() === 'doorstep' ? 'doorstep' : 'garage',
      franchiseId: String(franchiseObj?._id || b.franchiseId || 'fr-01'),
      franchiseName: String(
        franchiseObj?.garageName || franchiseObj?.workshopName || b.franchiseName || 'Service Hub',
      ),
      bayOrVan: String(b.bayOrVan || ((b.serviceMode || b.mode) === 'doorstep' ? 'Van 01' : 'Bay 01')),
      technicianId: String(techObj?._id || b.assignedTechId || ''),
      technicianName: String(techObj?.name || b.technicianName || 'Unassigned'),
      status:
        !['completed', 'qc_pending', 'qc_rework'].includes(status) && slaTargetDate && slaTargetDate.getTime() < now
          ? 'overdue'
          : status,
      amount: Number(b.price ?? b.totalAmount ?? b.amount ?? 0),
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

export async function fetchLiveFranchises(): Promise<ApiResult<FranchiseSLA[]>> {
  const res = await apiRequest<any[]>('/admin/franchises');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: FranchiseSLA[] = res.data.map((f: any) => ({
    id: String(f._id || f.id),
    name: String(f.garageName || f.workshopName || f.name || 'Service Center'),
    cityZone: String([f.city, f.district, f.state].filter(Boolean).join(', ') || f.address || 'Active Zone'),
    managerName: String(f.ownerId?.name || f.ownerName || f.managerName || 'Franchise Owner'),
    managerPhone: String(f.ownerId?.phone || f.phone || f.contactPhone || ''),
    slaCompliancePct: Number(f.slaCompliancePct ?? 92),
    targetTurnaroundHrs: Number(f.targetTurnaroundHrs ?? 4),
    avgTurnaroundHrs: Number(f.avgTurnaroundHrs ?? 3.6),
    activeBays: Number(f.activeBays ?? f.bays ?? 2),
    totalBays: Number(f.totalBays ?? f.bays ?? 4),
    doorstepVansActive: Number(f.doorstepVansActive ?? (f.doorstepEnabled ? 1 : 0)),
    doorstepVansTotal: Number(f.doorstepVansTotal ?? (f.doorstepEnabled ? 2 : 0)),
    royaltyRatePct: Number(f.royaltyPercentage ?? f.royaltyRatePct ?? 12),
    monthlyCompleted: Number(f.monthlyCompleted ?? 0),
    monthlyOverdue: Number(f.monthlyOverdue ?? 0),
    openEscalations: Number(f.openEscalations ?? 0),
    trendDeltaPct: Number(f.trendDeltaPct ?? 0),
  }));
  return { success: true, message: res.message, data: mapped };
}

export async function fetchLiveTechnicians(): Promise<ApiResult<Technician[]>> {
  const res = await apiRequest<any[]>('/admin/staff');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const techs = res.data.filter((u: any) => String(u?.role || '').toLowerCase() === 'technician');
  const mapped: Technician[] = techs.map((u: any) => {
    const fr = u.franchiseId && typeof u.franchiseId === 'object' ? u.franchiseId : null;
    return {
      id: String(u._id || u.id),
      name: String(u.name || 'Technician'),
      employeeCode: String(u.employeeCode || `TECH-${String(u._id || '').slice(-4).toUpperCase()}`),
      role: 'technician',
      franchiseId: String(fr?._id || u.franchiseId || ''),
      franchiseName: String(fr?.garageName || fr?.workshopName || u.franchiseName || 'Assigned Hub'),
      specialization: String(u.specialization || 'General Service'),
      phone: String(u.phone || ''),
      jobsCompletedMonth: Number(u.jobsCompletedMonth ?? u.completedJobs ?? 0),
      activeJobs: Number(u.activeJobs ?? 0),
      avgTurnaroundHrs: Number(u.avgTurnaroundHrs ?? 3.2),
      firstTimeQcPassPct: Number(u.firstTimeQcPassPct ?? 90),
      reworkCountMonth: Number(u.reworkCountMonth ?? 0),
      customerRating: Number(u.rating ?? u.customerRating ?? 4.6),
      slaBreachesMonth: Number(u.slaBreachesMonth ?? 0),
      status: u.isAvailable === false ? 'Off Shift' : 'On Duty',
    };
  });
  return { success: true, message: res.message, data: mapped };
}

function mapServiceCategory(raw: string): ServiceCategory {
  const lower = String(raw || '').toLowerCase();
  const exact = SERVICE_CATEGORIES.find(c => c.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes('wash') || lower.includes('clean')) return 'Wash & Express Care';
  if (lower.includes('ac') || lower.includes('electr') || lower.includes('diag')) return 'AC, Electrical & Diagnostics';
  if (lower.includes('wheel') || lower.includes('tyre') || lower.includes('align')) return 'Wheels & Tyres';
  if (lower.includes('detail') || lower.includes('polish') || lower.includes('ppf')) return 'Detailing & Body Protection';
  return 'Periodic & Mechanical';
}

export async function fetchLiveServices(): Promise<ApiResult<GarageService[]>> {
  const res = await apiRequest<any[]>('/services/admin');
  if (!res.success || !Array.isArray(res.data)) {
    return { ...res, data: [] };
  }
  const mapped: GarageService[] = res.data.map((s: any) => {
    const fr = s.franchiseId && typeof s.franchiseId === 'object' ? s.franchiseId : null;
    const modeRaw = String(s.serviceMode || s.deliveryMode || 'both').toLowerCase();
    return {
      id: String(s._id || s.id),
      code: String(s.code || s.serviceCode || `SRV-${String(s._id || '').slice(-4).toUpperCase()}`),
      name: String(s.serviceName || s.name || 'Service'),
      category: mapServiceCategory(s.category),
      description: String(s.description || ''),
      isBasicGarageService: Boolean(s.isBasicGarageService),
      deliveryMode: modeRaw === 'garage' || modeRaw === 'doorstep' ? modeRaw : 'both',
      standardPrice: Number(s.price ?? s.standardPrice ?? 0),
      estimatedDurationMins: Number(s.durationMins ?? s.estimatedDurationMins ?? 60),
      warrantyDays: Number(s.warrantyDays ?? 30),
      franchiseIds: fr?._id ? [String(fr._id)] : s.franchiseId ? [String(s.franchiseId)] : [],
    };
  });
  return { success: true, message: res.message, data: mapped };
}

export async function fetchLiveQueriesFromBookings(): Promise<ApiResult<CustomerQuery[]>> {
  const res = await apiRequest<any>('/bookings');
  const rawBookings = Array.isArray(res.data)
    ? res.data
    : Array.isArray(res.data?.bookings)
    ? res.data.bookings
    : null;
  const topEstimates = Array.isArray(res.data?.estimates) ? res.data.estimates : [];
  if (!res.success || !rawBookings) {
    return { ...res, data: [] };
  }
  const queries: CustomerQuery[] = [];
  for (const b of rawBookings) {
    const hasOpenQuery = Boolean(b.customerQuery?.hasOpenQuery);
    const linkedEsts = topEstimates.filter((e: any) => String(e?.bookingId?._id || e?.bookingId || '') === String(b._id));
    const estList = Array.isArray(b.estimates) && b.estimates.length > 0 ? b.estimates : linkedEsts;
    if (!hasOpenQuery && estList.length === 0) continue;
    const customerObj = b.customerId && typeof b.customerId === 'object' ? b.customerId : null;
    const franchiseObj = b.franchiseId && typeof b.franchiseId === 'object' ? b.franchiseId : null;
    const techObj = b.assignedTechId && typeof b.assignedTechId === 'object' ? b.assignedTechId : null;
    const vSnap = b.vehicleSnapshot && typeof b.vehicleSnapshot === 'object' ? b.vehicleSnapshot : null;
    const latestEst = estList[estList.length - 1];
    const decision = String(latestEst?.customerDecision || latestEst?.status || '').toLowerCase();
    const qStatus: CustomerQuery['status'] =
      decision === 'approved'
        ? 'approved'
        : decision === 'declined' || decision === 'rejected'
        ? 'declined'
        : b.customerQuery?.supervisorReply
        ? 'follow_up_sent'
        : 'pending_customer';
    queries.push({
      id: String(latestEst?._id || `qry-${b._id}`),
      bookingId: String(b._id),
      bookingCode: String(b.bookingCode || `FIC-${String(b._id || '').slice(-4).toUpperCase()}`),
      customerName: String(customerObj?.name || 'Customer'),
      customerPhone: String(customerObj?.phone || ''),
      vehicleReg: String(vSnap?.registrationNumber || '—'),
      vehicleModel: String([vSnap?.make, vSnap?.model].filter(Boolean).join(' ') || 'Vehicle'),
      franchiseName: String(franchiseObj?.garageName || franchiseObj?.workshopName || 'Service Hub'),
      technicianName: String(techObj?.name || 'Technician'),
      originalAmount: Number(b.price ?? 0),
      extraItems: estList.map((e: any, idx: number) => ({
        id: String(e._id || `est-${b._id}-${idx}`),
        partOrService: String(e.title || e.description || e.lineItems?.[0]?.description || 'Additional Work'),
        reason: String(e.reason || e.notes || 'Inspection finding'),
        amount: Number(e.totalAmount ?? e.amount ?? 0),
      })),
      status: qStatus,
      priority: hasOpenQuery ? 'high' : 'medium',
      raisedAt: b.customerQuery?.raisedAt
        ? new Date(b.customerQuery.raisedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : 'Today',
      technicianFinding: String(
        b.customerQuery?.message || b.customerQuery?.query || latestEst?.description || 'Awaiting supervisor follow-up',
      ),
      followUpNotes: b.customerQuery?.supervisorReply
        ? [
            {
              id: `note-${b._id}`,
              channel: 'System',
              note: String(b.customerQuery.supervisorReply),
              timestamp: 'Synced',
            },
          ]
        : [],
    });
  }
  return { success: true, message: res.message, data: queries };
}

export async function fetchLiveNotifications(): Promise<ApiResult<NotificationItem[]>> {
  const res = await apiRequest<any>('/notifications');
  const rawItems = Array.isArray(res.data?.items)
    ? res.data.items
    : Array.isArray(res.data)
    ? res.data
    : null;
  if (!res.success || !rawItems) {
    return { ...res, data: [] };
  }
  const mapped: NotificationItem[] = rawItems.map((n: any) => ({
    id: String(n._id || n.id),
    title: String(n.title || 'Update'),
    detail: String(n.message || n.body || ''),
    time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : 'Now',
    severity: n.priority === 'urgent' || n.priority === 'high' ? 'critical' : n.priority === 'medium' ? 'warning' : 'info',
    targetTab: mapTargetTab(n.category || n.type || n.title),
    read: Boolean(n.isRead ?? n.read),
  }));
  return { success: true, message: res.message, data: mapped };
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
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function registerDeviceTokenApi(
  deviceToken: string,
  appId = 'com.cccp.servicesup',
): Promise<ApiResult<any>> {
  if (!deviceToken) return { success: false, message: 'Empty device token', data: null };
  return apiRequest('/notifications/device-token', {
    method: 'POST',
    body: { token: deviceToken, platform: 'android', appId },
  });
}

export async function unregisterDeviceTokenApi(deviceToken: string): Promise<ApiResult<any>> {
  if (!deviceToken) return { success: true, message: 'No token to remove', data: null };
  return apiRequest('/notifications/device-token', {
    method: 'DELETE',
    body: { token: deviceToken },
  });
}

export type { FranchiseSLA, GarageService, CustomerQuery, Technician };
