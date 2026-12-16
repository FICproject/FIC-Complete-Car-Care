import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';

const SHIFT_SLOTS = [
  'Morning (08:00–14:00)',
  'Full Day (09:00–19:00)',
  'Evening (14:00–21:00)',
];

const BOTTLENECK_OPTIONS = [
  'Parts / Consumables Delay',
  'Workshop Bay Congestion',
  'Awaiting Customer Estimate',
  'Doorstep Transit Delay',
  'QC Rework Queue',
  'Technician Shortage',
  'Equipment / Tool Downtime',
];

const SLA_HEALTH_OPTIONS = [
  {
    value: 'on_track',
    label: 'On Track',
    hint: 'All hubs meeting SLA targets',
    icon: CheckCircle2,
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-900',
    textClass: 'text-emerald-700',
  },
  {
    value: 'attention_needed',
    label: 'Attention Needed',
    hint: 'Minor delays or parts wait',
    icon: AlertTriangle,
    activeClass: 'border-amber-600 bg-amber-50 text-amber-900',
    textClass: 'text-amber-700',
  },
  {
    value: 'critical',
    label: 'Critical Escalation',
    hint: 'Immediate Admin action needed',
    icon: ShieldAlert,
    activeClass: 'border-red-600 bg-red-50 text-red-900',
    textClass: 'text-red-700',
  },
];

const ESCALATION_CATEGORIES = [
  'SLA Breach / Delay',
  'QC Quality Rejection',
  'Parts / Procurement Shortage',
  'Customer Complaint',
  'Franchise Compliance',
  'Technician Attendance / Conduct',
];

const SEVERITY_LEVELS = [
  { value: 'low', label: 'Low', activeClass: 'border-slate-700 bg-slate-100 text-slate-900' },
  { value: 'medium', label: 'Medium', activeClass: 'border-amber-600 bg-amber-50 text-amber-900' },
  { value: 'high', label: 'High', activeClass: 'border-orange-600 bg-orange-50 text-orange-900' },
  { value: 'critical', label: 'Critical', activeClass: 'border-red-600 bg-red-50 text-red-900' },
];

function formatInr(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function getHealthMeta(health) {
  return SLA_HEALTH_OPTIONS.find((h) => h.value === health) || SLA_HEALTH_OPTIONS[0];
}

export function ServiceDailyReportModal({
  open,
  onClose,
  onSubmit,
  liveDefaults,
  garages = [],
  overdueList = [],
  initialHandover = '',
}) {
  const [reportDate, setReportDate] = useState(getTodayISO());
  const [shiftSlot, setShiftSlot] = useState(SHIFT_SLOTS[1]);
  const [hubScope, setHubScope] = useState('All Assigned Hubs');
  const [slaHealth, setSlaHealth] = useState('on_track');
  const [priorityGarage, setPriorityGarage] = useState('');
  const [bottleneckTags, setBottleneckTags] = useState([]);
  const [metrics, setMetrics] = useState(liveDefaults);
  const [highlights, setHighlights] = useState('');
  const [adminActionRequired, setAdminActionRequired] = useState('');
  const [urgentAdminReview, setUrgentAdminReview] = useState(false);
  const [nextShiftHandover, setNextShiftHandover] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReportDate(getTodayISO());
    setShiftSlot(SHIFT_SLOTS[1]);
    setHubScope('All Assigned Hubs');
    const inferredHealth =
      liveDefaults.delayedCount >= 3
        ? 'critical'
        : liveDefaults.delayedCount > 0 || liveDefaults.queriesRaised > 0
          ? 'attention_needed'
          : 'on_track';
    setSlaHealth(inferredHealth);
    setUrgentAdminReview(inferredHealth === 'critical');
    setPriorityGarage(overdueList[0]?.franchiseId?.garageName || '');
    const initialTags = [];
    if (overdueList.some((b) => b.delayReasonCode === 'parts_delay')) {
      initialTags.push('Parts / Consumables Delay');
    }
    if (liveDefaults.qcRework > 0) {
      initialTags.push('QC Rework Queue');
    }
    setBottleneckTags(initialTags);
    setMetrics({ ...liveDefaults });
    setHighlights('');
    setAdminActionRequired('');
    setNextShiftHandover(initialHandover || '');
    setError('');
  }, [open]);

  const completionRate = useMemo(() => {
    const total = Number(metrics.totalBookings) || 0;
    const completed = Number(metrics.completedCount) || 0;
    if (total <= 0) return 0;
    return Math.min(100, Math.round((completed / total) * 100));
  }, [metrics.totalBookings, metrics.completedCount]);

  const totalPipelineRevenue =
    (Number(metrics.completedRevenue) || 0) + (Number(metrics.pendingRevenue) || 0);

  const isModified = useMemo(() => {
    return Object.keys(liveDefaults).some(
      (k) => Number(metrics[k] || 0) !== Number(liveDefaults[k] || 0)
    );
  }, [metrics, liveDefaults]);

  if (!open) return null;

  const toggleBottleneck = (tag) => {
    setBottleneckTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const updateMetric = (key, rawVal) => {
    const parsed = Math.max(0, Number(rawVal) || 0);
    setMetrics((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleHealthSelect = (val) => {
    setSlaHealth(val);
    if (val === 'critical') setUrgentAdminReview(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!highlights.trim() && !adminActionRequired.trim()) {
      setError('Please enter operational highlights or bottlenecks/admin action notes before submitting.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const combinedNotes = [
        highlights.trim(),
        adminActionRequired.trim() ? `Admin Action: ${adminActionRequired.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      await onSubmit({
        reportDate,
        shiftSlot,
        hubScope,
        slaHealth,
        priorityGarage,
        bottleneckTags,
        metrics,
        pendingBreakdown: overdueList.map((b) => ({
          bookingId: b._id,
          bookingCode: b.bookingCode,
          delayReasonCode: b.delayReasonCode || 'other',
          delayRemarks: b.delayRemarks || 'Pending update',
        })),
        highlights: highlights.trim(),
        adminActionRequired: adminActionRequired.trim(),
        urgentAdminReview,
        nextShiftHandover: nextShiftHandover.trim(),
        supervisorNotes: combinedNotes,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to submit report. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <form
        onSubmit={handleFormSubmit}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Sticky Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D97706] uppercase tracking-wider">
              <FileText size={14} strokeWidth={1.75} />
              <span>Service Supervisor Daily Submission</span>
            </div>
            <h3 className="font-bold text-lg text-[#0F294A] mt-0.5">
              Submit Daily Work &amp; Revenue Report
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Completion Rate: <strong className="text-slate-800">{completionRate}%</strong> ·
              Pipeline Total: <strong className="text-slate-800">{formatInr(totalPipelineRevenue)}</strong> ·
              Overdue Attached: <strong className="text-slate-800">{overdueList.length}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
            aria-label="Close modal"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2">
              <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Report Scope & Shift Health */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Shift Metadata &amp; Operational Health
              </h4>
              <span className="text-[11px] text-slate-400">Required for Main Admin audit log</span>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Report Date
                </label>
                <input
                  type="date"
                  required
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hub / Zone Covered
                </label>
                <select
                  value={hubScope}
                  onChange={(e) => setHubScope(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                >
                  <option value="All Assigned Hubs">All Assigned Hubs</option>
                  {garages.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="Bengaluru Urban Cluster">Bengaluru Urban Cluster</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Priority Garage Needing Attention
                </label>
                <select
                  value={priorityGarage}
                  onChange={(e) => setPriorityGarage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                >
                  <option value="">None — All Garages Within SLA</option>
                  {garages.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Shift Slot
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SHIFT_SLOTS.map((slot) => {
                    const shortLabel = slot.split(' (')[0];
                    const timePart = slot.match(/\(([^)]+)\)/)?.[1] || '';
                    const active = shiftSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setShiftSlot(slot)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition cursor-pointer ${
                          active
                            ? 'border-[#0F294A] bg-[#0F294A] text-white'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="text-xs font-semibold whitespace-nowrap">{shortLabel}</div>
                        <div
                          className={`text-[10px] font-mono mt-0.5 ${
                            active ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {timePart}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Overall SLA Health Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SLA_HEALTH_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = slaHealth === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleHealthSelect(opt.value)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition cursor-pointer ${
                          active
                            ? opt.activeClass
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                          <Icon size={13} strokeWidth={1.75} className="shrink-0" />
                          <span className="truncate">{opt.label.split(' ')[0]}</span>
                        </div>
                        <div className="text-[10px] opacity-80 truncate mt-0.5">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Audited Operations & Revenue Metrics */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Verified Service, QC &amp; Revenue Audit
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Pre-filled from live portal queues — adjust any counter if reconciling offline bay logs.
                </p>
              </div>
              {isModified && (
                <button
                  type="button"
                  onClick={() => setMetrics({ ...liveDefaults })}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <RotateCcw size={12} strokeWidth={1.75} />
                  <span>Reset to Live Counts</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              {[
                { key: 'totalBookings', label: 'Total Bookings', live: liveDefaults.totalBookings },
                { key: 'completedCount', label: 'Completed Jobs', live: liveDefaults.completedCount },
                { key: 'pendingCount', label: 'Pending / Active', live: liveDefaults.pendingCount },
                { key: 'delayedCount', label: 'Overdue / SLA Breach', live: liveDefaults.delayedCount },
                { key: 'qcApproved', label: 'QC Approved', live: liveDefaults.qcApproved },
                { key: 'qcRework', label: 'QC Reworks', live: liveDefaults.qcRework },
                { key: 'queriesRaised', label: 'Open Cust. Queries', live: liveDefaults.queriesRaised },
                { key: 'queriesResolved', label: 'Queries Resolved', live: liveDefaults.queriesResolved },
                { key: 'procurementVerified', label: 'Procurement Orders', live: liveDefaults.procurementVerified },
                { key: 'techniciansOnDuty', label: 'Technicians On Duty', live: liveDefaults.techniciansOnDuty },
                { key: 'completedRevenue', label: 'Completed Revenue (₹)', live: liveDefaults.completedRevenue, isCurrency: true },
                { key: 'pendingRevenue', label: 'Pending Revenue (₹)', live: liveDefaults.pendingRevenue, isCurrency: true },
              ].map((field) => (
                <div key={field.key} className="bg-white rounded-lg border border-slate-200 p-2.5">
                  <label className="block text-[11px] font-semibold text-slate-600 truncate">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={metrics[field.key] ?? 0}
                    onChange={(e) => updateMetric(field.key, e.target.value)}
                    className="w-full mt-1 px-2 py-1 rounded border border-slate-200 text-sm font-mono font-semibold tabular-nums text-slate-900 focus:outline-none focus:border-[#0F294A]"
                  />
                  <div className="text-[10px] text-slate-400 font-mono tabular-nums mt-1">
                    Live: {field.isCurrency ? formatInr(field.live) : field.live}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Bottleneck Drivers & Overdue Attachment */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Primary Delay Drivers &amp; Bottleneck Tags
              </h4>
              <span className="text-[11px] text-slate-400">
                {bottleneckTags.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {BOTTLENECK_OPTIONS.map((tag) => {
                const selected = bottleneckTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleBottleneck(tag)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[#0F294A] bg-[#0F294A] text-white'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            {overdueList.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1.5">
                <div className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                  <Clock size={13} strokeWidth={1.75} />
                  <span>
                    Auto-Attaching {overdueList.length} Overdue Booking{overdueList.length > 1 ? 's' : ''} to Report
                  </span>
                </div>
                <div className="divide-y divide-amber-200/60 text-xs text-amber-950">
                  {overdueList.slice(0, 4).map((b) => (
                    <div key={b._id} className="py-1 flex flex-wrap justify-between gap-2">
                      <span className="font-mono font-semibold">{b.bookingCode}</span>
                      <span className="text-amber-800">
                        {b.franchiseId?.garageName || 'Hub'} · {(b.delayReasonCode || 'pending_update').replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Section 4: Structured Operational Narrative */}
          <section className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                4. Structured Operational Narrative &amp; Handover
              </h4>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Key Wins &amp; Operational Highlights
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={highlights}
                  onChange={(e) => setHighlights(e.target.value)}
                  placeholder="e.g., 95% on-time doorstep completion, zero QC rejections at Indiranagar hub, all evening estimates approved..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                />
                <div className="text-[10px] text-slate-400 text-right mt-0.5 tabular-nums">
                  {highlights.length}/600
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bottlenecks &amp; Main Admin Action Required
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={adminActionRequired}
                  onChange={(e) => setAdminActionRequired(e.target.value)}
                  placeholder="e.g., Need central store restock for 5W-30 oil drums, SLA warning required for Koramangala bay..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                />
                <label className="mt-1.5 inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Next-Shift Handover Checklist (Optional)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={nextShiftHandover}
                onChange={(e) => setNextShiftHandover(e.target.value)}
                placeholder="Carry-over jobs, pending customer callbacks, or bay readiness notes for the incoming supervisor..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
              />
            </div>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            Submitting for <strong className="text-slate-800 font-mono">{reportDate}</strong> ·{' '}
            <span>{shiftSlot.split(' (')[0]} Shift</span> ·{' '}
            <span className={`font-semibold ${getHealthMeta(slaHealth).textClass}`}>
              {getHealthMeta(slaHealth).label}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send size={14} strokeWidth={1.75} />
              <span>{submitting ? 'Submitting...' : 'Submit Report to Main Admin'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function ServiceDailyReportsLedger({ dailyReports = [], onOpenNewReport }) {
  const [healthFilter, setHealthFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(dailyReports[0]?._id || null);

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return dailyReports.filter((dr) => {
      const health = dr.slaHealth || 'on_track';
      if (healthFilter !== 'all' && health !== healthFilter) return false;
      if (!q) return true;
      return (
        (dr.reportCode || '').toLowerCase().includes(q) ||
        (dr.reportDate || '').toLowerCase().includes(q) ||
        (dr.hubScope || '').toLowerCase().includes(q) ||
        (dr.priorityGarage || '').toLowerCase().includes(q) ||
        (dr.highlights || '').toLowerCase().includes(q) ||
        (dr.supervisorNotes || '').toLowerCase().includes(q)
      );
    });
  }, [dailyReports, healthFilter, searchTerm]);

  const handleExportCsv = () => {
    const headers = [
      'Report Code',
      'Date',
      'Shift',
      'Hub Scope',
      'SLA Health',
      'Total Bookings',
      'Completed',
      'Pending',
      'Overdue',
      'QC Approved',
      'QC Rework',
      'Queries Resolved',
      'Completed Revenue (INR)',
      'Pending Revenue (INR)',
      'Priority Garage',
      'Bottlenecks',
      'Highlights',
      'Admin Action Required',
      'Status',
    ];
    const rows = filteredReports.map((dr) => [
      dr.reportCode || '',
      dr.reportDate || '',
      `"${(dr.shiftSlot || 'Full Day').replace(/"/g, '""')}"`,
      `"${(dr.hubScope || 'All Assigned Hubs').replace(/"/g, '""')}"`,
      dr.slaHealth || 'on_track',
      dr.metrics?.totalBookings ?? 0,
      dr.metrics?.completedCount ?? 0,
      dr.metrics?.pendingCount ?? 0,
      dr.metrics?.delayedCount ?? 0,
      dr.metrics?.qcApproved ?? dr.metrics?.qcApprovedCount ?? 0,
      dr.metrics?.qcRework ?? 0,
      dr.metrics?.queriesResolved ?? 0,
      dr.metrics?.completedRevenue ?? 0,
      dr.metrics?.pendingRevenue ?? 0,
      `"${(dr.priorityGarage || '').replace(/"/g, '""')}"`,
      `"${(dr.bottleneckTags || []).join('; ').replace(/"/g, '""')}"`,
      `"${(dr.highlights || dr.supervisorNotes || '').replace(/"/g, '""')}"`,
      `"${(dr.adminActionRequired || '').replace(/"/g, '""')}"`,
      dr.status || 'submitted',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FIC_Service_Daily_Reports_${getTodayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-slate-900">
              Submitted Daily Reports to Main Admin
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any submission to inspect shift metrics, delay drivers, escalations, and Main Admin feedback.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {dailyReports.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download size={14} strokeWidth={1.75} />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewReport}
              className="px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              + New Daily Report
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              size={14}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search code, date, garage, highlights..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Health' },
              { id: 'on_track', label: 'On Track' },
              { id: 'attention_needed', label: 'Attention' },
              { id: 'critical', label: 'Critical' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setHealthFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  healthFilter === f.id
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Report List */}
      {filteredReports.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No daily reports match your current filter. Click &ldquo;+ New Daily Report&rdquo; to log today&apos;s shift summary.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {filteredReports.map((dr, idx) => {
            const expanded = expandedId === dr._id;
            const healthMeta = getHealthMeta(dr.slaHealth || 'on_track');
            const HealthIcon = healthMeta.icon;
            const m = dr.metrics || {};

            return (
              <div key={dr._id} className="transition-colors">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : dr._id)}
                  className="w-full px-5 py-4 text-left hover:bg-slate-50/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-mono text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                      <span className="font-mono font-bold text-[#0F294A]">{dr.reportCode}</span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                        <Calendar size={12} strokeWidth={1.75} className="text-slate-400" />
                        {dr.reportDate}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{dr.shiftSlot || 'Full Day'}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{dr.hubScope || 'All Assigned Hubs'}</span>
                      <span className="text-slate-300">·</span>
                      <span className={`inline-flex items-center gap-1 font-semibold ${healthMeta.textClass}`}>
                        <HealthIcon size={13} strokeWidth={1.75} />
                        {healthMeta.label}
                      </span>
                      {dr.urgentAdminReview && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-bold text-red-700 uppercase tracking-wide text-[11px]">
                            Urgent Admin Review
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 truncate max-w-3xl">
                      {dr.highlights || dr.supervisorNotes || 'Structured shift metrics submitted.'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 shrink-0 text-xs">
                    <div className="font-mono tabular-nums text-slate-700">
                      <span className="font-semibold text-slate-900">{m.completedCount ?? 0}</span> done ·{' '}
                      <span className="font-semibold text-amber-700">{m.pendingCount ?? 0}</span> pend ·{' '}
                      <span className="font-semibold text-emerald-700">{formatInr(m.completedRevenue)}</span>
                    </div>
                    <div
                      className={`text-[11px] font-semibold capitalize whitespace-nowrap ${
                        dr.status === 'reviewed_by_admin' ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {(dr.status || 'submitted').replace(/_/g, ' ')}
                    </div>
                    {expanded ? (
                      <ChevronUp size={16} strokeWidth={1.75} className="text-slate-400" />
                    ) : (
                      <ChevronDown size={16} strokeWidth={1.75} className="text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="px-5 pb-5 pt-2 bg-slate-50/70 border-t border-slate-100 space-y-4">
                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {[
                        { label: 'Total / Done', value: `${m.totalBookings ?? 0} / ${m.completedCount ?? 0}` },
                        { label: 'Pending / Overdue', value: `${m.pendingCount ?? 0} / ${m.delayedCount ?? 0}` },
                        { label: 'QC Pass / Rework', value: `${m.qcApproved ?? m.qcApprovedCount ?? 0} / ${m.qcRework ?? 0}` },
                        { label: 'Queries Open / Res.', value: `${m.queriesRaised ?? 0} / ${m.queriesResolved ?? 0}` },
                        { label: 'Procurement / Techs', value: `${m.procurementVerified ?? 0} / ${m.techniciansOnDuty ?? 0}` },
                        { label: 'Completed / Pending ₹', value: `${formatInr(m.completedRevenue)} / ${formatInr(m.pendingRevenue)}` },
                      ].map((kpi) => (
                        <div key={kpi.label} className="bg-white rounded-lg border border-slate-200 p-2.5">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            {kpi.label}
                          </div>
                          <div className="font-mono text-xs font-bold tabular-nums text-slate-900 mt-1">
                            {kpi.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Priority Garage & Bottlenecks */}
                    {(dr.priorityGarage || (dr.bottleneckTags && dr.bottleneckTags.length > 0)) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3.5 py-2.5">
                        {dr.priorityGarage && (
                          <div className="inline-flex items-center gap-1.5">
                            <Wrench size={13} strokeWidth={1.75} className="text-amber-700" />
                            <span className="text-slate-500">Priority Garage:</span>
                            <strong className="text-slate-900">{dr.priorityGarage}</strong>
                          </div>
                        )}
                        {dr.bottleneckTags && dr.bottleneckTags.length > 0 && (
                          <div>
                            <span className="text-slate-500">Delay Drivers: </span>
                            <span className="font-medium text-slate-800">
                              {dr.bottleneckTags.join(' · ')}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Narrative Blocks */}
                    <div className="grid md:grid-cols-3 gap-3 text-xs">
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1">
                        <div className="font-semibold text-slate-500 uppercase tracking-wide text-[10px]">
                          Operational Highlights
                        </div>
                        <p className="text-slate-800 leading-relaxed">
                          {dr.highlights || dr.supervisorNotes || 'No highlights recorded.'}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1">
                        <div className="font-semibold text-slate-500 uppercase tracking-wide text-[10px]">
                          Admin Action Requested
                        </div>
                        <p className="text-slate-800 leading-relaxed">
                          {dr.adminActionRequired || 'No immediate Admin intervention requested.'}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1">
                        <div className="font-semibold text-slate-500 uppercase tracking-wide text-[10px]">
                          Next-Shift Handover
                        </div>
                        <p className="text-slate-800 leading-relaxed">
                          {dr.nextShiftHandover || 'No shift handover notes attached.'}
                        </p>
                      </div>
                    </div>

                    {dr.adminRemarks && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                        <strong className="font-semibold">Main Admin Review Remarks: </strong>
                        {dr.adminRemarks}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ServiceEscalationModal({ target, onClose, onSubmit }) {
  const [severity, setSeverity] = useState('high');
  const [issueCategory, setIssueCategory] = useState(target?.issueCategory || ESCALATION_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [recommendedAction, setRecommendedAction] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!target) return;
    setSeverity('high');
    setIssueCategory(target.issueCategory || ESCALATION_CATEGORIES[0]);
    setDescription('');
    setRecommendedAction('');
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        targetType: target.targetType,
        targetId: target.targetId,
        targetLabel: target.targetLabel,
        severity,
        issueCategory,
        description: recommendedAction.trim()
          ? `${description.trim()} (Recommended Action: ${recommendedAction.trim()})`
          : description.trim(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-red-700">
              Formal Admin Escalation
            </div>
            <h3 className="font-bold text-base text-slate-900 mt-0.5">
              Report Issue to Main Admin
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-700">
            <span className="text-slate-500">Escalation Target: </span>
            <strong className="text-slate-900">{target.targetLabel}</strong>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Issue Category
              </label>
              <select
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
              >
                {ESCALATION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Severity Level
              </label>
              <div className="grid grid-cols-4 gap-1">
                {SEVERITY_LEVELS.map((lvl) => (
                  <button
                    key={lvl.value}
                    type="button"
                    onClick={() => setSeverity(lvl.value)}
                    className={`py-2 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                      severity === lvl.value
                        ? lvl.activeClass
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Incident Details &amp; Impact
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the SLA breach, customer complaint, or QC failure with exact timelines..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Recommended Admin Directive (Optional)
            </label>
            <input
              value={recommendedAction}
              onChange={(e) => setRecommendedAction(e.target.value)}
              placeholder="e.g., Reassign bay, issue SLA notice, authorize emergency parts dispatch..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Escalation Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
