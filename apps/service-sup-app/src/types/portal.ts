export type NavTabId =
  | 'dashboard'
  | 'bookings'
  | 'queries'
  | 'franchises'
  | 'services'
  | 'revenue'
  | 'qc'
  | 'scorecard'
  | 'store'
  | 'reports'
  | 'profile';

export interface ApiResult<T> {
  success: boolean;
  message: string;
  data: T;
  offline?: boolean;
  status?: number;
}

export interface SupervisorProfile {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  role: string;
  cluster: string;
}

export interface AppPreferences {
  darkMode: boolean;
  compact: boolean;
  dutyStatus: 'on_duty' | 'on_break';
}

export type BookingStatus =
  | 'pending'
  | 'in_progress'
  | 'qc_pending'
  | 'qc_rework'
  | 'completed'
  | 'overdue';

export type ServiceMode = 'garage' | 'doorstep';

export type DelayReasonCode =
  | 'awaiting_estimate'
  | 'parts_delay'
  | 'bay_congestion'
  | 'doorstep_transit'
  | 'qc_rework'
  | 'tech_unavailable'
  | 'other';

export const DELAY_REASONS: Record<DelayReasonCode, { label: string; shortLabel: string }> = {
  awaiting_estimate: {
    label: 'Awaiting Customer Extra-Estimate Approval',
    shortLabel: 'Awaiting Estimate',
  },
  parts_delay: {
    label: 'Parts / Consumables Delay',
    shortLabel: 'Parts Delay',
  },
  bay_congestion: {
    label: 'Workshop Bay Congestion',
    shortLabel: 'Bay Congestion',
  },
  doorstep_transit: {
    label: 'Doorstep Transit / Traffic Delay',
    shortLabel: 'Doorstep Transit',
  },
  qc_rework: {
    label: 'QC Rework In Progress',
    shortLabel: 'QC Rework',
  },
  tech_unavailable: {
    label: 'Technician Unavailability',
    shortLabel: 'Tech Unavailable',
  },
  other: {
    label: 'Other (Specify)',
    shortLabel: 'Other',
  },
};

export interface DelayLogEntry {
  id: string;
  reasonCode: DelayReasonCode;
  note: string;
  etaExtensionMins: number;
  loggedBy: string;
  loggedAt: string;
}

export interface QcPhotoSet {
  label: string;
  beforeUrl: string;
  afterUrl: string;
  uploadedAt: string;
}

export interface QcChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface Booking {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  vehicleModel: string;
  vehicleReg: string;
  servicePackage: string;
  serviceMode: ServiceMode;
  franchiseId: string;
  franchiseName: string;
  bayOrVan: string;
  technicianId: string;
  technicianName: string;
  status: BookingStatus;
  amount: number;
  extraEstimateAmount: number;
  scheduledAt: string;
  slaTargetAt: string;
  slaVarianceMins: number;
  delayLogs: DelayLogEntry[];
  qcStatus?: 'pending' | 'approved' | 'rework';
  qcRemarks?: string;
  qcTechnicianNote?: string;
  qcPhotos?: QcPhotoSet[];
  qcChecklist?: QcChecklistItem[];
  qcReviewedAt?: string;
  timeline: {
    step: string;
    time: string;
    completed: boolean;
  }[];
  fromApi?: boolean;
}

export interface ExtraEstimateItem {
  id: string;
  partOrService: string;
  reason: string;
  amount: number;
}

export type QueryStatus =
  | 'pending_customer'
  | 'follow_up_sent'
  | 'approved'
  | 'declined'
  | 'revised';

export interface CustomerQuery {
  id: string;
  bookingId: string;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  vehicleReg: string;
  vehicleModel: string;
  franchiseName: string;
  technicianName: string;
  originalAmount: number;
  extraItems: ExtraEstimateItem[];
  status: QueryStatus;
  priority: 'high' | 'medium' | 'normal';
  raisedAt: string;
  lastContactedAt?: string;
  technicianFinding: string;
  followUpNotes: {
    id: string;
    channel: 'Call' | 'WhatsApp' | 'System';
    note: string;
    timestamp: string;
  }[];
}

export interface FranchiseSLA {
  id: string;
  name: string;
  cityZone: string;
  managerName: string;
  managerPhone: string;
  slaCompliancePct: number;
  targetTurnaroundHrs: number;
  avgTurnaroundHrs: number;
  activeBays: number;
  totalBays: number;
  doorstepVansActive: number;
  doorstepVansTotal: number;
  royaltyRatePct: number;
  monthlyCompleted: number;
  monthlyOverdue: number;
  openEscalations: number;
  trendDeltaPct: number;
}

export interface Technician {
  id: string;
  name: string;
  employeeCode: string;
  role: 'technician';
  franchiseId: string;
  franchiseName: string;
  specialization: string;
  phone: string;
  jobsCompletedMonth: number;
  activeJobs: number;
  avgTurnaroundHrs: number;
  firstTimeQcPassPct: number;
  reworkCountMonth: number;
  customerRating: number;
  slaBreachesMonth: number;
  status: 'On Duty' | 'In Bay' | 'Doorstep Route' | 'Off Shift';
}

export type StoreCategory =
  | 'Pressure Washers & Vacuums'
  | 'Polishing & Detailing Machines'
  | 'Diagnostics & Air Tools'
  | 'Hand Toolkits & Lifts'
  | 'Car Care Chemicals & PPF';

export const STORE_CATEGORIES: StoreCategory[] = [
  'Pressure Washers & Vacuums',
  'Polishing & Detailing Machines',
  'Diagnostics & Air Tools',
  'Hand Toolkits & Lifts',
  'Car Care Chemicals & PPF',
];

export interface StoreProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: StoreCategory;
  unitPrice: number;
  gstPct: number;
  stockQty: number;
  reorderLevel: number;
  unit: string;
  imageUrl?: string;
  visualType: 'pressure_washer' | 'polisher' | 'diagnostics' | 'toolkit' | 'chemical' | 'vacuum';
  warrantyMonths: number;
  description: string;
  specs: string[];
  active: boolean;
  fromApi?: boolean;
}

export interface StoreOrderItem {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface StoreOrder {
  id: string;
  orderNumber: string;
  franchiseId: string;
  franchiseName: string;
  placedBy: string;
  placedAt: string;
  items: StoreOrderItem[];
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  utrReference: string;
  paymentStatus: 'pending_verification' | 'verified';
  fulfillmentStatus: 'awaiting_payment' | 'dispatched' | 'delivered';
  dispatchedAt?: string;
  courierRef?: string;
  fromApi?: boolean;
}

export type EscalationTargetType = 'technician' | 'franchise' | 'booking';
export type EscalationSeverity = 'critical' | 'high' | 'medium';

export interface EscalationReport {
  id: string;
  reportCode: string;
  targetType: EscalationTargetType;
  targetName: string;
  franchiseName: string;
  relatedBookingCode?: string;
  severity: EscalationSeverity;
  category: string;
  summary: string;
  submittedBy: string;
  submittedAt: string;
  adminStatus: 'Open' | 'Under Review' | 'Resolved';
  adminRemark?: string;
  fromApi?: boolean;
}

export interface DailyReport {
  id: string;
  reportDate: string;
  shift: 'Morning & Day Shift' | 'Full Day Operations';
  submittedBy: string;
  submittedAt: string;
  completedJobs: number;
  pendingJobs: number;
  overdueJobs: number;
  qcApproved: number;
  qcRework: number;
  completedRevenue: number;
  pendingRevenue: number;
  handoverNotes: string;
  keyBlockers: string;
  checklistVerified: boolean;
  fromApi?: boolean;
}

export type NotificationCategory =
  | 'alert'
  | 'service'
  | 'approval'
  | 'payout'
  | 'notice'
  | 'insurance';

export interface NotificationPreferences {
  pushEnabled: boolean;
  categories: Record<NotificationCategory, boolean>;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  pushEnabled: true,
  categories: {
    alert: true,
    service: true,
    approval: true,
    payout: true,
    notice: true,
    insurance: true,
  },
};

export const SERVICE_NOTIFICATION_CATEGORIES: {
  key: NotificationCategory;
  label: string;
  description: string;
  color: string;
}[] = [
  {
    key: 'alert',
    label: 'Urgent Alerts & SOS',
    description: 'Roadside breakdown requests, SLA breaches, and critical escalations',
    color: '#DC2626',
  },
  {
    key: 'service',
    label: 'Service & QC Queue',
    description: 'Completed jobs waiting photo QC, rework flags, and booking updates',
    color: '#2563EB',
  },
  {
    key: 'approval',
    label: 'Approvals & Reviews',
    description: 'Extra-estimate customer approvals and garage onboarding reviews',
    color: '#7C3AED',
  },
  {
    key: 'payout',
    label: 'Payments & Store Orders',
    description: 'B2B procurement UTR verifications, royalty payouts, and dispatches',
    color: '#059669',
  },
  {
    key: 'notice',
    label: 'Admin Notices',
    description: 'Direct broadcasts from Main Admin and daily report feedback',
    color: '#D97706',
  },
  {
    key: 'insurance',
    label: 'Insurance Cross-Alerts',
    description: 'Shared insurance lead handoffs and joint supervisor updates',
    color: '#0891B2',
  },
];

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  severity: 'critical' | 'warning' | 'info';
  category: NotificationCategory;
  priority?: 'normal' | 'high' | 'urgent';
  senderName?: string;
  isSystemLive?: boolean;
  actionPath?: string;
  fromBackend?: boolean;
  targetTab: NavTabId;
  targetEntityId?: string;
  read: boolean;
}

export interface RevenueDayPoint {
  day: string;
  completedRevenue: number;
  pendingRevenue: number;
  jobsCompleted: number;
}

export type ServiceCategory =
  | 'Periodic & Mechanical'
  | 'Wash & Express Care'
  | 'AC, Electrical & Diagnostics'
  | 'Wheels & Tyres'
  | 'Detailing & Body Protection';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Periodic & Mechanical',
  'Wash & Express Care',
  'AC, Electrical & Diagnostics',
  'Wheels & Tyres',
  'Detailing & Body Protection',
];

export type ServiceDeliveryMode = 'garage' | 'doorstep' | 'both';

export interface GarageService {
  id: string;
  code: string;
  name: string;
  category: ServiceCategory;
  description: string;
  isBasicGarageService: boolean;
  deliveryMode: ServiceDeliveryMode;
  standardPrice: number;
  estimatedDurationMins: number;
  warrantyDays: number;
  franchiseIds: string[];
}

export interface EscalationDraft {
  targetType: EscalationTargetType;
  targetName: string;
  franchiseName: string;
  relatedBookingCode?: string;
}
