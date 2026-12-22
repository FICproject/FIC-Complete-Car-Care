import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { RefreshCw, Plus, ShieldAlert, BarChart3, ArrowUpRight, ClipboardList, FileCheck2, Clock, Car, Wallet } from 'lucide-react';
import { api, useTheme, portalRealtime } from '@cccp/shared-ui';
import {
  clampStr,
  getTodayISO,
  sanitizeAddons,
  sanitizePhone,
  type DailyAdminReport,
  type InsuranceLead,
  type IssuedPolicy,
  type LeadSource,
  type LeadStage,
  type NavTabId,
  type ReferralRewardLedger,
  type SupervisorProfile,
} from './types/insurance';
import {
  buildIssuedPolicyRecords,
  buildLeadFromServiceCrossLead,
  buildNewClaimRecord,
  buildNewLeadRecord,
  createSampleOperationsStore,
  loadPortalStore,
  loadSavedSession,
  makeId,
  sanitizeProfileUpdates,
  savePortalStore,
  saveSession,
  type PortalDataStore,
} from './services/insuranceStore';
import { NewLeadModal } from './modals/NewLeadModal';
import { NewClaimModal } from './modals/NewClaimModal';
import { LeadsOtpQueueView } from './views/LeadsOtpQueueView';
import { PolicyVaultView } from './views/PolicyVaultView';
import { ClaimAssistanceView } from './views/ClaimAssistanceView';
import { ReferralsView } from './views/ReferralsView';
import { ServiceLeadsView } from './views/ServiceLeadsView';
import { AdvisorToolView } from './views/AdvisorToolView';
import { DailyReportsView } from './views/DailyReportsView';
import { ProfileView } from './views/ProfileView';

function mapBackendStatusToStage(status?: string): LeadStage {
  switch (status) {
    case 'policy_issued':
      return 'policy_issued';
    case 'payment_completed':
      return 'payment_completed';
    case 'quoted':
    case 'quote_sent':
      return 'quote_shared';
    case 'otp_pending':
    case 'call_for_otp':
      return 'call_for_otp';
    case 'contacted':
    case 'filling_in_app':
    case 'details_collected':
      return 'filling_in_app';
    default:
      return 'new_details';
  }
}

function mapStageToBackendStatus(stage?: LeadStage): string {
  switch (stage) {
    case 'policy_issued':
      return 'policy_issued';
    case 'payment_completed':
      return 'payment_completed';
    case 'quote_shared':
      return 'quoted';
    case 'call_for_otp':
      return 'call_for_otp';
    case 'filling_in_app':
      return 'filling_in_app';
    default:
      return 'new';
  }
}

function mapBackendSourceToUi(source?: string, hasTech?: boolean): LeadSource {
  if (hasTech || source === 'technician_referral' || source === 'Technician Referral') {
    return 'Technician Referral';
  }
  if (source === 'service_cross_lead' || source === 'Service-to-Insurance') {
    return 'Service-to-Insurance';
  }
  return 'Website Quote Form';
}

function normalizeServerLead(raw: any, ownerId: string): {
  lead: InsuranceLead;
  referral?: ReferralRewardLedger;
  policy?: IssuedPolicy;
} {
  const makeModel = String(
    raw.vehicleDetails?.makeModelVariant || raw.vehicleMakeModel || raw.vehicleModel || raw.vehicle || ''
  ).trim();
  const parts = makeModel.split(/\s+/).filter(Boolean);
  const carMake = raw.carMake || parts[0] || 'Car';
  const carModel = raw.carModel || parts.slice(1).join(' ') || 'Vehicle';
  const stage = mapBackendStatusToStage(raw.status);
  const techName = raw.referredByTechId?.name || raw.referredBy?.name || raw.referrerName || '';
  const garageName = raw.franchiseId?.garageName || raw.referrerGarage || '';
  const isTechRef = Boolean(raw.referredByTechId || raw.referrerRole === 'technician');
  const source = mapBackendSourceToUi(raw.source, isTechRef);
  const lockedReward = Number(raw.lockedRewardAmount || 0);
  const now = raw.updatedAt || raw.createdAt || new Date().toISOString();
  const resolvedRegNo = String(raw.vehicleRegNo || raw.vehicleReg || raw.regNumber || 'NEW CAR').toUpperCase();
  const rawPolType = String(raw.policyType || raw.inquiryType || '').toLowerCase();
  const resolvedPolicyType =
    rawPolType === 'new car' || rawPolType === 'new_car'
      ? 'New Car'
      : rawPolType === 'expired'
      ? 'Expired'
      : 'Renewal';
  const rawPlan = String(raw.planType || raw.policyDetails?.policyType || '').toLowerCase();
  const resolvedPlanType =
    rawPlan === 'zero-dep' || rawPlan === 'zero_dep'
      ? 'Zero-Dep'
      : rawPlan === 'standalone od' || rawPlan === 'standalone_od'
      ? 'Standalone OD'
      : rawPlan === 'third-party' || rawPlan === 'third_party'
      ? 'Third-Party'
      : 'Comprehensive';
  const resolvedInsurer = raw.insurerName || raw.policyDetails?.insurerPartner || raw.partnerApp || '';
  const resolvedPremium = Number(raw.quotedPremium || raw.policyDetails?.quotedPremium || raw.premiumAmount || 0);
  const resolvedPolicyNumber = raw.policyNumber || raw.policyDetails?.policyNumber || '';
  const resolvedNcb = raw.claimMadeLastYear || raw.policyDetails?.claimMade
    ? 0
    : Number(raw.ncbPercent ?? raw.policyDetails?.ncbPercent ?? 25);

  const lead: InsuranceLead = {
    id: String(raw._id || raw.leadCode || makeId('lead')),
    ownerId,
    customerName: clampStr(raw.customerName || 'Customer', 100),
    customerPhone: sanitizePhone(raw.customerPhone || ''),
    regNumber: clampStr(resolvedRegNo, 24),
    carMake,
    carModel,
    carVariant: raw.carVariant || '',
    fuelType: (raw.fuelType as any) || 'Petrol',
    regYear: Number(raw.regYear || raw.vehicleDetails?.regYear || 2023),
    rtoCode: String(raw.rtoCode || raw.vehicleDetails?.rto || resolvedRegNo.slice(0, 5) || 'KA-01').toUpperCase(),
    policyType: resolvedPolicyType,
    previousExpiryDate: raw.previousExpiryDate || raw.policyDetails?.prevExpiryDate || '',
    claimMadeLastYear: Boolean(raw.claimMadeLastYear || raw.policyDetails?.claimMade),
    ncbPercent: resolvedNcb,
    stage,
    source,
    referrerName: isTechRef ? techName : '',
    referrerGarage: isTechRef ? garageName : '',
    lockedRewardAmount: lockedReward,
    partnerApp: resolvedInsurer as any,
    idvAmount: Number(raw.idvAmount || 0),
    planType: resolvedPlanType,
    addons:
      Array.isArray(raw.addons) && raw.addons.length > 0
        ? raw.addons
        : Array.isArray(raw.policyDetails?.addOns) && raw.policyDetails.addOns.length > 0
        ? raw.policyDetails.addOns
        : [],
    otpCallCount: Number(raw.otpCallCount || 0),
    lastOtpNote: raw.lastOtpNote || '',
    inspectionStatus: raw.inspectionStatus || (resolvedPolicyType === 'Expired' ? 'Photos Requested' : 'Not Required'),
    quotedPremium: resolvedPremium,
    policyNumber: resolvedPolicyNumber,
    ficEarnings: Number(raw.ficEarnings || raw.policyDetails?.ficEarningsAmount || 0),
    nextExpiryDate: raw.nextExpiryDate || '',
    notes: raw.notes || '',
    paymentStatus: raw.paymentStatus === 'paid' ? 'paid' : 'unpaid',
    paidAmount: Number(raw.paidAmount || 0),
    paymentMethod: raw.paymentMethod || '',
    paymentTransactionId: raw.paymentTransactionId || '',
    paidAt: raw.paidAt || null,
    hasPolicyDocument: Boolean(raw.hasPolicyDocument || stage === 'policy_issued'),
    hasUploadedDocument: Boolean(raw.hasUploadedDocument),
    policyDocumentName: raw.policyDocumentName || raw.docs?.issuedPolicyFileName || '',
    policyDocumentMimeType: raw.policyDocumentMimeType || raw.docs?.issuedPolicyMimeType || '',
    policyDocumentUploadedAt: raw.policyDocumentUploadedAt || raw.docs?.issuedPolicyUploadedAt || null,
    createdAt: raw.createdAt || now,
    updatedAt: now,
  };

  let referral: ReferralRewardLedger | undefined;
  if (source === 'Technician Referral' || lockedReward > 0) {
    referral = {
      id: `ref_${lead.id}`,
      ownerId,
      leadId: lead.id,
      technicianName: techName || 'Workshop Technician',
      technicianPhone: raw.referredByTechId?.phone || raw.referredBy?.phone || '—',
      garageName: garageName || 'FIC Partner Workshop',
      customerName: lead.customerName,
      regNumber: lead.regNumber,
      leadStage: stage,
      rewardAmount: lockedReward || 500,
      payoutStatus: stage === 'policy_issued' ? 'credited' : 'locked',
      creditedDate: stage === 'policy_issued' ? String(now).split('T')[0] : '',
      createdAt: lead.createdAt,
      updatedAt: now,
    };
  }

  let policy: IssuedPolicy | undefined;
  if (stage === 'policy_issued' && (resolvedPolicyNumber || resolvedPremium)) {
    policy = {
      id: `pol_${lead.id}`,
      ownerId,
      leadId: lead.id,
      policyNumber: resolvedPolicyNumber || `POL-${lead.id.slice(-6).toUpperCase()}`,
      customerName: lead.customerName,
      customerPhone: lead.customerPhone,
      regNumber: lead.regNumber,
      vehicleSummary: `${carMake} ${carModel} (${lead.fuelType}, ${lead.regYear})`,
      insurerName: (resolvedInsurer || 'ACKO') as any,
      planType: lead.planType,
      idvAmount: lead.idvAmount,
      premiumAmount: resolvedPremium || 14500,
      ficEarnings: lead.ficEarnings || Math.round((resolvedPremium || 14500) * 0.12),
      ncbPercent: lead.ncbPercent,
      issueDate: String(now).split('T')[0],
      expiryDate: lead.nextExpiryDate || '2027-12-14',
      pdfFileName: `${lead.regNumber.replace(/\s+/g, '_')}_Policy.pdf`,
      addons: lead.addons,
      sharedVia: 'WhatsApp & Email',
      createdAt: lead.createdAt,
      updatedAt: now,
    };
  }

  return { lead, referral, policy };
}

export function InsuranceWorkspace({
  externalTab = 'overview',
  user,
  onNavigatePath,
}: {
  externalTab?: any;
  user?: any;
  onNavigatePath?: (path: string) => void;
}) {
  const defaultProfile: SupervisorProfile = {
    uid: user?._id || 'sup-meera',
    displayName: user?.name || 'Meera Deshmukh',
    email: user?.email || 'insurancesup@ficcccp.in',
    employeeCode: 'FIC-SUP-INS',
    hubName: user?.assignedZone || 'Bengaluru Metro',
    phone: user?.phone || '9000000004',
    role: 'insurance_sup',
    preferredPartners: ['ACKO', 'ICICI Lombard', 'HDFC ERGO', 'Bajaj Allianz'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const [profile, setProfile] = useState<SupervisorProfile | null>(() => loadSavedSession() || defaultProfile);
  const [store, setStore] = useState<PortalDataStore>(() => {
    const saved = loadSavedSession() || defaultProfile;
    return loadPortalStore(saved.uid, saved.displayName);
  });
  const [syncing, setSyncing] = useState(false);

  const [activeTab, setActiveTab] = useState<any>(externalTab);
  useEffect(() => {
    if (externalTab) setActiveTab(externalTab);
  }, [externalTab]);

  const goToTab = (tabId: string, routePath: string) => {
    if (onNavigatePath) {
      onNavigatePath(routePath);
    } else {
      setActiveTab(tabId);
    }
  };

  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const { isDark: darkMode, toggleTheme } = useTheme();
  const [compact, setCompact] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fic_density') === 'compact';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const syncFromBackend = useCallback(async () => {
    if (!profile) return;
    setSyncing(true);
    try {
      const [leadsRes, adminReportsRes, dailyReportsRes] = await Promise.all([
        api.get('/insurance/leads').catch(() => null),
        api.get('/insurance/admin-reports').catch(() => null),
        api.get('/insurance/daily-reports').catch(() => null),
      ]);

      const leadsOk = leadsRes && Array.isArray(leadsRes?.data);
      const adminReportsOk = adminReportsRes && Array.isArray(adminReportsRes?.data);
      const dailyReportsOk = dailyReportsRes && Array.isArray(dailyReportsRes?.data);
      if (!leadsOk && !adminReportsOk && !dailyReportsOk) return;

      const rawLeads = leadsOk ? leadsRes.data : [];
      const normalized = rawLeads.map((r: any) => normalizeServerLead(r, profile.uid));

      const rawReports = [
        ...(adminReportsOk ? adminReportsRes.data : []),
        ...(dailyReportsOk ? dailyReportsRes.data : []),
      ];

      setStore((prev) => {
        const nextLeads = leadsOk ? normalized.map((n) => n.lead) : prev.leads;
        const nextRefs = leadsOk
          ? (normalized.map((n) => n.referral).filter(Boolean) as ReferralRewardLedger[])
          : prev.referrals;
        const serverPolicies = leadsOk
          ? (normalized.map((n) => n.policy).filter(Boolean) as IssuedPolicy[])
          : [];
        const existingPolicyNos = new Set(serverPolicies.map((p) => p.policyNumber));
        const mergedPolicies = leadsOk
          ? [
              ...serverPolicies,
              ...prev.policies.filter((p) => !existingPolicyNos.has(p.policyNumber)),
            ]
          : prev.policies;

        const seenReportKeys = new Set<string>();
        const mappedServerReports = rawReports
          .map((r: any) => ({
            id: String(r._id || r.id || makeId('rep')),
            ownerId: profile.uid,
            reportDate: r.reportDate || getTodayISO(),
            reportPeriod: r.reportPeriod || 'daily',
            shiftSlot: r.shiftSlot || 'Full Day (09:30–18:30)',
            hubZone: r.hubZone || 'Bengaluru Metro',
            deskHealth:
              r.deskHealth ||
              (String(r.deskStatus || '').toLowerCase() === 'urgent'
                ? 'critical'
                : String(r.deskStatus || '').toLowerCase().includes('attention')
                ? 'attention'
                : 'on_track'),
            supervisorName: r.supervisorName || profile.displayName,
            leadsHandled: Number(r.leadsHandled ?? r.metrics?.leadsHandled ?? 0),
            otpCallsCompleted: Number(r.otpCallsCompleted ?? r.metrics?.otpCallsCompleted ?? 0),
            quotesShared: Number(r.quotesShared ?? r.metrics?.quotesShared ?? 0),
            policiesIssued: Number(r.policiesIssued ?? r.metrics?.policiesIssued ?? 0),
            claimsAssisted: Number(r.claimsAssisted ?? r.metrics?.claimsAssisted ?? 0),
            cashlessClaims: Number(r.cashlessClaims ?? r.metrics?.cashlessClaims ?? 0),
            reimbursementClaims: Number(r.reimbursementClaims ?? r.metrics?.reimbursementClaims ?? 0),
            serviceCrossLeadsContacted: Number(
              r.serviceCrossLeadsContacted ?? r.metrics?.serviceCrossLeadsContacted ?? 0
            ),
            lapsedInspectionsPending: Number(
              r.lapsedInspectionsPending ?? r.metrics?.lapsedInspectionsPending ?? 0
            ),
            renewalsExpiring7Days: Number(
              r.renewalsExpiring7Days ?? r.metrics?.renewalsExpiring7Days ?? 0
            ),
            totalPremium: Number(r.totalPremium ?? r.metrics?.totalPremium ?? 0),
            totalFicEarnings: Number(r.totalFicEarnings ?? r.metrics?.totalFicEarnings ?? 0),
            referralRewardsCredited: Number(
              r.referralRewardsCredited ?? r.metrics?.referralRewardsCredited ?? 0
            ),
            netFicEarnings: Number(r.netFicEarnings ?? r.metrics?.netFicEarnings ?? 0),
            topPartnerInsurer: r.topPartnerInsurer || 'ACKO',
            bottleneckTags: Array.isArray(r.bottleneckTags) ? r.bottleneckTags : [],
            highlights: r.highlights || r.dailySummary || r.summary || '',
            adminActionRequired: r.adminActionRequired || r.issuesNeeded || r.issuesFlagged || '',
            urgentAdminReview: Boolean(
              r.urgentAdminReview || String(r.deskStatus || '').toLowerCase() === 'urgent'
            ),
            nextDayPlan: r.nextDayPlan || '',
            remarks: r.remarks || '',
            submittedStatus: r.submittedStatus || r.status || 'submitted',
            createdAt: r.createdAt || new Date().toISOString(),
            updatedAt: r.updatedAt || new Date().toISOString(),
          }))
          .filter((r) => {
            if (seenReportKeys.has(r.id)) return false;
            seenReportKeys.add(r.id);
            return true;
          });

        const mergedReports =
          adminReportsOk || dailyReportsOk
            ? [
                ...mappedServerReports,
                ...prev.reports.filter((r) => !seenReportKeys.has(r.id)),
              ]
            : prev.reports;

        const next: PortalDataStore = {
          ...prev,
          leads: nextLeads,
          referrals: nextRefs,
          policies: mergedPolicies,
          reports: mergedReports,
        };
        savePortalStore(next);
        return next;
      });
    } finally {
      setSyncing(false);
    }
  }, [profile]);

  useEffect(() => {
    syncFromBackend();
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        syncFromBackend();
      }, 450);
    };
    const events = [
      'insurance:updated',
      'booking:updated',
      'payment:completed',
      'payment:updated',
      'payout:updated',
      'notification:created',
    ];
    const unsubs = events.map((ev) => portalRealtime.subscribe(ev, scheduleRefresh));
    const unsubResync = portalRealtime.onResync(scheduleRefresh);
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      unsubs.forEach((fn) => fn());
      unsubResync();
    };
  }, [syncFromBackend]);

  useEffect(() => {
    try {
      localStorage.setItem('fic_density', compact ? 'compact' : 'comfortable');
    } catch {
      // ignore
    }
  }, [compact]);

  const updateStore = (updater: (prev: PortalDataStore) => PortalDataStore) => {
    setStore((prev) => {
      const next = updater(prev);
      savePortalStore(next);
      return next;
    });
  };

  const handleResetSampleData = async () => {
    if (!profile) return;
    await syncFromBackend();
    showToast('Synced live leads, technician referrals, and customer applications.');
  };

  const totalEarnings = useMemo(
    () => store.policies.reduce((sum, p) => sum + (Number(p.ficEarnings) || 0), 0),
    [store.policies]
  );
  const openLeadsList = useMemo(
    () => store.leads.filter((l) => l.stage !== 'policy_issued'),
    [store.leads]
  );
  const renewalCount = useMemo(
    () => store.leads.filter((l) => l.policyType === 'Renewal' || l.policyType === 'Expired').length,
    [store.leads]
  );
  const openServiceLeads = useMemo(
    () => store.serviceLeads.filter((s) => s.status !== 'converted'),
    [store.serviceLeads]
  );

  if (!profile) return null;

  return (
    <div className="space-y-5">
      {(activeTab === 'overview' || activeTab === 'leads' || activeTab === 'dashboard') && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-bold text-slate-900 dark:text-white">Live Desk</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="font-mono tabular-nums">{store.leads.length} leads</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="font-mono tabular-nums">{store.policies.length} issued</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="font-mono tabular-nums">{store.claims.length} claims</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => syncFromBackend()}
              disabled={syncing}
              className="px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={14} strokeWidth={1.75} className={syncing ? 'animate-spin' : ''} />
              <span>{syncing ? 'Syncing...' : 'Sync Queue'}</span>
            </button>
            <button
              type="button"
              onClick={() => goToTab('reports', '/insurance-sup/reports')}
              className="px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BarChart3 size={14} strokeWidth={1.75} />
              <span>Daily Report</span>
            </button>
            <button
              type="button"
              onClick={() => setNewClaimOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShieldAlert size={14} strokeWidth={1.75} />
              <span>Log Claim</span>
            </button>
            <button
              type="button"
              onClick={() => setNewLeadOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B52F0] to-[#6E3FF3] hover:from-[#4F46E5] hover:to-[#5B21B6] text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus size={15} strokeWidth={2} />
              <span>New Lead</span>
            </button>
          </div>
        </div>
      )}

      <main className="w-full">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Workflow-Colored 4-Column Insurance Advisory KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => goToTab('leads', '/insurance-sup/leads')}
                className="text-left rounded-xl p-5 bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
                    Active Leads
                  </span>
                  <span className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <ClipboardList size={17} strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                    {openLeadsList.length}
                  </span>
                  <ArrowUpRight size={15} strokeWidth={1.75} className="text-indigo-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors" />
                </div>
                <div className="mt-1.5 text-xs font-medium text-indigo-900/75 dark:text-indigo-200/80 tabular-nums truncate">
                  {store.leads.length} total in queue
                </div>
              </button>

              <button
                type="button"
                onClick={() => goToTab('policies', '/insurance-sup/policies')}
                className="text-left rounded-xl p-5 bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Issued Policies
                  </span>
                  <span className="h-9 w-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <FileCheck2 size={17} strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                    {store.policies.length}
                  </span>
                  <ArrowUpRight size={15} strokeWidth={1.75} className="text-emerald-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors" />
                </div>
                <div className="mt-1.5 text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80 tabular-nums truncate">
                  ₹{totalEarnings.toLocaleString('en-IN')} earnings
                </div>
              </button>

              <button
                type="button"
                onClick={() => goToTab('renewals', '/insurance-sup/renewals')}
                className="text-left rounded-xl p-5 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 hover:border-amber-400 dark:hover:border-amber-600 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    Renewals &amp; Expiry
                  </span>
                  <span className="h-9 w-9 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                    <Clock size={17} strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                    {renewalCount + openServiceLeads.length}
                  </span>
                  <ArrowUpRight size={15} strokeWidth={1.75} className="text-amber-500 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors" />
                </div>
                <div className="mt-1.5 text-xs font-medium text-amber-900/75 dark:text-amber-200/80 tabular-nums truncate">
                  {openServiceLeads.length} from garages
                </div>
              </button>

              <button
                type="button"
                onClick={() => goToTab('claims', '/insurance-sup/claims')}
                className="text-left rounded-xl p-5 bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 hover:border-rose-400 dark:hover:border-rose-600 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-800 dark:text-rose-300">
                    Claims &amp; Referrals
                  </span>
                  <span className="h-9 w-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <ShieldAlert size={17} strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
                    {store.claims.length}
                  </span>
                  <ArrowUpRight size={15} strokeWidth={1.75} className="text-rose-400 group-hover:text-rose-700 dark:group-hover:text-rose-300 transition-colors" />
                </div>
                <div className="mt-1.5 text-xs font-medium text-rose-900/75 dark:text-rose-200/80 tabular-nums truncate">
                  {store.referrals.length} staff referrals
                </div>
              </button>
            </div>

            {/* Two-Column Action Dashboard */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left: Recent Leads Needing Action */}
              <div className="xl:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Leads Waiting for Follow-Up
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Call customers to confirm car details, share prices, and issue policies.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToTab('leads', '/insurance-sup/leads')}
                    className="px-3.5 py-2 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <span>Open Leads</span>
                    <ArrowUpRight size={14} strokeWidth={2} />
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {store.leads.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No insurance leads yet. Click <strong>New Lead</strong> to add one.
                    </div>
                  ) : (
                    store.leads.slice(0, 5).map((lead, idx) => (
                      <div
                        key={lead.id}
                        className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="font-mono text-sm font-extrabold text-black dark:text-white tabular-nums mt-0.5">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                              {lead.customerName}{' '}
                              <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300 ml-1">
                                {lead.regNumber}
                              </span>
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {lead.carMake} {lead.carModel} · {lead.customerPhone} · {lead.source}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                              lead.stage === 'policy_issued'
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                            }`}
                          >
                            {lead.stage.replace(/_/g, ' ')}
                          </span>
                          <button
                            type="button"
                            onClick={() => goToTab('leads', '/insurance-sup/leads')}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right: Garage Expiries & Quick Shortcuts */}
              <div className="xl:col-span-5 space-y-5">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Garage Cars With Expiring Insurance
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Customers currently visiting partner workshops.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToTab('service-leads', '/insurance-sup/service-leads')}
                      className="text-xs font-semibold text-[#5B52F0] dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
                    >
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {openServiceLeads.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        All garage cross-leads have been pulled into the leads queue.
                      </div>
                    ) : (
                      openServiceLeads.slice(0, 3).map((sl, idx) => (
                        <div key={sl.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="font-mono text-sm font-extrabold text-black dark:text-white tabular-nums mt-0.5">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {sl.customerName}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {sl.regNumber} · {sl.garageName}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => goToTab('service-leads', '/insurance-sup/service-leads')}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            Review
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Quick Shortcuts
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: 'Claims Desk', sub: `${store.claims.length} active`, icon: ShieldAlert, tab: 'claims', path: '/insurance-sup/claims' },
                      { label: 'Staff Referrals', sub: `${store.referrals.length} rewards`, icon: Wallet, tab: 'referrals', path: '/insurance-sup/referrals' },
                      { label: 'Garage Leads', sub: `${openServiceLeads.length} waiting`, icon: Car, tab: 'service-leads', path: '/insurance-sup/service-leads' },
                      { label: 'Daily Reports', sub: 'Send to Admin', icon: BarChart3, tab: 'reports', path: '/insurance-sup/reports' },
                    ].map((sc) => {
                      const ScIcon = sc.icon;
                      return (
                        <button
                          key={sc.path}
                          type="button"
                          onClick={() => goToTab(sc.tab, sc.path)}
                          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:bg-indigo-50/40 dark:hover:bg-slate-800/70 text-left transition-colors cursor-pointer"
                        >
                          <ScIcon size={17} strokeWidth={1.75} className="text-[#5B52F0] dark:text-indigo-400" />
                          <div className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                            {sc.label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {sc.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {(activeTab === 'leads' || activeTab === 'dashboard') && (
          <LeadsOtpQueueView
            leads={store.leads}
            referrals={store.referrals}
            loading={syncing}
            compact={compact}
            onToggleCompact={() => setCompact((prev) => !prev)}
            onOpenNewLead={() => setNewLeadOpen(true)}
            onSeedSampleData={handleResetSampleData}
            seeding={syncing}
            onUpdateLead={async (leadId, updates, linkedRefId) => {
              const now = new Date().toISOString();
              try {
                await api.put(`/insurance/leads/${leadId}`, {
                  status: updates.stage ? mapStageToBackendStatus(updates.stage) : undefined,
                  insurerName: updates.partnerApp,
                  planType: updates.planType,
                  addons: updates.addons,
                  quotedPremium: updates.quotedPremium,
                  idvAmount: updates.idvAmount,
                  inspectionStatus: updates.inspectionStatus,
                  notes: updates.notes,
                });
              } catch {
                // fallback to optimistic update if lead is local-only
              }
              updateStore((prev) => ({
                ...prev,
                leads: prev.leads.map((l) => {
                  if (l.id !== leadId) return l;
                  const sanitized: Partial<InsuranceLead> = { ...updates };
                  if (sanitized.customerName !== undefined)
                    sanitized.customerName = clampStr(sanitized.customerName, 100);
                  if (sanitized.customerPhone !== undefined)
                    sanitized.customerPhone = sanitizePhone(sanitized.customerPhone);
                  if (sanitized.addons !== undefined)
                    sanitized.addons = sanitizeAddons(sanitized.addons);
                  if (sanitized.notes !== undefined)
                    sanitized.notes = clampStr(sanitized.notes, 1000);
                  return { ...l, ...sanitized, updatedAt: now };
                }),
                referrals:
                  linkedRefId && updates.stage && updates.stage !== 'policy_issued'
                    ? prev.referrals.map((r) =>
                        r.id === linkedRefId
                          ? { ...r, leadStage: updates.stage!, updatedAt: now }
                          : r
                      )
                    : prev.referrals,
              }));
              showToast('Lead updated & synced live to customer.');
            }}
            onLogOtpCall={async (lead, params, linkedRefId) => {
              const now = new Date().toISOString();
              try {
                await api.put(`/insurance/leads/${lead.id}`, {
                  status: mapStageToBackendStatus(params.nextStage),
                  insurerName: params.partnerApp,
                  planType: params.planType,
                  addons: sanitizeAddons(params.addons),
                  quotedPremium: Number(params.quotedPremium) || 0,
                  idvAmount: Number(params.idvAmount) || 0,
                  lastOtpNote: params.lastOtpNote,
                  notes: params.notes,
                });
              } catch {
                // continue optimistic update
              }
              updateStore((prev) => ({
                ...prev,
                leads: prev.leads.map((l) =>
                  l.id === lead.id
                    ? {
                        ...l,
                        stage: params.nextStage,
                        otpCallCount: Math.min(100, (l.otpCallCount || 0) + 1),
                        lastOtpNote: clampStr(params.lastOtpNote, 400),
                        partnerApp: params.partnerApp,
                        idvAmount: Math.max(0, Number(params.idvAmount) || 0),
                        planType: params.planType,
                        addons: sanitizeAddons(params.addons),
                        quotedPremium: Math.max(0, Number(params.quotedPremium) || 0),
                        notes: clampStr(params.notes, 1000),
                        updatedAt: now,
                      }
                    : l
                ),
                referrals: linkedRefId
                  ? prev.referrals.map((r) =>
                      r.id === linkedRefId
                        ? { ...r, leadStage: params.nextStage, updatedAt: now }
                        : r
                    )
                  : prev.referrals,
              }));
              showToast('Live OTP call logged and synced.');
            }}
            onIssuePolicy={async (lead, input, linkedRef) => {
              let serverLead: any = null;
              try {
                const res: any = await api.put(`/insurance/leads/${lead.id}`, {
                  status: 'policy_issued',
                  insurerName: input.insurerName || lead.partnerApp || 'FIC Partner',
                  planType: input.planType || lead.planType,
                  addons: Array.isArray(input.addons) ? input.addons : lead.addons,
                  policyNumber: input.policyNumber,
                  quotedPremium: Number(input.premiumAmount) || 0,
                  ficEarnings: Number(input.ficEarnings) || 0,
                  idvAmount: Number(input.idvAmount) || 0,
                  nextExpiryDate: input.nextExpiryDate,
                  notes: input.notes,
                  policyDocument: input.policyDocument,
                });
                if (res?.success && res?.data) {
                  serverLead = res.data;
                }
              } catch {
                // fallback if local-only
              }
              const { updatedLead, policy, creditedDate } = buildIssuedPolicyRecords(
                profile.uid,
                lead,
                input
              );
              const mergedLead: InsuranceLead = serverLead
                ? {
                    ...updatedLead,
                    hasPolicyDocument: Boolean(serverLead.hasPolicyDocument ?? true),
                    hasUploadedDocument: Boolean(serverLead.hasUploadedDocument ?? Boolean(input.policyDocument)),
                    policyDocumentName: serverLead.policyDocumentName || updatedLead.policyDocumentName,
                    policyDocumentMimeType: serverLead.policyDocumentMimeType || updatedLead.policyDocumentMimeType,
                    policyDocumentUploadedAt: serverLead.policyDocumentUploadedAt || updatedLead.policyDocumentUploadedAt,
                  }
                : updatedLead;
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                leads: prev.leads.map((l) => (l.id === lead.id ? mergedLead : l)),
                policies: [policy, ...prev.policies.filter((p) => p.leadId !== lead.id)],
                referrals:
                  linkedRef && linkedRef.payoutStatus !== 'disbursed'
                    ? prev.referrals.map((r) =>
                        r.id === linkedRef.id
                          ? {
                              ...r,
                              leadStage: 'policy_issued',
                              payoutStatus: 'credited',
                              creditedDate,
                              updatedAt: now,
                            }
                          : r
                      )
                    : prev.referrals,
              }));
              showToast(
                input.policyDocument
                  ? 'Policy issued & car insurance document shared with customer.'
                  : linkedRef
                  ? 'Policy issued! Technician referral reward credited automatically.'
                  : 'Policy issued & synced to customer portal.'
              );
              syncFromBackend();
            }}
            onUploadPolicyDocument={async (lead, docPayload) => {
              const res: any = await api.post(`/insurance/leads/${lead.id}/document`, {
                fileName: docPayload.fileName,
                mimeType: docPayload.mimeType,
                base64Data: docPayload.base64Data,
                markIssued: true,
              });
              const updated = res?.data;
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                leads: prev.leads.map((l) =>
                  l.id === lead.id
                    ? {
                        ...l,
                        stage: 'policy_issued',
                        hasPolicyDocument: true,
                        hasUploadedDocument: true,
                        policyDocumentName: updated?.policyDocumentName || docPayload.fileName,
                        policyDocumentMimeType: updated?.policyDocumentMimeType || docPayload.mimeType,
                        policyDocumentUploadedAt: updated?.policyDocumentUploadedAt || now,
                        updatedAt: now,
                      }
                    : l
                ),
                policies: prev.policies.map((p) =>
                  p.leadId === lead.id
                    ? { ...p, pdfFileName: updated?.policyDocumentName || docPayload.fileName, updatedAt: now }
                    : p
                ),
              }));
              showToast('Car insurance document uploaded & available for customer download.');
              syncFromBackend();
            }}
            onDownloadPolicyDocument={async (lead) => {
              try {
                const token = localStorage.getItem('fic_token') || '';
                const res = await fetch(`/api/v1/insurance/leads/${lead.id}/document`, {
                  headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                if (!res.ok) {
                  throw new Error('Document is not available yet');
                }
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement('a');
                anchor.href = url;
                anchor.download =
                  lead.policyDocumentName || `${lead.regNumber.replace(/\s+/g, '_')}_Car_Insurance_Policy.pdf`;
                document.body.appendChild(anchor);
                anchor.click();
                anchor.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              } catch {
                showToast('Unable to download policy document.');
              }
            }}
            onDeleteLead={async (leadId) => {
              updateStore((prev) => ({
                ...prev,
                leads: prev.leads.filter((l) => l.id !== leadId),
              }));
              showToast('Lead removed from active view.');
            }}
          />
        )}

        {activeTab === ('renewals' as any) && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Renewal Reminders &amp; Expiry Queue{' '}
                  <span className="font-mono text-xs text-slate-500 tabular-nums ml-1">
                    ({store.leads.filter((l) => l.policyType === 'Renewal' || l.policyType === 'Expired').length})
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upcoming policy expiries and lapsed vehicles requiring immediate supervisor follow-up.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewLeadOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-[#0B2545] hover:bg-[#163A6B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus size={13} strokeWidth={1.75} />
                <span>Add Renewal Lead</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 w-14">S.No</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Vehicle &amp; Reg No.</th>
                    <th className="px-4 py-3">Policy &amp; Expiry</th>
                    <th className="px-4 py-3">Pipeline Stage</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {store.leads
                    .filter((l) => l.policyType === 'Renewal' || l.policyType === 'Expired')
                    .map((l, idx) => (
                      <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 font-mono font-extrabold text-black tabular-nums">{idx + 1}.</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{l.customerName}</div>
                          <div className="font-mono text-[11px] text-slate-500">{l.customerPhone}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-[#0B2545]">{l.regNumber}</div>
                          <div className="text-slate-500">{l.carMake} {l.carModel}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-semibold ${l.policyType === 'Expired' ? 'text-red-600' : 'text-amber-700'}`}>
                            {l.policyType}
                          </span>
                          <div className="text-slate-500 mt-0.5 tabular-nums">
                            Exp: {l.previousExpiryDate || 'N/A'} · NCB: {l.ncbPercent}%
                          </div>
                        </td>
                        <td className="px-4 py-3 capitalize font-medium text-slate-700">{l.stage.replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => goToTab('leads', '/insurance-sup/leads')}
                            className="px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#163A6B] text-white font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <span>Open in Leads</span>
                            <ArrowUpRight size={12} strokeWidth={1.75} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'policies' && (
          <PolicyVaultView
            policies={store.policies}
            loading={syncing}
            compact={compact}
            onUpdateShareMeta={async (policyId, updates) => {
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                policies: prev.policies.map((p) =>
                  p.id === policyId
                    ? {
                        ...p,
                        sharedVia: updates.sharedVia,
                        pdfFileName: clampStr(updates.pdfFileName, 160),
                        updatedAt: now,
                      }
                    : p
                ),
              }));
              showToast('Policy delivery status updated.');
            }}
          />
        )}

        {activeTab === 'claims' && (
          <ClaimAssistanceView
            claims={store.claims}
            loading={false}
            onOpenNewClaim={() => setNewClaimOpen(true)}
            onUpdateChecklist={async (claimId, docs) => {
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                claims: prev.claims.map((c) =>
                  c.id === claimId ? { ...c, ...docs, updatedAt: now } : c
                ),
              }));
              showToast('Claim document checklist updated.');
            }}
            onUpdateProgress={async (claimId, updates) => {
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                claims: prev.claims.map((c) =>
                  c.id === claimId
                    ? {
                        ...c,
                        stage: updates.stage,
                        claimType: updates.claimType,
                        partnerGarage: clampStr(updates.partnerGarage, 120),
                        estimatedAmount: Math.max(0, Number(updates.estimatedAmount) || 0),
                        surveyorNote: clampStr(updates.surveyorNote, 500),
                        updatedAt: now,
                      }
                    : c
                ),
              }));
              showToast('Claim progress saved.');
            }}
          />
        )}

        {activeTab === 'referrals' && (
          <ReferralsView
            referrals={store.referrals}
            loading={syncing}
            compact={compact}
            onMarkDisbursed={async (refId) => {
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                referrals: prev.referrals.map((r) =>
                  r.id === refId ? { ...r, payoutStatus: 'disbursed', updatedAt: now } : r
                ),
              }));
              showToast('Referral reward marked as disbursed.');
            }}
          />
        )}

        {activeTab === 'service-leads' && (
          <ServiceLeadsView
            serviceLeads={store.serviceLeads}
            loading={false}
            compact={compact}
            onConvertToLead={async (serviceLead) => {
              try {
                await api.post('/insurance/leads', {
                  customerName: serviceLead.customerName,
                  customerPhone: serviceLead.customerPhone,
                  vehicleRegNo: serviceLead.regNumber,
                  carMake: serviceLead.carMake,
                  carModel: serviceLead.carModel,
                  fuelType: serviceLead.fuelType || 'Petrol',
                  regYear: serviceLead.regYear || 2023,
                  policyType: 'Renewal',
                  planType: 'Zero-Dep',
                  source: 'Service-to-Insurance',
                  notes: `Converted from service booking ${serviceLead.bookingRef}`,
                });
              } catch {
                // fallback local
              }
              const newLead = buildLeadFromServiceCrossLead(profile.uid, serviceLead);
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                leads: [newLead, ...prev.leads],
                serviceLeads: prev.serviceLeads.map((s) =>
                  s.id === serviceLead.id
                    ? {
                        ...s,
                        status: 'converted',
                        convertedToLeadId: newLead.id,
                        updatedAt: now,
                      }
                    : s
                ),
              }));
              showToast(`${serviceLead.regNumber} pulled into Insurance Leads.`);
              syncFromBackend();
              goToTab('leads', '/insurance-sup/leads');
            }}
            onUpdateStatus={async (id, status) => {
              const now = new Date().toISOString();
              updateStore((prev) => ({
                ...prev,
                serviceLeads: prev.serviceLeads.map((s) =>
                  s.id === id ? { ...s, status, updatedAt: now } : s
                ),
              }));
              showToast('Service cross-lead status updated.');
            }}
          />
        )}

        {activeTab === 'advisor' && <AdvisorToolView />}

        {activeTab === 'reports' && (
          <DailyReportsView
            leads={store.leads}
            policies={store.policies}
            claims={store.claims}
            referrals={store.referrals}
            serviceLeads={store.serviceLeads}
            reports={store.reports}
            supervisorName={profile.displayName}
            defaultHubZone={profile.hubName || 'Bengaluru Metro'}
            loading={syncing}
            onSubmitDailyReport={async (payload) => {
              const now = new Date().toISOString();
              const gross = Math.max(0, Math.round(payload.totalFicEarnings));
              const refCred = Math.max(0, Math.round(payload.referralRewardsCredited));
              const reportPayload: DailyAdminReport = {
                id: makeId('rep'),
                ownerId: profile.uid,
                reportDate: clampStr(payload.reportDate || getTodayISO(), 20),
                reportPeriod: payload.reportPeriod || 'daily',
                shiftSlot: clampStr(payload.shiftSlot || 'Full Day (09:30–18:30)', 60),
                hubZone: clampStr(payload.hubZone || profile.hubName || 'Bengaluru Metro', 100),
                deskHealth: payload.deskHealth || 'on_track',
                supervisorName: clampStr(payload.supervisorName, 100),
                leadsHandled: Math.max(0, Math.round(payload.leadsHandled)),
                otpCallsCompleted: Math.max(0, Math.round(payload.otpCallsCompleted)),
                quotesShared: Math.max(0, Math.round(payload.quotesShared)),
                policiesIssued: Math.max(0, Math.round(payload.policiesIssued)),
                claimsAssisted: Math.max(0, Math.round(payload.claimsAssisted || 0)),
                cashlessClaims: Math.max(0, Math.round(payload.cashlessClaims || 0)),
                reimbursementClaims: Math.max(0, Math.round(payload.reimbursementClaims || 0)),
                serviceCrossLeadsContacted: Math.max(0, Math.round(payload.serviceCrossLeadsContacted || 0)),
                lapsedInspectionsPending: Math.max(0, Math.round(payload.lapsedInspectionsPending || 0)),
                renewalsExpiring7Days: Math.max(0, Math.round(payload.renewalsExpiring7Days || 0)),
                totalPremium: Math.max(0, Math.round(payload.totalPremium)),
                totalFicEarnings: gross,
                referralRewardsCredited: refCred,
                netFicEarnings: gross - refCred,
                topPartnerInsurer: clampStr(payload.topPartnerInsurer || '', 60),
                bottleneckTags: Array.isArray(payload.bottleneckTags) ? payload.bottleneckTags.slice(0, 10) : [],
                highlights: clampStr(payload.highlights || '', 600),
                adminActionRequired: clampStr(payload.adminActionRequired || '', 600),
                urgentAdminReview: Boolean(payload.urgentAdminReview),
                nextDayPlan: clampStr(payload.nextDayPlan || '', 500),
                remarks: clampStr(payload.remarks, 800),
                submittedStatus: 'submitted',
                createdAt: now,
                updatedAt: now,
              };
              try {
                await api.post('/insurance/admin-reports', reportPayload);
              } catch {
                // fallback local
              }
              updateStore((prev) => ({
                ...prev,
                reports: [reportPayload, ...prev.reports],
              }));
              showToast('Daily summary submitted live to Main Admin.');
            }}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            darkMode={darkMode}
            compact={compact}
            onToggleDarkMode={toggleTheme}
            onToggleCompact={() => setCompact((prev) => !prev)}
            onSaveProfile={async (updates) => {
              const updated = sanitizeProfileUpdates(profile, updates);
              setProfile(updated);
              saveSession(updated);
              showToast('Supervisor profile saved.');
            }}
            onSeedSampleData={handleResetSampleData}
            seeding={syncing}
            hasAnyRecords={store.leads.length > 0 || store.policies.length > 0}
          />
        )}
      </main>

      <NewLeadModal
        open={newLeadOpen}
        onClose={() => setNewLeadOpen(false)}
        onSubmit={async (input) => {
          try {
            await api.post('/insurance/leads', {
              customerName: input.customerName,
              customerPhone: input.customerPhone,
              vehicleRegNo: input.regNumber,
              carMake: input.carMake,
              carModel: input.carModel,
              carVariant: input.carVariant,
              fuelType: input.fuelType,
              regYear: input.regYear,
              rtoCode: input.rtoCode,
              policyType: input.policyType,
              previousExpiryDate: input.previousExpiryDate,
              planType: input.planType,
              claimMadeLastYear: input.claimMadeLastYear,
              ncbPercent: input.ncbPercent,
              source: input.source,
              notes: input.notes,
            });
            await syncFromBackend();
            showToast('New lead created & synced live.');
            setActiveTab('leads');
            return;
          } catch {
            // fallback local if offline
          }
          const { lead, referral } = buildNewLeadRecord(profile.uid, input);
          updateStore((prev) => ({
            ...prev,
            leads: [lead, ...prev.leads],
            referrals: referral ? [referral, ...prev.referrals] : prev.referrals,
          }));
          showToast('New lead added to queue.');
          setActiveTab('dashboard');
        }}
      />

      <NewClaimModal
        open={newClaimOpen}
        policies={store.policies}
        onClose={() => setNewClaimOpen(false)}
        onSubmit={async (input) => {
          const claim = buildNewClaimRecord(profile.uid, input);
          updateStore((prev) => ({
            ...prev,
            claims: [claim, ...prev.claims],
          }));
          showToast('Accident claim logged.');
          setActiveTab('claims');
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default InsuranceWorkspace;
