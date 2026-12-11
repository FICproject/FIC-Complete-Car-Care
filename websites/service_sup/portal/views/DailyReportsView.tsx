import { useState } from 'react';
import { Copy, Send, ShieldAlert } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatINR } from '../utils/format';

export function DailyReportsView() {
  const {
    dailyReports,
    escalations,
    metrics,
    submitDailyReport,
    openEscalationModal,
    pushToast,
  } = usePortal();

  const [archiveTab, setArchiveTab] = useState<'daily' | 'escalations'>('daily');
  const [shift, setShift] = useState<'Morning & Day Shift' | 'Full Day Operations'>(
    'Full Day Operations'
  );
  const [handoverNotes, setHandoverNotes] = useState('');
  const [keyBlockers, setKeyBlockers] = useState('');
  const [checklistVerified, setChecklistVerified] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverNotes.trim()) return;
    submitDailyReport({ shift, handoverNotes, keyBlockers, checklistVerified });
    setHandoverNotes('');
    setKeyBlockers('');
  };

  const handleCopyBriefing = () => {
    const text = `FIC CCCP Daily Service Supervisor Briefing — 09 Dec 2026\nCompleted Jobs: ${metrics.completedCount} | Active: ${metrics.pendingActiveCount} | Overdue: ${metrics.overdueCount}\nQC Queue: ${metrics.qcPendingCount} | Rework: ${metrics.qcReworkCount}\nCompleted Revenue: ${formatINR(metrics.completedRevenue)} | Pending Pipeline: ${formatINR(metrics.pendingRevenue)}\nHandover Notes: ${handoverNotes || 'In preparation'}\nBlockers: ${keyBlockers || 'None'}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    pushToast('info', 'Daily briefing copied to clipboard', 'Ready to paste into leadership Slack/WhatsApp.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Daily Reports &amp; Escalations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Submit end-of-day operational summaries with auto-populated live metrics and track Main Admin escalations.
          </p>
        </div>

        <button
          onClick={() =>
            openEscalationModal({
              targetType: 'franchise',
              targetName: 'AutoCare Hub',
              franchiseName: 'AutoCare Hub',
            })
          }
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 sm:self-auto"
        >
          <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
          New Admin Escalation
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 5 Cols: Auto-Populated Daily Report Submission Form */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden self-start">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                End-of-Day Handover Form
              </h2>
              <p className="text-xs text-slate-500">Live counters synced from today&apos;s operations</p>
            </div>
            <button
              type="button"
              onClick={handleCopyBriefing}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0B2545]"
            >
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              Copy Brief
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Live Auto-Populated Snapshot Grid */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 text-xs">
              <div className="bg-slate-50 p-3">
                <div className="text-slate-500">Completed / Active</div>
                <div className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {metrics.completedCount} / {metrics.pendingActiveCount}
                </div>
              </div>
              <div className="bg-slate-50 p-3">
                <div className="text-slate-500">Overdue / QC Queue</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums">
                  <span className="text-red-700">{metrics.overdueCount}</span>
                  <span className="mx-1 text-slate-300">/</span>
                  <span className="text-[#0B2545]">{metrics.qcPendingCount}</span>
                </div>
              </div>
              <div className="bg-slate-50 p-3">
                <div className="text-slate-500">Completed Revenue</div>
                <div className="mt-0.5 font-mono text-base font-bold text-emerald-700 tabular-nums">
                  {formatINR(metrics.completedRevenue)}
                </div>
              </div>
              <div className="bg-slate-50 p-3">
                <div className="text-slate-500">Pending Pipeline</div>
                <div className="mt-0.5 font-mono text-base font-bold text-[#D97706] tabular-nums">
                  {formatINR(metrics.pendingRevenue)}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Shift Coverage</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as 'Morning & Day Shift' | 'Full Day Operations')}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900"
              >
                <option value="Full Day Operations">Full Day Operations</option>
                <option value="Morning & Day Shift">Morning &amp; Day Shift</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Operational Handover Notes
              </label>
              <textarea
                rows={4}
                required
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                placeholder="Summarize franchise SLA adherence, carry-over bookings for tomorrow morning, and QC highlights…"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Key Blockers &amp; Stock Alerts
              </label>
              <input
                type="text"
                value={keyBlockers}
                onChange={(e) => setKeyBlockers(e.target.value)}
                placeholder="Optional: bay bottlenecks, parts shortages, or pending UTR verifications…"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={checklistVerified}
                onChange={(e) => setChecklistVerified(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0B2545]"
              />
              <span>
                Verified all overdue bookings have delay reasons logged and B2B UTR verifications reviewed.
              </span>
            </label>

            <button
              type="submit"
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#0B2545] text-xs font-semibold text-white hover:bg-[#0F294A] transition-colors"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              Submit Daily Report to Main Admin
            </button>
          </form>
        </section>

        {/* Right 7 Cols: Submitted Daily Reports & Escalation Tracker */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              Submission Archive &amp; Escalation Tracker
            </h2>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
              <button
                onClick={() => setArchiveTab('daily')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  archiveTab === 'daily' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily Reports ({dailyReports.length})
              </button>
              <button
                onClick={() => setArchiveTab('escalations')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  archiveTab === 'escalations'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Escalations ({escalations.length})
              </button>
            </div>
          </div>

          {archiveTab === 'daily' ? (
            <div className="divide-y divide-slate-100">
              {dailyReports.map((dr) => (
                <article key={dr.id} className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {dr.reportDate}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">{dr.shift}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      Submitted {dr.submittedAt} by {dr.submittedBy}
                    </span>
                  </div>

                  {/* Clean unboxed metrics line */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
                    <span className="text-emerald-700 font-semibold">{dr.completedJobs} completed</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-700">{dr.pendingJobs} pending</span>
                    <span className="text-slate-300">·</span>
                    <span className={dr.overdueJobs > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}>
                      {dr.overdueJobs} overdue
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-[#0B2545] font-semibold">
                      Rev {formatINR(dr.completedRevenue)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{dr.handoverNotes}</p>

                  {dr.keyBlockers && (
                    <div className="text-xs text-amber-800">
                      <span className="font-semibold">Blockers: </span>
                      {dr.keyBlockers}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {escalations.map((esc) => (
                <article key={esc.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0B2545]">{esc.reportCode}</span>
                      <span className="text-slate-300">·</span>
                      <span
                        className={`font-semibold uppercase text-[11px] ${
                          esc.severity === 'critical'
                            ? 'text-red-700'
                            : esc.severity === 'high'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {esc.severity}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-900">{esc.targetName}</span>
                      {esc.relatedBookingCode && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono text-slate-600">{esc.relatedBookingCode}</span>
                        </>
                      )}
                    </div>

                    <span
                      className={`font-semibold ${
                        esc.adminStatus === 'Resolved'
                          ? 'text-emerald-700'
                          : esc.adminStatus === 'Under Review'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {esc.adminStatus}
                    </span>
                  </div>

                  <div className="text-xs font-medium text-slate-700">
                    {esc.category} · {esc.franchiseName}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{esc.summary}</p>

                  {esc.adminRemark && (
                    <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Main Admin Note: </span>
                      {esc.adminRemark}
                    </div>
                  )}

                  <div className="font-mono text-[11px] text-slate-400">
                    Filed {esc.submittedAt} by {esc.submittedBy}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
