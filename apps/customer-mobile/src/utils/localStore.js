const NOTIFICATIONS_KEY = 'cccp_notifications';
const READ_NOTIFICATIONS_KEY = 'cccp_read_notifications';
const EMERGENCY_REQUESTS_KEY = 'cccp_emergency_requests';

function hasLocalStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

function safeParse(raw, fallback) {
  try {
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function emitNotificationsUpdated() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('cccp:notifications-updated'));
  }
}

export function getNotifications() {
  if (!hasLocalStorage()) return [];
  const list = safeParse(localStorage.getItem(NOTIFICATIONS_KEY), []);
  const readIds = safeParse(localStorage.getItem(READ_NOTIFICATIONS_KEY), []);
  return list.map((n) => ({ ...n, read: n.read || readIds.includes(n.id) }));
}

export function saveNotifications(list) {
  if (!hasLocalStorage()) return;
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list));
  const readIds = list.filter((n) => n.read).map((n) => n.id);
  localStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(readIds));
  emitNotificationsUpdated();
}

export function addNotification({ title, description, category = 'Emergency Assistance' }) {
  const now = new Date();
  const item = {
    id: `NOTIF-${Date.now()}`,
    title,
    description,
    date: now.toISOString().split('T')[0],
    time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    category,
    read: false,
  };
  saveNotifications([item, ...getNotifications()]);
  return item;
}

export function markNotificationRead(id) {
  const next = getNotifications().map((n) => (n.id === id ? { ...n, read: true } : n));
  saveNotifications(next);
  return next;
}

export function markAllNotificationsRead() {
  const next = getNotifications().map((n) => ({ ...n, read: true }));
  saveNotifications(next);
  return next;
}

export function deleteNotification(id) {
  const next = getNotifications().filter((n) => n.id !== id);
  saveNotifications(next);
  return next;
}

export function clearAllNotifications() {
  saveNotifications([]);
  return [];
}

export function getEmergencyRequests() {
  if (!hasLocalStorage()) return [];
  return safeParse(localStorage.getItem(EMERGENCY_REQUESTS_KEY), []);
}

export function createEmergencyRequest(payload) {
  const now = new Date();
  const req = {
    ...payload,
    id: payload?.id || `SOS-${Date.now()}`,
    date: now.toISOString().split('T')[0],
    time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    status: payload?.status || 'Request Submitted',
  };
  if (hasLocalStorage()) {
    const next = [req, ...getEmergencyRequests()];
    localStorage.setItem(EMERGENCY_REQUESTS_KEY, JSON.stringify(next));
  }
  return req;
}

export function updateEmergencyRequestStatus(id, status) {
  const next = getEmergencyRequests().map((r) => (r.id === id ? { ...r, status } : r));
  if (hasLocalStorage()) {
    localStorage.setItem(EMERGENCY_REQUESTS_KEY, JSON.stringify(next));
  }
  return next;
}

export function cancelEmergencyRequest(id) {
  return updateEmergencyRequestStatus(id, 'Cancelled');
}
