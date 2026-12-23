import { Platform } from 'react-native';

const TOKEN_STORAGE_KEY = 'cccp_franchise_token';
const USER_STORAGE_KEY = 'cccp_franchise_user';
const FRANCHISE_STORAGE_KEY = 'cccp_franchise_profile';

const memoryStore = new Map();
let asyncStorageInstance = null;
try {
  // Optional: use AsyncStorage only if installed in the native build
  // eslint-disable-next-line global-require
  const mod = require('@react-native-async-storage/async-storage');
  asyncStorageInstance = mod?.default || mod || null;
} catch {
  asyncStorageInstance = null;
}

const DEFAULT_API_BASE = 'https://fic-complete-car-care.onrender.com/api/v1';

export function getApiBaseUrl() {
  const override =
    (typeof global !== 'undefined' && global.CCCP_API_BASE) ||
    (typeof process !== 'undefined' && process.env && process.env.EXPO_PUBLIC_API_URL) ||
    '';
  return (override || DEFAULT_API_BASE).replace(/\/+$/, '');
}

export const API_BASE_URL = getApiBaseUrl();

export function getWsBaseUrl() {
  const origin = getApiBaseUrl().replace(/\/api\/v1$/i, '');
  return origin.replace(/^http/i, 'ws') + '/ws';
}

let authToken = null;
let onUnauthorizedHandler = null;

export function setOnUnauthorized(handler) {
  onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function getAuthToken() {
  return authToken;
}

export function setAuthToken(token) {
  authToken = token || null;
}

async function storageGet(key) {
  if (asyncStorageInstance) {
    try {
      const val = await asyncStorageInstance.getItem(key);
      if (val !== null && val !== undefined) return val;
    } catch {
      // fall through
    }
  }
  return memoryStore.has(key) ? memoryStore.get(key) : null;
}

async function storageSet(key, value) {
  if (value === null || value === undefined || value === '') {
    memoryStore.delete(key);
    if (asyncStorageInstance) {
      try {
        await asyncStorageInstance.removeItem(key);
      } catch {
        // ignore
      }
    }
    return;
  }
  memoryStore.set(key, String(value));
  if (asyncStorageInstance) {
    try {
      await asyncStorageInstance.setItem(key, String(value));
    } catch {
      // ignore
    }
  }
}

export async function loadStoredSession() {
  const [token, rawUser, rawFranchise] = await Promise.all([
    storageGet(TOKEN_STORAGE_KEY),
    storageGet(USER_STORAGE_KEY),
    storageGet(FRANCHISE_STORAGE_KEY),
  ]);
  if (token) authToken = token;
  let user = null;
  let franchise = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser);
    } catch {
      user = null;
    }
  }
  if (rawFranchise) {
    try {
      franchise = JSON.parse(rawFranchise);
    } catch {
      franchise = null;
    }
  }
  return { token: token || null, user, franchise };
}

export async function saveStoredSession(token, user, franchise = null) {
  authToken = token || null;
  await Promise.all([
    storageSet(TOKEN_STORAGE_KEY, token || null),
    storageSet(USER_STORAGE_KEY, user ? JSON.stringify(user) : null),
    storageSet(FRANCHISE_STORAGE_KEY, franchise ? JSON.stringify(franchise) : null),
  ]);
}

export async function clearStoredSession() {
  authToken = null;
  await Promise.all([
    storageSet(TOKEN_STORAGE_KEY, null),
    storageSet(USER_STORAGE_KEY, null),
    storageSet(FRANCHISE_STORAGE_KEY, null),
  ]);
}

export async function apiRequest(endpoint, options = {}) {
  const url = `${getApiBaseUrl()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const maxRetries = options.retries ?? 1;
  const timeoutMs = options.timeoutMs || 25000;
  const isTransient = (s) => s === 502 || s === 503 || s === 504;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers || {}),
      };
      const token = options.token !== undefined ? options.token : authToken;
      if (token && !headers.Authorization) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(url, {
        method: options.method || 'GET',
        headers,
        signal: controller.signal,
        body: options.body
          ? isFormData
            ? options.body
            : typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body)
          : undefined,
      });

      const json = await res.json().catch(() => null);
      if (res.status === 401 && !options.skipAuthReset && onUnauthorizedHandler) {
        onUnauthorizedHandler(json?.message || 'Session expired. Please sign in again.');
      }
      if (!res.ok || (json && json.success === false)) {
        if (isTransient(res.status) && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        const fallbackMsg = isTransient(res.status)
          ? 'Server is waking up. Please wait a few seconds and try again.'
          : `Request failed (${res.status})`;
        const err = new Error(json?.message || fallbackMsg);
        err.status = res.status;
        err.payload = json;
        throw err;
      }
      return json?.data !== undefined ? json.data : json;
    } catch (err) {
      const isAbort = err?.name === 'AbortError';
      if ((isAbort || !err?.status) && attempt < maxRetries && !options.skipRetry) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      if (isAbort) {
        throw new Error('Request timed out. Server may be waking up—please try again.');
      }
      if (!err?.status && /network request failed/i.test(String(err?.message || ''))) {
        throw new Error('Unable to reach the server. Check your internet connection and try again.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

function unwrapArray(raw, key) {
  if (Array.isArray(raw)) return raw;
  if (key && Array.isArray(raw?.[key])) return raw[key];
  if (Array.isArray(raw?.bookings)) return raw.bookings;
  if (Array.isArray(raw?.services)) return raw.services;
  if (Array.isArray(raw?.items)) return raw.items;
  if (Array.isArray(raw?.data)) return raw.data;
  return [];
}

export function mapBookingStatusToUi(rawStatus) {
  const map = {
    awaiting_payment: 'Pending',
    booked: 'Pending',
    pending: 'Pending',
    confirmed: 'Confirmed',
    assigned: 'Assigned',
    accepted: 'Assigned',
    in_progress: 'In Progress',
    qc_pending: 'QC Pending',
    rework_required: 'In Progress',
    qc_approved: 'Completed',
    completed: 'Completed',
    delivered: 'Completed',
    cancelled: 'Cancelled',
  };
  return map[rawStatus] || 'Pending';
}

export function normalizeBooking(b) {
  const snap = b.vehicleSnapshot || {};
  const vehicleStr =
    snap.registrationNumber ||
    b.vehicleRegNo ||
    [snap.make, snap.model].filter(Boolean).join(' ') ||
    b.vehicleModel ||
    'Vehicle';
  const total = Number(b.totalAmount || b.price || b.baseAmount || 0);
  const advancePaid = Number(b.advancePaid ?? 0);
  const balanceDue = Number(b.balanceDue ?? Math.max(0, total - advancePaid));
  return {
    id: b.bookingCode || b._id,
    backendId: b._id,
    service: b.serviceName || b.servicePackage?.serviceName || 'General Car Service',
    customer: b.customerId?.name || b.customerName || 'Customer',
    customerPhone: b.customerId?.phone || b.customerPhone || '',
    customerEmail: b.customerId?.email || b.customerEmail || '',
    vehicle: vehicleStr,
    vehicleModel: snap.model || b.vehicleModel || '',
    vehicleRegNo: snap.registrationNumber || b.vehicleRegNo || '',
    technician: b.assignedTechId?.name || b.technicianName || '',
    technicianId: b.assignedTechId?._id || b.assignedTechId || '',
    amount: total.toLocaleString('en-IN'),
    totalAmount: total,
    advancePaid,
    balanceDue,
    paymentStatus: b.paymentStatus || 'Pending',
    scheduledDate: b.scheduledDate || '',
    timeSlot: b.timeSlot || b.scheduledSlot || '',
    serviceMode: b.serviceMode || 'shop_visit',
    serviceAddress: b.serviceAddress || '',
    status: mapBookingStatusToUi(b.status),
    rawStatus: b.status || 'booked',
    cancellationReason: b.cancellationReason || '',
    createdAt: b.createdAt,
  };
}

export function normalizeTechnician(u) {
  const accountStatus = u.accountStatus || (u.isActive === false ? 'suspended' : 'active');
  const active = accountStatus === 'active' && u.isActive !== false;
  return {
    id: u._id,
    _id: u._id,
    code: u.employeeCode || u.techCode || '',
    name: u.name || 'Technician',
    phone: u.phone || '',
    email: u.email || '',
    skills: Array.isArray(u.skills) && u.skills.length ? u.skills.join(', ') : (u.specialization || u.designation || 'General Maintenance'),
    rating: u.rating ? String(u.rating) : 'New',
    available: active && u.isOnDuty !== false,
    isActive: active,
    accountStatus,
    completedJobs: Number(u.completedJobs || 0),
    assignedJobs: Number(u.assignedJobs || 0),
  };
}

export function normalizeEmergency(e) {
  return {
    id: e.ticketCode || e._id,
    backendId: e._id,
    ticketCode: e.ticketCode || e._id,
    customer: e.customerName || 'Customer',
    customerPhone: e.customerPhone || '',
    vehicle: e.vehicleRegNo || e.vehicleModel || 'Vehicle',
    vehicleModel: e.vehicleModel || '',
    issueType: e.issueType || e.serviceCategory || 'Breakdown Assistance',
    locationText: e.locationText || e.address || '',
    pincode: e.pincode || '',
    latitude: e.latitude ?? null,
    longitude: e.longitude ?? null,
    status: e.status || 'pending',
    assignedTechId: e.assignedTechId?._id || e.assignedTechId || '',
    assignedTechName: e.assignedTechName || e.assignedTechId?.name || '',
    etaMinutes: e.etaMinutes || null,
    createdAt: e.createdAt,
  };
}

export function normalizeNotification(n) {
  const dt = n.createdAt ? new Date(n.createdAt) : null;
  const timeLabel = dt && !Number.isNaN(dt.getTime())
    ? dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    : 'Now';
  return {
    id: n._id || n.id,
    title: n.title || 'Update',
    desc: n.body || n.message || '',
    time: timeLabel,
    read: Boolean(n.isRead ?? n.read),
    target: (n.actionPath || '').toLowerCase().includes('emg') || (n.title || '').toLowerCase().includes('emergency')
      ? 'EmergencyBookings'
      : (n.title || '').toLowerCase().includes('order') || (n.title || '').toLowerCase().includes('stock')
      ? 'Inventory'
      : (n.title || '').toLowerCase().includes('payment') || (n.title || '').toLowerCase().includes('payout')
      ? 'Revenue'
      : 'Bookings',
  };
}

export function buildMobileUser(user, franchise, token) {
  return {
    id: user?._id || user?.id || '',
    _id: user?._id || user?.id || '',
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    role: user?.role || 'franchise_owner',
    franchiseId: franchise?._id || user?.franchiseId || '',
    franchiseCode: franchise?.franchiseCode || franchise?.applicationRef || user?.franchiseId || '',
    shopName: franchise?.garageName || user?.shopName || 'CCCP Service Center',
    address: [franchise?.address, franchise?.city, franchise?.state, franchise?.pincode].filter(Boolean).join(', '),
    pincode: franchise?.pincode || user?.pincode || '',
    city: franchise?.city || user?.city || '',
    state: franchise?.state || user?.state || '',
    kycStatus: franchise?.kycStatus || user?.kycStatus || 'pending',
    token: token || authToken || '',
    franchise: franchise || null,
  };
}

// Auth
export async function loginFranchiseApi({ identifier, password }) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: {
      identifier: String(identifier || '').trim(),
      email: String(identifier || '').includes('@') ? String(identifier).trim() : undefined,
      phone: !String(identifier || '').includes('@') ? String(identifier).replace(/\D/g, '') : undefined,
      password,
    },
    skipAuthReset: true,
  });
  const user = data?.user || null;
  const franchise = data?.franchise || null;
  const token = data?.token || '';
  if (!token || !user) throw new Error('Invalid login response from server');
  if (user.role !== 'franchise_owner') {
    throw new Error('This app is reserved for verified Franchise Owner accounts.');
  }
  const status = franchise?.kycStatus || user?.kycStatus || 'verified';
  if (status !== 'verified') {
    throw new Error(`Franchise account status is "${status}". Please contact Admin.`);
  }
  await saveStoredSession(token, user, franchise);
  return { token, user, franchise, mobileUser: buildMobileUser(user, franchise, token) };
}

export async function registerFranchiseApi(payload) {
  return apiRequest('/auth/register/franchise', {
    method: 'POST',
    body: payload,
    skipAuthReset: true,
  });
}

export async function fetchProfileApi() {
  const data = await apiRequest('/auth/me/profile');
  return data;
}

export async function logoutFranchiseApi() {
  await clearStoredSession();
}

// Dashboard & Reports
export async function fetchDashboardApi() {
  return apiRequest('/franchise/dashboard');
}

export async function fetchReportsApi() {
  return apiRequest('/franchise/reports');
}

export async function updateCenterApi(patch) {
  return apiRequest('/franchise/center', { method: 'PUT', body: patch });
}

// Bookings
export async function fetchBookingsApi() {
  const raw = await apiRequest('/bookings');
  return unwrapArray(raw, 'bookings').map(normalizeBooking);
}

export async function acceptBookingApi(bookingId) {
  return apiRequest(`/bookings/${bookingId}/franchise-accept`, { method: 'PATCH', body: {} });
}

export async function rejectBookingApi(bookingId, reason) {
  return apiRequest(`/bookings/${bookingId}/reject`, { method: 'PATCH', body: { reason } });
}

export async function assignTechnicianApi(bookingId, technicianId) {
  return apiRequest(`/bookings/${bookingId}/assign`, { method: 'PATCH', body: { technicianId } });
}

// Technicians
export async function fetchTechniciansApi() {
  const raw = await apiRequest('/admin/staff');
  return unwrapArray(raw)
    .filter((u) => u.role === 'technician')
    .map(normalizeTechnician);
}

export async function updateTechnicianApi(techId, patch) {
  return apiRequest(`/admin/staff/${techId}`, { method: 'PATCH', body: patch });
}

// Emergencies
export async function fetchEmergencyBookingsApi() {
  const raw = await apiRequest('/emergency-bookings');
  return unwrapArray(raw).map(normalizeEmergency);
}

export async function updateEmergencyStatusApi(ticketId, patch) {
  return apiRequest(`/emergency-bookings/${ticketId}/status`, { method: 'PATCH', body: patch });
}

// Inventory & Store
export async function fetchInventoryApi() {
  const raw = await apiRequest('/franchise/inventory');
  return unwrapArray(raw);
}

export async function fetchStoreProductsApi() {
  const raw = await apiRequest('/store/products');
  return unwrapArray(raw);
}

export async function fetchStoreOrdersApi() {
  const raw = await apiRequest('/store/orders');
  return unwrapArray(raw);
}

export async function createStoreOrderApi({ items, paymentRef, deliveryAddress, notes }) {
  return apiRequest('/store/orders', {
    method: 'POST',
    body: { items, paymentRef, deliveryAddress, notes },
  });
}

// Services
export async function fetchFranchiseServicesApi() {
  return apiRequest('/services/franchise');
}

export async function fetchMasterServicesApi() {
  const raw = await apiRequest('/services/master');
  return unwrapArray(raw);
}

export async function createFranchiseServiceApi(payload) {
  return apiRequest('/services/franchise', { method: 'POST', body: payload });
}

export async function updateFranchiseServiceApi(serviceId, payload) {
  return apiRequest(`/services/franchise/${serviceId}`, { method: 'PATCH', body: payload });
}

export async function toggleFranchiseServiceAvailabilityApi(serviceId, availability) {
  return apiRequest(`/services/franchise/${serviceId}/availability`, {
    method: 'PATCH',
    body: { availability },
  });
}

export async function deleteFranchiseServiceApi(serviceId) {
  return apiRequest(`/services/franchise/${serviceId}`, { method: 'DELETE' });
}

// Settlements & Notifications
export async function fetchSettlementsApi() {
  const raw = await apiRequest('/admin/settlements');
  return unwrapArray(raw);
}

export async function fetchNotificationsApi() {
  const raw = await apiRequest('/notifications');
  const items = unwrapArray(raw, 'items').map(normalizeNotification);
  const unreadCount = typeof raw?.unreadCount === 'number' ? raw.unreadCount : items.filter((n) => !n.read).length;
  return { items, unreadCount };
}

export async function markNotificationReadApi(id) {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsReadApi() {
  return apiRequest('/notifications/read-all', { method: 'PATCH' });
}
