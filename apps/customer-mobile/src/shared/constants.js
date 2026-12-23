// AUTO-GENERATED from packages/shared-core — do not edit directly.
// Run `npm run sync:shared` from the repository root after changing shared-core.

/**
 * Shared domain constants for FIC CCCP websites and mobile apps.
 * Single source of truth for roles, dropdown catalogs, statuses, slots, and pricing rules.
 */

export const ROLES = [
  'admin',
  'franchise_owner',
  'service_sup',
  'insurance_sup',
  'technician',
  'customer',
];

export const CAR_BRANDS = [
  'Maruti Suzuki',
  'Hyundai',
  'Tata',
  'Mahindra',
  'Kia',
  'Toyota',
  'Honda',
  'Volkswagen',
  'Skoda',
  'MG',
  'Renault',
  'Nissan',
  'Jeep',
  'Citroen',
  'BMW',
  'Mercedes-Benz',
  'Audi',
  'Volvo',
  'Land Rover',
  'Jaguar',
  'Porsche',
  'BYD',
  'Force Motors',
  'Isuzu',
  'Other',
];

export const CUSTOMER_FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
export const CUSTOMER_POLICY_TYPES = ['Renewal', 'New Car', 'Expired'];
export const CUSTOMER_PLAN_TYPES = ['Zero-Dep', 'Comprehensive', 'Standalone OD', 'Third-Party'];
export const CUSTOMER_NCB_SLABS = [0, 20, 25, 35, 45, 50];

/**
 * Shared insurance lead status metadata.
 * Web UIs read `tone` (Tailwind classes); mobile UIs read `color`/`bg`/`border`.
 */
export const LEAD_STATUS_META = {
  new: {
    label: 'Submitted to Supervisor',
    step: 1,
    tone: 'bg-slate-100 text-slate-700 border-slate-200',
    color: '#475569',
    bg: '#F1F5F9',
    border: '#CBD5E1',
  },
  contacted: {
    label: 'Supervisor Reviewing',
    step: 2,
    tone: 'bg-blue-50 text-blue-700 border-blue-200',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
  },
  filling_in_app: {
    label: 'Supervisor Reviewing',
    step: 2,
    tone: 'bg-blue-50 text-blue-700 border-blue-200',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
  },
  details_collected: {
    label: 'Details Verified',
    step: 2,
    tone: 'bg-blue-50 text-blue-700 border-blue-200',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
  },
  otp_pending: {
    label: 'Supervisor Call in Progress',
    step: 2,
    tone: 'bg-amber-50 text-amber-800 border-amber-200',
    color: '#92400E',
    bg: '#FFFBEB',
    border: '#FDE68A',
  },
  call_for_otp: {
    label: 'Supervisor Call in Progress',
    step: 2,
    tone: 'bg-amber-50 text-amber-800 border-amber-200',
    color: '#92400E',
    bg: '#FFFBEB',
    border: '#FDE68A',
  },
  quoted: {
    label: 'Quote Updated — Ready to Pay',
    step: 3,
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    color: '#4338CA',
    bg: '#EEF2FF',
    border: '#C7D2FE',
  },
  quote_sent: {
    label: 'Quote Updated — Ready to Pay',
    step: 3,
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    color: '#4338CA',
    bg: '#EEF2FF',
    border: '#C7D2FE',
  },
  payment_completed: {
    label: 'Payment Done — Policy Uploading',
    step: 4,
    tone: 'bg-teal-50 text-teal-800 border-teal-200',
    color: '#0F766E',
    bg: '#F0FDFA',
    border: '#99F6E4',
  },
  policy_issued: {
    label: 'Policy Uploaded — Ready to Download',
    step: 5,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    color: '#047857',
    bg: '#ECFDF5',
    border: '#A7F3D0',
  },
  rejected: {
    label: 'Closed / Declined',
    step: 0,
    tone: 'bg-red-50 text-red-700 border-red-200',
    color: '#B91C1C',
    bg: '#FEF2F2',
    border: '#FECACA',
  },
};

export const BOOKING_STATUS_LABELS = {
  awaiting_payment: 'Pending Payment',
  pending: 'Pending',
  booked: 'Confirmed',
  confirmed: 'Confirmed',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  qc_pending: 'QC Inspection',
  rework_required: 'In Progress',
  completed: 'Completed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const BOOKING_STAGE_INDEX = {
  awaiting_payment: 0,
  pending: 0,
  booked: 1,
  confirmed: 1,
  assigned: 2,
  in_progress: 4,
  qc_pending: 5,
  rework_required: 4,
  completed: 6,
  delivered: 8,
  cancelled: 0,
};

export const DEFAULT_TIME_SLOTS = [
  { time: 'Any Time', available: true },
  { time: '09:00 AM - 11:00 AM', available: true },
  { time: '11:00 AM - 01:00 PM', available: true },
  { time: '02:00 PM - 04:00 PM', available: true },
  { time: '04:00 PM - 06:00 PM', available: true },
];

export const BOOKING_TAX_RATE = 0.18;
export const BOOKING_ADVANCE_RATE = 0.25;
export const MIN_ADVANCE_AMOUNT = 100;

export const PAYMENT_METHODS = ['UPI', 'Card', 'Net Banking', 'Wallet'];

export const PASSWORD_RULES = {
  minLength: 8,
  requireLetterAndNumber: true,
};
