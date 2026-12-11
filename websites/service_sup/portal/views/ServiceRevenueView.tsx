import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { exportToCsv, formatINR, getBookingStatusMeta } from '../utils/format';

export function ServiceRevenueView() {
  const { bookings, franchises, openBookingInspector } = usePortal();
  const [selectedFranchise, setSelectedFranchise] = useState<string>('all');

  const filteredBookings = useMemo(
    () =>
      selectedFranchise === 'all'
        ? bookings
        : bookings.filter((b) => b.franchiseId === selectedFranchise),
    [bookings, selectedFranchise]
  );

  const summary = useMemo(() => {
    const completed = filteredBookings
      .filter((b) => b.status === 'completed')
      .reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0);
    const pending = filteredBookings
      .filter((b) => b.status !== 'completed')
      .reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0);
    const royalty = Math.round(completed * 0.15);
    const netPayable = completed - royalty;
    return { completed, pending, royalty, netPayable };
  }, [filteredBookings]);

  const franchiseBreakdown = useMemo(() => {
    return franchises.map((f) => {
      const fBookings = bookings.filter((b) => b.franchiseId === f.id);
      const completed = fBookings
        .filter((b) => b.status === 'completed')
        .reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0);
      const pending = fBookings
        .filter((b) => b.status !== 'completed')
        .reduce((s, b) => s + b.amount + b.extraEstimateAmount, 0);
      const royalty = Math.round(completed * (f.royaltyRatePct / 100));
      const netPayable = completed - royalty;
      return {
        franchise: f,
        completed,
        pending,
        royalty,
        netPayable,
        jobCount: fBookings.length,
      };
    });
  }, [franchises, bookings]);

  const maxFranchiseGross = Math.max(
    ...franchiseBreakdown.map((r) => r.completed + r.pending),
    1
  );

  const handleExport = () => {
    exportToCsv(
      'fic-cccp-revenue-royalty-ledger.csv',
      ['Franchise', 'Completed Gross INR', 'Pending Pipeline INR', 'Company Royalty (15%) INR', 'Net Franchise Payable INR'],
      franchiseBreakdown.map((r) => [
        r.franchise.name,
        r.completed,
        r.pending,
        r.royalty,
        r.netPayable,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Service Revenue &amp; Royalty Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time completed revenue, pending job value, FIC 15% company royalty, and net franchise settlement.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <select
            value={selectedFranchise}
            onChange={(e) => setSelectedFranchise(e.target.value)}
            aria-label="Filter revenue by franchise"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">All Franchises</option>
            {franchises.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Export Ledger
          </button>
        </div>
      </div>

      {/* 4 Financial KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Completed Revenue</div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {formatINR(summary.completed)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Cleared QC &amp; delivered jobs</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Pending Revenue Pipeline</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#D97706] tabular-nums">
            {formatINR(summary.pending)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">In-bay, QC queue &amp; scheduled</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Company Royalty (15%)</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0B2545] tabular-nums">
            {formatINR(summary.royalty)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Accrued on completed bookings</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Net Franchise Payable</div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {formatINR(summary.netPayable)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">85% settlement share</div>
        </div>
      </div>

      {/* Franchise Settlement Breakdown + Visual Bars */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Franchise Settlement Split
          </h2>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-[#0B2545]" />
              Completed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-xs bg-amber-400" />
              Pending Pipeline
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 pl-5 pr-3">Franchise</th>
                <th className="px-3 py-3 min-w-[200px]">Revenue Split</th>
                <th className="px-3 py-3 text-right">Completed</th>
                <th className="px-3 py-3 text-right">Pending</th>
                <th className="px-3 py-3 text-right">Royalty (15%)</th>
                <th className="py-3 pl-3 pr-5 text-right">Net Payable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {franchiseBreakdown.map((row) => {
                const compWidth = Math.round((row.completed / maxFranchiseGross) * 100);
                const pendWidth = Math.round((row.pending / maxFranchiseGross) * 100);
                return (
                  <tr key={row.franchise.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="font-semibold text-slate-900">{row.franchise.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.jobCount} jobs today · {row.franchise.cityZone}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="bg-[#0B2545]" style={{ width: `${compWidth}%` }} />
                        <div className="bg-amber-400" style={{ width: `${pendWidth}%` }} />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatINR(row.completed)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-[#D97706] tabular-nums">
                      {formatINR(row.pending)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-[#0B2545] tabular-nums">
                      {formatINR(row.royalty)}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(row.netPayable)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Itemized Booking Revenue Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Booking-Level Financial Ledger ({filteredBookings.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 pl-5 pr-3">Booking</th>
                <th className="px-3 py-3">Franchise</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Base</th>
                <th className="px-3 py-3 text-right">Extra Est.</th>
                <th className="px-3 py-3 text-right">Gross Total</th>
                <th className="py-3 pl-3 pr-5 text-right">Royalty (15%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredBookings.map((b) => {
                const total = b.amount + b.extraEstimateAmount;
                const royalty = b.status === 'completed' ? Math.round(total * 0.15) : 0;
                const st = getBookingStatusMeta(b.status);
                return (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pl-5 pr-3">
                      <button
                        onClick={() => openBookingInspector(b.id)}
                        className="font-mono font-bold text-[#0B2545] hover:underline"
                      >
                        {b.code}
                      </button>
                      <span className="ml-2 text-slate-600">{b.customerName}</span>
                    </td>
                    <td className="px-3 py-3 text-slate-700">{b.franchiseName}</td>
                    <td className={`px-3 py-3 font-semibold ${st.textClass}`}>{st.label}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{formatINR(b.amount)}</td>
                    <td className="px-3 py-3 text-right font-mono text-[#D97706] tabular-nums">
                      {b.extraEstimateAmount > 0 ? `+${formatINR(b.extraEstimateAmount)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatINR(total)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono text-slate-700 tabular-nums">
                      {b.status === 'completed' ? formatINR(royalty) : 'Pending'}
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
