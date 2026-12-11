import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { REVENUE_TREND_7D } from '../data/seedData';
import { DELAY_REASONS } from '../types/portal';
import { formatINR, formatSlaVariance, getBookingStatusMeta } from '../utils/format';

type TriageTab = 'overdue' | 'qc' | 'active';

export function DashboardView() {
  const {
    bookings,
    franchises,
    metrics,
    setActiveTab,
    openBookingInspector,
    openDelayModal,
    openEscalationModal,
    setDailyReportModalOpen,
    setBookingFranchiseFilter,
  } = usePortal();

  const [triageTab, setTriageTab] = useState<TriageTab>('overdue');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const triageBookings = useMemo(() => {
    // Strictly exclude delivered/completed bookings from priority triage queue
    const active = bookings.filter((b) => b.status !== 'completed');
    if (triageTab === 'overdue') {
      return active.filter((b) => b.status === 'overdue');
    }
    if (triageTab === 'qc') {
      return active.filter((b) => b.status === 'qc_pending' || b.status === 'qc_rework');
    }
    return active.sort((a, b) => a.slaVarianceMins - b.slaVarianceMins);
  }, [bookings, triageTab]);

  const maxRev = Math.max(...REVENUE_TREND_7D.map((d) => d.completedRevenue + d.pendingRevenue), 1);

  return (
    <div className="space-y-6">
      {/* Page Title Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live Bengaluru cluster supervision · 09 Dec 2026 · 4 active franchises
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span>
            Active Bays:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {franchises.reduce((s, f) => s + f.activeBays, 0)}/
              {franchises.reduce((s, f) => s + f.totalBays, 0)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Doorstep Vans:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {franchises.reduce((s, f) => s + f.doorstepVansActive, 0)}/
              {franchises.reduce((s, f) => s + f.doorstepVansTotal, 0)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Low Stock SKUs:{' '}
            <button
              onClick={() => setActiveTab('store')}
              className="font-mono font-semibold text-[#D97706] hover:underline tabular-nums"
            >
              {metrics.lowStockCount}
            </button>
          </span>
        </div>
      </div>

      {/* 4-Column Flat KPI Grid (Single Elevation, Hairline Borders) */}
      <section
        aria-label="Key Operational Metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <button
          onClick={() => setActiveTab('bookings')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Completed vs Active Jobs</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0B2545] transition-colors" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {metrics.completedCount}
            </span>
            <span className="font-mono text-sm font-medium text-slate-500 tabular-nums">
              / {metrics.pendingActiveCount} active
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Shop Visit &amp; Doorstep · {bookings.length} total today
          </div>
        </button>

        <button
          onClick={() => setActiveTab('revenue')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Completed Service Revenue</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0B2545] transition-colors" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 font-mono text-3xl font-bold tracking-tight text-emerald-700 tabular-nums">
            {formatINR(metrics.completedRevenue)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <span>In-progress pipeline:</span>
            <span className="font-mono font-semibold text-[#D97706] tabular-nums">
              {formatINR(metrics.pendingRevenue)}
            </span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('queries')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>SLA Breaches &amp; Open Queries</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0B2545] transition-colors" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span
              className={`font-mono text-3xl font-bold tracking-tight tabular-nums ${
                metrics.overdueCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {metrics.overdueCount}
            </span>
            <span className="text-xs font-medium text-slate-500">overdue jobs</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Pending estimate queries:{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {metrics.openQueriesCount}
            </span>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('qc')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Awaiting QC &amp; Rework</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0B2545] transition-colors" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight text-[#0B2545] tabular-nums">
              {metrics.qcPendingCount}
            </span>
            <span className="text-xs font-medium text-slate-500">in photo queue</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Rework in progress:{' '}
            <span className="font-mono font-semibold text-[#D97706] tabular-nums">
              {metrics.qcReworkCount}
            </span>
          </div>
        </button>
      </section>

      {/* Main 12-Column Operational Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 8 Cols: Actionable Priority Triage Queue (No delivered jobs mixed in!) */}
        <section className="xl:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Priority Incomplete Services &amp; Triage Queue
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Only active &amp; incomplete jobs appear here. Click any row to open the full job inspector.
              </p>
            </div>

            {/* Interactive Segmented Control */}
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
              <button
                onClick={() => setTriageTab('overdue')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  triageTab === 'overdue'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Overdue ({metrics.overdueCount})
              </button>
              <button
                onClick={() => setTriageTab('qc')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  triageTab === 'qc'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                QC Queue ({metrics.qcPendingCount + metrics.qcReworkCount})
              </button>
              <button
                onClick={() => setTriageTab('active')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  triageTab === 'active'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Active ({metrics.pendingActiveCount})
              </button>
            </div>
          </div>

          {triageBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" strokeWidth={1.75} />
              <div className="mt-3 font-display text-sm font-semibold text-slate-900">
                Queue is clear
              </div>
              <p className="mt-1 text-xs text-slate-500">
                No jobs currently require triage in this filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {triageBookings.map((b) => {
                const statusMeta = getBookingStatusMeta(b.status);
                const sla = formatSlaVariance(b.slaVarianceMins, b.status);
                const latestDelay = b.delayLogs[0];

                return (
                  <div
                    key={b.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div
                      onClick={() => openBookingInspector(b.id)}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      {/* Clean Unboxed Metadata Row (Zero Pills) */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-mono font-bold text-[#0B2545]">{b.code}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-slate-900">{b.customerName}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-slate-600">{b.vehicleReg}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className={`font-semibold ${statusMeta.textClass}`}>
                          {statusMeta.label}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`font-mono font-medium tabular-nums ${
                            sla.tone === 'danger'
                              ? 'text-red-700'
                              : sla.tone === 'warning'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {sla.text}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{b.franchiseName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{b.serviceMode === 'garage' ? 'Shop Visit' : 'Doorstep'}</span>
                        <span aria-hidden="true">·</span>
                        <span>Tech: {b.technicianName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-800 tabular-nums">
                          {formatINR(b.amount + b.extraEstimateAmount)}
                        </span>
                      </div>

                      {latestDelay ? (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-800">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#D97706]" strokeWidth={1.75} />
                          <span className="truncate">
                            Delay logged: {DELAY_REASONS[latestDelay.reasonCode].shortLabel} —{' '}
                            {latestDelay.note}
                          </span>
                        </div>
                      ) : b.status === 'overdue' ? (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                          <span>Action needed: No delay reason recorded yet</span>
                        </div>
                      ) : null}
                    </div>

                    {/* Row Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => openBookingInspector(b.id)}
                        className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Inspect
                      </button>

                      {b.status === 'qc_pending' ? (
                        <button
                          onClick={() => setActiveTab('qc')}
                          className="flex h-8 items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#0F294A] whitespace-nowrap"
                        >
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Review QC
                        </button>
                      ) : (
                        <button
                          onClick={() => openDelayModal(b.id)}
                          className="flex h-8 items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white hover:bg-[#0F294A] whitespace-nowrap"
                        >
                          Log Delay
                        </button>
                      )}

                      <button
                        onClick={() =>
                          openEscalationModal({
                            targetType: 'booking',
                            targetName: `${b.code} · ${b.franchiseName}`,
                            franchiseName: b.franchiseName,
                            relatedBookingCode: b.code,
                          })
                        }
                        title="Escalate to Main Admin"
                        aria-label={`Escalate ${b.code} to Admin`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-50 transition-colors"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs">
            <span className="text-slate-500">
              Showing {triageBookings.length} priority service record(s)
            </span>
            <button
              onClick={() => setActiveTab('bookings')}
              className="flex items-center gap-1 font-semibold text-[#0B2545] hover:underline"
            >
              Open full Bookings &amp; Delays ledger
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </section>

        {/* Right 4 Cols: Franchise SLA Health + 7-Day Revenue Pulse */}
        <div className="xl:col-span-4 space-y-6">
          {/* Franchise SLA Snapshot */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-sm font-bold text-slate-900">Franchise SLA Health</h2>
              <button
                onClick={() => setActiveTab('franchises')}
                className="text-xs font-semibold text-[#0B2545] hover:underline"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {franchises.map((f) => {
                const isLow = f.slaCompliancePct < 85;
                return (
                  <button
                    key={f.id}
                    onClick={() => {
                      setBookingFranchiseFilter(f.id);
                      setActiveTab('bookings');
                    }}
                    className="w-full px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{f.name}</span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          isLow ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {f.slaCompliancePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          isLow ? 'bg-red-600' : f.slaCompliancePct < 90 ? 'bg-[#D97706]' : 'bg-[#0B2545]'
                        }`}
                        style={{ width: `${Math.min(100, f.slaCompliancePct)}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Avg {f.avgTurnaroundHrs}h / {f.targetTurnaroundHrs}h target
                      </span>
                      <span className="font-mono tabular-nums">
                        Bays {f.activeBays}/{f.totalBays}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 7-Day Revenue Trend SVG Chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900">
                  7-Day Service Revenue
                </h2>
                <p className="text-[11px] text-slate-500">Completed vs pending pipeline</p>
              </div>
              <button
                onClick={() => setActiveTab('revenue')}
                className="text-xs font-semibold text-[#0B2545] hover:underline"
              >
                Ledger
              </button>
            </div>

            <div className="mt-4">
              <div className="flex h-36 items-end justify-between gap-2">
                {REVENUE_TREND_7D.map((pt, idx) => {
                  const total = pt.completedRevenue + pt.pendingRevenue;
                  const totalPct = Math.max(8, Math.round((total / maxRev) * 100));
                  const completedShare = Math.round((pt.completedRevenue / total) * 100);
                  return (
                    <div
                      key={pt.day}
                      onMouseEnter={() => setHoveredBar(idx)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="relative flex flex-1 flex-col items-center h-full justify-end"
                    >
                      {hoveredBar === idx && (
                        <div className="pointer-events-none absolute -top-11 z-10 whitespace-nowrap rounded-md bg-[#0B2545] px-2.5 py-1 text-[10px] font-mono text-white shadow-md">
                          {pt.day}: {formatINR(total)} ({pt.jobsCompleted} jobs)
                        </div>
                      )}
                      <div
                        className="flex w-full max-w-[28px] flex-col justify-end overflow-hidden rounded-t-md bg-amber-400/80 transition-opacity"
                        style={{ height: `${totalPct}%` }}
                      >
                        <div
                          className="w-full bg-[#0B2545]"
                          style={{ height: `${completedShare}%` }}
                        />
                      </div>
                      <span className="mt-2 font-mono text-[10px] text-slate-500">{pt.day.replace(' Dec', '')}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-xs bg-[#0B2545]" />
                    Completed
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-xs bg-amber-400" />
                    Pending
                  </span>
                </div>
                <span className="font-mono font-medium text-slate-700 tabular-nums">
                  {formatINR(REVENUE_TREND_7D.reduce((s, d) => s + d.completedRevenue, 0))} 7d
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* End-of-Shift Handover Readiness Strip */}
      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-slate-600">
          <span className="font-display font-semibold text-slate-900">Shift Handover Summary: </span>
          <span className="font-mono font-medium text-emerald-700 tabular-nums">
            {metrics.completedCount} completed
          </span>
          <span className="mx-2 text-slate-300">·</span>
          <span className="font-mono font-medium text-slate-800 tabular-nums">
            {metrics.pendingActiveCount} active
          </span>
          <span className="mx-2 text-slate-300">·</span>
          <span className="font-mono font-medium text-[#0B2545] tabular-nums">
            {formatINR(metrics.completedRevenue)} collected
          </span>
          <span className="mx-2 text-slate-300">·</span>
          <span className="font-mono font-medium text-[#D97706] tabular-nums">
            {metrics.pendingOrdersCount} procurement UTRs pending
          </span>
        </div>
        <button
          onClick={() => setDailyReportModalOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97706] hover:text-amber-700 whitespace-nowrap"
        >
          Review &amp; Send Daily Report
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </section>
    </div>
  );
}
