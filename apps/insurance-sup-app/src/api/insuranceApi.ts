import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';
import {
  AppPreferences,
  DEFAULT_NOTIFICATION_PREFS,
  DailyReport,
  DeskHealth,
  DeskNotification,
  GarageCrossLead,
  InsuranceClaim,
  InsuranceLead,
  NotificationCategory,
  NotificationPreferences,
  PolicyDocument,
  StaffReferral,
  SupervisorProfile,
  getTodayISO,
  mapBackendStatusToStage,
  mapStageToBackendStatus,
} from '../types/insurance';
import {
  SEED_CLAIMS,
  SEED_GARAGE_LEADS,
  SEED_LEADS,
  SEED_NOTIFICATIONS,
  SEED_PROFILE,
  SEED_REFERRALS,
  SEED_REPORTS,
} from '../data/seedData';
import { arrayBufferToBase64, sanitizeFileName, saveBase64DocumentToCache } from '../utils/fileUtils';

export { API_BASE_URL };

const STORAGE_KEYS = {
  token: '@fic_ins_token',
  profile: '@fic_ins_profile',
  leads: '@fic_ins_leads',
  reports: '@fic_ins_reports',
  claims: '@fic_ins_claims',
  referrals: '@fic_ins_referrals',
  garageLeads: '@fic_ins_garage_leads',
  notifications: '@fic_ins_notifications',
  notificationPrefs: '@fic_ins_notification_prefs',
  preferences: '@fic_ins_preferences',
};

export interface ApiResult<T> {
  success: boolean;
  message: string;
  data: T;
  offline?: boolean;
  status?: number;
}

async function getToken(): Promise<string | null> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.token);
    if (!token || token.startsWith('offline-')) return null;
    return token;
  } catch {
    return null;
  }
}

export async function saveSession(token: string, profile: SupervisorProfile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.token, token);
  await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
}

export async function saveProfileLocal(profile: SupervisorProfile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.token);
  await AsyncStorage.removeItem(STORAGE_KEYS.profile);
}

export async function loadSession(): Promise<{ token: string | null; profile: SupervisorProfile | null }> {
  try {
    const [token, rawProfile] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.token),
      AsyncStorage.getItem(STORAGE_KEYS.profile),
    ]);
    const validToken = token && !token.startsWith('offline-') ? token : null;
    return {
      token: validToken,
      profile: rawProfile ? (JSON.parse(rawProfile) as SupervisorProfile) : null,
    };
  } catch {
    return { token: null, profile: null };
  }
}

export async function loadPreferences(): Promise<AppPreferences> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.preferences);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        darkMode: Boolean(parsed?.darkMode),
        compact: Boolean(parsed?.compact),
      };
    }
  } catch {
    // ignore corrupted cache
  }
  return { darkMode: false, compact: false };
}

export async function savePreferences(prefs: AppPreferences): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(prefs)).catch(() => {});
}

export async function loadLocalCollection<T>(
  key: 'claims' | 'referrals' | 'garageLeads' | 'leads' | 'reports' | 'notifications',
  fallback: T,
): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS[key]);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // fall through
  }
  return fallback;
}

export async function saveLocalCollection<T>(
  key: 'claims' | 'referrals' | 'garageLeads' | 'leads' | 'reports' | 'notifications',
  value: T,
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value)).catch(() => {});
}

export async function resetSampleOperationsData(): Promise<{
  leads: InsuranceLead[];
  claims: InsuranceClaim[];
  referrals: StaffReferral[];
  garageLeads: GarageCrossLead[];
  reports: DailyReport[];
  notifications: DeskNotification[];
}> {
  await Promise.all([
    saveLocalCollection('leads', SEED_LEADS),
    saveLocalCollection('claims', SEED_CLAIMS),
    saveLocalCollection('referrals', SEED_REFERRALS),
    saveLocalCollection('garageLeads', SEED_GARAGE_LEADS),
    saveLocalCollection('reports', SEED_REPORTS),
    saveLocalCollection('notifications', SEED_NOTIFICATIONS),
  ]);
  return {
    leads: SEED_LEADS,
    claims: SEED_CLAIMS,
    referrals: SEED_REFERRALS,
    garageLeads: SEED_GARAGE_LEADS,
    reports: SEED_REPORTS,
    notifications: SEED_NOTIFICATIONS,
  };
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 20000,
  retries = 0,
): Promise<ApiResult<T>> {
  const token = await getToken();
  const isTransientGateway = (status: number) => status === 502 || status === 503 || status === 504;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        if (isTransientGateway(response.status) && attempt < retries) {
          clearTimeout(timer);
          await new Promise(resolve => setTimeout(resolve, 1500));
          continue;
        }
        const fallbackMsg = isTransientGateway(response.status)
          ? `Server is waking up or temporarily unavailable (${response.status}). Please wait a few seconds and try again.`
          : `Request failed (${response.status})`;
        return {
          success: false,
          status: response.status,
          message: json?.message || fallbackMsg,
          data: null as unknown as T,
          offline: false,
        };
      }
      return {
        success: json?.success ?? true,
        status: response.status,
        message: json?.message || 'OK',
        data: (json?.data ?? json) as T,
        offline: false,
      };
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError';
      if (isAbort && attempt < retries) {
        clearTimeout(timer);
        await new Promise(resolve => setTimeout(resolve, 1500));
        continue;
      }
      return {
        success: false,
        message: isAbort
          ? 'Server took too long to respond (it may be waking up). Please wait a few seconds and retry.'
          : 'Unable to reach the server. Check your internet connection.',
        data: null as unknown as T,
        offline: true,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    success: false,
    message: 'Unable to reach the server. Please retry.',
    data: null as unknown as T,
    offline: true,
  };
}

function normalizeLead(raw: any): InsuranceLead {
  const docs = raw?.docs && typeof raw.docs === 'object' ? raw.docs : {};
  const details = raw?.policyDetails && typeof raw.policyDetails === 'object' ? raw.policyDetails : {};
  const reg = String(
    raw?.vehicleRegNo || raw?.regNumber || raw?.registrationNumber || raw?.vehicleReg || '',
  ).toUpperCase();
  const phone = String(raw?.customerPhone || raw?.phone || raw?.mobile || '');
  const insurer = String(
    raw?.insurerName || raw?.insurer || details?.insurerPartner || raw?.partnerInsurer || '',
  );
  const addOnsRaw = Array.isArray(raw?.addons)
    ? raw.addons
    : Array.isArray(raw?.addOns)
    ? raw.addOns
    : Array.isArray(details?.addOns)
    ? details.addOns
    : [];
  const docName =
    raw?.policyDocumentName ||
    docs?.issuedPolicyFileName ||
    raw?.policyDocument?.fileName ||
    '';
  const docMime =
    raw?.policyDocumentMimeType ||
    docs?.issuedPolicyMimeType ||
    raw?.policyDocument?.mimeType ||
    'application/pdf';
  const docUploadedAt =
    raw?.policyDocumentUploadedAt ||
    docs?.issuedPolicyUploadedAt ||
    raw?.policyDocument?.uploadedAt ||
    undefined;
  const docUrl = docs?.issuedPolicyPdfUrl || raw?.policyDocument?.url || undefined;
  const hasDoc = Boolean(raw?.hasPolicyDocument || docName || docUrl);
  const policyDocument: PolicyDocument | null = docName
    ? {
        fileName: docName,
        mimeType: docMime,
        uploadedAt: docUploadedAt,
        url: docUrl,
      }
    : raw?.policyDocument || null;

  return {
    id: String(raw?._id || raw?.id || `INS-${Date.now()}`),
    leadCode: raw?.leadCode || String(raw?._id || raw?.id || ''),
    customerName: raw?.customerName || raw?.name || 'Customer',
    phone,
    email: raw?.email || '',
    regNumber: reg,
    carMake: raw?.carMake || raw?.make || '',
    carModel: raw?.carModel || raw?.model || '',
    carVariant: raw?.carVariant || raw?.variant || '',
    fuelType: raw?.fuelType || 'Petrol',
    regYear: String(raw?.regYear || raw?.vehicleDetails?.regYear || raw?.year || '2022'),
    rtoCode: String(raw?.rtoCode || raw?.vehicleDetails?.rto || reg.slice(0, 5) || 'KA-01').toUpperCase(),
    policyType: raw?.policyType || raw?.inquiryType || 'Renewal',
    previousExpiryDate: raw?.previousExpiryDate || details?.prevExpiryDate || raw?.expiryDate || '',
    claimMadeLastYear: Boolean(raw?.claimMadeLastYear ?? details?.claimMade),
    ncbPercent: Number(raw?.ncbPercent ?? details?.ncbPercent ?? 0),
    source: raw?.source || 'Website Quote Form',
    stage: mapBackendStatusToStage(raw?.stage || raw?.status),
    insurer,
    planType: raw?.planType || 'Zero-Dep',
    idvAmount: raw?.idvAmount ? Number(raw.idvAmount) : undefined,
    addOns: addOnsRaw.map((x: any) => String(x)),
    quotedPremium: Number(raw?.quotedPremium ?? details?.quotedPremium ?? 0) || undefined,
    inspectionStatus: raw?.inspectionStatus || 'Not Required',
    otpCallCount: Number(raw?.otpCallCount ?? 0),
    otpCallNote: raw?.lastOtpNote || raw?.otpCallNote || '',
    policyNumber: raw?.policyNumber || details?.policyNumber || '',
    ficEarnings: Number(raw?.ficEarnings ?? details?.ficEarningsAmount ?? 0) || undefined,
    nextExpiryDate: raw?.nextExpiryDate || '',
    sharedVia: raw?.sharedVia || details?.sharedVia || 'Pending',
    policyDocument,
    hasPolicyDocument: hasDoc,
    hasUploadedDocument: Boolean(raw?.hasUploadedDocument),
    lockedRewardAmount: Number(raw?.lockedRewardAmount ?? 0) || undefined,
    referrerName:
      raw?.referrerName ||
      (typeof raw?.referredBy === 'object' ? raw?.referredBy?.name : undefined) ||
      '',
    referrerGarage: raw?.referrerGarage || '',
    referrerPhone:
      raw?.referrerPhone ||
      (typeof raw?.referredBy === 'object' ? raw?.referredBy?.phone : undefined) ||
      '',
    recordCategory: raw?.recordCategory === 'claim_assistance' ? 'claim_assistance' : 'policy_enquiry',
    notes: raw?.notes || '',
    createdAt: raw?.createdAt || new Date().toISOString(),
    updatedAt: raw?.updatedAt,
  };
}

function buildCreateLeadPayload(lead: Partial<InsuranceLead>): Record<string, any> {
  const cleanPhone = String(lead.phone || '').replace(/\D/g, '').slice(-10);
  const regNo = String(lead.regNumber || '').trim().toUpperCase();
  return {
    customerName: String(lead.customerName || '').trim(),
    customerPhone: cleanPhone,
    vehicleRegNo: regNo,
    carMake: String(lead.carMake || '').trim(),
    carModel: String(lead.carModel || '').trim(),
    carVariant: String(lead.carVariant || '').trim(),
    fuelType: lead.fuelType || 'Petrol',
    regYear: Number(lead.regYear || new Date().getFullYear()),
    rtoCode: String(lead.rtoCode || regNo.slice(0, 5) || '').trim().toUpperCase(),
    policyType: lead.policyType || 'Renewal',
    planType: lead.planType || 'Zero-Dep',
    previousExpiryDate: lead.previousExpiryDate || '',
    claimMadeLastYear: Boolean(lead.claimMadeLastYear),
    ncbPercent: lead.claimMadeLastYear ? 0 : Number(lead.ncbPercent ?? 0),
    source: lead.source || 'Website Quote Form',
    recordCategory: lead.recordCategory || 'policy_enquiry',
    notes: [
      lead.notes || '',
      lead.referrerName ? `Referrer: ${lead.referrerName}` : '',
      lead.referrerGarage ? `Workshop: ${lead.referrerGarage}` : '',
      lead.referrerPhone ? `Ref Phone: ${lead.referrerPhone}` : '',
      lead.lockedRewardAmount ? `Locked Reward: Rs.${lead.lockedRewardAmount}` : '',
    ]
      .filter(Boolean)
      .join(' | '),
  };
}

function buildUpdateLeadPayload(updates: Partial<InsuranceLead>): Record<string, any> {
  const payload: Record<string, any> = {};
  if (updates.stage !== undefined) {
    payload.status = mapStageToBackendStatus(updates.stage);
  }
  if (updates.insurer !== undefined) payload.insurerName = updates.insurer;
  if (updates.planType !== undefined) payload.planType = updates.planType;
  if (updates.idvAmount !== undefined) payload.idvAmount = Number(updates.idvAmount || 0);
  if (updates.quotedPremium !== undefined) payload.quotedPremium = Number(updates.quotedPremium || 0);
  if (updates.ficEarnings !== undefined) payload.ficEarnings = Number(updates.ficEarnings || 0);
  if (updates.policyNumber !== undefined) payload.policyNumber = updates.policyNumber;
  if (updates.nextExpiryDate !== undefined) payload.nextExpiryDate = updates.nextExpiryDate;
  if (updates.addOns !== undefined) payload.addons = updates.addOns;
  if (updates.otpCallNote !== undefined) payload.lastOtpNote = updates.otpCallNote;
  if (updates.inspectionStatus !== undefined) payload.inspectionStatus = updates.inspectionStatus;
  if (updates.notes !== undefined) payload.notes = updates.notes;
  if (updates.sharedVia !== undefined || updates.policyDocument?.fileName) {
    payload.policyDetails = {
      ...(updates.sharedVia !== undefined ? { sharedVia: updates.sharedVia } : {}),
      ...(updates.policyDocument?.fileName ? { pdfFileName: updates.policyDocument.fileName } : {}),
    };
  }
  return payload;
}

function normalizeDailyReport(raw: any): DailyReport {
  const dateStr = raw?.reportDate || getTodayISO();
  const deskStatusRaw = String(raw?.deskStatus || raw?.deskHealth || 'On Track');
  const deskHealth: DeskHealth =
    deskStatusRaw === 'Needs Attention' || deskStatusRaw === 'Urgent' ? deskStatusRaw : 'On Track';
  const summaryText = String(raw?.highlights || raw?.dailySummary || raw?.summary || '');
  const issuesText = String(raw?.adminActionRequired || raw?.issuesNeeded || raw?.issuesFlagged || 'None');

  return {
    id: String(raw?._id || raw?.id || `RPT-${dateStr}-${Date.now()}`),
    reportCode: raw?.reportCode || undefined,
    reportDate: dateStr,
    leadsHandled: Number(raw?.leadsHandled ?? raw?.metrics?.leadsHandled ?? raw?.newLeads ?? 0),
    otpCallsCompleted: Number(raw?.otpCallsCompleted ?? raw?.metrics?.otpCallsCompleted ?? 0),
    quotesShared: Number(raw?.quotesShared ?? raw?.metrics?.quotesShared ?? raw?.quotesSent ?? 0),
    policiesIssued: Number(raw?.policiesIssued ?? raw?.metrics?.policiesIssued ?? 0),
    claimsAssisted: Number(raw?.claimsAssisted ?? raw?.metrics?.claimsAssisted ?? 0),
    cashlessClaims: Number(raw?.cashlessClaims ?? raw?.metrics?.cashlessClaims ?? 0),
    reimbursementClaims: Number(raw?.reimbursementClaims ?? raw?.metrics?.reimbursementClaims ?? 0),
    serviceCrossLeadsContacted: Number(
      raw?.serviceCrossLeadsContacted ?? raw?.metrics?.serviceCrossLeadsContacted ?? 0,
    ),
    lapsedInspectionsPending: Number(
      raw?.lapsedInspectionsPending ?? raw?.metrics?.lapsedInspectionsPending ?? 0,
    ),
    renewalsExpiring7Days: Number(
      raw?.renewalsExpiring7Days ?? raw?.metrics?.renewalsExpiring7Days ?? 0,
    ),
    totalPremium: Number(raw?.totalPremium ?? raw?.metrics?.totalPremium ?? 0),
    totalFicEarnings: Number(raw?.totalFicEarnings ?? raw?.metrics?.totalFicEarnings ?? 0),
    referralRewardsCredited: Number(
      raw?.referralRewardsCredited ?? raw?.metrics?.referralRewardsCredited ?? 0,
    ),
    netFicEarnings: Number(raw?.netFicEarnings ?? raw?.metrics?.netFicEarnings ?? 0),
    deskHealth,
    bottleneckTags: Array.isArray(raw?.bottleneckTags) ? raw.bottleneckTags : [],
    highlights: summaryText,
    adminActionRequired: issuesText,
    urgentReview: Boolean(raw?.urgentReview || deskHealth === 'Urgent'),
    nextDayPlan: String(raw?.nextDayPlan || ''),
    remarks: String(raw?.remarks || ''),
    submittedAt: raw?.submittedAt || raw?.createdAt || new Date().toISOString(),
  };
}

const VALID_NOTIF_CATEGORIES: NotificationCategory[] = [
  'insurance',
  'alert',
  'payout',
  'approval',
  'notice',
  'service',
];

function mapNotifCategory(raw: any): NotificationCategory {
  const c = String(raw?.category || '').toLowerCase();
  if (VALID_NOTIF_CATEGORIES.includes(c as NotificationCategory)) {
    return c as NotificationCategory;
  }
  const t = String(raw?.title || raw?.message || raw?.body || '').toLowerCase();
  if (t.includes('pay') || t.includes('reward') || t.includes('commission')) return 'payout';
  if (t.includes('urgent') || t.includes('escalat') || t.includes('sla')) return 'alert';
  if (t.includes('approv') || t.includes('kyc') || t.includes('inspection')) return 'approval';
  if (t.includes('garage') || t.includes('service') || t.includes('qc')) return 'service';
  if (t.includes('policy') || t.includes('lead') || t.includes('otp') || t.includes('renewal')) return 'insurance';
  return 'notice';
}

function normalizeNotification(raw: any): DeskNotification {
  const pr = String(raw?.priority || 'normal').toLowerCase();
  return {
    id: String(raw?._id || raw?.id || `N-${Date.now()}`),
    title: String(raw?.title || 'Desk Notification'),
    message: String(raw?.message || raw?.body || ''),
    time: raw?.time
      ? String(raw.time)
      : raw?.createdAt
      ? new Date(raw.createdAt).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Just now',
    read: Boolean(raw?.isRead ?? raw?.read),
    category: mapNotifCategory(raw),
    priority: pr === 'urgent' ? 'urgent' : pr === 'high' ? 'high' : 'normal',
    senderName: raw?.senderName ? String(raw.senderName) : undefined,
    isSystemLive: Boolean(raw?.isSystemLive),
    actionPath: raw?.actionPath ? String(raw.actionPath) : undefined,
    fromBackend: Boolean(raw?.fromBackend ?? !String(raw?.id || '').startsWith('N-')),
  };
}

export async function loadLocalNotificationPrefs(): Promise<NotificationPreferences> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.notificationPrefs);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        pushEnabled: typeof parsed?.pushEnabled === 'boolean' ? parsed.pushEnabled : true,
        categories: {
          ...DEFAULT_NOTIFICATION_PREFS.categories,
          ...(parsed?.categories || {}),
        },
      };
    }
  } catch {
    // ignore corrupt cache
  }
  return { ...DEFAULT_NOTIFICATION_PREFS, categories: { ...DEFAULT_NOTIFICATION_PREFS.categories } };
}

export async function saveLocalNotificationPrefs(prefs: NotificationPreferences): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.notificationPrefs, JSON.stringify(prefs)).catch(() => {});
}

export async function loginSupervisor(
  identifier: string,
  password: string,
): Promise<ApiResult<{ token: string; user: SupervisorProfile }>> {
  const cleanId = identifier.trim();
  const isEmail = cleanId.includes('@');
  const normalizedId = isEmail ? cleanId.toLowerCase() : cleanId;
  const payload = {
    identifier: normalizedId,
    ...(isEmail ? { email: normalizedId } : { phone: normalizedId }),
    password,
  };
  const res = await requestJson<any>(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    25000,
    1,
  );

  if (res.success && res.data?.token) {
    const u = res.data.user || res.data;
    const role = String(u?.role || '').toLowerCase();
    if (role && role !== 'insurance_sup' && role !== 'admin' && role !== 'superadmin') {
      return {
        success: false,
        message: 'Access restricted to Insurance Supervisor accounts.',
        data: null as unknown as { token: string; user: SupervisorProfile },
      };
    }
    const existingProfile = (await loadSession()).profile;
    const profile: SupervisorProfile = {
      id: String(u?._id || u?.id || SEED_PROFILE.id),
      displayName: u?.name || u?.displayName || SEED_PROFILE.displayName,
      email: u?.email || cleanId,
      phone: u?.phone || existingProfile?.phone || SEED_PROFILE.phone,
      role: u?.role || 'insurance_sup',
      hubName: u?.assignedZone || u?.hubName || existingProfile?.hubName || SEED_PROFILE.hubName,
      employeeCode: u?.employeeCode || existingProfile?.employeeCode || SEED_PROFILE.employeeCode,
      preferredPartners: Array.isArray(u?.preferredPartners)
        ? u.preferredPartners
        : existingProfile?.preferredPartners || SEED_PROFILE.preferredPartners,
    };
    await saveSession(res.data.token, profile);
    return {
      success: true,
      message: 'Signed in successfully.',
      data: { token: res.data.token, user: profile },
    };
  }

  return {
    success: false,
    status: res.status,
    message: res.message || 'Invalid email/phone or password.',
    data: null as unknown as { token: string; user: SupervisorProfile },
    offline: res.offline,
  };
}

export async function updateSupervisorProfile(
  currentProfile: SupervisorProfile,
  updates: Pick<
    SupervisorProfile,
    'displayName' | 'phone' | 'hubName' | 'employeeCode' | 'preferredPartners'
  >,
): Promise<ApiResult<SupervisorProfile>> {
  const cleanPhone = String(updates.phone || '').replace(/\D/g, '').slice(-10);
  const res = await requestJson<any>('/auth/me/profile', {
    method: 'PUT',
    body: JSON.stringify({
      name: updates.displayName.trim(),
      ...(cleanPhone.length === 10 ? { phone: cleanPhone } : {}),
      assignedZone: updates.hubName.trim(),
    }),
  });

  if (res.success) {
    const u = res.data?.user || res.data || {};
    const merged: SupervisorProfile = {
      ...currentProfile,
      displayName: u?.name || updates.displayName.trim(),
      phone: u?.phone || cleanPhone || currentProfile.phone,
      hubName: u?.assignedZone || updates.hubName.trim(),
      employeeCode: updates.employeeCode.trim(),
      preferredPartners: updates.preferredPartners.slice(0, 6),
    };
    await saveProfileLocal(merged);
    return { success: true, message: 'Supervisor profile updated.', data: merged };
  }

  if (res.offline) {
    const merged: SupervisorProfile = { ...currentProfile, ...updates, phone: cleanPhone || updates.phone };
    await saveProfileLocal(merged);
    return {
      success: false,
      offline: true,
      message: 'Saved on device only. Reconnect to sync profile.',
      data: merged,
    };
  }

  return {
    success: false,
    status: res.status,
    message: res.message || 'Failed to update profile.',
    data: currentProfile,
    offline: false,
  };
}

export async function updateSupervisorPassword(
  currentPassword: string,
  newPassword: string,
): Promise<ApiResult<null>> {
  return requestJson<null>('/auth/me/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function fetchLeads(): Promise<ApiResult<InsuranceLead[]>> {
  const res = await requestJson<any>('/insurance/leads');
  if (res.success && Array.isArray(res.data)) {
    const list = res.data.map(normalizeLead);
    await saveLocalCollection('leads', list);
    return { success: true, message: res.message, data: list, offline: false };
  }
  if (res.offline) {
    const fallback = await loadLocalCollection<InsuranceLead[]>('leads', SEED_LEADS);
    return {
      success: false,
      message: res.message,
      data: fallback,
      offline: true,
    };
  }
  const cached = await loadLocalCollection<InsuranceLead[]>('leads', []);
  return {
    success: false,
    status: res.status,
    message: res.message || 'Failed to load leads.',
    data: cached,
    offline: false,
  };
}

export async function createLead(lead: Partial<InsuranceLead>): Promise<ApiResult<InsuranceLead | null>> {
  const payload = buildCreateLeadPayload(lead);
  const res = await requestJson<any>('/insurance/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (res.success && res.data) {
    return {
      success: true,
      message: 'Lead saved to live desk.',
      data: normalizeLead({ ...lead, ...res.data }),
      offline: false,
    };
  }
  if (res.offline) {
    const localLead = normalizeLead({
      ...lead,
      id: `LOCAL-${Date.now()}`,
      leadCode: `LOCAL-${String(Date.now()).slice(-4)}`,
    });
    return {
      success: false,
      offline: true,
      message: 'Offline: saved locally in device cache.',
      data: localLead,
    };
  }
  return {
    success: false,
    status: res.status,
    offline: false,
    message: res.message || 'Could not create lead.',
    data: null,
  };
}

export async function updateLead(
  id: string,
  updates: Partial<InsuranceLead>,
): Promise<ApiResult<InsuranceLead | null>> {
  const payload = buildUpdateLeadPayload(updates);
  const res = await requestJson<any>(`/insurance/leads/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  if (res.success && res.data) {
    return {
      success: true,
      message: 'Lead synced to live desk.',
      data: normalizeLead(res.data),
      offline: false,
    };
  }
  if (res.offline) {
    return {
      success: false,
      offline: true,
      message: 'Offline: change stored on device only.',
      data: normalizeLead({ id, ...updates }),
    };
  }
  return {
    success: false,
    status: res.status,
    offline: false,
    message: res.message || 'Failed to update lead on server.',
    data: null,
  };
}

export async function deleteLead(id: string): Promise<ApiResult<{ id: string } | null>> {
  if (id.startsWith('LOCAL-') || id.startsWith('INS-')) {
    return { success: true, message: 'Removed local lead.', data: { id }, offline: false };
  }
  return requestJson<{ id: string }>(`/insurance/leads/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadPolicyDocument(
  leadId: string,
  payload: {
    fileName: string;
    mimeType: string;
    base64Data: string;
    policyNumber?: string;
    insurerName?: string;
    nextExpiryDate?: string;
    quotedPremium?: number;
    ficEarnings?: number;
    markIssued?: boolean;
  },
): Promise<ApiResult<InsuranceLead | null>> {
  const res = await requestJson<any>(`/insurance/leads/${encodeURIComponent(leadId)}/document`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }, 30000);

  if (res.success) {
    const normalized = res.data ? normalizeLead(res.data) : null;
    return {
      success: true,
      message: 'Policy document uploaded successfully.',
      data: normalized,
      offline: false,
    };
  }
  return {
    success: false,
    status: res.status,
    offline: res.offline,
    message: res.message || 'Policy document upload failed.',
    data: null,
  };
}

export async function downloadPolicyDocument(
  leadId: string,
  fallbackFileName = 'Policy_Document.pdf',
): Promise<ApiResult<{ filePath: string; fileName: string; mimeType: string; base64Data: string } | null>> {
  const token = await getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(
      `${API_BASE_URL}/insurance/leads/${encodeURIComponent(leadId)}/document`,
      {
        method: 'GET',
        signal: controller.signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
    );
    clearTimeout(timer);

    if (!response.ok) {
      const errJson = await response.json().catch(() => null);
      return {
        success: false,
        status: response.status,
        offline: false,
        message: errJson?.message || `Document download failed (${response.status}).`,
        data: null,
      };
    }

    const mimeType = response.headers.get('content-type') || 'application/pdf';
    const disposition = response.headers.get('content-disposition') || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const fileName = sanitizeFileName(match?.[1] || fallbackFileName);
    const buffer = await response.arrayBuffer();
    const base64Data = arrayBufferToBase64(buffer);
    const filePath = await saveBase64DocumentToCache(fileName, base64Data);

    return {
      success: true,
      message: 'Policy document downloaded.',
      data: { filePath, fileName, mimeType, base64Data },
      offline: false,
    };
  } catch (err: any) {
    clearTimeout(timer);
    return {
      success: false,
      offline: true,
      message:
        err?.name === 'AbortError'
          ? 'Document download timed out.'
          : 'Unable to reach server to download document.',
      data: null,
    };
  }
}

export async function fetchDailyReports(): Promise<ApiResult<DailyReport[]>> {
  const res = await requestJson<any>('/insurance/daily-reports');
  if (res.success && Array.isArray(res.data)) {
    const list = res.data.map(normalizeDailyReport);
    await saveLocalCollection('reports', list);
    return { success: true, message: res.message, data: list, offline: false };
  }

  // Fallback to legacy admin-reports route only if daily-reports returned 404
  if (res.status === 404) {
    const legacy = await requestJson<any>('/insurance/admin-reports');
    if (legacy.success && Array.isArray(legacy.data)) {
      const list = legacy.data.map(normalizeDailyReport);
      await saveLocalCollection('reports', list);
      return { success: true, message: legacy.message, data: list, offline: false };
    }
  }

  if (res.offline) {
    const cached = await loadLocalCollection<DailyReport[]>('reports', SEED_REPORTS);
    return { success: false, offline: true, message: res.message, data: cached };
  }

  const cached = await loadLocalCollection<DailyReport[]>('reports', []);
  return { success: false, status: res.status, offline: false, message: res.message, data: cached };
}

export async function fetchDailyReportMetrics(
  reportDate?: string,
): Promise<ApiResult<Partial<DailyReport> | null>> {
  const qs = reportDate ? `?reportDate=${encodeURIComponent(reportDate)}` : '';
  const res = await requestJson<any>(`/insurance/daily-reports/metrics${qs}`);
  if (res.success && res.data) {
    return { success: true, message: res.message, data: res.data, offline: false };
  }
  return { success: false, status: res.status, message: res.message, data: null, offline: res.offline };
}

export async function submitDailyReport(report: DailyReport): Promise<ApiResult<DailyReport | null>> {
  const summaryParts = [
    report.highlights ? `Highlights: ${report.highlights}` : '',
    report.nextDayPlan ? `Next Day Plan: ${report.nextDayPlan}` : '',
    report.bottleneckTags?.length ? `Bottlenecks: ${report.bottleneckTags.join(', ')}` : '',
    report.remarks ? `Remarks: ${report.remarks}` : '',
  ].filter(Boolean);

  const payload = {
    reportDate: report.reportDate,
    deskStatus: report.urgentReview ? 'Urgent' : report.deskHealth,
    dailySummary: summaryParts.join('\n'),
    issuesNeeded: report.adminActionRequired || '',
  };

  const res = await requestJson<any>('/insurance/daily-reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (res.success) {
    const saved = res.data
      ? {
          ...report,
          ...normalizeDailyReport(res.data),
          highlights: report.highlights,
          adminActionRequired: report.adminActionRequired,
          nextDayPlan: report.nextDayPlan,
          bottleneckTags: report.bottleneckTags,
          remarks: report.remarks,
          urgentReview: report.urgentReview,
        }
      : report;
    return { success: true, message: 'Daily report submitted to Main Admin.', data: saved, offline: false };
  }

  if (res.offline) {
    return {
      success: false,
      offline: true,
      message: 'Offline: report saved locally on device.',
      data: report,
    };
  }

  return {
    success: false,
    status: res.status,
    offline: false,
    message: res.message || 'Failed to submit daily report.',
    data: null,
  };
}

export async function fetchNotifications(): Promise<
  ApiResult<DeskNotification[]> & {
    meta?: {
      preferences?: NotificationPreferences;
      pushConfigured?: boolean;
      registeredDeviceCount?: number;
      backendSource?: string;
    };
  }
> {
  const res = await requestJson<any>('/notifications?includeAll=true');
  const rawItems = Array.isArray(res.data?.items)
    ? res.data.items
    : Array.isArray(res.data)
    ? res.data
    : null;

  if (res.success && rawItems) {
    const items = rawItems.map(r => normalizeNotification({ ...r, fromBackend: true }));
    await saveLocalCollection('notifications', items);
    return {
      success: true,
      message: res.message,
      data: items,
      offline: false,
      meta: {
        preferences: res.data?.preferences,
        pushConfigured: Boolean(res.data?.pushConfigured),
        registeredDeviceCount: Number(res.data?.registeredDeviceCount ?? 0),
        backendSource: String(res.data?.backendSource || 'live_api'),
      },
    };
  }

  if (res.offline) {
    const fallback = await loadLocalCollection<DeskNotification[]>('notifications', SEED_NOTIFICATIONS);
    return { success: false, offline: true, message: res.message, data: fallback };
  }

  const cached = await loadLocalCollection<DeskNotification[]>('notifications', []);
  return { success: false, status: res.status, offline: false, message: res.message, data: cached };
}

export async function markNotificationRead(id: string): Promise<ApiResult<null>> {
  if (id.startsWith('N-')) {
    return { success: true, message: 'Marked read locally.', data: null, offline: false };
  }
  return requestJson<null>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function markAllNotificationsRead(): Promise<ApiResult<any>> {
  return requestJson<any>('/notifications/read-all', { method: 'PATCH' });
}

export async function saveNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<ApiResult<any>> {
  await saveLocalNotificationPrefs(preferences);
  return requestJson<any>('/notifications/preferences', {
    method: 'PATCH',
    body: JSON.stringify({
      pushEnabled: preferences.pushEnabled,
      categories: preferences.categories,
    }),
  });
}

export async function registerPushToken(token: string): Promise<ApiResult<any>> {
  return requestJson<any>('/notifications/device-token', {
    method: 'POST',
    body: JSON.stringify({ token, platform: 'android', app: 'insurance_sup' }),
  });
}

export async function removePushToken(token: string): Promise<ApiResult<any>> {
  return requestJson<any>('/notifications/device-token', {
    method: 'DELETE',
    body: JSON.stringify({ token }),
  });
}

export async function sendTestPush(category: NotificationCategory = 'insurance'): Promise<ApiResult<any>> {
  return requestJson<any>('/notifications/test-push', {
    method: 'POST',
    body: JSON.stringify({ category }),
  });
}
