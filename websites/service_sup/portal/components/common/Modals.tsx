import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Send, ShieldAlert, X } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import {
  DELAY_REASONS,
  DelayReasonCode,
  EscalationSeverity,
  STORE_CATEGORIES,
  StoreCategory,
  StoreProduct,
} from '../../types/portal';
import { formatINR } from '../../utils/format';
import { EquipmentVisual } from './EquipmentVisual';

/* ---------------- 1. LOG DELAY REASON MODAL ---------------- */
export function LogDelayModal() {
  const { delayModalBookingId, closeDelayModal, bookings, logDelayReason } = usePortal();
  const booking = bookings.find((b) => b.id === delayModalBookingId);

  const [reasonCode, setReasonCode] = useState<DelayReasonCode>('awaiting_estimate');
  const [etaMins, setEtaMins] = useState<number>(45);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (delayModalBookingId) {
      setReasonCode('awaiting_estimate');
      setEtaMins(45);
      setNote('');
    }
  }, [delayModalBookingId]);

  if (!booking) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logDelayReason(booking.id, reasonCode, note, etaMins);
    closeDelayModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
            <h3 className="font-display text-base font-bold text-slate-900">
              Log Delay Reason · <span className="font-mono text-sm">{booking.code}</span>
            </h3>
          </div>
          <button
            onClick={closeDelayModal}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-600">
            {booking.customerName} · {booking.vehicleModel} ({booking.vehicleReg}) · {booking.franchiseName}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Standardized Delay Code
            </label>
            <select
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value as DelayReasonCode)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B2545] focus:outline-none"
            >
              {(Object.keys(DELAY_REASONS) as DelayReasonCode[]).map((code) => (
                <option key={code} value={code}>
                  {DELAY_REASONS[code].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Revised ETA Extension
            </label>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {[30, 45, 60, 120].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setEtaMins(mins)}
                  className={`rounded-lg border py-2 font-mono text-xs font-medium transition-colors ${
                    etaMins === mins
                      ? 'border-[#0B2545] bg-[#0B2545] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  +{mins}m
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Supervisor Audit Remark
            </label>
            <textarea
              rows={3}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain root cause, customer communication status, and recovery action…"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={closeDelayModal}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F294A]"
            >
              Save Delay Audit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 2. ESCALATE TO ADMIN MODAL ---------------- */
export function EscalationModal() {
  const { escalationDraft, closeEscalationModal, submitEscalation } = usePortal();

  const [severity, setSeverity] = useState<EscalationSeverity>('high');
  const [category, setCategory] = useState('Repeated SLA Breach');
  const [summary, setSummary] = useState('');

  useEffect(() => {
    if (escalationDraft) {
      setSeverity('high');
      setCategory(
        escalationDraft.targetType === 'technician'
          ? 'Workmanship & QC Rework'
          : escalationDraft.targetType === 'franchise'
          ? 'Franchise SLA Non-Compliance'
          : 'Critical Job Delay Escalation'
      );
      setSummary('');
    }
  }, [escalationDraft]);

  if (!escalationDraft) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitEscalation({
      targetType: escalationDraft.targetType,
      targetName: escalationDraft.targetName,
      franchiseName: escalationDraft.franchiseName,
      relatedBookingCode: escalationDraft.relatedBookingCode,
      severity,
      category,
      summary,
    });
    closeEscalationModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 text-red-600" strokeWidth={1.75} />
            <h3 className="font-display text-base font-bold text-slate-900">
              Escalate to Main Admin
            </h3>
          </div>
          <button
            onClick={closeEscalationModal}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <div className="text-slate-500">Escalation Subject</div>
            <div className="mt-0.5 font-semibold text-slate-900">
              {escalationDraft.targetName} · {escalationDraft.franchiseName}
              {escalationDraft.relatedBookingCode ? ` (${escalationDraft.relatedBookingCode})` : ''}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as EscalationSeverity)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0B2545] focus:outline-none"
              >
                <option value="critical">Critical — Immediate Intervention</option>
                <option value="high">High — Same-Day Review</option>
                <option value="medium">Medium — Weekly Audit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <input
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#0B2545] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Formal Escalation Summary (POST /reports)
            </label>
            <textarea
              rows={4}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Detail SLA impact, workmanship findings, customer escalation risk, and recommended Main Admin action…"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={closeEscalationModal}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Submit Escalation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 3. QUICK DAILY REPORT MODAL ---------------- */
export function DailyReportModal() {
  const { dailyReportModalOpen, setDailyReportModalOpen, metrics, submitDailyReport } = usePortal();
  const [shift, setShift] = useState<'Morning & Day Shift' | 'Full Day Operations'>('Full Day Operations');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [keyBlockers, setKeyBlockers] = useState('');
  const [checklistVerified, setChecklistVerified] = useState(true);

  if (!dailyReportModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitDailyReport({ shift, handoverNotes, keyBlockers, checklistVerified });
    setHandoverNotes('');
    setKeyBlockers('');
    setDailyReportModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Submit Daily Operational Report to Main Admin
            </h3>
            <p className="text-xs text-slate-500">
              Live metrics auto-populated from today&apos;s shift · 09 Dec 2026
            </p>
          </div>
          <button
            onClick={() => setDailyReportModalOpen(false)}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-4 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-center">
            <div className="p-2.5">
              <div className="text-[11px] text-slate-500">Completed</div>
              <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                {metrics.completedCount}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-slate-500">Overdue</div>
              <div className="font-mono text-sm font-bold text-red-700 tabular-nums">
                {metrics.overdueCount}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-slate-500">QC Queue</div>
              <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">
                {metrics.qcPendingCount}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-slate-500">Completed Rev</div>
              <div className="font-mono text-sm font-bold text-[#0B2545] tabular-nums">
                {formatINR(metrics.completedRevenue)}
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
              <option value="Morning & Day Shift">Morning & Day Shift</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Shift Summary & Handover Notes
            </label>
            <textarea
              rows={3}
              required
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              placeholder="Summarize zone SLA performance, pending carry-over bookings, and QC throughput…"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Key Blockers / Procurement Needs
            </label>
            <input
              type="text"
              value={keyBlockers}
              onChange={(e) => setKeyBlockers(e.target.value)}
              placeholder="e.g. Low stock on AeroSpin Polisher; AutoCare Hub bay congestion…"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={checklistVerified}
              onChange={(e) => setChecklistVerified(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#0B2545]"
            />
            I confirm all overdue jobs have logged delay codes and QC photo queues were reviewed.
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setDailyReportModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F294A]"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              Transmit Daily Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 4. ADD / EDIT STORE PRODUCT MODAL ---------------- */
export function ProductFormModal() {
  const { editingProduct, setEditingProduct, saveStoreProduct } = usePortal();
  const isNew = editingProduct === 'new';
  const existing = editingProduct && editingProduct !== 'new' ? editingProduct : null;

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<StoreCategory>(STORE_CATEGORIES[0]);
  const [unitPrice, setUnitPrice] = useState(15000);
  const [stockQty, setStockQty] = useState(10);
  const [reorderLevel, setReorderLevel] = useState(5);
  const [unit, setUnit] = useState('Unit');
  const [warrantyMonths, setWarrantyMonths] = useState(12);
  const [description, setDescription] = useState('');
  const [specsText, setSpecsText] = useState('');

  useEffect(() => {
    if (existing) {
      setSku(existing.sku);
      setName(existing.name);
      setBrand(existing.brand);
      setCategory(existing.category);
      setUnitPrice(existing.unitPrice);
      setStockQty(existing.stockQty);
      setReorderLevel(existing.reorderLevel);
      setUnit(existing.unit);
      setWarrantyMonths(existing.warrantyMonths);
      setDescription(existing.description);
      setSpecsText(existing.specs.join(', '));
    } else if (isNew) {
      setSku(`FIC-EQ-${Math.floor(100 + Math.random() * 899)}`);
      setName('');
      setBrand('FIC Industrial');
      setCategory(STORE_CATEGORIES[0]);
      setUnitPrice(18500);
      setStockQty(10);
      setReorderLevel(5);
      setUnit('Unit');
      setWarrantyMonths(12);
      setDescription('');
      setSpecsText('Commercial Duty, 1-Year FIC Support');
    }
  }, [existing, isNew]);

  if (!editingProduct) return null;

  const visualTypeForCategory = (cat: StoreCategory): StoreProduct['visualType'] => {
    if (cat === 'Pressure Washers & Vacuums') return 'vacuum';
    if (cat === 'Polishing & Detailing Machines') return 'polisher';
    if (cat === 'Diagnostics & Air Tools') return 'diagnostics';
    if (cat === 'Hand Toolkits & Lifts') return 'toolkit';
    return 'chemical';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveStoreProduct(
      {
        sku: sku.trim(),
        name: name.trim(),
        brand: brand.trim(),
        category,
        unitPrice: Number(unitPrice) || 0,
        gstPct: 18,
        stockQty: Number(stockQty) || 0,
        reorderLevel: Number(reorderLevel) || 5,
        unit: unit.trim() || 'Unit',
        imageUrl: existing?.imageUrl,
        visualType: existing?.visualType ?? visualTypeForCategory(category),
        warrantyMonths: Number(warrantyMonths) || 12,
        description: description.trim() || 'Commercial B2B automotive service equipment.',
        specs: specsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        active: true,
      },
      existing?.id
    );
    setEditingProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            {existing ? `Edit Product · ${existing.sku}` : 'Add Procurement Product'}
          </h3>
          <button
            onClick={() => setEditingProduct(null)}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">SKU Code</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Product Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Heavy-Duty Foam Cannon Pro"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Brand</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StoreCategory)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {STORE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Price (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Stock Qty</label>
              <input
                type="number"
                min={0}
                required
                value={stockQty}
                onChange={(e) => setStockQty(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Alert ≤</label>
              <input
                type="number"
                min={1}
                required
                value={reorderLevel}
                onChange={(e) => setReorderLevel(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Technical Highlights (comma separated)
              </label>
              <input
                type="text"
                value={specsText}
                onChange={(e) => setSpecsText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Warranty (Mo)</label>
              <input
                type="number"
                min={0}
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F294A]"
            >
              {existing ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 5. VIEW PRODUCT DETAILS MODAL ---------------- */
export function ProductDetailModal() {
  const { viewingProduct, setViewingProduct, setEditingProduct } = usePortal();
  if (!viewingProduct) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
      onClick={() => setViewingProduct(null)}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <EquipmentVisual product={viewingProduct} className="h-56 w-full" />
          <button
            onClick={() => setViewingProduct(null)}
            aria-label="Close product details"
            className="absolute right-3 top-3 rounded-lg bg-white/90 p-1.5 text-slate-700 hover:bg-white shadow-sm"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#0B2545]">{viewingProduct.sku}</span>
              <span>·</span>
              <span>{viewingProduct.brand}</span>
              <span>·</span>
              <span>{viewingProduct.category}</span>
            </div>
            <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
              {viewingProduct.name}
            </h3>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{viewingProduct.description}</p>

          <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50">
            <div className="p-3">
              <div className="text-[11px] text-slate-500">Unit Price (excl. GST)</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                {formatINR(viewingProduct.unitPrice)}
              </div>
              <div className="text-[11px] text-slate-500">+{viewingProduct.gstPct}% GST</div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-slate-500">Available Stock</div>
              <div
                className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                  viewingProduct.stockQty <= viewingProduct.reorderLevel
                    ? 'text-red-700'
                    : 'text-emerald-700'
                }`}
              >
                {viewingProduct.stockQty} {viewingProduct.unit}s
              </div>
              <div className="text-[11px] text-slate-500">Alert ≤ {viewingProduct.reorderLevel}</div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-slate-500">Commercial Warranty</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                {viewingProduct.warrantyMonths} Months
              </div>
              <div className="text-[11px] text-slate-500">FIC B2B Support</div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700">Technical Specifications</div>
            <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {viewingProduct.specs.map((spec, idx) => (
                <li key={idx} className="flex items-center gap-2 text-xs text-slate-600">
                  <Check className="h-3.5 w-3.5 text-[#D97706] shrink-0" strokeWidth={2} />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              onClick={() => setViewingProduct(null)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              onClick={() => {
                const target = viewingProduct;
                setViewingProduct(null);
                setEditingProduct(target);
              }}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F294A]"
            >
              Edit Product Specs
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
