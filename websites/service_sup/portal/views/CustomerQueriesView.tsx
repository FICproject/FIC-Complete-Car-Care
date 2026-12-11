import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  MessageSquareMore,
  Phone,
  Send,
  XCircle,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatINR, getQueryStatusMeta } from '../utils/format';

type QueryFilter = 'open' | 'approved' | 'all';

export function CustomerQueriesView() {
  const {
    queries,
    updateQueryStatus,
    addQueryFollowUp,
    openBookingInspector,
    pushToast,
  } = usePortal();

  const [filter, setFilter] = useState<QueryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(queries[0]?.id ?? '');
  const [followUpChannel, setFollowUpChannel] = useState<'Call' | 'WhatsApp'>('Call');
  const [followUpText, setFollowUpText] = useState('');

  const filtered = useMemo(() => {
    return queries.filter((q) => {
      if (filter === 'open') {
        return q.status === 'pending_customer' || q.status === 'follow_up_sent' || q.status === 'revised';
      }
      if (filter === 'approved') return q.status === 'approved';
      return true;
    });
  }, [queries, filter]);

  const activeQuery =
    filtered.find((q) => q.id === selectedId) ?? filtered[0] ?? queries[0] ?? null;

  const extraTotal = activeQuery
    ? activeQuery.extraItems.reduce((s, item) => s + item.amount, 0)
    : 0;

  const handleLogFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuery || !followUpText.trim()) return;
    addQueryFollowUp(activeQuery.id, followUpChannel, followUpText.trim());
    setFollowUpText('');
  };

  const handleCopyWhatsAppTemplate = () => {
    if (!activeQuery) return;
    const itemLines = activeQuery.extraItems
      .map((i, idx) => `${idx + 1}. ${i.partOrService} — ${formatINR(i.amount)}`)
      .join('\n');
    const msg = `Hi ${activeQuery.customerName}, regarding your ${activeQuery.vehicleModel} (${activeQuery.vehicleReg}) under booking ${activeQuery.bookingCode} at ${activeQuery.franchiseName}:\n\nOur technician recommends additional care:\n${itemLines}\n\nTotal Extra Estimate: ${formatINR(extraTotal)} (Revised Job Total: ${formatINR(activeQuery.originalAmount + extraTotal)}).\nPlease reply YES to approve so we can complete within SLA.`;
    navigator.clipboard?.writeText(msg).catch(() => {});
    pushToast('info', 'WhatsApp estimate message copied', `Ready to send to ${activeQuery.customerPhone}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Customer Queries &amp; Extra Estimates
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review technician-raised additional estimates, coordinate customer approvals, and prevent SLA stalls.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
          {(
            [
              ['all', `All (${queries.length})`],
              [
                'open',
                `Pending (${
                  queries.filter((q) => q.status === 'pending_customer' || q.status === 'follow_up_sent').length
                })`,
              ],
              ['approved', `Approved (${queries.filter((q) => q.status === 'approved').length})`],
            ] as [QueryFilter, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilter(val)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === val ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Split Master-Detail Workbench */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List (4 cols) */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-500">
            Estimate Queue ({filtered.length})
          </div>
          <div className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="px-4 py-12 text-center text-xs text-slate-500">
                No customer queries in this view.
              </div>
            ) : (
              filtered.map((q) => {
                const st = getQueryStatusMeta(q.status);
                const extraSum = q.extraItems.reduce((s, i) => s + i.amount, 0);
                const isSelected = activeQuery?.id === q.id;
                return (
                  <button
                    key={q.id}
                    onClick={() => setSelectedId(q.id)}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected ? 'bg-slate-100/90' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#0B2545]">{q.bookingCode}</span>
                      <span className={`font-semibold ${st.textClass}`}>{st.label}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900">
                      {q.customerName}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {q.vehicleModel} · <span className="font-mono">{q.vehicleReg}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-slate-500">{q.franchiseName}</span>
                      <span className="font-mono font-semibold text-[#D97706] tabular-nums">
                        +{formatINR(extraSum)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Panel (8 cols) */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {!activeQuery ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <MessageSquareMore className="h-8 w-8 text-slate-300" strokeWidth={1.75} />
              <div className="mt-3 text-sm font-semibold text-slate-700">Select a customer query</div>
            </div>
          ) : (
            <div>
              {/* Top Meta Header */}
              <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <button
                      onClick={() => openBookingInspector(activeQuery.bookingId)}
                      className="font-mono font-bold text-[#0B2545] hover:underline"
                    >
                      {activeQuery.bookingCode}
                    </button>
                    <span>·</span>
                    <span className={`font-semibold ${getQueryStatusMeta(activeQuery.status).textClass}`}>
                      {getQueryStatusMeta(activeQuery.status).label}
                    </span>
                    <span>·</span>
                    <span>Raised {activeQuery.raisedAt}</span>
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                    {activeQuery.customerName} — {activeQuery.vehicleModel}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="flex items-center gap-1 font-mono">
                      <Phone className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                      {activeQuery.customerPhone}
                    </span>
                    <span>·</span>
                    <span>{activeQuery.franchiseName}</span>
                    <span>·</span>
                    <span>Tech: {activeQuery.technicianName}</span>
                  </div>
                </div>

                {/* Direct Resolution Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={handleCopyWhatsAppTemplate}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Copy Quote
                  </button>
                  {activeQuery.status !== 'approved' && (
                    <button
                      onClick={() =>
                        updateQueryStatus(
                          activeQuery.id,
                          'approved',
                          `Customer approved extra estimate (${formatINR(extraTotal)}). Cleared technician to proceed.`
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Mark Approved
                    </button>
                  )}
                  {activeQuery.status !== 'declined' && activeQuery.status !== 'approved' && (
                    <button
                      onClick={() =>
                        updateQueryStatus(
                          activeQuery.id,
                          'declined',
                          'Customer declined extra estimate. Proceed with base package only.'
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Declined
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Technician Inspection Finding */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <div className="text-xs font-semibold text-slate-700">
                    Technician Inspection Note ({activeQuery.technicianName})
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {activeQuery.technicianFinding}
                  </p>
                </div>

                {/* Side-by-Side Original vs Extra Estimate Table */}
                <div>
                  <h3 className="font-display text-xs font-semibold text-slate-500">
                    Itemized Extra-Estimate Breakdown
                  </h3>
                  <div className="mt-2.5 overflow-hidden rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                          <th className="px-4 py-2.5">Recommended Work / Part</th>
                          <th className="px-4 py-2.5">Inspection Reason</th>
                          <th className="px-4 py-2.5 text-right">Estimate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeQuery.extraItems.map((item) => (
                          <tr key={item.id}>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {item.partOrService}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{item.reason}</td>
                            <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                              {formatINR(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-slate-200 bg-slate-50/80 font-mono">
                        <tr>
                          <td colSpan={2} className="px-4 py-2 text-right text-slate-600 font-sans">
                            Original Base Package
                          </td>
                          <td className="px-4 py-2 text-right font-medium text-slate-700 tabular-nums">
                            {formatINR(activeQuery.originalAmount)}
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={2} className="px-4 py-2 text-right text-slate-600 font-sans">
                            Additional Estimate Subtotal
                          </td>
                          <td className="px-4 py-2 text-right font-semibold text-[#D97706] tabular-nums">
                            +{formatINR(extraTotal)}
                          </td>
                        </tr>
                        <tr className="border-t border-slate-200">
                          <td colSpan={2} className="px-4 py-2.5 text-right font-sans font-bold text-slate-900">
                            Revised Job Total
                          </td>
                          <td className="px-4 py-2.5 text-right text-sm font-bold text-[#0B2545] tabular-nums">
                            {formatINR(activeQuery.originalAmount + extraTotal)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Log Follow-Up Composer */}
                <form onSubmit={handleLogFollowUp} className="border-t border-slate-200 pt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-semibold text-slate-500">
                      Log Customer Follow-Up
                    </h3>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]">
                      {(['Call', 'WhatsApp'] as const).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setFollowUpChannel(ch)}
                          className={`rounded-md px-2.5 py-1 font-medium ${
                            followUpChannel === ch ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={followUpText}
                      onChange={(e) => setFollowUpText(e.target.value)}
                      placeholder={`Record ${followUpChannel} outcome with ${activeQuery.customerName}…`}
                      className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#0F294A] whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Log Note
                    </button>
                  </div>
                </form>

                {/* Follow-Up Audit Trail */}
                <div className="space-y-2.5">
                  <h3 className="font-display text-xs font-semibold text-slate-500">
                    Follow-Up Timeline ({activeQuery.followUpNotes.length})
                  </h3>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {activeQuery.followUpNotes.map((fn) => (
                      <div key={fn.id} className="flex items-start justify-between gap-4 px-4 py-3 text-xs">
                        <div>
                          <span className="font-semibold text-[#0B2545]">{fn.channel}</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="text-slate-700">{fn.note}</span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                          {fn.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
