import {
  clampStr,
  getOneYearFromTodayISO,
  getTodayISO,
  PARTNER_APPS,
  sanitizeAddons,
  sanitizePhone,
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

const STORAGE_KEY_DATA = 'fic_cccp_ops_store_v1';
const STORAGE_KEY_SESSION = 'fic_cccp_supervisor_session_v1';

export interface PortalDataStore {
  leads: InsuranceLead[];
  policies: IssuedPolicy[];
  claims: InsuranceClaim[];
  referrals: ReferralRewardLedger[];
  serviceLeads: ServiceCrossLead[];
  reports: DailyAdminReport[];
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

export interface PolicyDocumentPayload {
  fileName: string;
  mimeType: string;
  base64Data: string;
}

export interface IssuePolicyInput {
  insurerName: PartnerApp;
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
  policyDocument?: PolicyDocumentPayload;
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

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function loadSavedSession(): SupervisorProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as SupervisorProfile;
  } catch {
    return null;
  }
}

export function saveSession(profile: SupervisorProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(STORAGE_KEY_SESSION);
    } else {
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(profile));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function createSessionFromLogin(identifier: string, displayName?: string): SupervisorProfile {
  const trimmed = identifier.trim();
  const isEmail = trimmed.includes('@');
  const cleanName =
    displayName?.trim() ||
    (isEmail
      ? trimmed
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Arjun Nair');

  const now = new Date().toISOString();
  return {
    uid: `sup_${trimmed.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'demo'}`,
    displayName: clampStr(cleanName, 100) || 'Insurance Supervisor',
    email: isEmail ? clampStr(trimmed, 150) : `${trimmed.toLowerCase()}@ficcccp.in`,
    employeeCode: isEmail ? 'FIC-SUP-104' : clampStr(trimmed.toUpperCase(), 32),
    hubName: 'Bengaluru Central Operations Hub',
    phone: '+91 98450 11220',
    role: 'insurance_sup',
    preferredPartners: ['ACKO', 'ICICI Lombard', 'HDFC ERGO', 'Bajaj Allianz'],
    createdAt: now,
    updatedAt: now,
  };
}

export function createSampleOperationsStore(
  ownerId: string,
  supervisorName: string
): PortalDataStore {
  const today = getTodayISO();
  const now = new Date().toISOString();

  const leadKarthikId = 'lead_karthik_creta';
  const leadMeeraId = 'lead_meera_city';
  const leadRohanId = 'lead_rohan_nexon';
  const leadPriyaId = 'lead_priya_vitara';
  const leadVikramId = 'lead_vikram_xuv700';
  const leadAnanyaId = 'lead_ananya_seltos';

  const leads: InsuranceLead[] = [
    {
      id: leadKarthikId,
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
      lastOtpNote:
        'ACKO mobile app triggered SMS OTP for quote unlock. Ready for immediate verification call.',
      inspectionStatus: 'Not Required',
      quotedPremium: 16480,
      policyNumber: '',
      ficEarnings: 0,
      nextExpiryDate: '',
      notes:
        'Customer confirmed no claim last year (25% NCB eligible) and prefers Zero-Depreciation Comprehensive cover.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: leadMeeraId,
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
      lastOtpNote:
        'Explained 90+ day lapse rule & collected 6-angle inspection photos + RC scan.',
      inspectionStatus: 'Awaiting Insurer Photo Approval',
      quotedPremium: 13920,
      policyNumber: '',
      ficEarnings: 0,
      nextExpiryDate: '',
      notes:
        'Policy expired > 90 days ago; NCB reset to 0%. Photos uploaded on ICICI Lombard app — awaiting insurer photo approval.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: leadRohanId,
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
      lastOtpNote:
        'OTP verified smoothly on 2-min call. Shared HDFC ERGO quote breakdown & payment link on WhatsApp.',
      inspectionStatus: 'Not Required',
      quotedPremium: 14850,
      policyNumber: '',
      ficEarnings: 0,
      nextExpiryDate: '',
      notes: 'Customer reviewing payment link; expects to pay before 6 PM today.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: leadPriyaId,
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
      notes:
        'Dealer quoted ₹46,000; customer wants comparison on ACKO and Bajaj Allianz with RTI cover.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: leadVikramId,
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
      lastOtpNote:
        'Entered vehicle & NCB details on Bajaj Allianz app; awaiting OTP confirmation call.',
      inspectionStatus: 'Not Required',
      quotedPremium: 24900,
      policyNumber: '',
      ficEarnings: 0,
      nextExpiryDate: '',
      notes: 'Urgent renewal expiring in 2 days. Vehicle currently in service bay.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: leadAnanyaId,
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
      createdAt: now,
      updatedAt: now,
    },
  ];

  const policies: IssuedPolicy[] = [
    {
      id: 'pol_ananya_01',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pol_deepak_02',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pol_shruti_03',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pol_arvind_04',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
  ];

  const claims: InsuranceClaim[] = [
    {
      id: 'clm_deepak_01',
      ownerId,
      claimRef: 'CLM-2026-4108',
      policyNumber: 'ICICI-3001-2026-441908',
      customerName: 'Deepak Kulkarni',
      customerPhone: '9980112945',
      regNumber: 'KA-01-MJ-3109',
      vehicleSummary: 'Volkswagen Virtus GT (Petrol, 2024)',
      insurerName: 'ICICI Lombard',
      incidentDate: '2026-12-07',
      incidentSummary:
        'Minor front bumper & right fender collision near Outer Ring Road flyover. No injuries.',
      claimType: 'Cashless',
      partnerGarage: 'AutoCare Hub, Indiranagar',
      estimatedAmount: 34500,
      stage: 'docs_pending',
      docPolicyCopy: true,
      docRc: true,
      docDrivingLicence: true,
      docDamagePhotos: true,
      docRepairEstimate: false,
      surveyorNote:
        'Awaiting signed garage repair estimate from AutoCare Hub to trigger surveyor slot.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'clm_shruti_02',
      ownerId,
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
      surveyorNote:
        'All 5 documents verified. Insurer e-surveyor inspection scheduled for 2:30 PM today.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'clm_siddharth_03',
      ownerId,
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
      surveyorNote:
        'Claim settled in full (₹21,800 net of ₹1,000 compulsory deductible). NEFT credited.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const referrals: ReferralRewardLedger[] = [
    {
      id: 'ref_rajesh_karthik',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ref_suresh_rohan',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ref_rajesh_ananya',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ref_prakash_arvind',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
  ];

  const serviceLeads: ServiceCrossLead[] = [
    {
      id: 'srv_nikhil_01',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'srv_kavitha_02',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'srv_harish_03',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'srv_divya_04',
      ownerId,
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
      createdAt: now,
      updatedAt: now,
    },
  ];

  const reports: DailyAdminReport[] = [
    {
      id: 'rep_2026_12_07',
      ownerId,
      reportDate: '2026-12-07',
      reportPeriod: 'daily',
      shiftSlot: 'Full Day (09:30–18:30)',
      hubZone: 'Bengaluru Metro',
      deskHealth: 'attention_needed',
      supervisorName: clampStr(supervisorName, 100),
      leadsHandled: 11,
      otpCallsCompleted: 7,
      quotesShared: 6,
      policiesIssued: 2,
      claimsAssisted: 2,
      cashlessClaims: 1,
      reimbursementClaims: 1,
      serviceCrossLeadsContacted: 3,
      lapsedInspectionsPending: 1,
      renewalsExpiring7Days: 3,
      totalPremium: 31450,
      totalFicEarnings: 3770,
      referralRewardsCredited: 500,
      netFicEarnings: 3270,
      topPartnerInsurer: 'ICICI Lombard',
      bottleneckTags: ['Lapsed Photo Inspection Hold', 'Garage Repair Estimate Delay'],
      highlights:
        'Issued 2 Zero-Dep renewals ahead of expiry and converted 1 Indiranagar service bay cross-lead into active quote.',
      adminActionRequired:
        'Follow up with AutoCare Hub Indiranagar for signed bumper repair estimate on CLM-2026-4108.',
      urgentAdminReview: false,
      nextDayPlan:
        'Complete morning OTP verification calls for KA-03-MN-4410 and KA-04-NH-1904; confirm ICICI Lombard photo approval.',
      remarks:
        'Assisted 1 lapsed policy photo inspection on ICICI Lombard and 1 new cashless bumper claim.',
      submittedStatus: 'submitted',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rep_2026_12_06',
      ownerId,
      reportDate: '2026-12-06',
      reportPeriod: 'daily',
      shiftSlot: 'Full Day (09:30–18:30)',
      hubZone: 'Bengaluru Metro',
      deskHealth: 'on_track',
      supervisorName: clampStr(supervisorName, 100),
      leadsHandled: 14,
      otpCallsCompleted: 9,
      quotesShared: 8,
      policiesIssued: 3,
      claimsAssisted: 1,
      cashlessClaims: 1,
      reimbursementClaims: 0,
      serviceCrossLeadsContacted: 4,
      lapsedInspectionsPending: 0,
      renewalsExpiring7Days: 2,
      totalPremium: 48200,
      totalFicEarnings: 5780,
      referralRewardsCredited: 1000,
      netFicEarnings: 4780,
      topPartnerInsurer: 'ACKO',
      bottleneckTags: [],
      highlights:
        'Strong weekend renewal push from AutoCare Hub & Apex Auto Service with zero OTP drop-offs.',
      adminActionRequired: '',
      urgentAdminReview: false,
      nextDayPlan: 'Clear pending technician referral payout batch for Indiranagar workshop.',
      remarks:
        'Strong weekend renewal push from AutoCare Hub & Apex Auto Service. Zero OTP drop-offs.',
      submittedStatus: 'reviewed',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { leads, policies, claims, referrals, serviceLeads, reports };
}

export function loadPortalStore(ownerId: string, supervisorName: string): PortalDataStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DATA);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PortalDataStore>;
      if (parsed && Array.isArray(parsed.leads)) {
        return {
          leads: parsed.leads || [],
          policies: parsed.policies || [],
          claims: parsed.claims || [],
          referrals: parsed.referrals || [],
          serviceLeads: parsed.serviceLeads || [],
          reports: parsed.reports || [],
        };
      }
    }
  } catch {
    // fallback to seeded sample store
  }
  const seeded = createSampleOperationsStore(ownerId, supervisorName);
  savePortalStore(seeded);
  return seeded;
}

export function savePortalStore(store: PortalDataStore): void {
  try {
    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function buildNewLeadRecord(
  ownerId: string,
  input: NewLeadInput
): { lead: InsuranceLead; referral?: ReferralRewardLedger } {
  const leadId = makeId('lead');
  const now = new Date().toISOString();
  const safeReg = clampStr(input.regNumber.toUpperCase(), 24) || 'NEW CAR';
  const safePhone = sanitizePhone(input.customerPhone);
  const safeReward =
    input.source === 'Technician Referral'
      ? Math.max(0, Math.min(50000, Number(input.lockedRewardAmount) || 0))
      : 0;

  const lead: InsuranceLead = {
    id: leadId,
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
    stage: 'new_details',
    source: input.source,
    referrerName: clampStr(input.referrerName, 100),
    referrerGarage: clampStr(input.referrerGarage, 100),
    lockedRewardAmount: safeReward,
    partnerApp: '',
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
    createdAt: now,
    updatedAt: now,
  };

  let referral: ReferralRewardLedger | undefined;
  if (input.source === 'Technician Referral' && input.referrerName.trim()) {
    referral = {
      id: makeId('ref'),
      ownerId,
      leadId,
      technicianName: clampStr(input.referrerName, 100),
      technicianPhone: sanitizePhone(input.referrerPhone || '9845000000') || '9845000000',
      garageName: clampStr(input.referrerGarage || 'FIC Partner Workshop', 120),
      customerName: clampStr(input.customerName, 100),
      regNumber: safeReg,
      leadStage: 'new_details',
      rewardAmount: safeReward || 450,
      payoutStatus: 'locked',
      creditedDate: '',
      createdAt: now,
      updatedAt: now,
    };
  }

  return { lead, referral };
}

export function buildIssuedPolicyRecords(
  ownerId: string,
  lead: InsuranceLead,
  input: IssuePolicyInput
): { updatedLead: InsuranceLead; policy: IssuedPolicy; creditedDate: string } {
  const today = getTodayISO();
  const now = new Date().toISOString();
  const safePolicyNumber = clampStr(input.policyNumber.toUpperCase(), 64);
  const safeAddons = sanitizeAddons(input.addons);
  const safePremium = Math.max(0, Math.min(2000000, Number(input.premiumAmount) || 0));
  const safeEarnings = Math.max(0, Math.min(500000, Number(input.ficEarnings) || 0));
  const safeIdv = Math.max(0, Math.min(50000000, Number(input.idvAmount) || 0));
  const safeExpiry = clampStr(input.nextExpiryDate || getOneYearFromTodayISO(), 32);

  const resolvedInsurer = (input.insurerName || lead.partnerApp || 'ACKO') as Exclude<PartnerApp, ''>;
  const resolvedDocName =
    clampStr(input.policyDocument?.fileName || input.pdfFileName, 160) ||
    `${lead.regNumber.replace(/\s+/g, '_')}_${resolvedInsurer.replace(/\s+/g, '_')}_Policy.pdf`;

  const updatedLead: InsuranceLead = {
    ...lead,
    stage: 'policy_issued',
    partnerApp: resolvedInsurer,
    policyNumber: safePolicyNumber,
    quotedPremium: safePremium,
    ficEarnings: safeEarnings,
    nextExpiryDate: safeExpiry,
    idvAmount: safeIdv,
    planType: input.planType,
    addons: safeAddons,
    notes: clampStr(input.notes, 1000),
    hasPolicyDocument: true,
    hasUploadedDocument: Boolean(input.policyDocument || lead.hasUploadedDocument),
    policyDocumentName: resolvedDocName,
    policyDocumentMimeType: input.policyDocument?.mimeType || lead.policyDocumentMimeType || 'application/pdf',
    policyDocumentUploadedAt: input.policyDocument ? now : lead.policyDocumentUploadedAt || now,
    updatedAt: now,
  };

  const vehicleSummary = clampStr(
    `${lead.carMake} ${lead.carModel}${lead.carVariant ? ` ${lead.carVariant}` : ''} (${lead.fuelType}, ${lead.regYear})`,
    140
  );

  const policy: IssuedPolicy = {
    id: makeId('pol'),
    ownerId,
    leadId: lead.id,
    policyNumber: safePolicyNumber,
    customerName: clampStr(lead.customerName, 100),
    customerPhone: sanitizePhone(lead.customerPhone),
    regNumber: clampStr(lead.regNumber, 24),
    vehicleSummary,
    insurerName: resolvedInsurer,
    planType: input.planType,
    idvAmount: safeIdv,
    premiumAmount: safePremium,
    ficEarnings: safeEarnings,
    ncbPercent: lead.ncbPercent,
    issueDate: today,
    expiryDate: safeExpiry,
    pdfFileName: resolvedDocName,
    addons: safeAddons,
    sharedVia: input.sharedVia,
    createdAt: now,
    updatedAt: now,
  };

  return { updatedLead, policy, creditedDate: today };
}

export function buildNewClaimRecord(ownerId: string, input: NewClaimInput): InsuranceClaim {
  const now = new Date().toISOString();
  return {
    id: makeId('clm'),
    ownerId,
    claimRef: `CLM-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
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
    stage: 'docs_pending',
    docPolicyCopy: true,
    docRc: false,
    docDrivingLicence: false,
    docDamagePhotos: false,
    docRepairEstimate: false,
    surveyorNote: 'Initial claim intimation logged with customer. Sharing 5-document checklist.',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildLeadFromServiceCrossLead(
  ownerId: string,
  serviceLead: ServiceCrossLead
): InsuranceLead {
  const now = new Date().toISOString();
  const isExpired = serviceLead.daysToExpiry < 0;
  return {
    id: makeId('lead'),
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
    stage: 'new_details',
    source: 'Service-to-Insurance',
    referrerName: clampStr(serviceLead.serviceAdvisor, 100),
    referrerGarage: clampStr(serviceLead.garageName, 100),
    lockedRewardAmount: 0,
    partnerApp: '',
    idvAmount: 0,
    planType: 'Comprehensive',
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
    createdAt: now,
    updatedAt: now,
  };
}

export function sanitizeProfileUpdates(
  current: SupervisorProfile,
  updates: Pick<
    SupervisorProfile,
    'displayName' | 'employeeCode' | 'hubName' | 'phone' | 'preferredPartners'
  >
): SupervisorProfile {
  return {
    ...current,
    displayName: clampStr(updates.displayName, 100) || current.displayName,
    employeeCode: clampStr(updates.employeeCode, 32),
    hubName: clampStr(updates.hubName, 100),
    phone: clampStr(updates.phone, 20),
    preferredPartners: updates.preferredPartners
      .filter((p) => PARTNER_APPS.includes(p))
      .slice(0, 6),
    updatedAt: new Date().toISOString(),
  };
}
