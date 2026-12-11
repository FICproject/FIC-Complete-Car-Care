import { ArrowRight, Phone, ShieldAlert, TrendingDown, TrendingUp } from 'lucide-react';
import { usePortal } from '../context/PortalContext';

export function FranchiseSlaView() {
  const {
    franchises,
    bookings,
    setBookingFranchiseFilter,
    setSelectedServiceFranchiseId,
    setActiveTab,
    openEscalationModal,
  } = usePortal();

  const avgCompliance =
    franchises.reduce((s, f) => s + f.slaCompliancePct, 0) / Math.max(franchises.length, 1);
  const totalOverdueToday = bookings.filter((b) => b.status === 'overdue').length;
  const totalOpenEscalations = franchises.reduce((s, f) => s + f.openEscalations, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Franchise SLA Compliance
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor franchise-wise turnaround adherence, bay utilization, overdue jobs, and regional escalations.
        </p>
      </div>

      {/* Cluster Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Cluster Avg SLA Compliance</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0B2545] tabular-nums">
            {avgCompliance.toFixed(1)}%
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Target benchmark: ≥ 90.0%</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Active Overdue Jobs Today</div>
          <div
            className={`mt-2 font-mono text-3xl font-bold tabular-nums ${
              totalOverdueToday > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {totalOverdueToday}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Across {franchises.length} Bengaluru hubs</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Open Franchise Escalations</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#D97706] tabular-nums">
            {totalOpenEscalations}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Tracked with Main Admin</div>
        </div>
      </div>

      {/* Franchise Benchmarking Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Franchise Performance Matrix
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 pl-5 pr-3">Franchise &amp; Manager</th>
                <th className="px-3 py-3">SLA Compliance</th>
                <th className="px-3 py-3">Avg vs Target TAT</th>
                <th className="px-3 py-3">Bay &amp; Van Load</th>
                <th className="px-3 py-3 text-right">Today Overdue</th>
                <th className="px-3 py-3 text-right">Monthly Done / Late</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {franchises.map((f) => {
                const overdueNow = bookings.filter(
                  (b) => b.franchiseId === f.id && b.status === 'overdue'
                ).length;
                const activeNow = bookings.filter(
                  (b) => b.franchiseId === f.id && b.status !== 'completed'
                ).length;
                const isBelowBenchmark = f.slaCompliancePct < 85;
                const tatOver = f.avgTurnaroundHrs > f.targetTurnaroundHrs;

                return (
                  <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 pl-5 pr-3 align-top">
                      <div className="font-display text-sm font-bold text-slate-900">{f.name}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{f.cityZone}</div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{f.managerName}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="h-3 w-3 text-slate-400" strokeWidth={1.75} />
                          {f.managerPhone}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-4 align-top min-w-[170px]">
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            isBelowBenchmark
                              ? 'text-red-700'
                              : f.slaCompliancePct < 90
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {f.slaCompliancePct.toFixed(1)}%
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 font-mono text-[11px] tabular-nums ${
                            f.trendDeltaPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {f.trendDeltaPct >= 0 ? (
                            <TrendingUp className="h-3 w-3" strokeWidth={1.75} />
                          ) : (
                            <TrendingDown className="h-3 w-3" strokeWidth={1.75} />
                          )}
                          {f.trendDeltaPct >= 0 ? '+' : ''}
                          {f.trendDeltaPct}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            isBelowBenchmark
                              ? 'bg-red-600'
                              : f.slaCompliancePct < 90
                              ? 'bg-[#D97706]'
                              : 'bg-[#0B2545]'
                          }`}
                          style={{ width: `${Math.min(100, f.slaCompliancePct)}%` }}
                        />
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {isBelowBenchmark ? 'Below 85% SLA threshold' : 'Meeting cluster standard'}
                      </div>
                    </td>

                    <td className="px-3 py-4 align-top whitespace-nowrap">
                      <div
                        className={`font-mono font-semibold tabular-nums ${
                          tatOver ? 'text-red-700' : 'text-slate-900'
                        }`}
                      >
                        {f.avgTurnaroundHrs.toFixed(1)}h avg
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                        Target: {f.targetTurnaroundHrs.toFixed(1)}h
                      </div>
                    </td>

                    <td className="px-3 py-4 align-top whitespace-nowrap">
                      <div className="font-mono text-slate-900 tabular-nums">
                        Bays: <strong>{f.activeBays}</strong>/{f.totalBays}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                        Vans: {f.doorstepVansActive}/{f.doorstepVansTotal} · {activeNow} live
                      </div>
                    </td>

                    <td className="px-3 py-4 align-top text-right whitespace-nowrap">
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          overdueNow > 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {overdueNow}
                      </span>
                    </td>

                    <td className="px-3 py-4 align-top text-right whitespace-nowrap font-mono tabular-nums">
                      <span className="font-semibold text-slate-900">{f.monthlyCompleted}</span>
                      <span className="mx-1 text-slate-300">/</span>
                      <span className="text-red-700">{f.monthlyOverdue}</span>
                    </td>

                    <td className="py-4 pl-3 pr-5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedServiceFranchiseId(f.id);
                            setActiveTab('services');
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Services
                        </button>
                        <button
                          onClick={() => {
                            setBookingFranchiseFilter(f.id);
                            setActiveTab('bookings');
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Bookings
                          <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                        </button>
                        <button
                          onClick={() =>
                            openEscalationModal({
                              targetType: 'franchise',
                              targetName: f.name,
                              franchiseName: f.name,
                            })
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Escalate
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
