import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Phone,
  ShieldAlert,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { BookingStatus, DELAY_REASONS } from '../../types/portal';
import { formatINR, formatSlaVariance, getBookingStatusMeta } from '../../utils/format';

export function BookingInspectorDrawer() {
  const {
    inspectedBookingId,
    closeBookingInspector,
    bookings,
    technicians,
    openDelayModal,
    openEscalationModal,
    updateBookingStatus,
    reassignBookingTechnician,
    setActiveTab,
  } = usePortal();

  const booking = bookings.find((b) => b.id === inspectedBookingId);
  if (!booking) return null;

  const statusMeta = getBookingStatusMeta(booking.status);
  const sla = formatSlaVariance(booking.slaVarianceMins, booking.status);
  const franchiseTechs = technicians.filter((t) => t.franchiseId === booking.franchiseId);
  const assignableTechs = franchiseTechs.length > 0 ? franchiseTechs : technicians;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
        onClick={closeBookingInspector}
      />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white border-l border-slate-200 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5 text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#0B2545]">{booking.code}</span>
              <span>·</span>
              <span className={`font-semibold ${statusMeta.textClass}`}>{statusMeta.label}</span>
              <span>·</span>
              <span className="capitalize">
                {booking.serviceMode === 'garage' ? 'Shop Visit' : 'Doorstep'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
              {booking.vehicleModel} — <span className="font-mono text-base">{booking.vehicleReg}</span>
            </h2>
          </div>
          <button
            onClick={closeBookingInspector}
            aria-label="Close booking inspector"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* SLA & Financial Summary Strip */}
          <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="p-3.5">
              <div className="text-[11px] font-medium text-slate-500">SLA Status</div>
              <div
                className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                  sla.tone === 'danger'
                    ? 'text-red-700'
                    : sla.tone === 'warning'
                    ? 'text-amber-700'
                    : sla.tone === 'success'
                    ? 'text-emerald-700'
                    : 'text-slate-900'
                }`}
              >
                {sla.text}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Target {booking.slaTargetAt}</div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Base Package</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatINR(booking.amount)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Extra: {formatINR(booking.extraEstimateAmount)}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Total Value</div>
              <div className="mt-1 font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                {formatINR(booking.amount + booking.extraEstimateAmount)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">{booking.bayOrVan}</div>
            </div>
          </div>

          {/* Customer & Service Details */}
          <div className="space-y-2.5">
            <h3 className="font-display text-xs font-semibold text-slate-500">
              Customer & Assignment
            </h3>
            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3 text-sm">
              <div>
                <div className="text-xs text-slate-500">Customer</div>
                <div className="mt-0.5 font-semibold text-slate-900">{booking.customerName}</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-slate-600">
                  <Phone className="h-3 w-3 text-slate-400" strokeWidth={1.75} />
                  {booking.customerPhone}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Franchise Location</div>
                <div className="mt-0.5 font-semibold text-slate-900">{booking.franchiseName}</div>
                <div className="mt-0.5 text-xs text-slate-600">{booking.bayOrVan}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-slate-500">Service Package</div>
                <div className="mt-0.5 font-medium text-slate-900">{booking.servicePackage}</div>
              </div>
            </div>
          </div>

          {/* Supervisor Quick Controls: Status & Tech Reassignment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-5">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Wrench className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                Stage Override
              </label>
              <select
                value={booking.status}
                onChange={(e) => updateBookingStatus(booking.id, e.target.value as BookingStatus)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0B2545] focus:outline-none"
              >
                <option value="pending">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="qc_pending">QC Pending</option>
                <option value="qc_rework">QC Rework</option>
                <option value="overdue">Overdue</option>
                <option value="completed">Delivered / Completed</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <UserCheck className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                Assigned Technician
              </label>
              <select
                value={booking.technicianId}
                onChange={(e) => reassignBookingTechnician(booking.id, e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0B2545] focus:outline-none"
              >
                {assignableTechs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.employeeCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Service Progress Timeline */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="font-display text-xs font-semibold text-slate-500">
              Service Progress Timeline
            </h3>
            <ol className="mt-3 space-y-3">
              {booking.timeline.map((step, i) => (
                <li key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    {step.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-300 shrink-0" strokeWidth={1.75} />
                    )}
                    <span className={step.completed ? 'font-medium text-slate-900' : 'text-slate-500'}>
                      {step.step}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">{step.time}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Delay Audit Trail */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-semibold text-slate-500">
                Delay Audit Log ({booking.delayLogs.length})
              </h3>
              {booking.status !== 'completed' && (
                <button
                  onClick={() => openDelayModal(booking.id)}
                  className="text-xs font-semibold text-[#0B2545] hover:underline"
                >
                  + Log Delay Reason
                </button>
              )}
            </div>
            {booking.delayLogs.length === 0 ? (
              <p className="mt-2.5 text-xs text-slate-500">
                No delay reasons recorded for this job yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {booking.delayLogs.map((dl) => (
                  <div key={dl.id} className="p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-amber-800">
                        {DELAY_REASONS[dl.reasonCode].label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        +{dl.etaExtensionMins}m · {dl.loggedAt}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{dl.note}</p>
                    <div className="mt-1 text-[11px] text-slate-400">Logged by {dl.loggedBy}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            onClick={() => {
              openEscalationModal({
                targetType: 'booking',
                targetName: `${booking.code} · ${booking.franchiseName}`,
                franchiseName: booking.franchiseName,
                relatedBookingCode: booking.code,
              });
            }}
            className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
          >
            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
            Escalate to Admin
          </button>

          <div className="flex items-center gap-2">
            {booking.status === 'qc_pending' && (
              <button
                onClick={() => {
                  closeBookingInspector();
                  setActiveTab('qc');
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-100 transition-colors"
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                Open QC Photos
              </button>
            )}
            {booking.status !== 'completed' && (
              <button
                onClick={() => openDelayModal(booking.id)}
                className="flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F294A] transition-colors"
              >
                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                Log Delay Reason
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
