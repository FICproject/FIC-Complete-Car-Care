import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@cccp/shared-ui';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  formatDateShort,
  formatINR,
  getDaysUntil,
  getTodayISO,
  type DailyAdminReport,
  type DeskHealthStatus,
  type InsuranceClaim,
  type InsuranceLead,
  type IssuedPolicy,
  type ReferralRewardLedger,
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

const STATUS_OPTIONS: {
  value: DeskHealthStatus;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  activeClass: string;
  textClass: string;
}[] = [
  {
    value: 'on_track',
    label: 'On Track',
    icon: CheckCircle2,
    activeClass:
      'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    value: 'attention_needed',
    label: 'Needs Attention',
    icon: AlertTriangle,
    activeClass:
      'border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  {
    value: 'critical',
    label: 'Urgent',
    icon: ShieldAlert,
    activeClass:
      'border-red-600 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200 dark:border-red-500',
    textClass: 'text-red-700 dark:text-red-400',
  },
];

function getStatusMeta(health?: DeskHealthStatus) {
  return STATUS_OPTIONS.find((s) => s.value === health) || STATUS_OPTIONS[0];
}

function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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
      (l) => l.stage === 'quote_shared' || l.stage === 'payment_completed' || l.stage === 'policy_issued'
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

  const topPartnerInsurer = useMemo(() => {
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

  // Essential form state only
  const [reportDate, setReportDate] = useState(getLocalTodayISO());
  const [deskHealth, setDeskHealth] = useState<DeskHealthStatus>('on_track');
  const [overrides, setOverrides] = useState<
    Partial<Pick<typeof liveMetrics, 'leadsHandled' | 'policiesIssued' | 'claimsAssisted' | 'totalPremium' | 'totalFicEarnings'>>
  >({});
  const [summaryNote, setSummaryNote] = useState('');
  const [adminAction, setAdminAction] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [backendMetrics, setBackendMetrics] = useState<Partial<typeof liveMetrics> | null>(null);
  const [backendReports, setBackendReports] = useState<DailyAdminReport[]>([]);

  const fetchDailyData = useCallback(async (targetDate: string) => {
    try {
      const [mJson, rJson] = await Promise.all([
        api(`/insurance/daily-reports/metrics?date=${encodeURIComponent(targetDate)}`),
        api('/insurance/daily-reports'),
      ]);
      if (mJson?.success && mJson.data) {
        setBackendMetrics({
          leadsHandled: Number(mJson.data.leadsHandled || 0),
          quotesShared: Number(mJson.data.quotesShared || 0),
          policiesIssued: Number(mJson.data.policiesIssued || 0),
          claimsAssisted: Number(mJson.data.claimsAssisted || 0),
          cashlessClaims: Number(mJson.data.cashlessClaims || 0),
          renewalsExpiring7Days: Number(mJson.data.expiringSoon || 0),
          totalPremium: Number(mJson.data.totalPremium || 0),
          totalFicEarnings: Number(mJson.data.ficEarnings || 0),
          referralRewardsCredited: Number(mJson.data.referralPayouts || 0),
        });
      }
      if (rJson?.success && Array.isArray(rJson.data)) {
        setBackendReports(
          rJson.data.map((r: any) => ({
            id: r._id || r.reportCode,
            ownerId: r.supervisorId,
            reportDate: r.reportDate,
            supervisorName: r.supervisorName,
            deskHealth: r.deskStatus === 'Needs Attention' ? 'attention_needed' : r.deskStatus === 'Urgent' ? 'critical' : 'on_track',
            leadsHandled: Number(r.leadsHandled || 0),
            policiesIssued: Number(r.policiesIssued || 0),
            claimsAssisted: Number(r.claimsAssisted || 0),
            totalPremium: Number(r.totalPremium || 0),
            totalFicEarnings: Number(r.ficEarnings || 0),
            referralRewardsCredited: Number(r.referralPayouts || 0),
            netFicEarnings: Number(r.netEarnings || 0),
            summaryNote: r.dailySummary || '',
            adminAction: r.issuesNeeded || '',
            adminReviewNotes: r.adminReviewNotes || '',
            submittedStatus: r.status || 'Submitted',
            createdAt: r.submittedAt || r.createdAt,
            updatedAt: r.updatedAt,
          }))
        );
      }
    } catch {
      // keep fallback metrics on network error
    }
  }, []);

  useEffect(() => {
    fetchDailyData(reportDate);
  }, [reportDate, fetchDailyData]);

  // Automatic local midnight (12:00 AM) rollover + visibility/focus check
  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const performRolloverIfNeeded = () => {
      const today = getLocalTodayISO();
      setReportDate((prev) => {
        if (prev !== today) {
          setSummaryNote('');
          setAdminAction('');
          setSubmittedNotice(false);
          setOverrides({});
          return today;
        }
        return prev;
      });
    };
    const scheduleNextMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());
      timerId = setTimeout(() => {
        performRolloverIfNeeded();
        scheduleNextMidnight();
      }, msUntilMidnight);
    };
    scheduleNextMidnight();
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        performRolloverIfNeeded();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      if (timerId) clearTimeout(timerId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, []);

  // Clean ledger state
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  const formMetrics = useMemo(
    () => ({
      ...liveMetrics,
      ...(backendMetrics || {}),
      ...overrides,
    }),
    [liveMetrics, backendMetrics, overrides]
  );

  const hasOverrides = Object.keys(overrides).length > 0;
  const netFicEarnings = formMetrics.totalFicEarnings - formMetrics.referralRewardsCredited;

  const allReports = useMemo(() => {
    const seen = new Set(backendReports.map((r) => `${r.reportDate}_${r.supervisorName}`));
    const merged = [...backendReports, ...reports.filter((r) => !seen.has(`${r.reportDate}_${r.supervisorName}`))];
    return merged;
  }, [backendReports, reports]);

  const filteredReports = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    if (!q) return allReports;
    return allReports.filter(
      (rep) =>
        rep.reportDate.toLowerCase().includes(q) ||
        rep.supervisorName.toLowerCase().includes(q) ||
        (rep.highlights || '').toLowerCase().includes(q) ||
        (rep.adminActionRequired || '').toLowerCase().includes(q) ||
        (rep.remarks || '').toLowerCase().includes(q)
    );
  }, [allReports, ledgerSearch]);

  const updateKeyMetric = (
    key: 'leadsHandled' | 'policiesIssued' | 'claimsAssisted' | 'totalPremium' | 'totalFicEarnings',
    rawVal: string
  ) => {
    const num = Math.max(0, Number(rawVal) || 0);
    setOverrides((prev) => ({ ...prev, [key]: num }));
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summaryNote.trim() && !adminAction.trim()) {
      setFormError('Please enter a short daily summary before submitting to Admin.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    setSubmittedNotice(false);
    try {
      const combinedRemarks = [
        summaryNote.trim(),
        adminAction.trim() ? `Admin Action: ${adminAction.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const deskLabel = deskHealth === 'attention_needed' ? 'Needs Attention' : deskHealth === 'critical' ? 'Urgent' : 'On Track';
      const apiRes = await api('/insurance/daily-reports', {
        method: 'POST',
        body: {
          reportDate,
          deskStatus: deskLabel,
          dailySummary: summaryNote.trim(),
          issuesNeeded: adminAction.trim(),
        },
      });
      if (!apiRes?.success) {
        throw new Error(apiRes?.message || 'Failed to submit daily report');
      }

      await onSubmitDailyReport({
        reportDate,
        reportPeriod: 'daily',
        shiftSlot: 'Full Day (09:30–18:30)',
        hubZone: defaultHubZone,
        deskHealth,
        supervisorName,
        ...formMetrics,
        netFicEarnings,
        topPartnerInsurer,
        bottleneckTags: [],
        highlights: summaryNote.trim(),
        adminActionRequired: adminAction.trim(),
        urgentAdminReview: deskHealth === 'critical',
        nextDayPlan: '',
        remarks:
          combinedRemarks ||
          `Daily summary: ${formMetrics.leadsHandled} leads, ${formMetrics.policiesIssued} policies issued.`,
      });
      await fetchDailyData(reportDate);
      setSummaryNote('');
      setAdminAction('');
      setDeskHealth('on_track');
      setOverrides({});
      setSubmittedNotice(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Supervisor',
      'Status',
      'Leads Handled',
      'Policies Issued',
      'Claims Assisted',
      'Total Premium (INR)',
      'Net FIC Earnings (INR)',
      'Summary',
      'Admin Action Needed',
    ];
    const rows = filteredReports.map((r) => [
      r.reportDate,
      `"${r.supervisorName.replace(/"/g, '""')}"`,
      getStatusMeta(r.deskHealth).label,
      r.leadsHandled,
      r.policiesIssued,
      r.claimsAssisted ?? 0,
      r.totalPremium,
      r.netFicEarnings ?? r.totalFicEarnings - r.referralRewardsCredited,
      `"${(r.highlights || r.remarks || '').replace(/"/g, '""')}"`,
      `"${(r.adminActionRequired || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FIC_Insurance_Daily_Reports_${getTodayISO()}.csv`;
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
      {/* Live Today Snapshot (4 Essential Workflow-Colored KPI Cards) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70">
          <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
            Leads Handled
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white mt-1.5">
            {liveMetrics.leadsHandled}
          </div>
          <div className="text-xs font-medium text-indigo-900/75 dark:text-indigo-200/80 mt-0.5 tabular-nums">
            {liveMetrics.quotesShared} quotes shared
          </div>
        </div>
        <div className="p-5 rounded-xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70">
          <div className="text-xs font-bold text-blue-800 dark:text-blue-300">
            Policies Issued
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-blue-800 dark:text-blue-300 mt-1.5">
            {liveMetrics.policiesIssued}
          </div>
          <div className="text-xs font-medium text-blue-900/75 dark:text-blue-200/80 mt-0.5 tabular-nums">
            Premium {formatINR(liveMetrics.totalPremium)}
          </div>
        </div>
        <div className="p-5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            Net FIC Earnings
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">
            {formatINR(liveMetrics.totalFicEarnings - liveMetrics.referralRewardsCredited)}
          </div>
          <div className="text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80 mt-0.5 tabular-nums">
            After {formatINR(liveMetrics.referralRewardsCredited)} referrals
          </div>
        </div>
        <div className="p-5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
            Claims Assisted
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-amber-800 dark:text-amber-300 mt-1.5">
            {liveMetrics.claimsAssisted}
          </div>
          <div className="text-xs font-medium text-amber-900/75 dark:text-amber-200/80 mt-0.5 tabular-nums">
            {liveMetrics.cashlessClaims} cashless · {liveMetrics.renewalsExpiring7Days} expiring soon
          </div>
        </div>
      </section>

      {/* Simple End-of-Day Report Form (Essential Admin Fields Only) */}
      <form
        onSubmit={handleSubmitReport}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Daily Report to Main Admin</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Numbers are auto-filled from today&apos;s desk activity. Verify and add a brief note.
            </p>
          </div>
          {hasOverrides && (
            <button
              type="button"
              onClick={() => setOverrides({})}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Reset to Live</span>
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">
          {submittedNotice && (
            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>Daily report submitted to Main Admin.</span>
            </div>
          )}

          {formError && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs font-medium text-red-800 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{formError}</span>
            </div>
          )}

          {/* Step 1: Date + Overall Desk Status */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Report Date
              </label>
              <input
                type="date"
                required
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Hub / Zone
              </label>
              <input
                type="text"
                readOnly
                value={defaultHubZone}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              />
            </div>

            <div className="lg:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Overall Desk Status
              </label>
              <div className="grid grid-cols-3 gap-2">
                {STATUS_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = deskHealth === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDeskHealth(opt.value)}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        active
                          ? opt.activeClass
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: 5 Core Numbers Admin Needs (Auto-filled, Editable) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(
              [
                { key: 'leadsHandled', label: 'Leads Handled' },
                { key: 'policiesIssued', label: 'Policies Issued' },
                { key: 'claimsAssisted', label: 'Claims Assisted' },
                { key: 'totalPremium', label: 'Total Premium (₹)' },
                { key: 'totalFicEarnings', label: 'FIC Earnings (₹)' },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {field.label}
                </label>
                <input
                  type="number"
                  min={0}
                  value={formMetrics[field.key]}
                  onChange={(e) => updateKeyMetric(field.key, e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>

          {/* Row 3: Daily Summary + Optional Admin Action */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Daily Summary
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                placeholder="Key policies issued, renewals closed, or claims assisted today..."
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Issues / Help Needed from Admin (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={adminAction}
                onChange={(e) => setAdminAction(e.target.value)}
                placeholder="Any stuck inspection, claim delay, or approval needed from Admin..."
                className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Submit Footer */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Submitting as <strong className="text-slate-900 dark:text-white">{supervisorName}</strong>{' '}
              · Net Earnings{' '}
              <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatINR(netFicEarnings)}
              </strong>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" strokeWidth={1.75} />
              <span>{submitting ? 'Submitting...' : 'Submit Report to Admin'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Clean Submitted Reports Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Submitted Reports ({filteredReports.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any row to read the full summary and admin notes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] sm:w-64">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search by date or note..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
            </div>

            {reports.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 w-10">#</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4 text-right">Premium</th>
                <th className="py-3 px-4 text-right">Net Earnings</th>
                <th className="py-3 px-4">Status &amp; Summary</th>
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
                    No reports found. Submit today&apos;s summary using the form above.
                  </td>
                </tr>
              ) : (
                filteredReports.map((rep, idx) => {
                  const isExpanded = expandedReportId === rep.id;
                  const statusMeta = getStatusMeta(rep.deskHealth);
                  const StatusIcon = statusMeta.icon;
                  const netVal =
                    rep.netFicEarnings ?? rep.totalFicEarnings - rep.referralRewardsCredited;

                  return (
                    <React.Fragment key={rep.id}>
                      <tr
                        onClick={() => setExpandedReportId(isExpanded ? null : rep.id)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top font-mono text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                          {idx + 1}.
                        </td>
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                            <span>{formatDateShort(rep.reportDate)}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {rep.leadsHandled} leads ·{' '}
                          <strong className="text-slate-900 dark:text-white">
                            {rep.policiesIssued} issued
                          </strong>{' '}
                          · {rep.claimsAssisted ?? 0} claims
                        </td>
                        <td className="py-3.5 px-4 align-top text-right font-mono text-xs tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                          {formatINR(rep.totalPremium)}
                        </td>
                        <td className="py-3.5 px-4 align-top text-right font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {formatINR(netVal)}
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${statusMeta.textClass}`}
                            >
                              <StatusIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                              {statusMeta.label}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="text-slate-500 dark:text-slate-400 capitalize">
                              {rep.submittedStatus}
                            </span>
                          </div>
                          <div className="text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
                            {rep.highlights || rep.remarks || 'No summary note.'}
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
                          <td colSpan={7} className="px-6 py-4">
                            <div className="grid md:grid-cols-2 gap-4 text-xs">
                              <div className="space-y-1">
                                <div className="font-semibold text-slate-500 dark:text-slate-400">
                                  Daily Summary
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {rep.highlights || rep.remarks || 'No summary recorded.'}
                                </p>
                              </div>
                              <div className="space-y-1">
                                <div className="font-semibold text-slate-500 dark:text-slate-400">
                                  Issues / Admin Action Needed
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {rep.adminActionRequired || 'No immediate Admin action needed.'}
                                </p>
                              </div>
                            </div>
                            <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>
                                Gross Earnings:{' '}
                                <strong className="text-slate-800 dark:text-slate-200">
                                  {formatINR(rep.totalFicEarnings)}
                                </strong>
                              </span>
                              <span>·</span>
                              <span>
                                Referral Payouts:{' '}
                                <strong className="text-slate-800 dark:text-slate-200">
                                  {formatINR(rep.referralRewardsCredited)}
                                </strong>
                              </span>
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
