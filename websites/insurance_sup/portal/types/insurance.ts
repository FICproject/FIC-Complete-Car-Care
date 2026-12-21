export type NavTabId =
  | 'dashboard'
  | 'policies'
  | 'claims'
  | 'referrals'
  | 'service-leads'
  | 'advisor'
  | 'reports'
  | 'profile';

export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'Electric' | 'Hybrid';
export type PolicyType = 'New Car' | 'Renewal' | 'Expired';
export type LeadStage =
  | 'new_details'
  | 'filling_in_app'
  | 'call_for_otp'
  | 'quote_shared'
  | 'payment_completed'
  | 'policy_issued';
export type LeadSource =
  | 'Website Quote Form'
  | 'Technician Referral'
  | 'Service-to-Insurance';
export type PartnerApp =
  | ''
  | 'ACKO'
  | 'ICICI Lombard'
  | 'HDFC ERGO'
  | 'Bajaj Allianz'
  | 'Tata AIG'
  | 'Go Digit';
export type PlanType =
  | 'Comprehensive'
  | 'Zero-Dep'
  | 'Standalone OD'
  | 'Third-Party';
export type InspectionStatus =
  | 'Not Required'
  | 'Photos Requested'
  | 'Awaiting Insurer Photo Approval'
  | 'Inspection Approved';
export type ClaimType = 'Cashless' | 'Reimbursement';
export type ClaimStage =
  | 'intimated'
  | 'docs_pending'
  | 'survey_scheduled'
  | 'approved'
  | 'settled';
export type ReferralPayoutStatus = 'locked' | 'credited' | 'disbursed';
export type ServiceLeadStatus = 'open' | 'contacted' | 'converted' | 'declined';
export type SharedVia = 'Pending' | 'WhatsApp' | 'Email' | 'WhatsApp & Email';

export const FUEL_TYPES: FuelType[] = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
export const POLICY_TYPES: PolicyType[] = ['New Car', 'Renewal', 'Expired'];
export const LEAD_SOURCES: LeadSource[] = [
  'Website Quote Form',
  'Technician Referral',
  'Service-to-Insurance',
];
export const PARTNER_APPS: Exclude<PartnerApp, ''>[] = [
  'ACKO',
  'ICICI Lombard',
  'HDFC ERGO',
  'Bajaj Allianz',
  'Tata AIG',
  'Go Digit',
];
export const PLAN_TYPES: PlanType[] = [
  'Zero-Dep',
  'Comprehensive',
  'Standalone OD',
  'Third-Party',
];
export const ADDON_OPTIONS: string[] = [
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

export const LEAD_STAGE_META: Record<
  LeadStage,
  { label: string; shortLabel: string; step: number; textClass: string }
> = {
  payment_completed: {
    label: 'Payment Completed',
    shortLabel: 'Paid',
    step: 4,
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  new_details: {
    label: 'New Details',
    shortLabel: 'New Details',
    step: 1,
    textClass: 'text-slate-700 dark:text-slate-300',
  },
  filling_in_app: {
    label: 'Filling in App',
    shortLabel: 'Filling in App',
    step: 2,
    textClass: 'text-blue-700 dark:text-blue-400',
  },
  call_for_otp: {
    label: 'Call for OTP',
    shortLabel: 'Call for OTP',
    step: 3,
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  quote_shared: {
    label: 'Quote Shared',
    shortLabel: 'Quote Shared',
    step: 4,
    textClass: 'text-indigo-700 dark:text-indigo-400',
  },
  payment_completed: {
    label: 'Payment Completed',
    shortLabel: 'Paid',
    step: 5,
    textClass: 'text-teal-700 dark:text-teal-400',
  },
  policy_issued: {
    label: 'Policy Issued',
    shortLabel: 'Policy Issued',
    step: 6,
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
};

export const CLAIM_STAGE_META: Record<
  ClaimStage,
  { label: string; step: number; textClass: string }
> = {
  intimated: {
    label: 'Intimated',
    step: 1,
    textClass: 'text-slate-700 dark:text-slate-300',
  },
  docs_pending: {
    label: 'Docs Pending',
    step: 2,
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  survey_scheduled: {
    label: 'Survey Scheduled',
    step: 3,
    textClass: 'text-blue-700 dark:text-blue-400',
  },
  approved: {
    label: 'Approved',
    step: 4,
    textClass: 'text-indigo-700 dark:text-indigo-400',
  },
  settled: {
    label: 'Settled',
    step: 5,
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
};

export interface SupervisorProfile {
  uid: string;
  displayName: string;
  email: string;
  employeeCode: string;
  hubName: string;
  phone: string;
  role: 'insurance_sup';
  preferredPartners: Exclude<PartnerApp, ''>[];
  createdAt?: string;
  updatedAt?: string;
}

export interface InsuranceLead {
  id: string;
  ownerId: string;
  customerName: string;
  customerPhone: string;
  regNumber: string;
  carMake: string;
  carModel: string;
  carVariant: string;
  fuelType: FuelType;
  regYear: number;
  rtoCode: string;
  policyType: PolicyType;
  previousExpiryDate: string;
  claimMadeLastYear: boolean;
  ncbPercent: number;
  stage: LeadStage;
  source: LeadSource;
  referrerName: string;
  referrerGarage: string;
  lockedRewardAmount: number;
  partnerApp: PartnerApp;
  idvAmount: number;
  planType: PlanType;
  addons: string[];
  otpCallCount: number;
  lastOtpNote: string;
  inspectionStatus: InspectionStatus;
  quotedPremium: number;
  policyNumber: string;
  ficEarnings: number;
  nextExpiryDate: string;
  notes: string;
  paymentStatus?: 'unpaid' | 'paid';
  paidAmount?: number;
  paymentMethod?: string;
  paymentTransactionId?: string;
  paidAt?: string | null;
  hasPolicyDocument?: boolean;
  hasUploadedDocument?: boolean;
  policyDocumentName?: string;
  policyDocumentMimeType?: string;
  policyDocumentUploadedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IssuedPolicy {
  id: string;
  ownerId: string;
  leadId: string;
  policyNumber: string;
  customerName: string;
  customerPhone: string;
  regNumber: string;
  vehicleSummary: string;
  insurerName: Exclude<PartnerApp, ''>;
  planType: PlanType;
  idvAmount: number;
  premiumAmount: number;
  ficEarnings: number;
  ncbPercent: number;
  issueDate: string;
  expiryDate: string;
  pdfFileName: string;
  addons: string[];
  sharedVia: SharedVia;
  createdAt?: string;
  updatedAt?: string;
}

export interface InsuranceClaim {
  id: string;
  ownerId: string;
  claimRef: string;
  policyNumber: string;
  customerName: string;
  customerPhone: string;
  regNumber: string;
  vehicleSummary: string;
  insurerName: string;
  incidentDate: string;
  incidentSummary: string;
  claimType: ClaimType;
  partnerGarage: string;
  estimatedAmount: number;
  stage: ClaimStage;
  docPolicyCopy: boolean;
  docRc: boolean;
  docDrivingLicence: boolean;
  docDamagePhotos: boolean;
  docRepairEstimate: boolean;
  surveyorNote: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReferralRewardLedger {
  id: string;
  ownerId: string;
  leadId: string;
  technicianName: string;
  technicianPhone: string;
  garageName: string;
  customerName: string;
  regNumber: string;
  leadStage: LeadStage;
  rewardAmount: number;
  payoutStatus: ReferralPayoutStatus;
  creditedDate: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceCrossLead {
  id: string;
  ownerId: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  regNumber: string;
  carMake: string;
  carModel: string;
  carVariant: string;
  fuelType: FuelType;
  regYear: number;
  garageName: string;
  serviceAdvisor: string;
  serviceDate: string;
  policyExpiryDate: string;
  daysToExpiry: number;
  convertedToLeadId: string;
  status: ServiceLeadStatus;
  createdAt?: string;
  updatedAt?: string;
}

export type DeskHealthStatus = 'on_track' | 'attention_needed' | 'critical';
export type ReportPeriodType = 'daily' | 'weekly' | 'monthly';

export interface DailyAdminReport {
  id: string;
  ownerId: string;
  reportDate: string;
  reportPeriod?: ReportPeriodType;
  shiftSlot?: string;
  hubZone?: string;
  deskHealth?: DeskHealthStatus;
  supervisorName: string;
  leadsHandled: number;
  otpCallsCompleted: number;
  quotesShared: number;
  policiesIssued: number;
  claimsAssisted?: number;
  cashlessClaims?: number;
  reimbursementClaims?: number;
  serviceCrossLeadsContacted?: number;
  lapsedInspectionsPending?: number;
  renewalsExpiring7Days?: number;
  totalPremium: number;
  totalFicEarnings: number;
  referralRewardsCredited: number;
  netFicEarnings?: number;
  topPartnerInsurer?: string;
  bottleneckTags?: string[];
  highlights?: string;
  adminActionRequired?: string;
  urgentAdminReview?: boolean;
  nextDayPlan?: string;
  remarks: string;
  submittedStatus: 'submitted' | 'reviewed';
  createdAt?: string;
  updatedAt?: string;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return 'Not set';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getDaysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function clampStr(val: string, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function sanitizePhone(val: string): string {
  const cleaned = (val ?? '').replace(/[^0-9+\-\s]/g, '').trim().slice(0, 15);
  return cleaned;
}

export function sanitizeAddons(addons: string[]): string[] {
  const unique = Array.from(new Set(addons));
  return unique.filter((item) => ADDON_OPTIONS.includes(item)).slice(0, 8);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOneYearFromTodayISO(): string {
  const now = new Date();
  now.setFullYear(now.getFullYear() + 1);
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
