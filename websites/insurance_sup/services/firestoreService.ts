import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADDON_OPTIONS,
  clampStr,
  getOneYearFromTodayISO,
  getTodayISO,
  PARTNER_APPS,
  sanitizeAddons,
  sanitizePhone,
  type ClaimStage,
  type ClaimType,
  type DailyAdminReport,
  type FuelType,
  type InspectionStatus,
  type InsuranceClaim,
  type InsuranceLead,
  type IssuedPolicy,
  type LeadSource,
  type LeadStage,
  type PartnerApp,
  type PlanType,
  type PolicyType,
  type ReferralRewardLedger,
  type ServiceCrossLead,
  type SharedVia,
  type SupervisorProfile,
} from '../types/insurance';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureSupervisorProfile(user: User): Promise<SupervisorProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as SupervisorProfile;
    }
    const profilePayload = {
      uid: user.uid,
      displayName: clampStr(user.displayName || 'Insurance Supervisor', 100) || 'Insurance Supervisor',
      email: clampStr(user.email || 'supervisor@ficcccp.in', 150),
      employeeCode: `FIC-SUP-${user.uid.slice(0, 4).toUpperCase()}`,
      hubName: 'Bengaluru Central Operations Hub',
      phone: '+91 98450 11220',
      role: 'insurance_sup' as const,
      preferredPartners: ['ACKO', 'ICICI Lombard', 'HDFC ERGO', 'Bajaj Allianz'] as Exclude<
        PartnerApp,
        ''
      >[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      ...profilePayload,
      createdAt: undefined,
      updatedAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateSupervisorProfile(
  uid: string,
  updates: Pick<
    SupervisorProfile,
    'displayName' | 'employeeCode' | 'hubName' | 'phone' | 'preferredPartners'
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const validPartners = updates.preferredPartners
      .filter((p) => PARTNER_APPS.includes(p))
      .slice(0, 6);
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampStr(updates.displayName, 100) || 'Insurance Supervisor',
      employeeCode: clampStr(updates.employeeCode, 32),
      hubName: clampStr(updates.hubName, 100),
      phone: clampStr(updates.phone, 20),
      preferredPartners: validPartners,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface NewLeadInput {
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
  source: LeadSource;
  referrerName: string;
  referrerGarage: string;
  referrerPhone?: string;
  lockedRewardAmount: number;
  planType: PlanType;
  notes: string;
}

export async function createLead(ownerId: string, input: NewLeadInput): Promise<string> {
  const leadId = makeDocId('lead');
  const batch = writeBatch(db);
  const leadRef = doc(db, 'leads', leadId);

  const safeReg = clampStr(input.regNumber.toUpperCase(), 24) || 'NEW CAR';
  const safePhone = sanitizePhone(input.customerPhone);
  const safeReward =
    input.source === 'Technician Referral'
      ? Math.max(0, Math.min(50000, Number(input.lockedRewardAmount) || 0))
      : 0;

  batch.set(leadRef, {
    ownerId,
    customerName: clampStr(input.customerName, 100),
    customerPhone: safePhone,
    regNumber: safeReg,
    carMake: clampStr(input.carMake, 60),
    carModel: clampStr(input.carModel, 60),
    carVariant: clampStr(input.carVariant, 60),
    fuelType: input.fuelType,
    regYear: Math.max(1995, Math.min(2030, Number(input.regYear) || 2022)),
    rtoCode: clampStr(input.rtoCode.toUpperCase(), 16),
    policyType: input.policyType,
    previousExpiryDate: clampStr(input.previousExpiryDate, 32),
    claimMadeLastYear: Boolean(input.claimMadeLastYear),
    ncbPercent: input.claimMadeLastYear
      ? 0
      : Math.max(0, Math.min(65, Number(input.ncbPercent) || 0)),
    stage: 'new_details' as LeadStage,
    source: input.source,
    referrerName: clampStr(input.referrerName, 100),
    referrerGarage: clampStr(input.referrerGarage, 100),
    lockedRewardAmount: safeReward,
    partnerApp: '' as PartnerApp,
    idvAmount: 0,
    planType: input.planType,
    addons: input.planType === 'Zero-Dep' ? ['Zero Depreciation'] : [],
    otpCallCount: 0,
    lastOtpNote: '',
    inspectionStatus: (input.policyType === 'Expired'
      ? 'Photos Requested'
      : 'Not Required') as InspectionStatus,
    quotedPremium: 0,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: clampStr(input.notes, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (input.source === 'Technician Referral' && input.referrerName.trim()) {
    const refId = makeDocId('ref');
    batch.set(doc(db, 'referrals', refId), {
      ownerId,
      leadId,
      technicianName: clampStr(input.referrerName, 100),
      technicianPhone: sanitizePhone(input.referrerPhone || '9845000000') || '9845000000',
      garageName: clampStr(input.referrerGarage || 'FIC Partner Workshop', 120),
      customerName: clampStr(input.customerName, 100),
      regNumber: safeReg,
      leadStage: 'new_details' as LeadStage,
      rewardAmount: safeReward || 450,
      payoutStatus: 'locked',
      creditedDate: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `leads/${leadId}`);
  }
}

export async function updateLeadDetails(
  leadId: string,
  updates: Partial<
    Pick<
      InsuranceLead,
      | 'customerName'
      | 'customerPhone'
      | 'regNumber'
      | 'carMake'
      | 'carModel'
      | 'carVariant'
      | 'fuelType'
      | 'regYear'
      | 'rtoCode'
      | 'policyType'
      | 'previousExpiryDate'
      | 'claimMadeLastYear'
      | 'ncbPercent'
      | 'partnerApp'
      | 'idvAmount'
      | 'planType'
      | 'addons'
      | 'quotedPremium'
      | 'inspectionStatus'
      | 'notes'
      | 'stage'
    >
  >,
  linkedReferralId?: string
): Promise<void> {
  const path = `leads/${leadId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (updates.customerName !== undefined) payload.customerName = clampStr(updates.customerName, 100);
  if (updates.customerPhone !== undefined) payload.customerPhone = sanitizePhone(updates.customerPhone);
  if (updates.regNumber !== undefined) payload.regNumber = clampStr(updates.regNumber.toUpperCase(), 24);
  if (updates.carMake !== undefined) payload.carMake = clampStr(updates.carMake, 60);
  if (updates.carModel !== undefined) payload.carModel = clampStr(updates.carModel, 60);
  if (updates.carVariant !== undefined) payload.carVariant = clampStr(updates.carVariant, 60);
  if (updates.fuelType !== undefined) payload.fuelType = updates.fuelType;
  if (updates.regYear !== undefined) payload.regYear = Math.max(1995, Math.min(2030, Number(updates.regYear) || 2022));
  if (updates.rtoCode !== undefined) payload.rtoCode = clampStr(updates.rtoCode.toUpperCase(), 16);
  if (updates.policyType !== undefined) payload.policyType = updates.policyType;
  if (updates.previousExpiryDate !== undefined) payload.previousExpiryDate = clampStr(updates.previousExpiryDate, 32);
  if (updates.claimMadeLastYear !== undefined) payload.claimMadeLastYear = Boolean(updates.claimMadeLastYear);
  if (updates.ncbPercent !== undefined) payload.ncbPercent = Math.max(0, Math.min(65, Number(updates.ncbPercent) || 0));
  if (updates.partnerApp !== undefined) payload.partnerApp = updates.partnerApp;
  if (updates.idvAmount !== undefined) payload.idvAmount = Math.max(0, Math.min(50000000, Number(updates.idvAmount) || 0));
  if (updates.planType !== undefined) payload.planType = updates.planType;
  if (updates.addons !== undefined) payload.addons = sanitizeAddons(updates.addons);
  if (updates.quotedPremium !== undefined) payload.quotedPremium = Math.max(0, Math.min(2000000, Number(updates.quotedPremium) || 0));
  if (updates.inspectionStatus !== undefined) payload.inspectionStatus = updates.inspectionStatus;
  if (updates.notes !== undefined) payload.notes = clampStr(updates.notes, 1000);
  if (updates.stage !== undefined) payload.stage = updates.stage;

  try {
    if (linkedReferralId && updates.stage && updates.stage !== 'policy_issued') {
      const batch = writeBatch(db);
      batch.update(doc(db, 'leads', leadId), payload);
      batch.update(doc(db, 'referrals', linkedReferralId), {
        leadStage: updates.stage,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, 'leads', leadId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logOtpVerificationCall(
  lead: InsuranceLead,
  params: {
    nextStage: LeadStage;
    lastOtpNote: string;
    partnerApp: PartnerApp;
    idvAmount: number;
    planType: PlanType;
    addons: string[];
    quotedPremium: number;
    notes: string;
  },
  linkedReferralId?: string
): Promise<void> {
  const path = `leads/${lead.id}`;
  const batch = writeBatch(db);
  batch.update(doc(db, 'leads', lead.id), {
    stage: params.nextStage,
    otpCallCount: Math.min(100, (lead.otpCallCount || 0) + 1),
    lastOtpNote: clampStr(params.lastOtpNote, 400),
    partnerApp: params.partnerApp,
    idvAmount: Math.max(0, Math.min(50000000, Number(params.idvAmount) || 0)),
    planType: params.planType,
    addons: sanitizeAddons(params.addons),
    quotedPremium: Math.max(0, Math.min(2000000, Number(params.quotedPremium) || 0)),
    notes: clampStr(params.notes, 1000),
    updatedAt: serverTimestamp(),
  });

  if (linkedReferralId) {
    batch.update(doc(db, 'referrals', linkedReferralId), {
      leadStage: params.nextStage,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface IssuePolicyInput {
  insurerName: Exclude<PartnerApp, ''>;
  policyNumber: string;
  premiumAmount: number;
  ficEarnings: number;
  idvAmount: number;
  planType: PlanType;
  addons: string[];
  nextExpiryDate: string;
  pdfFileName: string;
  sharedVia: SharedVia;
  notes: string;
}

export async function issuePolicyFromLead(
  ownerId: string,
  lead: InsuranceLead,
  input: IssuePolicyInput,
  linkedReferral?: ReferralRewardLedger
): Promise<string> {
  const policyId = makeDocId('pol');
  const today = getTodayISO();
  const batch = writeBatch(db);

  const safePolicyNumber = clampStr(input.policyNumber.toUpperCase(), 64);
  const safeAddons = sanitizeAddons(input.addons);
  const safePremium = Math.max(0, Math.min(2000000, Number(input.premiumAmount) || 0));
  const safeEarnings = Math.max(0, Math.min(500000, Number(input.ficEarnings) || 0));
  const safeIdv = Math.max(0, Math.min(50000000, Number(input.idvAmount) || 0));
  const safeExpiry = clampStr(input.nextExpiryDate || getOneYearFromTodayISO(), 32);

  batch.update(doc(db, 'leads', lead.id), {
    stage: 'policy_issued' as LeadStage,
    partnerApp: input.insurerName,
    policyNumber: safePolicyNumber,
    quotedPremium: safePremium,
    ficEarnings: safeEarnings,
    nextExpiryDate: safeExpiry,
    idvAmount: safeIdv,
    planType: input.planType,
    addons: safeAddons,
    notes: clampStr(input.notes, 1000),
    updatedAt: serverTimestamp(),
  });

  const vehicleSummary = clampStr(
    `${lead.carMake} ${lead.carModel}${lead.carVariant ? ` ${lead.carVariant}` : ''} (${lead.fuelType}, ${lead.regYear})`,
    140
  );

  batch.set(doc(db, 'policies', policyId), {
    ownerId,
    leadId: lead.id,
    policyNumber: safePolicyNumber,
    customerName: clampStr(lead.customerName, 100),
    customerPhone: sanitizePhone(lead.customerPhone),
    regNumber: clampStr(lead.regNumber, 24),
    vehicleSummary,
    insurerName: input.insurerName,
    planType: input.planType,
    idvAmount: safeIdv,
    premiumAmount: safePremium,
    ficEarnings: safeEarnings,
    ncbPercent: lead.ncbPercent,
    issueDate: today,
    expiryDate: safeExpiry,
    pdfFileName:
      clampStr(input.pdfFileName, 160) ||
      `${lead.regNumber.replace(/\s+/g, '_')}_${input.insurerName.replace(/\s+/g, '_')}_Policy.pdf`,
    addons: safeAddons,
    sharedVia: input.sharedVia,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (linkedReferral && linkedReferral.payoutStatus !== 'disbursed') {
    batch.update(doc(db, 'referrals', linkedReferral.id), {
      leadStage: 'policy_issued' as LeadStage,
      payoutStatus: 'credited',
      creditedDate: today,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return policyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `policies/${policyId}`);
  }
}

export async function deleteLead(leadId: string): Promise<void> {
  const path = `leads/${leadId}`;
  try {
    await deleteDoc(doc(db, 'leads', leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updatePolicyShareMeta(
  policyId: string,
  updates: { sharedVia: SharedVia; pdfFileName: string }
): Promise<void> {
  const path = `policies/${policyId}`;
  try {
    await updateDoc(doc(db, 'policies', policyId), {
      sharedVia: updates.sharedVia,
      pdfFileName: clampStr(updates.pdfFileName, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface NewClaimInput {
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
}

export async function createClaim(ownerId: string, input: NewClaimInput): Promise<string> {
  const claimId = makeDocId('clm');
  const claimRef = `CLM-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const path = `claims/${claimId}`;
  try {
    await setDoc(doc(db, 'claims', claimId), {
      ownerId,
      claimRef,
      policyNumber: clampStr(input.policyNumber.toUpperCase(), 64),
      customerName: clampStr(input.customerName, 100),
      customerPhone: sanitizePhone(input.customerPhone),
      regNumber: clampStr(input.regNumber.toUpperCase(), 24),
      vehicleSummary: clampStr(input.vehicleSummary, 140),
      insurerName: clampStr(input.insurerName, 60),
      incidentDate: clampStr(input.incidentDate || getTodayISO(), 32),
      incidentSummary: clampStr(input.incidentSummary, 400),
      claimType: input.claimType,
      partnerGarage: clampStr(input.partnerGarage, 120),
      estimatedAmount: Math.max(0, Math.min(5000000, Number(input.estimatedAmount) || 0)),
      stage: 'docs_pending' as ClaimStage,
      docPolicyCopy: true,
      docRc: false,
      docDrivingLicence: false,
      docDamagePhotos: false,
      docRepairEstimate: false,
      surveyorNote: 'Initial claim intimation logged with customer. Sharing 5-document checklist.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return claimId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClaimChecklist(
  claimId: string,
  docs: {
    docPolicyCopy: boolean;
    docRc: boolean;
    docDrivingLicence: boolean;
    docDamagePhotos: boolean;
    docRepairEstimate: boolean;
    stage: ClaimStage;
  }
): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, 'claims', claimId), {
      ...docs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateClaimProgress(
  claimId: string,
  updates: {
    stage: ClaimStage;
    claimType: ClaimType;
    partnerGarage: string;
    estimatedAmount: number;
    surveyorNote: string;
  }
): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, 'claims', claimId), {
      stage: updates.stage,
      claimType: updates.claimType,
      partnerGarage: clampStr(updates.partnerGarage, 120),
      estimatedAmount: Math.max(0, Math.min(5000000, Number(updates.estimatedAmount) || 0)),
      surveyorNote: clampStr(updates.surveyorNote, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markReferralDisbursed(referralId: string): Promise<void> {
  const path = `referrals/${referralId}`;
  try {
    await updateDoc(doc(db, 'referrals', referralId), {
      payoutStatus: 'disbursed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateServiceLeadStatus(
  serviceLeadId: string,
  status: ServiceCrossLead['status'],
  convertedToLeadId = ''
): Promise<void> {
  const path = `serviceLeads/${serviceLeadId}`;
  try {
    await updateDoc(doc(db, 'serviceLeads', serviceLeadId), {
      status,
      convertedToLeadId: clampStr(convertedToLeadId, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function convertServiceLeadToQueue(
  ownerId: string,
  serviceLead: ServiceCrossLead
): Promise<string> {
  const leadId = makeDocId('lead');
  const batch = writeBatch(db);
  const isExpired = serviceLead.daysToExpiry < 0;

  batch.set(doc(db, 'leads', leadId), {
    ownerId,
    customerName: clampStr(serviceLead.customerName, 100),
    customerPhone: sanitizePhone(serviceLead.customerPhone),
    regNumber: clampStr(serviceLead.regNumber, 24),
    carMake: clampStr(serviceLead.carMake, 60),
    carModel: clampStr(serviceLead.carModel, 60),
    carVariant: clampStr(serviceLead.carVariant, 60),
    fuelType: serviceLead.fuelType,
    regYear: serviceLead.regYear,
    rtoCode: clampStr(serviceLead.regNumber.slice(0, 5), 16),
    policyType: (isExpired ? 'Expired' : 'Renewal') as PolicyType,
    previousExpiryDate: clampStr(serviceLead.policyExpiryDate, 32),
    claimMadeLastYear: false,
    ncbPercent: isExpired && serviceLead.daysToExpiry < -90 ? 0 : 20,
    stage: 'new_details' as LeadStage,
    source: 'Service-to-Insurance' as LeadSource,
    referrerName: clampStr(serviceLead.serviceAdvisor, 100),
    referrerGarage: clampStr(serviceLead.garageName, 100),
    lockedRewardAmount: 0,
    partnerApp: '' as PartnerApp,
    idvAmount: 0,
    planType: 'Comprehensive' as PlanType,
    addons: ['Zero Depreciation', 'Roadside Assistance'],
    otpCallCount: 0,
    lastOtpNote: '',
    inspectionStatus: (isExpired && serviceLead.daysToExpiry < -90
      ? 'Photos Requested'
      : 'Not Required') as InspectionStatus,
    quotedPremium: 0,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: clampStr(
      `Pulled from garage service booking ${serviceLead.bookingRef} at ${serviceLead.garageName} (Advisor: ${serviceLead.serviceAdvisor}).`,
      1000
    ),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'serviceLeads', serviceLead.id), {
    status: 'converted',
    convertedToLeadId: leadId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `serviceLeads/${serviceLead.id}`);
  }
}

export async function submitDailyAdminReport(
  ownerId: string,
  payload: Omit<DailyAdminReport, 'id' | 'ownerId' | 'submittedStatus' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const reportId = makeDocId('rep');
  const path = `dailyReports/${reportId}`;
  try {
    await setDoc(doc(db, 'dailyReports', reportId), {
      ownerId,
      reportDate: clampStr(payload.reportDate || getTodayISO(), 20),
      supervisorName: clampStr(payload.supervisorName, 100),
      leadsHandled: Math.max(0, Math.min(10000, Math.round(payload.leadsHandled))),
      otpCallsCompleted: Math.max(0, Math.min(10000, Math.round(payload.otpCallsCompleted))),
      quotesShared: Math.max(0, Math.min(10000, Math.round(payload.quotesShared))),
      policiesIssued: Math.max(0, Math.min(10000, Math.round(payload.policiesIssued))),
      totalPremium: Math.max(0, Math.min(100000000, Math.round(payload.totalPremium))),
      totalFicEarnings: Math.max(0, Math.min(50000000, Math.round(payload.totalFicEarnings))),
      referralRewardsCredited: Math.max(
        0,
        Math.min(10000000, Math.round(payload.referralRewardsCredited))
      ),
      remarks: clampStr(payload.remarks, 800),
      submittedStatus: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Explicit user-triggered sample dataset grounded in the FIC CCCP Operational Workflow Guide.
 * Creates <= 6 documents per collection in a single atomic batch.
 */
export async function seedSampleOperationsData(
  ownerId: string,
  supervisorName: string
): Promise<void> {
  const batch = writeBatch(db);
  const today = getTodayISO();

  const leadKarthikId = makeDocId('lead');
  const leadMeeraId = makeDocId('lead');
  const leadRohanId = makeDocId('lead');
  const leadPriyaId = makeDocId('lead');
  const leadVikramId = makeDocId('lead');
  const leadAnanyaId = makeDocId('lead');

  // 1. Leads (6 realistic operational leads matching SOP Scenarios A & B)
  batch.set(doc(db, 'leads', leadKarthikId), {
    ownerId,
    customerName: 'Karthik Subramanian',
    customerPhone: '9845123409',
    regNumber: 'KA-03-MN-4410',
    carMake: 'Hyundai',
    carModel: 'Creta',
    carVariant: 'SX 1.5 IVT',
    fuelType: 'Petrol',
    regYear: 2023,
    rtoCode: 'KA-03',
    policyType: 'Renewal',
    previousExpiryDate: '2026-12-14',
    claimMadeLastYear: false,
    ncbPercent: 25,
    stage: 'call_for_otp',
    source: 'Technician Referral',
    referrerName: 'Rajesh Kumar',
    referrerGarage: 'AutoCare Hub, Indiranagar',
    lockedRewardAmount: 500,
    partnerApp: 'ACKO',
    idvAmount: 1185000,
    planType: 'Zero-Dep',
    addons: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'],
    otpCallCount: 1,
    lastOtpNote: 'ACKO mobile app triggered SMS OTP for quote unlock. Ready for immediate verification call.',
    inspectionStatus: 'Not Required',
    quotedPremium: 16480,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: 'Customer confirmed no claim last year (25% NCB eligible) and prefers Zero-Depreciation Comprehensive cover.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leads', leadMeeraId), {
    ownerId,
    customerName: 'Meera Deshmukh',
    customerPhone: '9900245811',
    regNumber: 'KA-05-JK-8821',
    carMake: 'Honda',
    carModel: 'City',
    carVariant: 'VX CVT',
    fuelType: 'Petrol',
    regYear: 2020,
    rtoCode: 'KA-05',
    policyType: 'Expired',
    previousExpiryDate: '2026-08-20',
    claimMadeLastYear: false,
    ncbPercent: 0,
    stage: 'filling_in_app',
    source: 'Website Quote Form',
    referrerName: '',
    referrerGarage: '',
    lockedRewardAmount: 0,
    partnerApp: 'ICICI Lombard',
    idvAmount: 790000,
    planType: 'Comprehensive',
    addons: ['Engine Protect', 'Roadside Assistance'],
    otpCallCount: 1,
    lastOtpNote: 'Explained 90+ day lapse rule & collected 6-angle inspection photos + RC scan.',
    inspectionStatus: 'Awaiting Insurer Photo Approval',
    quotedPremium: 13920,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: 'Policy expired > 90 days ago; NCB reset to 0%. Photos uploaded on ICICI Lombard app — awaiting insurer photo approval.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leads', leadRohanId), {
    ownerId,
    customerName: 'Rohan Malhotra',
    customerPhone: '9741088312',
    regNumber: 'KA-01-MX-7290',
    carMake: 'Tata',
    carModel: 'Nexon',
    carVariant: 'XZ+ Dark',
    fuelType: 'Diesel',
    regYear: 2022,
    rtoCode: 'KA-01',
    policyType: 'Renewal',
    previousExpiryDate: '2026-12-18',
    claimMadeLastYear: false,
    ncbPercent: 35,
    stage: 'quote_shared',
    source: 'Technician Referral',
    referrerName: 'Suresh Gowda',
    referrerGarage: 'Apex Auto Service, Koramangala',
    lockedRewardAmount: 450,
    partnerApp: 'HDFC ERGO',
    idvAmount: 920000,
    planType: 'Zero-Dep',
    addons: ['Zero Depreciation', 'Consumables', 'Roadside Assistance'],
    otpCallCount: 1,
    lastOtpNote: 'OTP verified smoothly on 2-min call. Shared HDFC ERGO quote breakdown & payment link on WhatsApp.',
    inspectionStatus: 'Not Required',
    quotedPremium: 14850,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: 'Customer reviewing payment link; expects to pay before 6 PM today.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leads', leadPriyaId), {
    ownerId,
    customerName: 'Priya Narayanan',
    customerPhone: '9886314420',
    regNumber: 'NEW CAR',
    carMake: 'Maruti Suzuki',
    carModel: 'Grand Vitara',
    carVariant: 'Zeta Smart Hybrid',
    fuelType: 'Hybrid',
    regYear: 2026,
    rtoCode: 'KA-51',
    policyType: 'New Car',
    previousExpiryDate: '',
    claimMadeLastYear: false,
    ncbPercent: 0,
    stage: 'new_details',
    source: 'Website Quote Form',
    referrerName: '',
    referrerGarage: '',
    lockedRewardAmount: 0,
    partnerApp: '',
    idvAmount: 1360000,
    planType: 'Zero-Dep',
    addons: ['Zero Depreciation', 'Return to Invoice', 'Engine Protect'],
    otpCallCount: 0,
    lastOtpNote: '',
    inspectionStatus: 'Not Required',
    quotedPremium: 0,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: 'Dealer quoted ₹46,000; customer wants comparison on ACKO and Bajaj Allianz with RTI cover.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leads', leadVikramId), {
    ownerId,
    customerName: 'Vikramjit Singh',
    customerPhone: '9611420987',
    regNumber: 'KA-04-NH-1904',
    carMake: 'Mahindra',
    carModel: 'XUV700',
    carVariant: 'AX7 Luxury',
    fuelType: 'Diesel',
    regYear: 2024,
    rtoCode: 'KA-04',
    policyType: 'Renewal',
    previousExpiryDate: '2026-12-10',
    claimMadeLastYear: false,
    ncbPercent: 20,
    stage: 'call_for_otp',
    source: 'Service-to-Insurance',
    referrerName: 'Manjunath R.',
    referrerGarage: 'Metro Car Works, Whitefield',
    lockedRewardAmount: 0,
    partnerApp: 'Bajaj Allianz',
    idvAmount: 1840000,
    planType: 'Zero-Dep',
    addons: ['Zero Depreciation', 'Engine Protect', 'Consumables', 'Key Replacement'],
    otpCallCount: 0,
    lastOtpNote: 'Entered vehicle & NCB details on Bajaj Allianz app; awaiting OTP confirmation call.',
    inspectionStatus: 'Not Required',
    quotedPremium: 24900,
    policyNumber: '',
    ficEarnings: 0,
    nextExpiryDate: '',
    notes: 'Urgent renewal expiring in 2 days. Vehicle currently in service bay.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leads', leadAnanyaId), {
    ownerId,
    customerName: 'Ananya Rao',
    customerPhone: '9845778234',
    regNumber: 'KA-02-MG-5518',
    carMake: 'Kia',
    carModel: 'Seltos',
    carVariant: 'HTX 1.5',
    fuelType: 'Petrol',
    regYear: 2023,
    rtoCode: 'KA-02',
    policyType: 'Renewal',
    previousExpiryDate: '2026-12-09',
    claimMadeLastYear: false,
    ncbPercent: 25,
    stage: 'policy_issued',
    source: 'Technician Referral',
    referrerName: 'Rajesh Kumar',
    referrerGarage: 'AutoCare Hub, Indiranagar',
    lockedRewardAmount: 500,
    partnerApp: 'ACKO',
    idvAmount: 1120000,
    planType: 'Zero-Dep',
    addons: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'],
    otpCallCount: 1,
    lastOtpNote: 'OTP verified & payment completed on ACKO app. Policy PDF shared via WhatsApp.',
    inspectionStatus: 'Not Required',
    quotedPremium: 15840,
    policyNumber: 'ACKO-MTR-2026-884120',
    ficEarnings: 1900,
    nextExpiryDate: '2027-12-08',
    notes: 'Smooth renewal. Referral reward auto-credited to Rajesh Kumar.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 2. Issued Policy Vault (4 realistic policies)
  const policiesSeed: Omit<IssuedPolicy, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
    {
      leadId: leadAnanyaId,
      policyNumber: 'ACKO-MTR-2026-884120',
      customerName: 'Ananya Rao',
      customerPhone: '9845778234',
      regNumber: 'KA-02-MG-5518',
      vehicleSummary: 'Kia Seltos HTX 1.5 (Petrol, 2023)',
      insurerName: 'ACKO',
      planType: 'Zero-Dep',
      idvAmount: 1120000,
      premiumAmount: 15840,
      ficEarnings: 1900,
      ncbPercent: 25,
      issueDate: today,
      expiryDate: '2027-12-08',
      pdfFileName: 'KA-02-MG-5518_ACKO_ZeroDep_Policy.pdf',
      addons: ['Zero Depreciation', 'Engine Protect', 'Roadside Assistance'],
      sharedVia: 'WhatsApp & Email',
    },
    {
      leadId: '',
      policyNumber: 'ICICI-3001-2026-441908',
      customerName: 'Deepak Kulkarni',
      customerPhone: '9980112945',
      regNumber: 'KA-01-MJ-3109',
      vehicleSummary: 'Volkswagen Virtus GT (Petrol, 2024)',
      insurerName: 'ICICI Lombard',
      planType: 'Zero-Dep',
      idvAmount: 1410000,
      premiumAmount: 19650,
      ficEarnings: 2350,
      ncbPercent: 20,
      issueDate: '2026-12-06',
      expiryDate: '2027-12-05',
      pdfFileName: 'KA-01-MJ-3109_ICICI_Lombard_Policy.pdf',
      addons: ['Zero Depreciation', 'Consumables', 'Engine Protect'],
      sharedVia: 'WhatsApp',
    },
    {
      leadId: '',
      policyNumber: 'HDFC-2311-2026-773014',
      customerName: 'Shruti Menon',
      customerPhone: '9844098211',
      regNumber: 'KA-05-MD-6642',
      vehicleSummary: 'Hyundai i20 Asta (Petrol, 2021)',
      insurerName: 'HDFC ERGO',
      planType: 'Comprehensive',
      idvAmount: 685000,
      premiumAmount: 10940,
      ficEarnings: 1310,
      ncbPercent: 35,
      issueDate: '2026-12-03',
      expiryDate: '2027-12-02',
      pdfFileName: 'KA-05-MD-6642_HDFC_ERGO_Policy.pdf',
      addons: ['Roadside Assistance', 'Consumables'],
      sharedVia: 'WhatsApp & Email',
    },
    {
      leadId: '',
      policyNumber: 'BAJAJ-OG26-990412',
      customerName: 'Arvind Krishnan',
      customerPhone: '9739551029',
      regNumber: 'KA-03-MZ-1208',
      vehicleSummary: 'Toyota Innova Hycross VX (Hybrid, 2024)',
      insurerName: 'Bajaj Allianz',
      planType: 'Zero-Dep',
      idvAmount: 2190000,
      premiumAmount: 28400,
      ficEarnings: 3400,
      ncbPercent: 20,
      issueDate: '2026-11-29',
      expiryDate: '2027-11-28',
      pdfFileName: 'KA-03-MZ-1208_Bajaj_Allianz_Policy.pdf',
      addons: ['Zero Depreciation', 'Engine Protect', 'Return to Invoice', 'Key Replacement'],
      sharedVia: 'Email',
    },
  ];

  policiesSeed.forEach((p) => {
    const id = makeDocId('pol');
    batch.set(doc(db, 'policies', id), {
      ownerId,
      ...p,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 3. Accident & Repair Claims (3 realistic claims including SOP Scenario C)
  const claimsSeed: Omit<InsuranceClaim, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
    {
      claimRef: 'CLM-2026-4108',
      policyNumber: 'ICICI-3001-2026-441908',
      customerName: 'Deepak Kulkarni',
      customerPhone: '9980112945',
      regNumber: 'KA-01-MJ-3109',
      vehicleSummary: 'Volkswagen Virtus GT (Petrol, 2024)',
      insurerName: 'ICICI Lombard',
      incidentDate: '2026-12-07',
      incidentSummary: 'Minor front bumper & right fender collision near Outer Ring Road flyover. No injuries.',
      claimType: 'Cashless',
      partnerGarage: 'AutoCare Hub, Indiranagar',
      estimatedAmount: 34500,
      stage: 'docs_pending',
      docPolicyCopy: true,
      docRc: true,
      docDrivingLicence: true,
      docDamagePhotos: true,
      docRepairEstimate: false,
      surveyorNote: 'Awaiting signed garage repair estimate from AutoCare Hub to trigger surveyor slot.',
    },
    {
      claimRef: 'CLM-2026-4092',
      policyNumber: 'HDFC-2311-2026-773014',
      customerName: 'Shruti Menon',
      customerPhone: '9844098211',
      regNumber: 'KA-05-MD-6642',
      vehicleSummary: 'Hyundai i20 Asta (Petrol, 2021)',
      insurerName: 'HDFC ERGO',
      incidentDate: '2026-12-02',
      incidentSummary: 'Rear windshield shattered by falling tree branch in parking lot.',
      claimType: 'Cashless',
      partnerGarage: 'Apex Auto Service, Koramangala',
      estimatedAmount: 14200,
      stage: 'survey_scheduled',
      docPolicyCopy: true,
      docRc: true,
      docDrivingLicence: true,
      docDamagePhotos: true,
      docRepairEstimate: true,
      surveyorNote: 'All 5 documents verified. Insurer e-surveyor inspection scheduled for 2:30 PM today.',
    },
    {
      claimRef: 'CLM-2026-4015',
      policyNumber: 'ACKO-MTR-2025-610293',
      customerName: 'Siddharth Joshi',
      customerPhone: '9880441920',
      regNumber: 'KA-51-MB-9081',
      vehicleSummary: 'Maruti Suzuki Baleno Alpha (Petrol, 2022)',
      insurerName: 'ACKO',
      incidentDate: '2026-11-18',
      incidentSummary: 'Left quarter panel dent & headlamp replacement after parking scrape.',
      claimType: 'Reimbursement',
      partnerGarage: 'Metro Car Works, Whitefield',
      estimatedAmount: 22800,
      stage: 'settled',
      docPolicyCopy: true,
      docRc: true,
      docDrivingLicence: true,
      docDamagePhotos: true,
      docRepairEstimate: true,
      surveyorNote: 'Claim settled in full (₹21,800 net of ₹1,000 compulsory deductible). NEFT credited.',
    },
  ];

  claimsSeed.forEach((c) => {
    const id = makeDocId('clm');
    batch.set(doc(db, 'claims', id), {
      ownerId,
      ...c,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 4. Workshop & Tech Referrals (4 realistic entries)
  const referralsSeed: Omit<ReferralRewardLedger, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
    {
      leadId: leadKarthikId,
      technicianName: 'Rajesh Kumar',
      technicianPhone: '9845601122',
      garageName: 'AutoCare Hub, Indiranagar',
      customerName: 'Karthik Subramanian',
      regNumber: 'KA-03-MN-4410',
      leadStage: 'call_for_otp',
      rewardAmount: 500,
      payoutStatus: 'locked',
      creditedDate: '',
    },
    {
      leadId: leadRohanId,
      technicianName: 'Suresh Gowda',
      technicianPhone: '9740118923',
      garageName: 'Apex Auto Service, Koramangala',
      customerName: 'Rohan Malhotra',
      regNumber: 'KA-01-MX-7290',
      leadStage: 'quote_shared',
      rewardAmount: 450,
      payoutStatus: 'locked',
      creditedDate: '',
    },
    {
      leadId: leadAnanyaId,
      technicianName: 'Rajesh Kumar',
      technicianPhone: '9845601122',
      garageName: 'AutoCare Hub, Indiranagar',
      customerName: 'Ananya Rao',
      regNumber: 'KA-02-MG-5518',
      leadStage: 'policy_issued',
      rewardAmount: 500,
      payoutStatus: 'credited',
      creditedDate: today,
    },
    {
      leadId: '',
      technicianName: 'Prakash Shetty',
      technicianPhone: '9620334491',
      garageName: 'Metro Car Works, Whitefield',
      customerName: 'Arvind Krishnan',
      regNumber: 'KA-03-MZ-1208',
      leadStage: 'policy_issued',
      rewardAmount: 750,
      payoutStatus: 'disbursed',
      creditedDate: '2026-11-29',
    },
  ];

  referralsSeed.forEach((r) => {
    const id = makeDocId('ref');
    batch.set(doc(db, 'referrals', id), {
      ownerId,
      ...r,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 5. Service-to-Insurance Cross-Leads (4 cars currently booked at FIC garages)
  const serviceLeadsSeed: Omit<ServiceCrossLead, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
    {
      bookingRef: 'SRV-BLR-8821',
      customerName: 'Nikhil Chatterjee',
      customerPhone: '9845990213',
      regNumber: 'KA-03-ML-6104',
      carMake: 'Skoda',
      carModel: 'Kushaq',
      carVariant: 'Style 1.0 TSI',
      fuelType: 'Petrol',
      regYear: 2022,
      garageName: 'AutoCare Hub, Indiranagar',
      serviceAdvisor: 'Imran Pasha',
      serviceDate: today,
      policyExpiryDate: '2026-12-01',
      daysToExpiry: -7,
      convertedToLeadId: '',
      status: 'open',
    },
    {
      bookingRef: 'SRV-BLR-8834',
      customerName: 'Kavitha Ramesh',
      customerPhone: '9901887342',
      regNumber: 'KA-05-MN-2049',
      carMake: 'Maruti Suzuki',
      carModel: 'Brezza',
      carVariant: 'ZXI+ AT',
      fuelType: 'Petrol',
      regYear: 2023,
      garageName: 'Apex Auto Service, Koramangala',
      serviceAdvisor: 'Naveen B.',
      serviceDate: today,
      policyExpiryDate: '2026-12-16',
      daysToExpiry: 8,
      convertedToLeadId: '',
      status: 'open',
    },
    {
      bookingRef: 'SRV-BLR-8840',
      customerName: 'Harish Venkatesh',
      customerPhone: '9741550089',
      regNumber: 'KA-01-MP-9942',
      carMake: 'Hyundai',
      carModel: 'Venue',
      carVariant: 'SX(O) Turbo',
      fuelType: 'Petrol',
      regYear: 2021,
      garageName: 'Metro Car Works, Whitefield',
      serviceAdvisor: 'Manjunath R.',
      serviceDate: '2026-12-09',
      policyExpiryDate: '2026-12-26',
      daysToExpiry: 18,
      convertedToLeadId: '',
      status: 'contacted',
    },
    {
      bookingRef: 'SRV-BLR-8847',
      customerName: 'Divya Hegde',
      customerPhone: '9886772310',
      regNumber: 'KA-04-MJ-7781',
      carMake: 'Tata',
      carModel: 'Altroz',
      carVariant: 'XZ Petrol',
      fuelType: 'Petrol',
      regYear: 2021,
      garageName: 'AutoCare Hub, Indiranagar',
      serviceAdvisor: 'Imran Pasha',
      serviceDate: '2026-12-10',
      policyExpiryDate: '2026-08-05',
      daysToExpiry: -125,
      convertedToLeadId: '',
      status: 'open',
    },
  ];

  serviceLeadsSeed.forEach((s) => {
    const id = makeDocId('srv');
    batch.set(doc(db, 'serviceLeads', id), {
      ownerId,
      ...s,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 6. Historical Daily Admin Reports (2 entries)
  const reportsSeed: Omit<DailyAdminReport, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
    {
      reportDate: '2026-12-06',
      supervisorName: clampStr(supervisorName, 100),
      leadsHandled: 14,
      otpCallsCompleted: 9,
      quotesShared: 8,
      policiesIssued: 3,
      totalPremium: 48200,
      totalFicEarnings: 5780,
      referralRewardsCredited: 1000,
      remarks: 'Strong weekend renewal push from AutoCare Hub & Apex Auto Service. Zero OTP drop-offs.',
      submittedStatus: 'reviewed',
    },
    {
      reportDate: '2026-12-07',
      supervisorName: clampStr(supervisorName, 100),
      leadsHandled: 11,
      otpCallsCompleted: 7,
      quotesShared: 6,
      policiesIssued: 2,
      totalPremium: 31450,
      totalFicEarnings: 3770,
      referralRewardsCredited: 500,
      remarks: 'Assisted 1 lapsed policy photo inspection on ICICI Lombard and 1 new cashless bumper claim.',
      submittedStatus: 'submitted',
    },
  ];

  reportsSeed.forEach((rep) => {
    const id = makeDocId('rep');
    batch.set(doc(db, 'dailyReports', id), {
      ownerId,
      ...rep,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch/seedSampleOperationsData');
  }
}

export { ADDON_OPTIONS };
