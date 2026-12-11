import { useMemo, useState } from 'react';
import { ArrowUpDown, Search, ShieldAlert, Star } from 'lucide-react';
import { usePortal } from '../context/PortalContext';

type SortKey = 'qc' | 'completed' | 'tat' | 'rework';

export function TechnicianScorecardView() {
  const { technicians, franchises, openEscalationModal } = usePortal();

  const [franchiseFilter, setFranchiseFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('qc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return technicians
      .filter((t) => {
        if (franchiseFilter !== 'all' && t.franchiseId !== franchiseFilter) return false;
        if (
          q &&
          !t.name.toLowerCase().includes(q) &&
          !t.employeeCode.toLowerCase().includes(q) &&
          !t.specialization.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'qc') return b.firstTimeQcPassPct - a.firstTimeQcPassPct;
        if (sortBy === 'completed') return b.jobsCompletedMonth - a.jobsCompletedMonth;
        if (sortBy === 'tat') return a.avgTurnaroundHrs - b.avgTurnaroundHrs;
        return b.reworkCountMonth - a.reworkCountMonth;
      });
  }, [technicians, franchiseFilter, search, sortBy]);

  const avgQcPass =
    technicians.reduce((s, t) => s + t.firstTimeQcPassPct, 0) / Math.max(technicians.length, 1);
  const avgTat =
    technicians.reduce((s, t) => s + t.avgTurnaroundHrs, 0) / Math.max(technicians.length, 1);
  const totalReworks = technicians.reduce((s, t) => s + t.reworkCountMonth, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Technician Scorecard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Evaluate technician completion throughput, first-time QC pass rates, turnaround speed, and escalate workmanship issues.
        </p>
      </div>

      {/* Workforce Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Active Technicians</div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {technicians.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across {franchises.length} franchise hubs</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Avg First-Time QC Pass</div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {avgQcPass.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-500">Cluster benchmark: ≥ 90.0%</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Mean Job Turnaround</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0B2545] tabular-nums">
            {avgTat.toFixed(1)}h
          </div>
          <div className="mt-1 text-xs text-slate-500">Shop visit &amp; doorstep blended</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Monthly QC Reworks</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#D97706] tabular-nums">
            {totalReworks}
          </div>
          <div className="mt-1 text-xs text-slate-500">Flag technicians with ≥ 5 reworks</div>
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={1.75} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search technician name, employee ID, or specialization…"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={franchiseFilter}
            onChange={(e) => setFranchiseFilter(e.target.value)}
            aria-label="Filter technicians by franchise"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">All Franchises</option>
            {franchises.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 h-9 text-xs text-slate-600">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort technicians"
              className="bg-transparent font-medium text-slate-800 focus:outline-none"
            >
              <option value="qc">Sort: QC Pass %</option>
              <option value="completed">Sort: Most Completed</option>
              <option value="tat">Sort: Fastest Turnaround</option>
              <option value="rework">Sort: Highest Rework</option>
            </select>
          </div>
        </div>
      </div>

      {/* Scorecard Grid Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 pl-5 pr-3">Technician</th>
                <th className="px-3 py-3">Franchise &amp; Status</th>
                <th className="px-3 py-3 text-right">Jobs (Mo / Live)</th>
                <th className="px-3 py-3 text-right">Avg TAT</th>
                <th className="px-3 py-3 min-w-[160px]">First-Time QC Pass</th>
                <th className="px-3 py-3 text-right">Reworks / Breaches</th>
                <th className="px-3 py-3 text-right">Rating</th>
                <th className="py-3 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((t) => {
                const needsAttention = t.firstTimeQcPassPct < 85 || t.reworkCountMonth >= 5;
                return (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 pl-5 pr-3 align-top">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-slate-900">
                          {t.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {t.employeeCode}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{t.specialization}</div>
                    </td>

                    <td className="px-3 py-4 align-top whitespace-nowrap">
                      <div className="font-medium text-slate-900">{t.franchiseName}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{t.status}</div>
                    </td>

                    <td className="px-3 py-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{t.jobsCompletedMonth}</span>
                      <span className="mx-1 text-slate-300">/</span>
                      <span className="text-[#0B2545]">{t.activeJobs} live</span>
                    </td>

                    <td className="px-3 py-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <span className={t.avgTurnaroundHrs > 4 ? 'font-semibold text-red-700' : 'text-slate-900'}>
                        {t.avgTurnaroundHrs.toFixed(1)}h
                      </span>
                    </td>

                    <td className="px-3 py-4 align-top">
                      <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                        <span
                          className={`font-bold ${
                            t.firstTimeQcPassPct < 85
                              ? 'text-red-700'
                              : t.firstTimeQcPassPct < 92
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {t.firstTimeQcPassPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            t.firstTimeQcPassPct < 85
                              ? 'bg-red-600'
                              : t.firstTimeQcPassPct < 92
                              ? 'bg-[#D97706]'
                              : 'bg-emerald-600'
                          }`}
                          style={{ width: `${t.firstTimeQcPassPct}%` }}
                        />
                      </div>
                    </td>

                    <td className="px-3 py-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <span className={t.reworkCountMonth >= 5 ? 'font-bold text-red-700' : 'text-slate-800'}>
                        {t.reworkCountMonth} rw
                      </span>
                      <span className="mx-1 text-slate-300">·</span>
                      <span className={t.slaBreachesMonth >= 3 ? 'font-semibold text-amber-700' : 'text-slate-600'}>
                        {t.slaBreachesMonth} sla
                      </span>
                    </td>

                    <td className="px-3 py-4 align-top text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" strokeWidth={1.75} />
                        {t.customerRating.toFixed(1)}
                      </span>
                    </td>

                    <td className="py-4 pl-3 pr-5 align-top text-right whitespace-nowrap">
                      <button
                        onClick={() =>
                          openEscalationModal({
                            targetType: 'technician',
                            targetName: `${t.name} (${t.employeeCode})`,
                            franchiseName: t.franchiseName,
                          })
                        }
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          needsAttention
                            ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Escalate Tech to Admin
                      </button>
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
