import { Platform } from 'react-native';
import { normalizeInsuranceLead as sharedNormalizeInsuranceLead } from '../shared/insurance';

const TOKEN_STORAGE_KEY = 'cccp_customer_token';
const USER_STORAGE_KEY = 'cccp_customer_user';

let memoryStore = new Map();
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
  const base = (override || DEFAULT_API_BASE).replace(/\/+$/, '');
  return base;
}

export const API_BASE_URL = getApiBaseUrl();

export function getWsBaseUrl() {
  const api = getApiBaseUrl();
  const origin = api.replace(/\/api\/v1$/i, '');
  return origin.replace(/^http/i, 'ws') + '/ws';
}

let authToken = null;
let onUnauthorizedHandler = null;

export function setOnUnauthorized(handler) {
  onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
}

async function storageGet(key) {
  if (asyncStorageInstance) {
    try {
      const val = await asyncStorageInstance.getItem(key);
      if (val !== null && val !== undefined) return val;
    } catch {
      // fall through to memoryStore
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
  const [token, rawUser] = await Promise.all([
    storageGet(TOKEN_STORAGE_KEY),
    storageGet(USER_STORAGE_KEY),
  ]);
  if (token) authToken = token;
  let user = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser);
    } catch {
      user = null;
    }
  }
  return { token: token || null, user };
}

export async function saveStoredSession(token, user) {
  authToken = token || null;
  await Promise.all([
    storageSet(TOKEN_STORAGE_KEY, token || null),
    storageSet(USER_STORAGE_KEY, user ? JSON.stringify(user) : null),
  ]);
}

export async function clearStoredSession() {
  authToken = null;
  await Promise.all([
    storageSet(TOKEN_STORAGE_KEY, null),
    storageSet(USER_STORAGE_KEY, null),
  ]);
}

export function setAuthToken(token) {
  authToken = token || null;
  storageSet(TOKEN_STORAGE_KEY, token || null).catch(() => {});
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const maxRetries = options.retries ?? 1;
  const timeoutMs = options.timeoutMs || 25000;
  const isTransient = (s) => s === 502 || s === 503 || s === 504;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const token = authToken;
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      };
      const res = await fetch(`${getApiBaseUrl()}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 && !options.skipAuthReset && onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
      if (!res.ok || json?.success === false) {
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
      return json;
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

function unwrapArray(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.bookings)) return res.data.bookings;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  return [];
}

function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || /^data:/i.test(url)) return url;
  const origin = getApiBaseUrl().replace(/\/api\/v1$/i, '');
  return url.startsWith('/') ? `${origin}${url}` : `${origin}/${url}`;
}

export function normalizeService(s) {
  if (!s) return null;
  const id = String(s._id || s.id || '');
  return {
    ...s,
    id,
    _id: id,
    name: s.name || s.title || s.serviceName || 'Service',
    category: s.category || 'Periodic',
    description: s.description || '',
    price: Number(s.price ?? s.basePrice ?? s.sellingPrice ?? 0),
    duration: s.duration || (s.estimatedMinutes ? `${s.estimatedMinutes} min` : '60 min'),
    image: resolveMediaUrl(s.image || s.imageUrl || s.images?.[0] || ''),
    inclusions: Array.isArray(s.inclusions) ? s.inclusions : [],
    benefits: Array.isArray(s.benefits) ? s.benefits : [],
  };
}

export function normalizeCenter(c) {
  if (!c) return null;
  const id = String(c._id || c.id || '');
  const address = c.address || [c.area, c.city, c.state].filter(Boolean).join(', ');
  return {
    ...c,
    id,
    _id: id,
    name: c.name || c.garageName || c.workshopName || 'CCCP Service Center',
    address,
    city: c.city || '',
    area: c.area || c.city || '',
    pincode: c.pincode || c.pinCode || '',
    phone: c.phone || c.mobile || '',
    hours: c.hours || c.operatingHours || 'Mon - Sun: 8:00 AM - 8:00 PM',
    rating: c.rating || 4.8,
    reviews: c.reviews || 0,
    isOpen: c.isOpen !== false && c.isActive !== false && String(c.status || 'active').toLowerCase() !== 'inactive',
    services: Array.isArray(c.services) ? c.services : [],
  };
}

export function normalizeVehicle(v) {
  if (!v) return null;
  const id = String(v._id || v.id || '');
  const reg = v.registrationNumber || v.regNumber || v.reg || '';
  const brand = v.make || v.brand || '';
  const model = v.model || '';
  return {
    ...v,
    id,
    _id: id,
    reg,
    regNumber: reg,
    registrationNumber: reg,
    brand,
    make: brand,
    model,
    type: v.type || v.vehicleType || 'Car',
    fuel: v.fuelType || v.fuel || 'Petrol',
    fuelType: v.fuelType || v.fuel || 'Petrol',
    year: String(v.year || ''),
    color: v.color || '',
    isDefault: Boolean(v.isDefault),
  };
}

export function normalizeBooking(b) {
  if (!b) return null;
  const rawId = String(b._id || b.id || '');
  const code = b.bookingCode || b.code || rawId;
  const rawStatus = String(b.status || b.bookingStatus || 'awaiting_payment').toLowerCase();

  let uiStatus = 'Pending';
  if (['cancelled', 'rejected'].includes(rawStatus)) uiStatus = 'Cancelled';
  else if (['delivered', 'completed', 'qc_approved'].includes(rawStatus)) uiStatus = 'Completed';
  else if (['in_progress', 'in progress', 'service_started', 'qc_pending', 'active'].includes(rawStatus)) uiStatus = 'In Progress';
  else if (['booked', 'confirmed', 'assigned', 'accepted', 'pickup_scheduled'].includes(rawStatus)) uiStatus = 'Confirmed';
  else if (['awaiting_payment', 'pending'].includes(rawStatus)) uiStatus = 'Pending';

  const totalAmount = Number(b.totalAmount ?? b.amount ?? b.finalAmount ?? b.charges ?? 0);
  const advancePaid = Number(b.advancePaid ?? b.advanceAmount ?? 0);
  const balanceDue = Number(
    b.balanceDue !== undefined
      ? b.balanceDue
      : b.remainingAmount !== undefined
      ? b.remainingAmount
      : Math.max(0, totalAmount - advancePaid)
  );
  const payRaw = String(b.paymentStatus || '').toUpperCase();
  const isFullyPaid = payRaw === 'PAID' || payRaw === 'FULLY PAID' || b.balancePaid === true || (totalAmount > 0 && balanceDue <= 0);
  const paymentStatus = isFullyPaid
    ? 'Fully Paid'
    : advancePaid > 0 || payRaw === 'PARTIAL'
    ? 'Advance Paid'
    : 'Pending';

  const techObj = b.assignedTechId && typeof b.assignedTechId === 'object' ? b.assignedTechId : null;
  const franchiseObj = b.franchiseId && typeof b.franchiseId === 'object' ? b.franchiseId : null;
  const vehicleObj = b.vehicleId && typeof b.vehicleId === 'object' ? b.vehicleId : b.vehicle || null;

  const serviceName =
    b.serviceName ||
    b.service ||
    (Array.isArray(b.services) && b.services.length > 0
      ? b.services.map((s) => (typeof s === 'string' ? s : s.name || s.title)).filter(Boolean).join(', ')
      : '') ||
    b.serviceId?.name ||
    'Car Service';

  return {
    ...b,
    id: code,
    _id: rawId,
    bookingCode: code,
    service: serviceName,
    serviceName,
    date: b.scheduledDate || b.date || '',
    time: b.timeSlot || b.time || '',
    centerName: b.centerName || franchiseObj?.garageName || franchiseObj?.workshopName || franchiseObj?.name || '',
    centerPhone: franchiseObj?.phone || b.centerPhone || '',
    status: uiStatus === 'Completed' ? 'Completed' : uiStatus === 'Cancelled' ? 'Cancelled' : 'Active',
    bookingStatus: uiStatus,
    backendStatus: rawStatus,
    totalAmount,
    advancePaid,
    balanceDue,
    remainingAmount: isFullyPaid ? 0 : balanceDue,
    paymentStatus,
    assignedTechName: techObj?.name || b.assignedTechName || b.technicianName || '',
    assignedTechPhone: techObj?.phone || techObj?.mobile || b.assignedTechPhone || '',
    vehicle: vehicleObj
      ? {
          id: String(vehicleObj._id || vehicleObj.id || ''),
          brand: vehicleObj.make || vehicleObj.brand || '',
          model: vehicleObj.model || '',
          regNumber: vehicleObj.registrationNumber || vehicleObj.regNumber || vehicleObj.reg || '',
        }
      : null,
    eta:
      b.eta ||
      (techObj?.name
        ? `${uiStatus} • ${techObj.name}`
        : `${uiStatus}${b.centerName || franchiseObj?.garageName ? ` • ${b.centerName || franchiseObj?.garageName}` : ''}`),
  };
}

export function normalizeNotification(n) {
  if (!n) return null;
  const id = String(n._id || n.id || '');
  const rawType = String(n.type || n.category || 'booking').toLowerCase();
  let type = 'booking';
  if (rawType.includes('emergency') || rawType.includes('sos')) type = 'emergency';
  else if (rawType.includes('insurance')) type = 'insurance';
  else if (rawType.includes('offer') || rawType.includes('promo')) type = 'offer';
  else if (rawType.includes('vehicle')) type = 'vehicle';
  else if (rawType.includes('done') || rawType.includes('complete')) type = 'done';
  else if (rawType.includes('profile')) type = 'profile';
  return {
    ...n,
    id,
    _id: id,
    type,
    title: n.title || 'Notification',
    message: n.message || n.description || '',
    time: n.time || (n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : 'Just now'),
    read: Boolean(n.isRead ?? n.read),
  };
}

export const normalizeInsuranceLead = sharedNormalizeInsuranceLead;

// --- Auth ---
export async function loginApi(emailOrPhone, password) {
  const res = await request('/auth/login', {
    method: 'POST',
    skipAuthReset: true,
    body: JSON.stringify({
      identifier: String(emailOrPhone || '').trim(),
      email: String(emailOrPhone || '').trim(),
      mobile: String(emailOrPhone || '').trim(),
      phone: String(emailOrPhone || '').trim(),
      password,
    }),
  });
  return res;
}

export async function registerApi(payload) {
  return request('/auth/register/customer', {
    method: 'POST',
    skipAuthReset: true,
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      mobile: payload.mobile || payload.phone,
      phone: payload.phone || payload.mobile,
      password: payload.password,
      address: payload.address || '',
      city: payload.city || '',
      state: payload.state || '',
      pincode: payload.pinCode || payload.pincode || '',
      landmark: payload.landmark || '',
    }),
  });
}

export async function getCurrentUserApi() {
  return request('/auth/me');
}

export async function fetchProfileApi() {
  return request('/auth/me/profile');
}

export async function updateProfileApi(payload) {
  return request('/auth/me/profile', {
    method: 'PUT',
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      phone: payload.phone || payload.mobile,
      mobile: payload.mobile || payload.phone,
      address: payload.address,
      city: payload.city,
      state: payload.state,
      pincode: payload.pinCode || payload.pincode,
      dob: payload.dob,
      gender: payload.gender,
    }),
  });
}

export async function changePasswordApi(currentPassword, newPassword) {
  return request('/auth/me/password', {
    method: 'PUT',
    body: JSON.stringify({
      currentPassword,
      newPassword,
    }),
  });
}

// --- Vehicles ---
export async function fetchVehiclesApi() {
  const res = await request('/vehicles');
  return unwrapArray(res).map(normalizeVehicle).filter(Boolean);
}

export async function addVehicleApi(payload) {
  const res = await request('/vehicles', {
    method: 'POST',
    body: JSON.stringify({
      make: payload.brand || payload.make || 'Car',
      brand: payload.brand || payload.make || 'Car',
      model: payload.model || '',
      registrationNumber: payload.reg || payload.registrationNumber || payload.regNumber || '',
      year: Number(payload.year) || new Date().getFullYear(),
      fuelType: payload.fuel || payload.fuelType || 'Petrol',
      type: payload.type || 'Car',
      color: payload.color || '',
      isDefault: Boolean(payload.isDefault),
    }),
  });
  return normalizeVehicle(res?.data || res);
}

export async function updateVehicleApi(id, payload) {
  const res = await request(`/vehicles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      make: payload.brand || payload.make,
      brand: payload.brand || payload.make,
      model: payload.model,
      registrationNumber: payload.reg || payload.registrationNumber || payload.regNumber,
      year: payload.year ? Number(payload.year) : undefined,
      fuelType: payload.fuel || payload.fuelType,
      type: payload.type,
      color: payload.color,
      isDefault: payload.isDefault,
    }),
  });
  return normalizeVehicle(res?.data || res);
}

export async function deleteVehicleApi(id) {
  return request(`/vehicles/${id}`, { method: 'DELETE' });
}

// --- Services & Centers ---
export async function fetchServices(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await request(`/services/public${qs ? `?${qs}` : ''}`);
  return unwrapArray(res).map(normalizeService).filter(Boolean);
}

export async function fetchCenterServices(centerId) {
  const res = await request(`/services/center/${encodeURIComponent(centerId)}`);
  return unwrapArray(res).map(normalizeService).filter(Boolean);
}

export async function fetchServiceCenters(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await request(`/public/service-centers${qs ? `?${qs}` : ''}`);
  return unwrapArray(res).map(normalizeCenter).filter(Boolean);
}

export async function fetchAvailableSlots(franchiseId, date) {
  if (!franchiseId) return [];
  const qs = new URLSearchParams({
    franchiseId: String(franchiseId),
    date: String(date || ''),
  }).toString();
  const res = await request(`/public/available-slots?${qs}`);
  const raw = res?.data?.slots || unwrapArray(res);
  return Array.isArray(raw)
    ? raw.map((slot) =>
        typeof slot === 'string'
          ? { time: slot, available: true }
          : { time: slot.time || slot.slot || '', available: slot.available !== false }
      )
    : [];
}

// --- Bookings & Payments ---
export async function fetchBookingsApi() {
  const res = await request('/bookings');
  return unwrapArray(res).map(normalizeBooking).filter(Boolean);
}

export async function createPaymentOrderApi(payload) {
  return request('/bookings/create-payment-order', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyAdvancePaymentApi(bookingId, payload) {
  return request(`/bookings/${encodeURIComponent(bookingId)}/verify-advance-payment`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function payRemainingApi(bookingId, payload) {
  return request(`/bookings/${encodeURIComponent(bookingId)}/pay-remaining`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createBookingApi(payload) {
  return request('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelBookingApi(id, reason = 'Cancelled by customer') {
  return request(`/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

export async function rescheduleBookingApi(id, scheduledDate, timeSlot) {
  return request(`/bookings/${encodeURIComponent(id)}/reschedule`, {
    method: 'PATCH',
    body: JSON.stringify({ scheduledDate, timeSlot }),
  });
}

export async function deleteBookingApi(id) {
  return request(`/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// --- Emergency ---
export async function fetchEmergenciesApi() {
  const res = await request('/emergency-bookings');
  return unwrapArray(res);
}

export async function createEmergencyApi(payload) {
  return request('/emergency-bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- Insurance ---
export async function fetchInsuranceLeadsApi() {
  const res = await request('/insurance/leads');
  return unwrapArray(res).map(normalizeInsuranceLead).filter(Boolean);
}

export async function createInsuranceLeadApi(payload) {
  return request('/insurance/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function payInsuranceLeadApi(id, payload) {
  return request(`/insurance/leads/${encodeURIComponent(id)}/pay`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getInsuranceDocumentUrl(leadId) {
  return `${getApiBaseUrl()}/insurance/leads/${encodeURIComponent(leadId)}/document`;
}

// --- Memberships ---
export async function fetchMembershipPlans() {
  const res = await request('/membership-plans');
  return unwrapArray(res);
}

export async function fetchMyMemberships() {
  const res = await request('/memberships/my-memberships');
  return unwrapArray(res);
}

export async function purchaseMembershipApi(payload) {
  return request('/memberships/purchase', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- Notifications ---
export async function fetchNotificationsApi() {
  const res = await request('/notifications');
  return unwrapArray(res).map(normalizeNotification).filter(Boolean);
}

export async function markNotificationReadApi(id) {
  return request(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function markAllNotificationsReadApi() {
  return request('/notifications/read-all', {
    method: 'PATCH',
  });
}

export async function deleteNotificationApi(id) {
  return request(`/notifications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
