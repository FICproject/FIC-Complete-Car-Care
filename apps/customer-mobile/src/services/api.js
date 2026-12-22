// Use 10.0.2.2 for Android Emulator; replace with your PC's LAN IP (e.g. http://192.168.1.x:5000/api/v1) for physical device
export const API_BASE_URL = 'http://10.0.2.2:5000/api/v1';

let authToken = null;

export function setAuthToken(token) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    };
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || `Request failed (${res.status})`);
    }
    return json;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function loginApi(emailOrPhone, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: emailOrPhone, password }),
  });
}

export async function registerApi(payload) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...payload, role: 'customer' }),
  });
}

export async function fetchProfileApi() {
  return request('/auth/me');
}

export async function updateProfileApi(payload) {
  return request('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchVehiclesApi() {
  return request('/vehicles');
}

export async function addVehicleApi(payload) {
  return request('/vehicles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateVehicleApi(id, payload) {
  return request(`/vehicles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteVehicleApi(id) {
  return request(`/vehicles/${id}`, { method: 'DELETE' });
}

export async function fetchServices(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const data = await request(`/public/services${qs ? `?${qs}` : ''}`);
  return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
}

export async function fetchServiceCenters(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const data = await request(`/public/centers${qs ? `?${qs}` : ''}`);
  return Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
}

export async function fetchBookingsApi() {
  return request('/bookings');
}

export async function createBookingApi(payload) {
  return request('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBookingApi(id, payload) {
  return request(`/bookings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteBookingApi(id) {
  return request(`/bookings/${id}`, { method: 'DELETE' });
}

export async function fetchEmergenciesApi() {
  return request('/emergency');
}

export async function createEmergencyApi(payload) {
  return request('/emergency', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchInsuranceLeadsApi() {
  return request('/insurance/leads');
}

export async function createInsuranceLeadApi(payload) {
  return request('/insurance/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMembershipPlans() {
  return request('/memberships/plans');
}

export async function fetchMyMemberships() {
  return request('/memberships/my');
}

export async function purchaseMembershipApi(payload) {
  return request('/memberships/purchase', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchNotificationsApi() {
  return request('/notifications');
}
