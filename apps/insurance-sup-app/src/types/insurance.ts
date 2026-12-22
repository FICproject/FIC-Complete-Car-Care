export type ScreenKey =
  | 'overview'
  | 'leads'
  | 'policies'
  | 'renewals'
  | 'claims'
  | 'referrals'
  | 'service-leads'
  | 'advisor'
  | 'reports'
  | 'profile';

export type LeadStage =
  | 'new_details'
  | 'filling_in_app'
  | 'call_for_otp'
  | 'quote_shared'
  | 'payment_completed'
  | 'policy_issued';

export type PolicyType = 'New Car' | 'Renewal' | 'Expired';
export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'Electric' | 'Hybrid';
export type PlanType = 'Zero-Dep' | 'Comprehensive' | 'Standalone OD' | 'Third-Party';
export type InspectionStatus =
  | 'Not Required'
  | 'Photos Requested'
  | 'Awaiting Insurer Photo Approval'
  | 'Inspection Approved';
export type SharedVia = 'Pending' | 'WhatsApp' | 'Email' | 'WhatsApp & Email';
export type ClaimStage = 'Intimated' | 'Docs Pending' | 'Survey Scheduled' | 'Approved' | 'Settled';
export type ClaimType = 'Cashless' | 'Reimbursement';
export type DeskHealth = 'On Track' | 'Needs Attention' | 'Urgent';
export type ServiceLeadStatus = 'open' | 'contacted' | 'converted';
export type ReferralPayoutStatus = 'locked' | 'credited' | 'disbursed';

export interface AppPreferences {
  darkMode: boolean;
  compact: boolean;
}

export interface PolicyDocument {
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
  base64Data?: string;
  uploadedAt?: string;
  url?: string;
}

export interface InsuranceLead {
  id: string;
  leadCode?: string;
  customerName: string;
  phone: string;
  email?: string;
  regNumber: string;
  carMake: string;
  carModel: string;
  carVariant?: string;
  fuelType: FuelType;
  regYear: string;
  rtoCode: string;
  policyType: PolicyType;
  previousExpiryDate: string;
  claimMadeLastYear: boolean;
  ncbPercent: number;
  source: 'Website Quote Form' | 'Technician Referral' | 'Service-to-Insurance' | string;
  stage: LeadStage;
  insurer?: string;
  planType?: PlanType;
  idvAmount?: number;
  addOns?: string[];
  quotedPremium?: number;
  inspectionStatus?: InspectionStatus;
  otpCallCount?: number;
  otpCallNote?: string;
  policyNumber?: string;
  ficEarnings?: number;
  nextExpiryDate?: string;
  sharedVia?: SharedVia;
  policyDocument?: PolicyDocument | null;
  hasPolicyDocument?: boolean;
  hasUploadedDocument?: boolean;
  lockedRewardAmount?: number;
  referrerName?: string;
  referrerGarage?: string;
  referrerPhone?: string;
  recordCategory?: 'policy_enquiry' | 'claim_assistance';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface InsuranceClaim {
  id: string;
  leadId?: string;
  policyNumber: string;
  customerName: string;
  phone: string;
  regNumber: string;
  vehicleSummary?: string;
  insurer: string;
  claimType: ClaimType;
  stage: ClaimStage;
  incidentDate: string;
  workshop: string;
  estimatedAmount: number;
  description: string;
  surveyorNote?: string;
  docPolicyCopy: boolean;
  docRc: boolean;
  docDrivingLicence: boolean;
  docDamagePhotos: boolean;
  docRepairEstimate: boolean;
  createdAt: string;
}

export interface StaffReferral {
  id: string;
  technicianName: string;
  technicianPhone: string;
  garageName: string;
  customerName: string;
  regNumber: string;
  leadStage: LeadStage;
  rewardAmount: number;
  payoutStatus: ReferralPayoutStatus;
  creditedDate?: string;
}

export interface GarageCrossLead {
  id: string;
  bookingRef: string;
  customerName: string;
  phone: string;
  regNumber: string;
  carMake: string;
  carModel: string;
  fuelType: FuelType;
  regYear: string;
  garageName: string;
  serviceAdvisor: string;
  serviceDate: string;
  policyExpiryDate: string;
  daysUntilExpiry: number;
  status: ServiceLeadStatus;
}

export interface DailyReport {
  id: string;
  reportCode?: string;
  reportDate: string;
  leadsHandled: number;
  otpCallsCompleted: number;
  quotesShared: number;
  policiesIssued: number;
  claimsAssisted: number;
  cashlessClaims: number;
  reimbursementClaims: number;
  serviceCrossLeadsContacted: number;
  lapsedInspectionsPending: number;
  renewalsExpiring7Days: number;
  totalPremium: number;
  totalFicEarnings: number;
  referralRewardsCredited: number;
  netFicEarnings: number;
  deskHealth: DeskHealth;
  bottleneckTags: string[];
  highlights: string;
  adminActionRequired: string;
  urgentReview: boolean;
  nextDayPlan: string;
  remarks: string;
  submittedAt: string;
}

export type NotificationCategory =
  | 'insurance'
  | 'alert'
  | 'payout'
  | 'approval'
  | 'notice'
  | 'service';

export interface NotificationPreferences {
  pushEnabled: boolean;
  categories: Record<NotificationCategory, boolean>;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  pushEnabled: true,
  categories: {
    insurance: true,
    alert: true,
    payout: true,
    approval: true,
    notice: true,
    service: true,
  },
};

export const INSURANCE_NOTIFICATION_CATEGORIES: {
  key: NotificationCategory;
  label: string;
  description: string;
  color: string;
}[] = [
  {
    key: 'insurance',
    label: 'Leads & Renewals',
    description: 'New quote requests, OTP call follow-ups, expiring policies, and claims',
    color: '#4F46E5',
  },
  {
    key: 'alert',
    label: 'Urgent Desk Alerts',
    description: 'Escalations, SLA reminders, and priority supervisor action items',
    color: '#DC2626',
  },
  {
    key: 'payout',
    label: 'Payments & Referral Rewards',
    description: 'Policy payments completed, commission updates, and tech reward credits',
    color: '#059669',
  },
  {
    key: 'approval',
    label: 'Approvals & KYC',
    description: 'Inspection photo approvals and partner/document verification notices',
    color: '#7C3AED',
  },
  {
    key: 'notice',
    label: 'Admin Notices',
    description: 'Direct broadcasts from Main Admin and daily report feedback',
    color: '#D97706',
  },
  {
    key: 'service',
    label: 'Garage Cross-Leads',
    description: 'Workshop service handoffs and shared operations updates',
    color: '#2563EB',
  },
];

export interface DeskNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  category: NotificationCategory;
  priority?: 'normal' | 'high' | 'urgent';
  senderName?: string;
  isSystemLive?: boolean;
  actionPath?: string;
  fromBackend?: boolean;
}

export interface SupervisorProfile {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  role: string;
  hubName: string;
  employeeCode: string;
  preferredPartners: string[];
}

export const PARTNER_INSURERS = [
  'ACKO',
  'ICICI Lombard',
  'HDFC ERGO',
  'Bajaj Allianz',
  'Tata AIG',
  'Go Digit',
];

export const FUEL_TYPES: FuelType[] = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
export const POLICY_TYPES: PolicyType[] = ['New Car', 'Renewal', 'Expired'];
export const PLAN_TYPES: PlanType[] = ['Zero-Dep', 'Comprehensive', 'Standalone OD', 'Third-Party'];
export const NCB_SLABS = ['0', '20', '25', '35', '45', '50'];
export const INTAKE_CHANNELS = [
  'Website Quote Form',
  'Technician Referral',
  'Service-to-Insurance',
  'Walk-in Customer',
  'Phone Enquiry',
];

export const QUICK_PRICE_PRESETS = [
  { label: '₹5L', value: 500000 },
  { label: '₹8L', value: 800000 },
  { label: '₹12L', value: 1200000 },
  { label: '₹15L', value: 1500000 },
  { label: '₹20L', value: 2000000 },
];

export const ADD_ONS = [
  'Zero Depreciation',
  'Engine Protect',
  'Roadside Assistance',
  'Consumables',
  'Return to Invoice',
  'Key Replacement',
  'Tyre Protect',
  'PA Cover',
];

export const INSPECTION_STATUSES: InspectionStatus[] = [
  'Not Required',
  'Photos Requested',
  'Awaiting Insurer Photo Approval',
  'Inspection Approved',
];

export const STAGE_ORDER: LeadStage[] = [
  'new_details',
  'filling_in_app',
  'call_for_otp',
  'quote_shared',
  'payment_completed',
  'policy_issued',
];

export const STAGE_META: Record<LeadStage, { label: string; short: string; color: string; bg: string }> = {
  new_details: { label: 'New Details', short: 'New', color: '#4F46E5', bg: '#EEF2FF' },
  filling_in_app: { label: 'Filling in App', short: 'Filling', color: '#0284C7', bg: '#E0F2FE' },
  call_for_otp: { label: 'Call for OTP', short: 'OTP Call', color: '#D97706', bg: '#FEF3C7' },
  quote_shared: { label: 'Quote Shared', short: 'Quoted', color: '#7C3AED', bg: '#F5F3FF' },
  payment_completed: { label: 'Paid — Upload Policy', short: 'Paid', color: '#E11D48', bg: '#FFE4E6' },
  policy_issued: { label: 'Policy Issued', short: 'Issued', color: '#059669', bg: '#ECFDF5' },
};

export const CLAIM_STAGES: ClaimStage[] = [
  'Intimated',
  'Docs Pending',
  'Survey Scheduled',
  'Approved',
  'Settled',
];

export const CLAIM_DOC_CHECKLIST: {
  key: 'docPolicyCopy' | 'docRc' | 'docDrivingLicence' | 'docDamagePhotos' | 'docRepairEstimate';
  label: string;
}[] = [
  { key: 'docPolicyCopy', label: 'Policy Copy' },
  { key: 'docRc', label: 'Registration Certificate (RC)' },
  { key: 'docDrivingLicence', label: 'Driving Licence (DL)' },
  { key: 'docDamagePhotos', label: 'Accident Damage Photos' },
  { key: 'docRepairEstimate', label: 'Garage Repair Estimate' },
];

export const SOP_STEPS = [
  {
    title: 'Verify 5 Inputs',
    detail: 'Customer phone, reg no., make/model/fuel, policy expiry, and last-year claim/NCB.',
  },
  {
    title: 'External App Entry',
    detail: 'Move to Filling in App and enter exact details in ACKO, ICICI Lombard, HDFC ERGO, or Bajaj Allianz.',
  },
  {
    title: 'Live OTP Call',
    detail: 'Switch to Call for OTP, dial immediately, confirm plan/IDV, and enter customer OTP.',
  },
  {
    title: 'Vault & Close Loop',
    detail: 'Record policy no., premium, FIC earnings, upload PDF, and submit Daily Report.',
  },
];

export function mapBackendStatusToStage(status?: string): LeadStage {
  const s = (status || '').toLowerCase();
  if (s === 'policy_issued' || s === 'issued') return 'policy_issued';
  if (s === 'payment_completed' || s === 'paid') return 'payment_completed';
  if (s === 'quoted' || s === 'quote_sent' || s === 'quote_shared') return 'quote_shared';
  if (s === 'otp_pending' || s === 'call_for_otp') return 'call_for_otp';
  if (s === 'contacted' || s === 'filling_in_app' || s === 'details_collected') return 'filling_in_app';
  return 'new_details';
}

export function mapStageToBackendStatus(stage: LeadStage): string {
  switch (stage) {
    case 'new_details':
      return 'new';
    case 'filling_in_app':
      return 'filling_in_app';
    case 'call_for_otp':
      return 'call_for_otp';
    case 'quote_shared':
      return 'quote_shared';
    case 'payment_completed':
      return 'payment_completed';
    case 'policy_issued':
      return 'policy_issued';
    default:
      return 'new';
  }
}

export function getDaysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const diff = parsed.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatDateShort(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function shiftISODate(isoDate: string, deltaDays: number): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return getTodayISO();
  parsed.setDate(parsed.getDate() + deltaDays);
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
}
