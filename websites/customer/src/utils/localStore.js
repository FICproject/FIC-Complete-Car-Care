const NOTIFICATIONS_KEY = 'cccp_notifications';
const READ_NOTIFICATIONS_KEY = 'cccp_read_notifications';
const EMERGENCY_REQUESTS_KEY = 'cccp_emergency_requests';

const SAMPLE_NOTIFICATIONS = [
  {
    id: 'NOTIF-SAMPLE-1',
    title: 'Booking Confirmed',
    description: 'Your Periodic Maintenance for Hyundai Creta (KA-03-MN-4821) is confirmed.',
    date: '2026-12-06',
    time: '09:30 AM',
    category: 'Booking Updates',
    read: false,
    isSample: true,
  },
  {
    id: 'NOTIF-SAMPLE-2',
    title: 'Service in Progress',
    description: 'Technician has started AC & Brake inspection at CCCP Hub Indiranagar.',
    date: '2026-12-06',
    time: '11:15 AM',
    category: 'Service Updates',
    read: false,
    isSample: true,
  },
  {
    id: 'NOTIF-SAMPLE-3',
    title: 'Insurance Renewal Reminder',
    description: 'Your comprehensive policy for KA-03-MN-4821 expires in 18 days.',
    date: '2026-12-05',
    time: '04:00 PM',
    category: 'Insurance Reminders',
    read: true,
    isSample: true,
  },
  {
    id: 'NOTIF-SAMPLE-4',
    title: 'Car Wash Membership Active',
    description: 'Your Premium Car Wash Pass is active with 8 wash credits remaining.',
    date: '2026-12-04',
    time: '02:20 PM',
    category: 'Membership Updates',
    read: true,
    isSample: true,
  },
];

const SAMPLE_EMERGENCY_REQUESTS = [
  {
    id: 'SOS-DEMO-1042',
    serviceType: 'Battery Jump Start',
    regNumber: 'KA-03-MN-4821',
    vehicleName: 'Hyundai Creta',
    vehicleType: 'SUV',
    fuelType: 'Petrol',
    locationSummary: '100 Feet Road, Indiranagar, Bengaluru, Karnataka - 560038',
    description: 'Car battery drained after headlights were left on.',
    contact: '+91 98765 43210',
    date: '2026-11-28',
    time: '06:45 PM',
    status: 'Assistance Completed',
    isSample: true,
  },
];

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
  window.dispatchEvent(new CustomEvent('cccp:notifications-updated'));
}

export function getNotifications() {
  const existing = localStorage.getItem(NOTIFICATIONS_KEY);
  if (existing === null) {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(SAMPLE_NOTIFICATIONS));
    const readIds = SAMPLE_NOTIFICATIONS.filter((n) => n.read).map((n) => n.id);
    localStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(readIds));
    return SAMPLE_NOTIFICATIONS;
  }
  const list = safeParse(existing, []);
  const readIds = safeParse(localStorage.getItem(READ_NOTIFICATIONS_KEY), []);
  return list.map((n) => ({ ...n, read: n.read || readIds.includes(n.id) }));
}

export function saveNotifications(list) {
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
    isSample: false,
  };
  const next = [item, ...getNotifications()];
  saveNotifications(next);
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
  const existing = localStorage.getItem(EMERGENCY_REQUESTS_KEY);
  if (existing === null) {
    localStorage.setItem(EMERGENCY_REQUESTS_KEY, JSON.stringify(SAMPLE_EMERGENCY_REQUESTS));
    return SAMPLE_EMERGENCY_REQUESTS;
  }
  return safeParse(existing, []);
}

export function createEmergencyRequest(payload) {
  const now = new Date();
  const req = {
    ...payload,
    id: `SOS-${Math.floor(100000 + Math.random() * 900000)}`,
    date: now.toISOString().split('T')[0],
    time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    status: 'Request Submitted',
    isSample: false,
  };
  const next = [req, ...getEmergencyRequests()];
  localStorage.setItem(EMERGENCY_REQUESTS_KEY, JSON.stringify(next));
  addNotification({
    title: `Emergency Request ${req.id} Submitted`,
    description: `${req.serviceType} requested for ${req.regNumber} at ${req.locationSummary}.`,
    category: 'Emergency Assistance',
  });
  return req;
}

export function updateEmergencyRequestStatus(id, status) {
  const next = getEmergencyRequests().map((r) => (r.id === id ? { ...r, status } : r));
  localStorage.setItem(EMERGENCY_REQUESTS_KEY, JSON.stringify(next));
  return next;
}

export function cancelEmergencyRequest(id) {
  return updateEmergencyRequestStatus(id, 'Cancelled');
}
