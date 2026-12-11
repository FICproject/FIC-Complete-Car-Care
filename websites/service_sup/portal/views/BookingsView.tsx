import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { BookingStatus, DELAY_REASONS, ServiceMode } from '../types/portal';
import { exportToCsv, formatINR, formatSlaVariance, getBookingStatusMeta } from '../utils/format';

type StatusFilter = 'all' | BookingStatus;
type ModeFilter = 'all' | ServiceMode;

export function BookingsView() {
  const {
    bookings,
    franchises,
    bookingFranchiseFilter,
    setBookingFranchiseFilter,
    openBookingInspector,
    openDelayModal,
    openEscalationModal,
  } = usePortal();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (modeFilter !== 'all' && b.serviceMode !== modeFilter) return false;
      if (bookingFranchiseFilter !== 'all' && b.franchiseId !== bookingFranchiseFilter) return false;
      if (
        q &&
        !b.code.toLowerCase().includes(q) &&
        !b.customerName.toLowerCase().includes(q) &&
        !b.vehicleReg.toLowerCase().includes(q) &&
        !b.vehicleModel.toLowerCase().includes(q) &&
        !b.technicianName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, statusFilter, modeFilter, bookingFranchiseFilter, search]);

  const handleExportCsv = () => {
    exportToCsv(
      'fic-cccp-bookings-sla.csv',
      ['Booking Code', 'Customer', 'Vehicle', 'Plate', 'Mode', 'Franchise', 'Technician', 'Status', 'Base INR', 'Extra INR', 'Delay Reason'],
      filtered.map((b) => [
        b.code,
        b.customerName,
        b.vehicleModel,
        b.vehicleReg,
        b.serviceMode,
        b.franchiseName,
        b.technicianName,
        b.status,
        b.amount,
        b.extraEstimateAmount,
        b.delayLogs[0] ? DELAY_REASONS[b.delayLogs[0].reasonCode].label : 'None',
      ])
    );
  };

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { all: bookings.length };
    bookings.forEach((b) => {
      map[b.status] = (map[b.status] || 0) + 1;
    });
    return map;
  }, [bookings]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Bookings &amp; Delays
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track live garage and doorstep bookings, enforce turnaround SLAs, and log standardized delay codes.
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
          Export CSV
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Segmented Status Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['all', 'All'],
                ['overdue', 'Overdue'],
                ['in_progress', 'In Progress'],
                ['qc_pending', 'QC Pending'],
                ['qc_rework', 'QC Rework'],
                ['pending', 'Scheduled'],
                ['completed', 'Delivered'],
              ] as [StatusFilter, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setStatusFilter(val)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label} <span className="font-mono text-[11px] text-slate-400">({statusCounts[val] || 0})</span>
              </button>
            ))}
          </div>

          {/* Service Mode Switch */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start lg:self-auto">
            {(
              [
                ['all', 'All Modes'],
                ['garage', 'Garage'],
                ['doorstep', 'Doorstep'],
              ] as [ModeFilter, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setModeFilter(val)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  modeFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Franchise Select */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={1.75} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking code (FIC-1037), customer, plate (KA-03), vehicle, or technician…"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={bookingFranchiseFilter}
            onChange={(e) => setBookingFranchiseFilter(e.target.value)}
            aria-label="Filter by franchise"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#0B2545] focus:outline-none"
          >
            <option value="all">All Franchises</option>
            {franchises.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* High-Density Data Grid */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">Booking</th>
                <th className="px-3 py-3 whitespace-nowrap">Customer &amp; Vehicle</th>
                <th className="px-3 py-3 whitespace-nowrap">Franchise &amp; Tech</th>
                <th className="px-3 py-3 whitespace-nowrap">Status &amp; SLA</th>
                <th className="px-3 py-3 whitespace-nowrap">Delay Audit</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Value</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-500">
                    No service bookings match the active filters.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const statusMeta = getBookingStatusMeta(b.status);
                  const sla = formatSlaVariance(b.slaVarianceMins, b.status);
                  const latestDelay = b.delayLogs[0];

                  return (
                    <tr
                      key={b.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pl-5 pr-3 align-top whitespace-nowrap">
                        <button
                          onClick={() => openBookingInspector(b.id)}
                          className="font-mono font-bold text-[#0B2545] hover:underline"
                        >
                          {b.code}
                        </button>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {b.serviceMode === 'garage' ? 'Shop Visit' : 'Doorstep'} · {b.bayOrVan}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-top">
                        <div className="font-semibold text-slate-900">{b.customerName}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          <span className="font-mono text-slate-700">{b.vehicleReg}</span> · {b.vehicleModel}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400 truncate max-w-[240px]">
                          {b.servicePackage}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-top whitespace-nowrap">
                        <div className="font-medium text-slate-900">{b.franchiseName}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Tech: {b.technicianName}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-top whitespace-nowrap">
                        <div className={`font-semibold ${statusMeta.textClass}`}>
                          {statusMeta.label}
                        </div>
                        <div
                          className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                            sla.tone === 'danger'
                              ? 'text-red-700 font-semibold'
                              : sla.tone === 'warning'
                              ? 'text-amber-700'
                              : sla.tone === 'success'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {sla.text}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-top max-w-[200px]">
                        {latestDelay ? (
                          <div>
                            <div className="font-medium text-amber-800">
                              {DELAY_REASONS[latestDelay.reasonCode].shortLabel}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                              {latestDelay.note}
                            </div>
                          </div>
                        ) : b.status === 'overdue' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-red-700">
                            <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                            Unlogged breach
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatINR(b.amount + b.extraEstimateAmount)}
                        </div>
                        {b.extraEstimateAmount > 0 && (
                          <div className="mt-0.5 font-mono text-[11px] text-[#D97706] tabular-nums">
                            +{formatINR(b.extraEstimateAmount)} extra
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openBookingInspector(b.id)}
                            title="Inspect job details"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3 w-3" strokeWidth={1.75} />
                            Inspect
                          </button>
                          {b.status !== 'completed' && (
                            <button
                              onClick={() => openDelayModal(b.id)}
                              className="inline-flex h-7 items-center rounded-md bg-[#0B2545] px-2.5 text-[11px] font-semibold text-white hover:bg-[#0F294A]"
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
                            aria-label={`Escalate ${b.code}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-red-200 bg-white text-red-700 hover:bg-red-50"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
