// AUTO-GENERATED from packages/shared-core — do not edit directly.
// Run `npm run sync:shared` from the repository root after changing shared-core.

/**
 * Shared notification taxonomy, channels, default preferences, and deep-link resolver.
 * Single source of truth for FIC CCCP websites and all 5 React Native mobile apps.
 */

export const NOTIFICATION_CATEGORY_KEYS = [
  'alert',
  'approval',
  'service',
  'insurance',
  'payout',
  'notice',
];

export const NOTIFICATION_CATEGORIES = {
  alert: {
    key: 'alert',
    label: 'Urgent Alerts',
    icon: 'AlertTriangle',
    defaultPriority: 'urgent',
    channelId: 'fic_urgent_alerts',
  },
  approval: {
    key: 'approval',
    label: 'Approvals',
    icon: 'ShieldCheck',
    defaultPriority: 'high',
    channelId: 'fic_urgent_alerts',
  },
  service: {
    key: 'service',
    label: 'Service & Jobs',
    icon: 'Wrench',
    defaultPriority: 'normal',
    channelId: 'fic_operations',
  },
  insurance: {
    key: 'insurance',
    label: 'Insurance',
    icon: 'FileCheck2',
    defaultPriority: 'normal',
    channelId: 'fic_operations',
  },
  payout: {
    key: 'payout',
    label: 'Payments & Payouts',
    icon: 'Wallet',
    defaultPriority: 'normal',
    channelId: 'fic_operations',
  },
  notice: {
    key: 'notice',
    label: 'Notices',
    icon: 'Bell',
    defaultPriority: 'low',
    channelId: 'fic_general',
  },
};

export const NOTIFICATION_PRIORITY_CHANNELS = {
  urgent: 'fic_urgent_alerts',
  high: 'fic_urgent_alerts',
  normal: 'fic_operations',
  low: 'fic_general',
};

export const DEFAULT_NOTIFICATION_PREFERENCES = {
  pushEnabled: true,
  categories: {
    alert: true,
    approval: true,
    service: true,
    insurance: true,
    payout: true,
    notice: true,
  },
};

export function resolveNotificationChannelId({ category = 'notice', priority = 'normal', channelId = '' } = {}) {
  if (channelId) return String(channelId);
  const p = String(priority || '').toLowerCase();
  const c = String(category || '').toLowerCase();
  if (p === 'urgent' || p === 'high' || c === 'alert' || c === 'emergency') {
    return 'fic_urgent_alerts';
  }
  if (p === 'low' || c === 'notice') {
    return 'fic_general';
  }
  return 'fic_operations';
}

export const ROLE_DEFAULT_MOBILE_SCREEN = {
  customer: {
    booking: 'Bookings',
    emergency: 'EmergencyAssistance',
    insurance: 'Insurance',
    membership: 'OffersRewards',
    payout: 'PaymentHistory',
    service: 'Services',
    user: 'Profile',
    default: 'Notifications',
  },
  technician: {
    booking: 'Jobs',
    emergency: 'EmergencyBookings',
    estimate: 'JobDetails',
    membership: 'Jobs',
    payout: 'Earnings',
    insurance: 'Earnings',
    user: 'Profile',
    default: 'Notifications',
  },
  franchise_owner: {
    booking: 'Bookings',
    emergency: 'EmergencyBookings',
    service: 'ServiceManagement',
    order: 'Inventory',
    inventory: 'CenterInventory',
    membership: 'Bookings',
    payout: 'Revenue',
    franchise: 'Home',
    default: 'Notifications',
  },
  service_sup: {
    emergency: 'emergencies',
    booking: 'bookings',
    service: 'services',
    order: 'orders',
    membership: 'memberships',
    franchise: 'franchises',
    report: 'reports',
    default: 'notifications',
  },
  insurance_sup: {
    insurance: 'leads',
    payout: 'leads',
    report: 'reports',
    default: 'notifications',
  },
  admin: {
    default: '/admin/dashboard',
  },
};

export const ROLE_DEFAULT_WEB_PATH = {
  customer: {
    booking: '/bookings',
    emergency: '/emergency',
    insurance: '/insurance',
    membership: '/offers',
    payout: '/invoices',
    service: '/services',
    user: '/profile',
    default: '/notifications',
  },
  technician: {
    booking: '/jobs',
    emergency: '/emergency',
    estimate: '/jobs',
    membership: '/jobs',
    payout: '/earnings',
    insurance: '/earnings',
    user: '/profile',
    default: '/notifications',
  },
  franchise_owner: {
    booking: '/bookings',
    emergency: '/emergency',
    service: '/services',
    order: '/parts-store',
    inventory: '/inventory',
    membership: '/bookings',
    payout: '/payments',
    franchise: '/dashboard',
    default: '/notifications',
  },
  service_sup: {
    emergency: '/service-sup/emergencies',
    booking: '/service-sup/bookings',
    service: '/service-sup/services',
    order: '/service-sup/store',
    membership: '/service-sup/memberships',
    franchise: '/service-sup/franchises',
    report: '/service-sup/reports',
    default: '/service-sup/dashboard',
  },
  insurance_sup: {
    insurance: '/insurance-sup/leads',
    payout: '/insurance-sup/leads',
    report: '/insurance-sup/reports',
    default: '/insurance-sup/dashboard',
  },
  admin: {
    franchise: '/admin/onboarding',
    order: '/admin/store',
    emergency: '/admin/emergencies',
    insurance: '/admin/insurance',
    report: '/admin/reports',
    payout: '/admin/ledger',
    default: '/admin/dashboard',
  },
};

/**
 * Resolve deep-link navigation target for both Web (`actionPath`) and Mobile (`screen`).
 */
export function resolveNotificationTarget(notification = {}, role = 'customer') {
  const entityType = String(notification.entityType || '').toLowerCase();
  const webMap = ROLE_DEFAULT_WEB_PATH[role] || ROLE_DEFAULT_WEB_PATH.customer;
  const mobileMap = ROLE_DEFAULT_MOBILE_SCREEN[role] || ROLE_DEFAULT_MOBILE_SCREEN.customer;

  const actionPath =
    (typeof notification.actionPath === 'string' && notification.actionPath.trim()) ||
    webMap[entityType] ||
    webMap.default;

  const screen =
    (typeof notification.mobileScreen === 'string' && notification.mobileScreen.trim()) ||
    (typeof notification.screen === 'string' && notification.screen.trim()) ||
    mobileMap[entityType] ||
    mobileMap.default;

  return {
    actionPath,
    screen,
    entityType,
    entityId: notification.entityId ? String(notification.entityId) : '',
  };
}
