import React, { useMemo, useState } from 'react';
import { Copy, Check, AlertTriangle } from 'lucide-react';
import { formatINR, PARTNER_APPS } from '../../types/insurance';

export const AdvisorToolView: React.FC = () => {
  const [exShowroomPrice, setExShowroomPrice] = useState<number>(1550000);
  const [carAgeYears, setCarAgeYears] = useState<number>(3);
  const [claimFreeYears, setClaimFreeYears] = useState<number>(2);
  const [claimLastYear, setClaimLastYear] = useState<boolean>(false);
  const [daysExpired, setDaysExpired] = useState<number>(0);
  const [customerName, setCustomerName] = useState('Customer');
  const [regNumber, setRegNumber] = useState('KA-03-MN-4410');

  // Partner App Comparison scratchpad
  const [partnerQuotes, setPartnerQuotes] = useState<
    Record<string, { idv: number; premium: number; note: string }>
  >({
    ACKO: { idv: 1185000, premium: 16480, note: 'Zero-Dep + Engine Protect + RSA' },
    'ICICI Lombard': { idv: 1160000, premium: 17950, note: 'Wide cashless garage tie-up' },
    'HDFC ERGO': { idv: 1175000, premium: 17420, note: 'Zero-Dep + Consumables included' },
    'Bajaj Allianz': { idv: 1150000, premium: 16890, note: 'Fast e-surveyor claim settlement' },
  });
  const [copiedScript, setCopiedScript] = useState(false);

  // IRDAI standard depreciation schedule for realistic IDV estimation
  const calculation = useMemo(() => {
    let depRate = 0.05;
    if (carAgeYears === 0) depRate = 0.05;
    else if (carAgeYears === 1) depRate = 0.15;
    else if (carAgeYears === 2) depRate = 0.2;
    else if (carAgeYears === 3) depRate = 0.3;
    else if (carAgeYears === 4) depRate = 0.4;
    else if (carAgeYears === 5) depRate = 0.5;
    else depRate = Math.min(0.7, 0.5 + (carAgeYears - 5) * 0.05);

    const idealIdv = Math.round(exShowroomPrice * (1 - depRate));
    const minIdv = Math.round(idealIdv * 0.9);
    const maxIdv = Math.round(idealIdv * 1.1);

    const ncbTable = [0, 20, 25, 35, 45, 50];
    const lostDueToLapse = daysExpired > 90;
    const eligibleNcb =
      claimLastYear || lostDueToLapse ? 0 : ncbTable[Math.min(5, Math.max(0, claimFreeYears))];

    const recommendedAddons: string[] = [];
    if (carAgeYears <= 5) recommendedAddons.push('Zero Depreciation');
    if (carAgeYears <= 3) recommendedAddons.push('Return to Invoice');
    if (carAgeYears <= 7) recommendedAddons.push('Engine Protect', 'Consumables');
    recommendedAddons.push('Roadside Assistance');

    const needsInspection = daysExpired > 0;
    const needsSixAnglePhotos = daysExpired > 90;

    return {
      depRate,
      idealIdv,
      minIdv,
      maxIdv,
      eligibleNcb,
      lostDueToLapse,
      recommendedAddons,
      needsInspection,
      needsSixAnglePhotos,
    };
  }, [exShowroomPrice, carAgeYears, claimFreeYears, claimLastYear, daysExpired]);

  const handleCopyComparison = () => {
    const lines = [
      `Hello ${customerName}, here is your FIC Complete Car Care motor insurance advisory for ${regNumber}:`,
      `• Recommended IDV Range: ${formatINR(calculation.minIdv)} – ${formatINR(calculation.maxIdv)} (Ideal: ${formatINR(calculation.idealIdv)})`,
      `• Eligible NCB Discount: ${calculation.eligibleNcb}%`,
      `• Suggested Add-Ons for ${carAgeYears}-yr car: ${calculation.recommendedAddons.join(', ')}`,
      '',
      'Partner App Quote Comparison:',
      ...Object.entries(partnerQuotes).map(
        ([app, q]) =>
          `• ${app}: ${formatINR(q.premium)} (IDV ${formatINR(q.idv)}) — ${q.note}`
      ),
    ];
    if (calculation.needsInspection) {
      lines.push(
        '',
        calculation.needsSixAnglePhotos
          ? 'Note: Since the policy expired over 90 days ago, 6-angle car inspection photos + RC copy are required before policy activation.'
          : 'Note: Quick vehicle inspection video/photos will be completed smoothly on call.'
      );
    }
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Calculator Inputs */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              IDV, NCB & Lapsed Policy Calculator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Verify realistic IDV limits, NCB slabs, and inspection rules while advising customers
              on live calls.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Reg Number
              </label>
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Original Ex-Showroom Price (₹)
            </label>
            <input
              type="number"
              min={200000}
              max={20000000}
              step={50000}
              value={exShowroomPrice}
              onChange={(e) => setExShowroomPrice(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Vehicle Age (Years)
              </label>
              <input
                type="number"
                min={0}
                max={15}
                value={carAgeYears}
                onChange={(e) => setCarAgeYears(Math.max(0, Math.min(15, Number(e.target.value))))}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Claim-Free Years
              </label>
              <select
                disabled={claimLastYear}
                value={claimFreeYears}
                onChange={(e) => setClaimFreeYears(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-50"
              >
                <option value={0}>0 Years (New / 0%)</option>
                <option value={1}>1 Year (20% NCB)</option>
                <option value={2}>2 Years (25% NCB)</option>
                <option value={3}>3 Years (35% NCB)</option>
                <option value={4}>4 Years (45% NCB)</option>
                <option value={5}>5+ Years (50% NCB)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Days Since Policy Expired (0 = Active Renewal)
            </label>
            <input
              type="number"
              min={0}
              max={1000}
              value={daysExpired}
              onChange={(e) => setDaysExpired(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={claimLastYear}
              onChange={(e) => setClaimLastYear(e.target.checked)}
              className="rounded border-slate-300 text-blue-700"
            />
            <span>Customer made a claim during last policy year</span>
          </label>
        </section>

        {/* Right Computed Advisory Output */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Ideal IDV ({Math.round(calculation.depRate * 100)}% dep.)
                </div>
                <div className="font-mono text-xl font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatINR(calculation.idealIdv)}
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Range: {formatINR(calculation.minIdv)} – {formatINR(calculation.maxIdv)}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Eligible NCB Slab
                </div>
                <div
                  className={`font-mono text-xl font-semibold mt-1 tabular-nums ${
                    calculation.eligibleNcb > 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {calculation.eligibleNcb}%
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {calculation.lostDueToLapse
                    ? 'Forfeited (>90d lapse)'
                    : claimLastYear
                    ? 'Reset due to claim'
                    : 'Protect on Own Damage'}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Inspection Requirement
                </div>
                <div
                  className={`text-sm font-semibold mt-1.5 ${
                    calculation.needsSixAnglePhotos
                      ? 'text-red-700 dark:text-red-400'
                      : calculation.needsInspection
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {calculation.needsSixAnglePhotos
                    ? '6-Angle Photos + RC'
                    : calculation.needsInspection
                    ? 'Quick Self-Inspection'
                    : 'No Inspection Needed'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {calculation.needsInspection
                    ? `Policy lapsed ${daysExpired} days`
                    : 'Continuous renewal'}
                </div>
              </div>
            </div>

            {calculation.needsInspection && (
              <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Lapsed Policy Guidance:</strong> Explain clearly on the call that insurers
                  require clear daylight photos (4 corners, odometer, chassis/VIN plate) and RC
                  verification before issuing cover. Log status as{' '}
                  <em>Awaiting Insurer Photo Approval</em> in the queue.
                </p>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Recommended Add-Ons for a {carAgeYears}-Year-Old Car
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {calculation.recommendedAddons.join(' · ')}
              </p>
            </div>
          </div>

          {/* External Partner App Quote Comparison Scratchpad */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Partner Mobile App Quote Comparison
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Jot down live numbers checked across partner apps to send a clean summary on
                  WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyComparison}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied WhatsApp Advisory
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Customer Advisory
                  </>
                )}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3">Partner App</th>
                    <th className="py-2 px-3">IDV (₹)</th>
                    <th className="py-2 px-3">Premium (₹)</th>
                    <th className="py-2 pl-3">Key Benefit / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {PARTNER_APPS.slice(0, 4).map((app) => {
                    const row = partnerQuotes[app] || { idv: 0, premium: 0, note: '' };
                    return (
                      <tr key={app}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          {app}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            value={row.idv}
                            onChange={(e) =>
                              setPartnerQuotes((prev) => ({
                                ...prev,
                                [app]: { ...row, idv: Number(e.target.value) },
                              }))
                            }
                            className="w-28 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            value={row.premium}
                            onChange={(e) =>
                              setPartnerQuotes((prev) => ({
                                ...prev,
                                [app]: { ...row, premium: Number(e.target.value) },
                              }))
                            }
                            className="w-24 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-2.5 pl-3">
                          <input
                            type="text"
                            value={row.note}
                            onChange={(e) =>
                              setPartnerQuotes((prev) => ({
                                ...prev,
                                [app]: { ...row, note: e.target.value },
                              }))
                            }
                            className="w-full min-w-[180px] px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
