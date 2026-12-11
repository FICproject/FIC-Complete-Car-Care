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
import { Download, Send, CheckCircle2 } from 'lucide-react';
import {
  formatDateShort,
  formatINR,
  getTodayISO,
  type DailyAdminReport,
  type InsuranceLead,
  type IssuedPolicy,
  type ReferralRewardLedger,
} from '../../types/insurance';

interface DailyReportsViewProps {
  leads: InsuranceLead[];
  policies: IssuedPolicy[];
  referrals: ReferralRewardLedger[];
  reports: DailyAdminReport[];
  supervisorName: string;
  loading: boolean;
  onSubmitDailyReport: (
    payload: Omit<DailyAdminReport, 'id' | 'ownerId' | 'submittedStatus' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const DailyReportsView: React.FC<DailyReportsViewProps> = ({
  leads,
  policies,
  referrals,
  reports,
  supervisorName,
  loading,
  onSubmitDailyReport,
}) => {
  const [reportDate, setReportDate] = useState(getTodayISO());
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const liveMetrics = useMemo(() => {
    const leadsHandled = leads.length;
    const otpCallsCompleted = leads.reduce((sum, l) => sum + (l.otpCallCount || 0), 0);
    const quotesShared = leads.filter(
      (l) => l.stage === 'quote_shared' || l.stage === 'policy_issued'
    ).length;
    const policiesIssued = policies.length;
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
      totalPremium,
      totalFicEarnings,
      referralRewardsCredited,
    };
  }, [leads, policies, referrals]);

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

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedNotice(false);
    try {
      await onSubmitDailyReport({
        reportDate,
        supervisorName,
        ...liveMetrics,
        remarks:
          remarks.trim() ||
          `End-of-day submission: ${liveMetrics.otpCallsCompleted} OTP calls, ${liveMetrics.policiesIssued} policies issued.`,
      });
      setRemarks('');
      setSubmittedNotice(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Report Date',
      'Supervisor',
      'Leads Handled',
      'OTP Calls',
      'Quotes Shared',
      'Policies Issued',
      'Total Premium (INR)',
      'FIC Earnings (INR)',
      'Referral Rewards (INR)',
      'Status',
      'Remarks',
    ];
    const rows = reports.map((r) => [
      r.reportDate,
      `"${r.supervisorName.replace(/"/g, '""')}"`,
      r.leadsHandled,
      r.otpCallsCompleted,
      r.quotesShared,
      r.policiesIssued,
      r.totalPremium,
      r.totalFicEarnings,
      r.referralRewardsCredited,
      r.submittedStatus,
      `"${r.remarks.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FIC_CCCP_Daily_Admin_Reports_${getTodayISO()}.csv`;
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
            OTP Calls Handled
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {liveMetrics.otpCallsCompleted}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            across {liveMetrics.leadsHandled} leads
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
            FIC Commission Earnings
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatINR(liveMetrics.totalFicEarnings)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            verified in policy vault
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Referral Rewards Credited
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {formatINR(liveMetrics.referralRewardsCredited)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            technician & garage ledger
          </div>
        </div>
      </section>

      {/* Charts + Submit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Analytics Charts */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
              Lead Stage Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Live breakdown of leads currently across the 5 SOP workflow stages
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="stage" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#1d4ed8" radius={[4, 4, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
              FIC Commission by Partner Insurer (₹)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Total recorded earnings per authorized motor insurance partner app
            </p>
            {insurerChartData.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                Issue policies to visualize insurer earnings mix.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={insurerChartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                    <XAxis dataKey="insurer" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip
                      formatter={(val) => [formatINR(Number(val ?? 0)), 'FIC Earnings']}
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="earnings" fill="#15803d" radius={[4, 4, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* End-of-Day Main Admin Submission Form */}
        <form
          onSubmit={handleSubmitReport}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Submit Daily Summary to Main Admin
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Logs today&apos;s live OTP calls, issued policies, FIC earnings, and referral rewards
              for Main Admin sign-off.
            </p>
          </div>

          {submittedNotice && (
            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Daily summary submitted and recorded in Main Admin ledger.</span>
            </div>
          )}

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

          <div className="space-y-2 text-xs border-y border-slate-200 dark:border-slate-800 py-4">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Supervisor</span>
              <span className="font-medium text-slate-900 dark:text-white">{supervisorName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Leads / OTP Calls</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                {liveMetrics.leadsHandled} leads · {liveMetrics.otpCallsCompleted} calls
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Quotes / Issued Policies</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                {liveMetrics.quotesShared} quotes · {liveMetrics.policiesIssued} issued
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Premium / FIC Earnings</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                {formatINR(liveMetrics.totalPremium)} / {formatINR(liveMetrics.totalFicEarnings)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Tech Referrals Credited</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                {formatINR(liveMetrics.referralRewardsCredited)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              End-of-Day Operational Remarks
            </label>
            <textarea
              rows={3}
              maxLength={800}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Note any lapsed policy inspection delays, high-value claims, or garage follow-ups for Main Admin..."
              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting Report...' : 'Submit Report to Main Admin'}</span>
          </button>
        </form>
      </div>

      {/* Submitted Reports History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Submitted Admin Report Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Audit trail of end-of-day operational summaries sent to FIC Main Admin
            </p>
          </div>
          {reports.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 w-12">S.No</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4 text-right">Premium</th>
                <th className="py-3 px-4 text-right">FIC Earnings</th>
                <th className="py-3 px-4 text-right">Referrals</th>
                <th className="py-3 px-4">Remarks & Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {reports.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No daily reports submitted yet. Use the form above to submit today&apos;s
                    summary.
                  </td>
                </tr>
              ) : (
                reports.map((rep, idx) => (
                  <tr key={rep.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 align-top text-xs font-semibold text-slate-400">{idx + 1}</td>
                    <td className="py-3.5 px-4 align-top font-mono text-xs font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {formatDateShort(rep.reportDate)}
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {rep.leadsHandled} leads · {rep.otpCallsCompleted} OTPs · {rep.policiesIssued}{' '}
                      issued
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs tabular-nums text-slate-900 dark:text-white">
                      {formatINR(rep.totalPremium)}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatINR(rep.totalFicEarnings)}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {formatINR(rep.referralRewardsCredited)}
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs">
                      <div className="text-slate-700 dark:text-slate-300 line-clamp-2">
                        {rep.remarks}
                      </div>
                      <div className="text-[11px] font-medium capitalize text-blue-700 dark:text-blue-400 mt-0.5">
                        {rep.submittedStatus}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
