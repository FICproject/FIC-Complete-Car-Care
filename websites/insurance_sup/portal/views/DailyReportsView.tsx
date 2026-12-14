import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  PhoneCall,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  formatDateShort,
  formatINR,
  getDaysUntil,
  getTodayISO,
  PARTNER_APPS,
  type DailyAdminReport,
  type DeskHealthStatus,
  type InsuranceClaim,
  type InsuranceLead,
  type IssuedPolicy,
  type ReferralRewardLedger,
  type ReportPeriodType,
  type ServiceCrossLead,
} from '../types/insurance';

interface DailyReportsViewProps {
  leads: InsuranceLead[];
  policies: IssuedPolicy[];
  claims?: InsuranceClaim[];
  referrals: ReferralRewardLedger[];
  serviceLeads?: ServiceCrossLead[];
  reports: DailyAdminReport[];
  supervisorName: string;
  defaultHubZone?: string;
  loading: boolean;
  onSubmitDailyReport: (
    payload: Omit<DailyAdminReport, 'id' | 'ownerId' | 'submittedStatus' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

const SHIFT_SLOTS = [
  'Morning (08:30–14:00)',
  'Full Day (09:30–18:30)',
  'Evening (13:30–20:30)',
];

const PERIOD_OPTIONS: { value: ReportPeriodType; label: string }[] = [
  { value: 'daily', label: 'Daily Summary' },
  { value: 'weekly', label: 'Weekly Rollup' },
  { value: 'monthly', label: 'Monthly Audit' },
];

const INSURANCE_BOTTLENECKS = [
  'Customer OTP Unreachable',
  'Lapsed Photo Inspection Hold',
  'Insurer Portal / App Downtime',
  'KYC / RC Document Mismatch',
  'Surveyor Slot Pending',
  'Garage Repair Estimate Delay',
  'High-Value Claim Escalation',
];

const DESK_HEALTH_OPTIONS: {
  value: DeskHealthStatus;
  label: string;
  shortLabel: string;
  hint: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  activeClass: string;
  textClass: string;
}[] = [
  {
    value: 'on_track',
    label: 'On Track',
    shortLabel: 'On Track',
    hint: 'OTP & policy SLAs healthy',
    icon: CheckCircle2,
    activeClass:
      'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    value: 'attention_needed',
    label: 'Attention Needed',
    shortLabel: 'Attention',
    hint: 'Pending inspections / docs',
    icon: AlertTriangle,
    activeClass:
      'border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  {
    value: 'critical',
    label: 'Critical Escalation',
    shortLabel: 'Critical',
    hint: 'Admin intervention needed',
    icon: ShieldAlert,
    activeClass:
      'border-red-600 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200 dark:border-red-500',
    textClass: 'text-red-700 dark:text-red-400',
  },
];

function getDeskHealthMeta(health?: DeskHealthStatus) {
  return DESK_HEALTH_OPTIONS.find((h) => h.value === health) || DESK_HEALTH_OPTIONS[0];
}

export const DailyReportsView: React.FC<DailyReportsViewProps> = ({
  leads,
  policies,
  claims = [],
  referrals,
  serviceLeads = [],
  reports,
  supervisorName,
  defaultHubZone = 'Bengaluru Metro',
  loading,
  onSubmitDailyReport,
}) => {
  const liveMetrics = useMemo(() => {
    const leadsHandled = leads.length;
    const otpCallsCompleted = leads.reduce((sum, l) => sum + (l.otpCallCount || 0), 0);
    const quotesShared = leads.filter(
      (l) => l.stage === 'quote_shared' || l.stage === 'policy_issued'
    ).length;
    const policiesIssued = policies.length;
    const claimsAssisted = claims.length;
    const cashlessClaims = claims.filter((c) => c.claimType === 'Cashless').length;
    const reimbursementClaims = claims.filter((c) => c.claimType === 'Reimbursement').length;
    const serviceCrossLeadsContacted = serviceLeads.filter(
      (s) => s.status === 'contacted' || s.status === 'converted'
    ).length;
    const lapsedInspectionsPending = leads.filter(
      (l) =>
        l.inspectionStatus === 'Photos Requested' ||
        l.inspectionStatus === 'Awaiting Insurer Photo Approval'
    ).length;
    const renewalsExpiring7Days = leads.filter((l) => {
      if (l.stage === 'policy_issued' || !l.previousExpiryDate) return false;
      const days = getDaysUntil(l.previousExpiryDate);
      return days !== null && days <= 7;
    }).length;
    const totalPremium = policies.reduce((sum, p) => sum + p.premiumAmount, 0);
    const totalFicEarnings = policies.reduce((sum, p) => sum + p.ficEarnings, 0);
    const referralRewardsCredited = referrals
      .filter((r) => r.payoutStatus === 'credited' || r.payoutStatus === 'disbursed')
      .reduce((sum, r) => sum + r.rewardAmount, 0);

    return {
      leadsHandled,
      otpCallsCompleted,
      quotesShared,
      policiesIssued,
      claimsAssisted,
      cashlessClaims,
      reimbursementClaims,
      serviceCrossLeadsContacted,
      lapsedInspectionsPending,
      renewalsExpiring7Days,
      totalPremium,
      totalFicEarnings,
      referralRewardsCredited,
    };
  }, [leads, policies, claims, referrals, serviceLeads]);

  const defaultTopInsurer = useMemo(() => {
    const counts = new Map<string, number>();
    policies.forEach((p) => {
      counts.set(p.insurerName, (counts.get(p.insurerName) || 0) + p.ficEarnings);
    });
    let best = 'ACKO';
    let maxVal = -1;
    counts.forEach((val, key) => {
      if (val > maxVal) {
        maxVal = val;
        best = key;
      }
    });
    return best;
  }, [policies]);

  // Structured Form State
  const [reportDate, setReportDate] = useState(getTodayISO());
  const [reportPeriod, setReportPeriod] = useState<ReportPeriodType>('daily');
  const [shiftSlot, setShiftSlot] = useState(SHIFT_SLOTS[1]);
  const [hubZone, setHubZone] = useState(defaultHubZone);
  const [deskHealth, setDeskHealth] = useState<DeskHealthStatus>(() =>
    liveMetrics.lapsedInspectionsPending > 0 ? 'attention_needed' : 'on_track'
  );
  const [topPartnerInsurer, setTopPartnerInsurer] = useState(defaultTopInsurer);
  const [bottleneckTags, setBottleneckTags] = useState<string[]>(() =>
    liveMetrics.lapsedInspectionsPending > 0 ? ['Lapsed Photo Inspection Hold'] : []
  );
  const [overrides, setOverrides] = useState<Partial<typeof liveMetrics>>({});
  const [highlights, setHighlights] = useState('');
  const [adminActionRequired, setAdminActionRequired] = useState('');
  const [urgentAdminReview, setUrgentAdminReview] = useState(false);
  const [nextDayPlan, setNextDayPlan] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  // Ledger Filter & Expansion State
  const [healthFilter, setHealthFilter] = useState<'all' | DeskHealthStatus>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(reports[0]?.id || null);

  const formMetrics = useMemo(
    () => ({
      ...liveMetrics,
      ...overrides,
    }),
    [liveMetrics, overrides]
  );

  const hasOverrides = Object.keys(overrides).length > 0;
  const netFicEarnings = formMetrics.totalFicEarnings - formMetrics.referralRewardsCredited;
  const conversionPct =
    formMetrics.leadsHandled > 0
      ? Math.min(100, Math.round((formMetrics.policiesIssued / formMetrics.leadsHandled) * 100))
      : 0;

  const liveAttentionItems = useMemo(() => {
    const otpUrgent = leads.filter((l) => l.stage === 'call_for_otp').length;
    const docsPendingClaims = claims.filter((c) => c.stage === 'docs_pending').length;
    const openCrossLeads = serviceLeads.filter((s) => s.status === 'open').length;
    return [
      {
        label: 'Leads awaiting customer OTP call',
        count: otpUrgent,
        tone: otpUrgent > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400',
      },
      {
        label: 'Lapsed policies in photo inspection hold',
        count: liveMetrics.lapsedInspectionsPending,
        tone:
          liveMetrics.lapsedInspectionsPending > 0
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-slate-500 dark:text-slate-400',
      },
      {
        label: 'Accident claims awaiting repair estimate / docs',
        count: docsPendingClaims,
        tone:
          docsPendingClaims > 0
            ? 'text-blue-700 dark:text-blue-400'
            : 'text-slate-500 dark:text-slate-400',
      },
      {
        label: 'Uncontacted garage service cross-leads',
        count: openCrossLeads,
        tone:
          openCrossLeads > 0
            ? 'text-indigo-700 dark:text-indigo-400'
            : 'text-slate-500 dark:text-slate-400',
      },
    ];
  }, [leads, claims, serviceLeads, liveMetrics.lapsedInspectionsPending]);

  const insurerChartData = useMemo(() => {
    const map = new Map<string, { insurer: string; earnings: number; policies: number }>();
    policies.forEach((p) => {
      const curr = map.get(p.insurerName) || {
        insurer: p.insurerName,
        earnings: 0,
        policies: 0,
      };
      curr.earnings += p.ficEarnings;
      curr.policies += 1;
      map.set(p.insurerName, curr);
    });
    return Array.from(map.values());
  }, [policies]);

  const funnelChartData = useMemo(
    () => [
      { stage: 'New', count: leads.filter((l) => l.stage === 'new_details').length },
      { stage: 'In App', count: leads.filter((l) => l.stage === 'filling_in_app').length },
      { stage: 'OTP Call', count: leads.filter((l) => l.stage === 'call_for_otp').length },
      { stage: 'Quote Sent', count: leads.filter((l) => l.stage === 'quote_shared').length },
      { stage: 'Issued', count: leads.filter((l) => l.stage === 'policy_issued').length },
    ],
    [leads]
  );

  const filteredReports = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return reports.filter((rep) => {
      const health = rep.deskHealth || 'on_track';
      if (healthFilter !== 'all' && health !== healthFilter) return false;
      if (!q) return true;
      return (
        rep.reportDate.toLowerCase().includes(q) ||
        rep.supervisorName.toLowerCase().includes(q) ||
        (rep.hubZone || '').toLowerCase().includes(q) ||
        (rep.topPartnerInsurer || '').toLowerCase().includes(q) ||
        (rep.highlights || '').toLowerCase().includes(q) ||
        (rep.remarks || '').toLowerCase().includes(q)
      );
    });
  }, [reports, healthFilter, ledgerSearch]);

  const updateFieldMetric = (key: keyof typeof liveMetrics, rawVal: string) => {
    const num = Math.max(0, Number(rawVal) || 0);
    setOverrides((prev) => ({ ...prev, [key]: num }));
  };

  const toggleBottleneck = (tag: string) => {
    setBottleneckTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleHealthChange = (next: DeskHealthStatus) => {
    setDeskHealth(next);
    if (next === 'critical') setUrgentAdminReview(true);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!highlights.trim() && !adminActionRequired.trim()) {
      setFormError(
        'Please enter Key Conversions / Highlights or Bottlenecks / Admin Action notes before submitting.'
      );
      return;
    }
    setFormError('');
    setSubmitting(true);
    setSubmittedNotice(false);
    try {
      const summaryRemarks = [
        highlights.trim(),
        adminActionRequired.trim() ? `Admin Action: ${adminActionRequired.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      await onSubmitDailyReport({
        reportDate,
        reportPeriod,
        shiftSlot,
        hubZone: hubZone.trim() || defaultHubZone,
        deskHealth,
        supervisorName,
        ...formMetrics,
        netFicEarnings,
        topPartnerInsurer,
        bottleneckTags,
        highlights: highlights.trim(),
        adminActionRequired: adminActionRequired.trim(),
        urgentAdminReview,
        nextDayPlan: nextDayPlan.trim(),
        remarks:
          summaryRemarks ||
          `${reportPeriod} summary: ${formMetrics.otpCallsCompleted} OTP calls, ${formMetrics.policiesIssued} policies issued.`,
      });
      setHighlights('');
      setAdminActionRequired('');
      setNextDayPlan('');
      setUrgentAdminReview(false);
      setOverrides({});
      setSubmittedNotice(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Report Date',
      'Period',
      'Shift',
      'Hub Zone',
      'Desk Health',
      'Supervisor',
      'Leads Handled',
      'OTP Calls',
      'Quotes Shared',
      'Policies Issued',
      'Claims Assisted',
      'Cashless Claims',
      'Reimbursement Claims',
      'Cross-Leads Contacted',
      'Lapsed Inspections Pending',
      'Total Premium (INR)',
      'Gross FIC Earnings (INR)',
      'Referral Rewards (INR)',
      'Net FIC Earnings (INR)',
      'Top Partner Insurer',
      'Bottlenecks',
      'Highlights',
      'Admin Action Required',
      'Next Day Plan',
      'Status',
    ];
    const rows = filteredReports.map((r) => [
      r.reportDate,
      r.reportPeriod || 'daily',
      `"${(r.shiftSlot || 'Full Day').replace(/"/g, '""')}"`,
      `"${(r.hubZone || defaultHubZone).replace(/"/g, '""')}"`,
      r.deskHealth || 'on_track',
      `"${r.supervisorName.replace(/"/g, '""')}"`,
      r.leadsHandled,
      r.otpCallsCompleted,
      r.quotesShared,
      r.policiesIssued,
      r.claimsAssisted ?? 0,
      r.cashlessClaims ?? 0,
      r.reimbursementClaims ?? 0,
      r.serviceCrossLeadsContacted ?? 0,
      r.lapsedInspectionsPending ?? 0,
      r.totalPremium,
      r.totalFicEarnings,
      r.referralRewardsCredited,
      r.netFicEarnings ?? r.totalFicEarnings - r.referralRewardsCredited,
      `"${(r.topPartnerInsurer || '').replace(/"/g, '""')}"`,
      `"${(r.bottleneckTags || []).join('; ').replace(/"/g, '""')}"`,
      `"${(r.highlights || r.remarks || '').replace(/"/g, '""')}"`,
      `"${(r.adminActionRequired || '').replace(/"/g, '""')}"`,
      `"${(r.nextDayPlan || '').replace(/"/g, '""')}"`,
      r.submittedStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FIC_CCCP_Insurance_Admin_Reports_${getTodayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 animate-pulse h-64" />
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Shift Summary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            OTP Calls &amp; Funnel
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {liveMetrics.otpCallsCompleted}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {liveMetrics.leadsHandled} leads · {liveMetrics.quotesShared} quotes shared
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Policies Issued
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-blue-700 dark:text-blue-400 mt-1.5">
            {liveMetrics.policiesIssued}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Premium {formatINR(liveMetrics.totalPremium)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net FIC Earnings
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatINR(liveMetrics.totalFicEarnings - liveMetrics.referralRewardsCredited)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Gross {formatINR(liveMetrics.totalFicEarnings)} − Ref{' '}
            {formatINR(liveMetrics.referralRewardsCredited)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Claims &amp; Cross-Leads
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {liveMetrics.claimsAssisted}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {liveMetrics.cashlessClaims} cashless · {liveMetrics.serviceCrossLeadsContacted}{' '}
            cross-leads active
          </div>
        </div>
      </section>

      {/* Main Split: Structured Report Composer (7 cols) + Live Desk Intelligence & Charts (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Structured Daily Summary Composer */}
        <form
          onSubmit={handleSubmitReport}
          className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Insurance Supervisor Daily Submission</span>
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                Submit Structured Operational Summary to Main Admin
              </h3>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Conversion <strong className="text-slate-900 dark:text-white">{conversionPct}%</strong>{' '}
              · Net{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {formatINR(netFicEarnings)}
              </strong>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {submittedNotice && (
              <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>
                  Structured insurance summary submitted and recorded in Main Admin ledger.
                </span>
              </div>
            )}

            {formError && (
              <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs text-red-800 dark:text-red-300">
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>{formError}</span>
              </div>
            )}

            {/* Section 1: Scope, Period & Desk Health */}
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                1. Reporting Window &amp; Desk Health
              </div>

              <div className="grid sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Report Date
                  </label>
                  <input
                    type="date"
                    required
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Report Type
                  </label>
                  <select
                    value={reportPeriod}
                    onChange={(e) => setReportPeriod(e.target.value as ReportPeriodType)}
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {PERIOD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Hub / Zone
                  </label>
                  <input
                    type="text"
                    value={hubZone}
                    onChange={(e) => setHubZone(e.target.value)}
                    placeholder="e.g., Bengaluru Metro"
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Shift Slot
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SHIFT_SLOTS.map((slot) => {
                      const shortName = slot.split(' (')[0];
                      const active = shiftSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setShiftSlot(slot)}
                          className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Desk SLA Health
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {DESK_HEALTH_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = deskHealth === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleHealthChange(opt.value)}
                          className={`px-2 py-2 rounded-lg border text-xs font-medium transition inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                            active
                              ? opt.activeClass
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                          <span>{opt.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Reconcilable Activity, Claims & Financial Audit */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    2. Verified Funnel, Claims &amp; Earnings Audit
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    Auto-populated from live desk queues; edit any value to reconcile offline partner logs.
                  </p>
                </div>
                {hasOverrides && (
                  <button
                    type="button"
                    onClick={() => setOverrides({})}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
                    <span>Sync Live</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { key: 'leadsHandled', label: 'Leads Handled' },
                    { key: 'otpCallsCompleted', label: 'OTP Calls Done' },
                    { key: 'quotesShared', label: 'Quotes Shared' },
                    { key: 'policiesIssued', label: 'Policies Issued' },
                    { key: 'claimsAssisted', label: 'Claims Assisted' },
                    { key: 'cashlessClaims', label: 'Cashless Claims' },
                    { key: 'reimbursementClaims', label: 'Reimbursement' },
                    { key: 'serviceCrossLeadsContacted', label: 'Garage Cross-Leads' },
                    { key: 'lapsedInspectionsPending', label: 'Lapsed Insp. Hold' },
                    { key: 'totalPremium', label: 'Premium Vol. (₹)', currency: true },
                    { key: 'totalFicEarnings', label: 'Gross Earnings (₹)', currency: true },
                    { key: 'referralRewardsCredited', label: 'Tech Referrals (₹)', currency: true },
                  ] as { key: keyof typeof liveMetrics; label: string; currency?: boolean }[]
                ).map((field) => (
                  <div
                    key={field.key}
                    className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5"
                  >
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formMetrics[field.key]}
                      onChange={(e) => updateFieldMetric(field.key, e.target.value)}
                      className="w-full mt-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-white"
                    />
                    <div className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500 mt-1">
                      Live:{' '}
                      {field.currency
                        ? formatINR(liveMetrics[field.key])
                        : liveMetrics[field.key]}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Partner Performance & Bottlenecks */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                3. Partner Insurer &amp; Operational Bottlenecks
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Top Partner Insurer Today
                  </label>
                  <select
                    value={topPartnerInsurer}
                    onChange={(e) => setTopPartnerInsurer(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {PARTNER_APPS.map((app) => (
                      <option key={app} value={app}>
                        {app}
                      </option>
                    ))}
                    <option value="Mixed Portfolio">Mixed Portfolio</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Renewals Expiring Within 7 Days
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMetrics.renewalsExpiring7Days}
                    onChange={(e) => updateFieldMetric('renewalsExpiring7Days', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Primary Desk Bottlenecks
                  </label>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {bottleneckTags.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {INSURANCE_BOTTLENECKS.map((tag) => {
                    const active = bottleneckTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleBottleneck(tag)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Section 4: Structured Narrative for Main Admin */}
            <div className="space-y-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                4. Highlights, Escalations &amp; Next-Day Plan
              </div>

              <div className="grid md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Key Conversions &amp; Shift Highlights
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={highlights}
                    onChange={(e) => setHighlights(e.target.value)}
                    placeholder="e.g., Closed 2 Zero-Dep policies via ACKO, zero OTP drop-offs, 3 garage cross-leads verified..."
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Bottlenecks &amp; Main Admin Action Required
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={adminActionRequired}
                    onChange={(e) => setAdminActionRequired(e.target.value)}
                    placeholder="e.g., Need garage estimate for cashless bumper claim CLM-2026-4108, insurer inspection follow-up..."
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <label className="mt-1.5 inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={urgentAdminReview}
                      onChange={(e) => setUrgentAdminReview(e.target.checked)}
                      className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                    />
                    <span>Flag for Urgent Main Admin Review</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Next-Day Priority Follow-Up Plan (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={nextDayPlan}
                  onChange={(e) => setNextDayPlan(e.target.value)}
                  placeholder="Priority OTP callbacks, expiring renewals, or technician referral settlements scheduled for tomorrow..."
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Submitting as <strong className="text-slate-900 dark:text-white">{supervisorName}</strong>{' '}
                · <span className="font-mono">{reportDate}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" strokeWidth={1.75} />
                <span>{submitting ? 'Submitting Report...' : 'Submit Report to Main Admin'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Right Column: Live Desk Attention Summary & Analytics Charts */}
        <div className="xl:col-span-5 space-y-6">
          {/* Live Desk Attention Checklist */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Live Desk Attention Checklist
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Real-time queue items to verify before closing shift
                </p>
              </div>
              <PhoneCall className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {liveAttentionItems.map((item) => (
                <div key={item.label} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                  <span className={`font-mono font-bold tabular-nums ${item.tone}`}>
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
              Lead Stage Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Live breakdown across the 5 insurance SOP stages
            </p>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="stage" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#1d4ed8" radius={[4, 4, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
              FIC Commission by Partner Insurer (₹)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Recorded gross commission per motor insurance partner app
            </p>
            {insurerChartData.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                Issue policies to visualize insurer earnings mix.
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={insurerChartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                    <XAxis dataKey="insurer" tick={{ fontSize: 11 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                    <Tooltip
                      formatter={(val) => [formatINR(Number(val ?? 0)), 'FIC Earnings']}
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="earnings" fill="#15803d" radius={[4, 4, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submitted Reports History Ledger (Expandable) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Submitted Admin Report Ledger ({filteredReports.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any submission to inspect full funnel, claims, net margin, bottlenecks, and handover plan
              </p>
            </div>
            {reports.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                Export Full CSV
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search date, partner, hub, highlights..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Health' },
                  { id: 'on_track', label: 'On Track' },
                  { id: 'attention_needed', label: 'Attention' },
                  { id: 'critical', label: 'Critical' },
                ] as { id: 'all' | DeskHealthStatus; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHealthFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    healthFilter === f.id
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 w-10">S.No</th>
                <th className="py-3 px-4">Date &amp; Scope</th>
                <th className="py-3 px-4">Funnel &amp; Claims</th>
                <th className="py-3 px-4 text-right">Premium</th>
                <th className="py-3 px-4 text-right">Net FIC Earnings</th>
                <th className="py-3 px-4">Health &amp; Summary</th>
                <th className="py-3 px-4 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredReports.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No reports match your current filter. Submit today&apos;s summary using the form above.
                  </td>
                </tr>
              ) : (
                filteredReports.map((rep, idx) => {
                  const isExpanded = expandedReportId === rep.id;
                  const healthMeta = getDeskHealthMeta(rep.deskHealth);
                  const HealthIcon = healthMeta.icon;
                  const netVal =
                    rep.netFicEarnings ?? rep.totalFicEarnings - rep.referralRewardsCredited;

                  return (
                    <React.Fragment key={rep.id}>
                      <tr
                        onClick={() => setExpandedReportId(isExpanded ? null : rep.id)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top text-xs font-semibold text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                            <span>{formatDateShort(rep.reportDate)}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                            {(rep.reportPeriod || 'daily')} · {(rep.shiftSlot || 'Full Day').split(' (')[0]}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          <div>
                            {rep.leadsHandled} leads · {rep.otpCallsCompleted} OTPs ·{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {rep.policiesIssued} issued
                            </strong>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {rep.claimsAssisted ?? 0} claims · {rep.serviceCrossLeadsContacted ?? 0}{' '}
                            cross-leads
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-right font-mono text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                          {formatINR(rep.totalPremium)}
                        </td>
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatINR(netVal)}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                            Ref {formatINR(rep.referralRewardsCredited)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${healthMeta.textClass}`}
                            >
                              <HealthIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {healthMeta.shortLabel}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="text-[11px] font-medium capitalize text-blue-700 dark:text-blue-400">
                              {rep.submittedStatus}
                            </span>
                            {rep.urgentAdminReview && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="text-[11px] font-bold text-red-700 dark:text-red-400 uppercase">
                                  Urgent Review
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
                            {rep.highlights || rep.remarks}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-slate-400">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
                          ) : (
                            <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80 dark:bg-slate-950/60">
                          <td colSpan={7} className="px-5 py-4 space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                              {[
                                { label: 'Hub / Zone', value: rep.hubZone || defaultHubZone },
                                {
                                  label: 'Top Partner',
                                  value: rep.topPartnerInsurer || 'Mixed Portfolio',
                                },
                                {
                                  label: 'Cashless / Reimb.',
                                  value: `${rep.cashlessClaims ?? 0} / ${rep.reimbursementClaims ?? 0}`,
                                },
                                {
                                  label: 'Lapsed Insp. Hold',
                                  value: String(rep.lapsedInspectionsPending ?? 0),
                                },
                                {
                                  label: 'Expiring ≤7d',
                                  value: String(rep.renewalsExpiring7Days ?? 0),
                                },
                                {
                                  label: 'Gross / Ref ₹',
                                  value: `${formatINR(rep.totalFicEarnings)} / ${formatINR(rep.referralRewardsCredited)}`,
                                },
                              ].map((cell) => (
                                <div
                                  key={cell.label}
                                  className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5"
                                >
                                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                    {cell.label}
                                  </div>
                                  <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white mt-1 truncate">
                                    {cell.value}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {rep.bottleneckTags && rep.bottleneckTags.length > 0 && (
                              <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs flex flex-wrap items-center gap-2">
                                <ShieldCheck
                                  className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                                  strokeWidth={1.75}
                                />
                                <span className="text-slate-500 dark:text-slate-400">
                                  Desk Bottlenecks:
                                </span>
                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                  {rep.bottleneckTags.join(' · ')}
                                </span>
                              </div>
                            )}

                            <div className="grid md:grid-cols-3 gap-3 text-xs">
                              <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                  Shift Highlights
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {rep.highlights || rep.remarks || 'No highlights recorded.'}
                                </p>
                              </div>
                              <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                  Admin Action Required
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {rep.adminActionRequired || 'No immediate Admin action required.'}
                                </p>
                              </div>
                              <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                  Next-Day Follow-Up Plan
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {rep.nextDayPlan || 'No follow-up plan recorded.'}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
