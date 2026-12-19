import React, { useMemo, useState } from 'react';
import {
  Search,
  PhoneCall,
  LayoutList,
  Columns3,
  ArrowRight,
  Database,
  Plus,
  FileText,
  ShieldCheck,
  Inbox,
} from 'lucide-react';
import {
  formatDateShort,
  formatINR,
  LEAD_STAGE_META,
  type InsuranceLead,
  type LeadStage,
  type PartnerApp,
  type PlanType,
  type ReferralRewardLedger,
} from '../../types/insurance';
import type { IssuePolicyInput, PolicyDocumentPayload } from '../../services/insuranceStore';
import { LeadWorkspaceDrawer } from './LeadWorkspaceDrawer';

interface LeadsOtpQueueViewProps {
  leads: InsuranceLead[];
  referrals: ReferralRewardLedger[];
  loading: boolean;
  compact: boolean;
  onToggleCompact: () => void;
  onOpenNewLead: () => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  onUpdateLead: (
    leadId: string,
    updates: Partial<InsuranceLead>,
    linkedReferralId?: string
  ) => Promise<void>;
  onLogOtpCall: (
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
  ) => Promise<void>;
  onIssuePolicy: (
    lead: InsuranceLead,
    input: IssuePolicyInput,
    linkedReferral?: ReferralRewardLedger
  ) => Promise<void>;
  onUploadPolicyDocument?: (
    lead: InsuranceLead,
    docPayload: PolicyDocumentPayload
  ) => Promise<void>;
  onDownloadPolicyDocument?: (lead: InsuranceLead) => Promise<void>;
  onDeleteLead: (leadId: string) => Promise<void>;
}

const STAGE_FILTERS: { id: 'all' | LeadStage; label: string }[] = [
  { id: 'all', label: 'All Leads' },
  { id: 'payment_completed', label: 'Paid — Upload Policy' },
  { id: 'new_details', label: 'New Details' },
  { id: 'filling_in_app', label: 'Filling in App' },
  { id: 'call_for_otp', label: 'Call for OTP' },
  { id: 'quote_shared', label: 'Quote Shared' },
  { id: 'policy_issued', label: 'Policy Issued' },
];

const PIPELINE_COLUMNS: LeadStage[] = [
  'new_details',
  'filling_in_app',
  'call_for_otp',
  'quote_shared',
  'payment_completed',
  'policy_issued',
];

export const LeadsOtpQueueView: React.FC<LeadsOtpQueueViewProps> = ({
  leads,
  referrals,
  loading,
  compact,
  onToggleCompact,
  onOpenNewLead,
  onSeedSampleData,
  seeding,
  onUpdateLead,
  onLogOtpCall,
  onIssuePolicy,
  onUploadPolicyDocument,
  onDownloadPolicyDocument,
  onDeleteLead,
}) => {
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'queue' | 'board'>('queue');
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'details' | 'lookup' | 'otp' | 'issue'>('details');

  const activeLead = useMemo(
    () => leads.find((l) => l.id === activeLeadId) ?? null,
    [leads, activeLeadId]
  );

  const linkedReferral = useMemo(
    () => (activeLead ? referrals.find((r) => r.leadId === activeLead.id) : undefined),
    [referrals, activeLead]
  );

  const stats = useMemo(() => {
    const otpCount = leads.filter((l) => l.stage === 'call_for_otp').length;
    const activeAppCount = leads.filter(
      (l) => l.stage === 'new_details' || l.stage === 'filling_in_app'
    ).length;
    const quoteSharedCount = leads.filter(
      (l) => l.stage === 'quote_shared' || l.stage === 'payment_completed'
    ).length;
    const paidCount = leads.filter((l) => l.stage === 'payment_completed').length;
    const issuedCount = leads.filter((l) => l.stage === 'policy_issued').length;
    return { otpCount, activeAppCount, quoteSharedCount, paidCount, issuedCount };
  }, [leads]);

  // Smart triage: prioritize Payment Completed (needs policy upload!), then Call for OTP, New Details, Filling in App, Quote Shared, Policy Issued
  const filteredLeads = useMemo(() => {
    const priorityWeight: Record<LeadStage, number> = {
      payment_completed: 0,
      call_for_otp: 1,
      new_details: 2,
      filling_in_app: 3,
      quote_shared: 4,
      policy_issued: 5,
    };
    const q = searchQuery.trim().toLowerCase();
    return leads
      .filter((lead) => {
        if (stageFilter !== 'all' && lead.stage !== stageFilter) return false;
        if (!q) return true;
        return (
          lead.customerName.toLowerCase().includes(q) ||
          lead.regNumber.toLowerCase().includes(q) ||
          lead.customerPhone.toLowerCase().includes(q) ||
          lead.carMake.toLowerCase().includes(q) ||
          lead.carModel.toLowerCase().includes(q) ||
          lead.referrerName.toLowerCase().includes(q) ||
          lead.partnerApp.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => priorityWeight[a.stage] - priorityWeight[b.stage]);
  }, [leads, stageFilter, searchQuery]);

  const openDrawer = (lead: InsuranceLead, tab: 'details' | 'lookup' | 'otp' | 'issue' = 'details') => {
    setDrawerInitialTab(tab);
    setActiveLeadId(lead.id);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="p-5 space-y-2 animate-pulse">
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-7 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-14 px-5 flex items-center gap-4 animate-pulse">
              <div className="h-3.5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-44 bg-slate-200 dark:bg-slate-800 rounded hidden md:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Workflow-Colored 4-Stage Pipeline KPI Cards */}
      <section
        aria-label="Queue Summary Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'call_for_otp' ? 'all' : 'call_for_otp')}
          className={`rounded-xl p-5 text-left bg-indigo-50/90 dark:bg-indigo-950/40 border transition-colors cursor-pointer ${
            stageFilter === 'call_for_otp'
              ? 'border-indigo-500 ring-2 ring-indigo-500/40 dark:border-indigo-400'
              : 'border-indigo-200 dark:border-indigo-800/70 hover:border-indigo-400 dark:hover:border-indigo-600'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
              1. Immediate OTP Calls
            </span>
            <span className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4" strokeWidth={1.75} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
              {stats.otpCount}
            </span>
            <span className="text-xs font-medium text-indigo-900/75 dark:text-indigo-200/80">waiting on call</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'filling_in_app' ? 'all' : 'filling_in_app')}
          className={`rounded-xl p-5 text-left bg-amber-50/90 dark:bg-amber-950/40 border transition-colors cursor-pointer ${
            stageFilter === 'filling_in_app'
              ? 'border-amber-500 ring-2 ring-amber-500/40 dark:border-amber-400'
              : 'border-amber-200 dark:border-amber-800/70 hover:border-amber-400 dark:hover:border-amber-600'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
              2. Verification &amp; Entry
            </span>
            <span className="w-9 h-9 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <Search className="w-4 h-4" strokeWidth={1.75} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
              {stats.activeAppCount}
            </span>
            <span className="text-xs font-medium text-amber-900/75 dark:text-amber-200/80">active lookups</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'quote_shared' ? 'all' : 'quote_shared')}
          className={`rounded-xl p-5 text-left bg-sky-50/90 dark:bg-sky-950/40 border transition-colors cursor-pointer ${
            stageFilter === 'quote_shared'
              ? 'border-sky-500 ring-2 ring-sky-500/40 dark:border-sky-400'
              : 'border-sky-200 dark:border-sky-800/70 hover:border-sky-400 dark:hover:border-sky-600'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-sky-800 dark:text-sky-300">
              3. Quotes Shared
            </span>
            <span className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" strokeWidth={1.75} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
              {stats.quoteSharedCount}
            </span>
            <span className="text-xs font-medium text-sky-900/75 dark:text-sky-200/80">
              {stats.paidCount > 0 ? `${stats.paidCount} paid · upload ready` : 'pending payment'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStageFilter(stageFilter === 'policy_issued' ? 'all' : 'policy_issued')}
          className={`rounded-xl p-5 text-left bg-emerald-50/90 dark:bg-emerald-950/40 border transition-colors cursor-pointer ${
            stageFilter === 'policy_issued'
              ? 'border-emerald-500 ring-2 ring-emerald-500/40 dark:border-emerald-400'
              : 'border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400 dark:hover:border-emerald-600'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              4. Policies Issued
            </span>
            <span className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
              {stats.issuedCount}
            </span>
            <span className="text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80">archived in vault</span>
          </div>
        </button>
      </section>

      {/* Empty State when supervisor has no leads yet */}
      {leads.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-2xl mx-auto">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-2">
            Your Leads & OTP Queue is ready
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            Add your first incoming motor insurance lead or load the realistic FIC CCCP operational
            dataset (including Karthik&apos;s Hyundai Creta OTP renewal, lapsed policy inspection,
            cashless bumper claim, and garage cross-leads).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSeedSampleData}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Loading Sample Workspace...' : 'Load FIC Sample Operations Data'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewLead}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Lead Manually</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Workspace Filter & View Toolbar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Stage Segmented Filters */}
            <div className="flex items-center gap-1 p-1.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
              {STAGE_FILTERS.map((f) => {
                const active = stageFilter === f.id;
                const count =
                  f.id === 'all' ? leads.length : leads.filter((l) => l.stage === f.id).length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStageFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#5B52F0] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {f.label}{' '}
                    <span className={`font-mono tabular-nums ml-1 ${active ? 'text-white/90' : 'opacity-65'}`}>{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Search + View Toggle + Density */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search reg no., customer, car..."
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#5B52F0]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('queue')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                    viewMode === 'queue'
                      ? 'bg-[#5B52F0] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  Queue
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('board')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                    viewMode === 'board'
                      ? 'bg-[#5B52F0] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" />
                  Pipeline
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleCompact}
                className="h-10 px-3.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {compact ? 'Comfortable View' : 'Compact View'}
              </button>
            </div>
          </div>

          {/* VIEW 1: ACTION QUEUE TABLE */}
          {viewMode === 'queue' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900">
                      <th className="py-3.5 px-5 w-14">S.No</th>
                      <th className="py-3.5 px-4">Customer & Source</th>
                      <th className="py-3.5 px-4">Vehicle & Reg No.</th>
                      <th className="py-3.5 px-4">Policy & NCB</th>
                      <th className="py-3.5 px-4">Workflow Stage</th>
                      <th className="py-3.5 px-4 text-right">IDV / Quote</th>
                      <th className="py-3.5 px-5 text-right">Next Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-sm">
                    {filteredLeads.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-16 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-400 mx-auto mb-3 flex items-center justify-center">
                            <Inbox className="w-6 h-6" strokeWidth={1.75} />
                          </div>
                          <p>No leads match the current search or stage filter.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredLeads.map((lead, idx) => {
                        const rowPad = compact ? 'py-2.5' : 'py-4';
                        const isOtp = lead.stage === 'call_for_otp';
                        return (
                          <tr
                            key={lead.id}
                            onClick={() =>
                              openDrawer(
                                lead,
                                isOtp
                                  ? 'otp'
                                  : lead.stage === 'payment_completed' || lead.stage === 'policy_issued'
                                  ? 'issue'
                                  : lead.stage === 'new_details'
                                  ? 'details'
                                  : 'lookup'
                              )
                            }
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                          >
                            <td className={`${rowPad} px-4 align-top font-mono text-xs font-extrabold text-black tabular-nums`}>
                              {idx + 1}.
                            </td>
                            <td className={`${rowPad} px-4 align-top`}>
                              <div className="font-medium text-slate-900 dark:text-white">
                                {lead.customerName}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                                <span className="font-mono tabular-nums">{lead.customerPhone}</span>
                                <span aria-hidden="true">·</span>
                                <span>{lead.source}</span>
                              </div>
                              {lead.referrerName && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  Ref: {lead.referrerName}
                                  {lead.lockedRewardAmount > 0 && (
                                    <span className="font-mono tabular-nums ml-1">
                                      ({formatINR(lead.lockedRewardAmount)})
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className={`${rowPad} px-4 align-top`}>
                              <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                                {lead.regNumber}
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                {lead.carMake} {lead.carModel} {lead.carVariant}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {lead.fuelType} · {lead.regYear} · {lead.rtoCode || 'RTO N/A'}
                              </div>
                            </td>

                            <td className={`${rowPad} px-4 align-top`}>
                              <div
                                className={`text-xs font-medium ${
                                  lead.policyType === 'Expired'
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {lead.policyType} · {lead.ncbPercent}% NCB
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                                {lead.previousExpiryDate
                                  ? `Exp ${formatDateShort(lead.previousExpiryDate)}`
                                  : 'New Vehicle'}
                              </div>
                              {lead.inspectionStatus !== 'Not Required' && (
                                <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                                  {lead.inspectionStatus}
                                </div>
                              )}
                            </td>

                            <td className={`${rowPad} px-4 align-top`}>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-xs font-semibold ${
                                    (LEAD_STAGE_META[lead.stage] || { textClass: 'text-slate-700' }).textClass
                                  }`}
                                >
                                  {(LEAD_STAGE_META[lead.stage] || { label: lead.stage || 'New' }).label}
                                </span>
                                {lead.paymentStatus === 'paid' && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                                    Paid
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {lead.planType}
                                {lead.partnerApp ? ` · ${lead.partnerApp}` : ''}
                              </div>
                              {lead.paymentStatus === 'paid' && lead.paymentTransactionId ? (
                                <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                                  {lead.paymentMethod || 'Online'} · {lead.paymentTransactionId}
                                </div>
                              ) : lead.otpCallCount > 0 ? (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                  {lead.otpCallCount} OTP call{lead.otpCallCount > 1 ? 's' : ''}{' '}
                                  logged
                                </div>
                              ) : null}
                            </td>

                            <td
                              className={`${rowPad} px-4 align-top text-right font-mono tabular-nums`}
                            >
                              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                                {lead.quotedPremium > 0 ? formatINR(lead.quotedPremium) : '—'}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {lead.idvAmount > 0 ? `IDV ${formatINR(lead.idvAmount)}` : 'IDV TBD'}
                              </div>
                            </td>

                            <td
                              className={`${rowPad} px-4 align-top text-right`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {lead.stage === 'payment_completed' ? (
                                <button
                                  type="button"
                                  onClick={() => openDrawer(lead, 'issue')}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                                >
                                  Upload Policy
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              ) : lead.stage === 'call_for_otp' ? (
                                <button
                                  type="button"
                                  onClick={() => openDrawer(lead, 'otp')}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                                >
                                  <PhoneCall className="w-3.5 h-3.5" />
                                  OTP Call
                                </button>
                              ) : lead.stage === 'quote_shared' ? (
                                <button
                                  type="button"
                                  onClick={() => openDrawer(lead, 'issue')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                                >
                                  Issue Policy
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openDrawer(
                                      lead,
                                      lead.stage === 'policy_issued'
                                        ? 'issue'
                                        : lead.stage === 'new_details'
                                        ? 'details'
                                        : 'lookup'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                                >
                                  Open
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* VIEW 2: 6-STAGE PIPELINE KANBAN BOARD */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4 items-start">
              {PIPELINE_COLUMNS.map((stageKey) => {
                const colLeads = filteredLeads.filter((l) => l.stage === stageKey);
                return (
                  <div
                    key={stageKey}
                    className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={`text-xs font-semibold ${(LEAD_STAGE_META[stageKey] || { textClass: 'text-slate-700' }).textClass}`}
                      >
                        {(LEAD_STAGE_META[stageKey] || { label: stageKey || 'New' }).label}
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {colLeads.length}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {colLeads.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                          No leads
                        </div>
                      ) : (
                        colLeads.map((lead, idx) => (
                          <button
                            key={lead.id}
                            type="button"
                            onClick={() =>
                              openDrawer(
                                lead,
                                stageKey === 'call_for_otp'
                                  ? 'otp'
                                  : stageKey === 'quote_shared' ||
                                    stageKey === 'payment_completed' ||
                                    stageKey === 'policy_issued'
                                  ? 'issue'
                                  : 'lookup'
                              )
                            }
                            className="w-full text-left p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                                <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                                  {lead.regNumber}
                                </span>
                              </div>
                              <span>{lead.policyType}</span>
                            </div>
                            <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {lead.customerName}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                              {lead.carMake} {lead.carModel} · {lead.ncbPercent}% NCB
                            </div>
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                              <span className="text-slate-500 dark:text-slate-400 truncate">
                                {lead.paymentStatus === 'paid' ? 'Paid Online' : lead.planType}
                              </span>
                              <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                                {lead.quotedPremium > 0 ? formatINR(lead.quotedPremium) : 'TBD'}
                              </span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Slide-Over OTP & Lead Workspace Drawer */}
      <LeadWorkspaceDrawer
        lead={activeLead}
        initialSubTab={drawerInitialTab}
        linkedReferral={linkedReferral}
        onClose={() => setActiveLeadId(null)}
        onUpdateLead={onUpdateLead}
        onLogOtpCall={onLogOtpCall}
        onIssuePolicy={onIssuePolicy}
        onUploadPolicyDocument={onUploadPolicyDocument}
        onDownloadPolicyDocument={onDownloadPolicyDocument}
        onDeleteLead={onDeleteLead}
      />
    </div>
  );
};
