import { Platform } from 'react-native';

const TOKEN_STORAGE_KEY = 'cccp_tech_token';
const USER_STORAGE_KEY = 'cccp_tech_user';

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
      const headers = {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      };
      const res = await fetch(`${getApiBaseUrl()}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
      const json = await res.json().catch(() => ({}));
      const msg = String(json?.message || '');
      const accountRestricted =
        res.status === 403 && /suspend|deactivat|dismiss|inactive|restricted/i.test(msg);

      if ((res.status === 401 || accountRestricted) && !options.skipAuthReset && onUnauthorizedHandler) {
        onUnauthorizedHandler(msg || 'Your session has expired. Please sign in again.');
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

function formatDateLabel(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTimeLabel(dateVal, slot) {
  const datePart = dateVal ? formatDateLabel(dateVal) : '';
  if (datePart && slot) return `${datePart}, ${slot}`;
  if (datePart) return datePart;
  if (slot) return String(slot);
  return '';
}

function getDateBucket(dateVal) {
  if (!dateVal) return 'All';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 'All';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return 'Today';
  const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays >= 0 && diffDays <= 7) return 'This Week';
  if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) return 'This Month';
  return 'All';
}

export function normalizeUser(u) {
  if (!u) return null;
  const id = String(u._id || u.id || '');
  const franchiseObj = u.franchiseId && typeof u.franchiseId === 'object' ? u.franchiseId : null;
  return {
    ...u,
    id,
    _id: id,
    name: u.name || '',
    email: u.email || '',
    mobile: u.phone || u.mobile || '',
    phone: u.phone || u.mobile || '',
    employeeCode: u.employeeCode || u.techCode || id,
    franchiseId: franchiseObj ? String(franchiseObj._id || franchiseObj.id || '') : String(u.franchiseId || ''),
    franchiseName: franchiseObj?.garageName || franchiseObj?.name || u.franchiseName || '',
    designation: u.designation || (u.role === 'technician' ? 'Technician' : u.role || ''),
    specialization: u.specialization || (Array.isArray(u.skills) ? u.skills.join(', ') : ''),
    skills: Array.isArray(u.skills) ? u.skills : [],
    isOnDuty: u.isOnDuty !== false && u.available !== false,
    rating: u.rating !== undefined && u.rating !== null ? String(u.rating) : '',
  };
}

export function normalizeJob(raw, sourceType = 'booking') {
  if (!raw) return null;
  const isEmergency = sourceType === 'emergency' || Boolean(raw.isEmergency || raw.emergencyType);
  const rawId = String(raw._id || raw.id || '');
  const displayId = String(raw.bookingCode || raw.requestCode || raw.code || rawId);
  const backendStatus = String(raw.status || (isEmergency ? 'dispatched' : 'assigned')).toLowerCase();

  let status = 'New';
  let stageIndex = 0;
  if (['cancelled', 'rejected'].includes(backendStatus)) {
    status = 'Cancelled';
    stageIndex = 0;
  } else if (['completed', 'delivered', 'qc_approved', 'resolved'].includes(backendStatus)) {
    status = 'Completed';
    stageIndex = backendStatus === 'delivered' ? 8 : 7;
  } else if (['in_progress', 'in progress', 'service_started', 'qc_pending', 'on_the_way', 'en_route', 'arrived'].includes(backendStatus)) {
    status = 'In Progress';
    stageIndex = backendStatus === 'qc_pending' ? 6 : 5;
  } else if (['accepted'].includes(backendStatus)) {
    status = 'Accepted';
    stageIndex = 1;
  } else if (['assigned', 'dispatched', 'booked', 'confirmed', 'pending'].includes(backendStatus)) {
    status = 'New';
    stageIndex = 0;
  }

  const customerObj = raw.customerId && typeof raw.customerId === 'object' ? raw.customerId : null;
  const vehicleObj = raw.vehicleId && typeof raw.vehicleId === 'object' ? raw.vehicleId : raw.vehicle || null;
  const franchiseObj = raw.franchiseId && typeof raw.franchiseId === 'object' ? raw.franchiseId : null;

  const customerName = customerObj?.name || raw.customerName || raw.customer || 'Customer';
  const customerPhone = customerObj?.phone || raw.customerPhone || raw.phone || raw.mobile || '';

  const vehicleMake = vehicleObj?.make || vehicleObj?.brand || raw.vehicleMake || '';
  const vehicleModel = vehicleObj?.model || raw.vehicleModel || '';
  const vehicleReg = vehicleObj?.registrationNumber || vehicleObj?.regNumber || raw.vehicleRegNo || raw.regNumber || '';
  const vehicleLabel =
    [vehicleMake, vehicleModel].filter(Boolean).join(' ') + (vehicleReg ? ` (${vehicleReg})` : '') ||
    (typeof raw.vehicle === 'string' ? raw.vehicle : 'Vehicle');

  const totalAmount = Number(raw.totalAmount ?? raw.price ?? raw.estimatedAmount ?? 0);
  const payoutNum =
    raw.techPayoutAmount !== undefined && Number(raw.techPayoutAmount) > 0
      ? Number(raw.techPayoutAmount)
      : totalAmount > 0
      ? Math.round(totalAmount * 0.25)
      : 0;

  const lat = Number(raw.latitude ?? raw.location?.latitude ?? raw.location?.lat ?? franchiseObj?.latitude);
  const lng = Number(raw.longitude ?? raw.location?.longitude ?? raw.location?.lng ?? franchiseObj?.longitude);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

  const address =
    (typeof raw.address === 'string' ? raw.address : '') ||
    (typeof raw.location?.address === 'string' ? raw.location.address : '') ||
    franchiseObj?.address ||
    [raw.city, raw.pincode].filter(Boolean).join(', ') ||
    '';

  const serviceName = isEmergency
    ? raw.emergencyType || raw.serviceType || raw.serviceName || 'Emergency Assistance'
    : raw.serviceName ||
      raw.service ||
      (Array.isArray(raw.services) && raw.services.length > 0
        ? raw.services.map((s) => (typeof s === 'string' ? s : s?.name || s?.title)).filter(Boolean).join(', ')
        : '') ||
      'Car Service';

  return {
    ...raw,
    id: displayId,
    _id: rawId,
    isEmergency,
    sourceType: isEmergency ? 'emergency' : 'booking',
    service: serviceName,
    serviceType: isEmergency ? 'Emergency / Roadside' : raw.serviceType || raw.bookingType || 'Workshop Service',
    priority: isEmergency ? 'High (Emergency)' : raw.priority || 'Normal',
    customer: customerName,
    phone: customerPhone,
    vehicle: vehicleLabel,
    vehicleType: vehicleObj?.type || raw.vehicleType || 'Car',
    fuelType: vehicleObj?.fuelType || raw.fuelType || '',
    location: address || franchiseObj?.garageName || franchiseObj?.city || 'Location pending',
    fullAddress: address,
    landmark: raw.landmark || '',
    city: raw.city || franchiseObj?.city || '',
    district: raw.district || '',
    state: raw.state || franchiseObj?.state || '',
    pincode: raw.pincode || franchiseObj?.pincode || '',
    franchiseId: franchiseObj ? String(franchiseObj._id || franchiseObj.id || '') : String(raw.franchiseId || ''),
    franchiseName: franchiseObj?.garageName || franchiseObj?.name || raw.centerName || '',
    lat: hasCoords ? lat : null,
    lng: hasCoords ? lng : null,
    payout: payoutNum.toLocaleString('en-IN'),
    payoutAmount: payoutNum,
    totalAmount,
    status,
    backendStatus,
    stageIndex,
    bookingDateTime: formatDateTimeLabel(raw.scheduledDate || raw.createdAt, raw.timeSlot),
    issueDescription: raw.notes || raw.description || raw.issueDescription || '',
    requirements: raw.requirements || '',
    instructions: raw.instructions || raw.customerNotes || '',
    completionPhotos: Array.isArray(raw.completionPhotos) ? raw.completionPhotos : [],
    completionLocation: raw.completionLocation || null,
  };
}

export function normalizeEarning(item, source = 'job') {
  if (!item) return null;
  if (source === 'referral') {
    const id = String(item._id || item.id || '');
    const amount = Number(item.rewardAmount || item.amount || 0);
    const paid = String(item.payoutStatus || '').toLowerCase() === 'paid';
    const dt = item.createdAt || item.date;
    return {
      id,
      jobId: item.leadId?.leadCode || item.leadCode || id,
      serviceType: 'Insurance Referral Reward',
      serviceCategory: 'Referral',
      serviceDescription: item.leadId?.customerName ? `Referral for ${item.leadId.customerName}` : 'Policy issued referral reward',
      workCompleted: 'Policy Issued',
      bookingDate: formatDateLabel(dt),
      completionDate: formatDateLabel(item.paidAt || dt),
      dateBucket: getDateBucket(dt),
      jobStatus: 'Completed',
      customerName: item.leadId?.customerName || '—',
      customerMobile: '',
      vehicleBrand: '',
      vehicleModel: '',
      vehicleReg: item.leadId?.vehicleRegNo || '—',
      vehicleType: '—',
      customerTotalAmount: amount,
      grossEarning: amount,
      commissionDeduction: 0,
      otherDeductions: 0,
      netEarning: amount,
      paymentStatus: paid ? 'Paid' : 'Pending',
      paymentDate: paid ? formatDateLabel(item.paidAt || dt) : '',
      transactionId: item.payoutTxnId || item.txnId || '',
      paymentReference: item.payoutReference || '',
      payoutMethod: item.payoutMethod || '',
      expectedPayoutDate: paid ? '' : 'Pending processing',
    };
  }

  const id = String(item._id || item.bookingId || item.jobId || '');
  const amount = Number(item.amount ?? item.netEarning ?? 0);
  const serviceAmount = Number(item.serviceAmount ?? item.customerTotalAmount ?? amount);
  const statusStr = String(item.payoutStatus || item.status || 'pending').toLowerCase();
  const paid = statusStr === 'paid';
  const dt = item.date || item.completedAt || item.deliveredAt || item.scheduledDate;

  return {
    id,
    jobId: String(item.jobId || item.bookingCode || item.bookingId || id),
    serviceType: item.service || 'Car Service',
    serviceCategory: item.source || 'Workshop Payout',
    serviceDescription: item.service || 'Completed service job',
    workCompleted: `${item.service || 'Service'} completed`,
    bookingDate: formatDateLabel(item.scheduledDate || dt),
    completionDate: formatDateLabel(dt),
    dateBucket: getDateBucket(dt),
    jobStatus: 'Completed',
    customerName: item.customerName || 'Customer',
    customerMobile: item.customerPhone || '',
    vehicleBrand: item.vehicleMake || '—',
    vehicleModel: item.vehicleModel || '—',
    vehicleReg: item.vehicleRegNo || '—',
    vehicleType: item.vehicleType || 'Car',
    customerTotalAmount: serviceAmount,
    grossEarning: amount,
    commissionDeduction: 0,
    otherDeductions: 0,
    netEarning: amount,
    paymentStatus: paid ? 'Paid' : 'Pending',
    paymentDate: paid ? formatDateLabel(item.paidAt || dt) : '',
    transactionId: item.txnId || '',
    paymentReference: item.paymentReference || '',
    payoutMethod: item.payoutMethod || '',
    expectedPayoutDate: paid ? '' : 'Pending processing',
  };
}

export function normalizeNotification(n) {
  if (!n) return null;
  const id = String(n._id || n.id || '');
  const text = String(n.type || n.category || n.title || '').toLowerCase();
  let target = 'Jobs';
  if (text.includes('payout') || text.includes('earn') || text.includes('payment') || text.includes('reward')) {
    target = 'Earnings';
  } else if (text.includes('profile')) {
    target = 'Profile';
  }
  return {
    ...n,
    id,
    _id: id,
    title: n.title || 'Notification',
    desc: n.message || n.description || n.desc || '',
    time: n.createdAt
      ? new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
      : n.time || 'Just now',
    read: Boolean(n.isRead ?? n.read),
    target,
  };
}

// --- Auth ---
export async function loginApi(identifier, password) {
  const cleanId = String(identifier || '').trim();
  return request('/auth/login', {
    method: 'POST',
    skipAuthReset: true,
    body: JSON.stringify({
      identifier: cleanId,
      email: cleanId,
      mobile: cleanId,
      phone: cleanId,
      password,
    }),
  });
}

export async function getProfileApi() {
  return request('/auth/me/profile');
}

export async function updateProfileApi(payload) {
  return request('/auth/me/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function changePasswordApi(currentPassword, newPassword) {
  return request('/auth/me/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function toggleAvailabilityApi(isOnDuty) {
  return request('/technician/availability', {
    method: 'PATCH',
    body: JSON.stringify({ isOnDuty }),
  });
}

// --- Jobs (Workshop + Emergency) ---
export async function fetchBookingsApi() {
  const res = await request('/bookings');
  return unwrapArray(res).map((b) => normalizeJob(b, 'booking')).filter(Boolean);
}

export async function fetchEmergencyBookingsApi() {
  const res = await request('/emergency-bookings');
  return unwrapArray(res).map((e) => normalizeJob(e, 'emergency')).filter(Boolean);
}

export async function acceptBookingApi(id) {
  return request(`/bookings/${encodeURIComponent(id)}/accept`, { method: 'PATCH' });
}

export async function startBookingApi(id, payload = {}) {
  return request(`/bookings/${encodeURIComponent(id)}/start`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function completeBookingApi(id, payload) {
  return request(`/bookings/${encodeURIComponent(id)}/complete`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function acceptEmergencyApi(id) {
  return request(`/emergency-bookings/${encodeURIComponent(id)}/accept`, { method: 'PATCH' });
}

export async function completeEmergencyApi(id, payload) {
  return request(`/emergency-bookings/${encodeURIComponent(id)}/complete`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// --- Earnings ---
export async function fetchEarningsApi() {
  const res = await request('/technician/earnings');
  const data = res?.data || {};
  const jobEarnings = Array.isArray(data.jobEarnings)
    ? data.jobEarnings.map((e) => normalizeEarning(e, 'job')).filter(Boolean)
    : [];
  const referralEarnings = Array.isArray(data.referralEarnings)
    ? data.referralEarnings.map((r) => normalizeEarning(r, 'referral')).filter(Boolean)
    : [];
  return {
    summary: data.summary || {
      totalEarned: 0,
      paidAmount: 0,
      pendingAmount: 0,
      completedJobsCount: 0,
      referralTotal: 0,
    },
    items: [...jobEarnings, ...referralEarnings],
    jobEarnings,
    referralEarnings,
  };
}

// --- Notifications ---
export async function fetchNotificationsApi() {
  const res = await request('/notifications');
  return unwrapArray(res).map(normalizeNotification).filter(Boolean);
}

export async function markNotificationReadApi(id) {
  return request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsReadApi() {
  return request('/notifications/read-all', { method: 'PATCH' });
}
