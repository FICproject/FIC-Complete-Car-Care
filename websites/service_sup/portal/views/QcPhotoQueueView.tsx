import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Columns2,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { IMG_QC_EXT_AFTER, IMG_QC_EXT_BEFORE } from '../data/seedData';

type QcFilter = 'pending' | 'rework' | 'approved';

export function QcPhotoQueueView() {
  const { bookings, toggleQcChecklistItem, approveQcBooking, requestQcRework } = usePortal();

  const [filter, setFilter] = useState<QcFilter>('pending');
  const [selectedId, setSelectedId] = useState<string>('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [compareMode, setCompareMode] = useState<'slider' | 'side-by-side'>('slider');
  const [sliderPos, setSliderPos] = useState(50);
  const [remarks, setRemarks] = useState('');

  const qcBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (filter === 'pending') return b.status === 'qc_pending';
      if (filter === 'rework') return b.status === 'qc_rework' || b.qcStatus === 'rework';
      return b.qcStatus === 'approved' || b.status === 'completed';
    });
  }, [bookings, filter]);

  useEffect(() => {
    if (!qcBookings.find((b) => b.id === selectedId)) {
      setSelectedId(qcBookings[0]?.id ?? '');
      setActivePhotoIndex(0);
      setSliderPos(50);
      setRemarks('');
    }
  }, [qcBookings, selectedId]);

  const activeBooking = qcBookings.find((b) => b.id === selectedId) ?? qcBookings[0] ?? null;

  const photoSets = activeBooking?.qcPhotos?.length
    ? activeBooking.qcPhotos
    : [
        {
          label: 'Exterior Finish Inspection',
          beforeUrl: IMG_QC_EXT_BEFORE,
          afterUrl: IMG_QC_EXT_AFTER,
          uploadedAt: activeBooking?.qcReviewedAt ?? 'Today',
        },
      ];

  const currentPhoto = photoSets[activePhotoIndex] ?? photoSets[0];

  const checkedCount = activeBooking?.qcChecklist?.filter((c) => c.checked).length ?? 0;
  const totalChecklist = activeBooking?.qcChecklist?.length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            QC Photo Queue
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Compare technician before/after photography, complete the 5-point inspection checklist, and clear jobs for delivery.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
          {(
            [
              ['pending', `Awaiting QC (${bookings.filter((b) => b.status === 'qc_pending').length})`],
              ['rework', `Rework (${bookings.filter((b) => b.status === 'qc_rework').length})`],
              ['approved', `Approved (${bookings.filter((b) => b.qcStatus === 'approved').length})`],
            ] as [QcFilter, string][]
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Queue Selector (4 Cols) */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-500">
            Inspection Queue ({qcBookings.length})
          </div>
          {qcBookings.length === 0 ? (
            <div className="px-4 py-14 text-center text-xs text-slate-500">
              No vehicles in this QC stage.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {qcBookings.map((b) => {
                const isSelected = activeBooking?.id === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => {
                      setSelectedId(b.id);
                      setActivePhotoIndex(0);
                      setSliderPos(50);
                      setRemarks('');
                    }}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected ? 'bg-slate-100/90' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#0B2545]">{b.code}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {b.qcPhotos?.length ?? 1} set(s)
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900">
                      {b.vehicleModel}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">{b.vehicleReg}</span> · {b.customerName}
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-500">
                      {b.franchiseName} · Tech: {b.technicianName}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Inspection Studio (8 Cols) */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {!activeBooking ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Camera className="h-8 w-8 text-slate-300" strokeWidth={1.75} />
              <div className="mt-3 font-display text-sm font-semibold text-slate-700">
                All QC inspections complete in this queue
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Switch tabs above to review approved vehicles or rework history.
              </p>
            </div>
          ) : (
            <div>
              {/* Inspection Header */}
              <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-[#0B2545]">{activeBooking.code}</span>
                    <span>·</span>
                    <span>{activeBooking.franchiseName}</span>
                    <span>·</span>
                    <span>Tech: {activeBooking.technicianName}</span>
                  </div>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                    {activeBooking.vehicleModel}{' '}
                    <span className="font-mono text-sm font-medium text-slate-500">
                      ({activeBooking.vehicleReg})
                    </span>
                  </h2>
                </div>

                {/* Comparison Mode Toggle */}
                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
                  <button
                    onClick={() => setCompareMode('slider')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                      compareMode === 'slider'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Split Slider
                  </button>
                  <button
                    onClick={() => setCompareMode('side-by-side')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                      compareMode === 'side-by-side'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Side-by-Side
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Photo Set Selector */}
                {photoSets.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {photoSets.map((ps, idx) => (
                      <button
                        key={ps.label}
                        onClick={() => setActivePhotoIndex(idx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          activePhotoIndex === idx
                            ? 'border-[#0B2545] bg-[#0B2545] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {ps.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Before / After Photo Comparator */}
                {compareMode === 'slider' ? (
                  <div className="space-y-2.5">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 select-none">
                      {/* AFTER image (full base layer) */}
                      <img
                        src={currentPhoto.afterUrl}
                        alt={`After service — ${currentPhoto.label}`}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      {/* BEFORE image (clipped layer) */}
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                      >
                        <img
                          src={currentPhoto.beforeUrl}
                          alt={`Before service — ${currentPhoto.label}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      {/* Vertical divider handle */}
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
                        style={{ left: `${sliderPos}%` }}
                      >
                        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B2545] shadow-md font-mono text-[11px] font-bold">
                          ↔
                        </div>
                      </div>

                      {/* Bottom measured contrast labels */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-4 py-3 text-xs font-semibold text-white">
                        <span>Before Service</span>
                        <span className="font-mono text-[11px] text-white/80">
                          {currentPhoto.label} · Uploaded {currentPhoto.uploadedAt}
                        </span>
                        <span>After Service</span>
                      </div>

                      {/* Invisible accessible full-surface range input */}
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={sliderPos}
                        onChange={(e) => setSliderPos(Number(e.target.value))}
                        aria-label="Drag to compare before and after service photos"
                        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Drag horizontally across the photograph to inspect surface finish differences.</span>
                      <span className="font-mono tabular-nums">Split: {sliderPos}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-lg border border-slate-200">
                      <img
                        src={currentPhoto.beforeUrl}
                        alt={`Before — ${currentPhoto.label}`}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                        Before Service · Check-In
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-lg border border-slate-200">
                      <img
                        src={currentPhoto.afterUrl}
                        alt={`After — ${currentPhoto.label}`}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                        After Service · {currentPhoto.uploadedAt}
                      </div>
                    </div>
                  </div>
                )}

                {/* Technician Remarks */}
                {activeBooking.qcTechnicianNote && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <div className="text-xs font-semibold text-slate-700">
                      Technician Submission Remarks ({activeBooking.technicianName})
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {activeBooking.qcTechnicianNote}
                    </p>
                  </div>
                )}

                {/* 5-Point Mandatory QC Checklist */}
                {activeBooking.qcChecklist && activeBooking.qcChecklist.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <h3 className="font-display font-semibold text-slate-700">
                        Supervisor 5-Point QC Checklist
                      </h3>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {checkedCount}/{totalChecklist} verified
                      </span>
                    </div>
                    <div className="mt-2.5 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {activeBooking.qcChecklist.map((item) => (
                        <label
                          key={item.id}
                          className="flex items-center gap-3 px-4 py-2.5 text-xs text-slate-700 cursor-pointer hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={item.checked}
                            disabled={activeBooking.status === 'completed'}
                            onChange={() => toggleQcChecklistItem(activeBooking.id, item.id)}
                            className="h-4 w-4 rounded border-slate-300 accent-[#0B2545]"
                          />
                          <span className={item.checked ? 'text-slate-900 font-medium' : ''}>
                            {item.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Decision Bar */}
                {activeBooking.status !== 'completed' ? (
                  <div className="border-t border-slate-200 pt-5 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Supervisor Inspection Remarks (Required for Rework)
                      </label>
                      <textarea
                        rows={2}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Add sign-off notes or specify exact area needing rework (e.g. left wheel arch dressing missed)…"
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2.5">
                      <button
                        onClick={() => {
                          requestQcRework(
                            activeBooking.id,
                            remarks.trim() || 'Finish touch-up required before customer handover.'
                          );
                          setRemarks('');
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Request QC Rework
                      </button>
                      <button
                        onClick={() => {
                          approveQcBooking(activeBooking.id, remarks);
                          setRemarks('');
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Approve QC for Delivery
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-xs text-emerald-900">
                    <strong>QC Approved</strong>
                    {activeBooking.qcReviewedAt ? ` · ${activeBooking.qcReviewedAt}` : ''}
                    {activeBooking.qcRemarks ? ` — ${activeBooking.qcRemarks}` : ''}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
