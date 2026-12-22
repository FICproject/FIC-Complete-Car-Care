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

export interface PolicyDocument {
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
  base64?: string;
  uploadedAt?: string;
  url?: string;
}

export interface InsuranceLead {
  id: string;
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
  insurer: string;
  claimType: ClaimType;
  stage: ClaimStage;
  incidentDate: string;
  workshop: string;
  estimatedAmount: number;
  description: string;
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
  payoutStatus: 'locked' | 'credited' | 'disbursed';
  creditedDate?: string;
}

export interface GarageCrossLead {
  id: string;
  customerName: string;
  phone: string;
  regNumber: string;
  carMake: string;
  carModel: string;
  garageName: string;
  serviceDate: string;
  policyExpiryDate: string;
  daysUntilExpiry: number;
  converted?: boolean;
}

export interface DailyReport {
  id: string;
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

export interface DeskNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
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

export const PLAN_TYPES: PlanType[] = ['Zero-Dep', 'Comprehensive', 'Standalone OD', 'Third-Party'];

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
