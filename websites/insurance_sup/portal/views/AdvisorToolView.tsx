import React, { useMemo, useState } from 'react';
import { Copy, Check, AlertTriangle, ShieldCheck } from 'lucide-react';
import { formatINR, PARTNER_APPS } from '../../types/insurance';

const QUICK_PRICES = [
  { label: '₹5 Lakh', value: 500000 },
  { label: '₹8 Lakh', value: 800000 },
  { label: '₹12 Lakh', value: 1200000 },
  { label: '₹15 Lakh', value: 1500000 },
  { label: '₹20 Lakh', value: 2000000 },
];

type ExpiryStatus = 'active' | 'expired_recent' | 'expired_long';

export const AdvisorToolView: React.FC = () => {
  const [newCarPrice, setNewCarPrice] = useState<number>(1200000);
  const [carAgeYears, setCarAgeYears] = useState<number>(3);
  const [claimFreeYears, setClaimFreeYears] = useState<number>(2);
  const [claimedLastYear, setClaimedLastYear] = useState<boolean>(false);
  const [expiryStatus, setExpiryStatus] = useState<ExpiryStatus>('active');
  const [customerName, setCustomerName] = useState('Customer');
  const [carNumber, setCarNumber] = useState('KA-03-MN-4410');

  // Simple editable company price comparison table
  const [companyQuotes, setCompanyQuotes] = useState<
    Record<string, { carValue: number; yearlyPrice: number; benefit: string }>
  >({
    ACKO: { carValue: 840000, yearlyPrice: 13800, benefit: 'Full new-parts cover + 24/7 towing' },
    'ICICI Lombard': { carValue: 825000, yearlyPrice: 14950, benefit: '400+ free repair garages' },
    'HDFC ERGO': { carValue: 835000, yearlyPrice: 14500, benefit: 'Engine flood safety included' },
    'Bajaj Allianz': { carValue: 820000, yearlyPrice: 14100, benefit: 'Fast accident claim approval' },
  });
  const [copiedScript, setCopiedScript] = useState(false);

  // Simple, clear car value & discount estimate
  const estimate = useMemo(() => {
    let dropRate = 0.05;
    if (carAgeYears === 0) dropRate = 0.05;
    else if (carAgeYears === 1) dropRate = 0.15;
    else if (carAgeYears === 2) dropRate = 0.2;
    else if (carAgeYears === 3) dropRate = 0.3;
    else if (carAgeYears === 4) dropRate = 0.4;
    else if (carAgeYears === 5) dropRate = 0.5;
    else dropRate = Math.min(0.7, 0.5 + (carAgeYears - 5) * 0.05);

    const fairCarValue = Math.round(newCarPrice * (1 - dropRate));
    const minValue = Math.round(fairCarValue * 0.9);
    const maxValue = Math.round(fairCarValue * 1.1);

    const discountTable = [0, 20, 25, 35, 45, 50];
    const lostDiscount = expiryStatus === 'expired_long';
    const discountPercent =
      claimedLastYear || lostDiscount
        ? 0
        : discountTable[Math.min(5, Math.max(0, claimFreeYears))];

    // Rough yearly insurance price estimate
    const baseRate = Math.round(fairCarValue * 0.0185);
    const discountedBase = Math.round(baseRate * (1 - discountPercent / 100));
    const estimatedYearly = Math.max(4500, discountedBase + 2500);

    const suggestedCovers: { title: string; meaning: string }[] = [];
    if (carAgeYears <= 5) {
      suggestedCovers.push({
        title: 'Full Parts Replacement',
        meaning: 'Insurance pays the full cost of new parts during accident repairs.',
      });
    }
    if (carAgeYears <= 3) {
      suggestedCovers.push({
        title: 'Full New Car Price Cover',
        meaning: 'Pays back the full new car price if the car is stolen or damaged beyond repair.',
      });
    }
    if (carAgeYears <= 7) {
      suggestedCovers.push({
        title: 'Engine Rain & Flood Safety',
        meaning: 'Pays for engine repair if rainwater enters during floods or waterlogging.',
      });
    }
    suggestedCovers.push({
      title: '24/7 Road Breakdown Help',
      meaning: 'Free towing, flat tyre change, and battery jump-start anywhere on the road.',
    });

    const needsPhotos = expiryStatus !== 'active';
    const needsFullPhotos = expiryStatus === 'expired_long';

    return {
      fairCarValue,
      minValue,
      maxValue,
      discountPercent,
      lostDiscount,
      estimatedYearly,
      suggestedCovers,
      needsPhotos,
      needsFullPhotos,
    };
  }, [newCarPrice, carAgeYears, claimFreeYears, claimedLastYear, expiryStatus]);

  const handleCopyQuote = () => {
    const lines = [
      `Hello ${customerName}, here is your simple car insurance estimate for ${carNumber}:`,
      `• Car Cover Value: ${formatINR(estimate.fairCarValue)} (Range: ${formatINR(estimate.minValue)} – ${formatINR(estimate.maxValue)})`,
      `• Safe-Driver Discount: ${estimate.discountPercent}% off`,
      `• Estimated Yearly Price: around ${formatINR(estimate.estimatedYearly)} / year`,
      `• Helpful Extra Covers: ${estimate.suggestedCovers.map((c) => c.title).join(', ')}`,
      '',
      'Company Price Comparison:',
      ...Object.entries(companyQuotes).map(
        ([company, q]) =>
          `• ${company}: ${formatINR(q.yearlyPrice)}/year (Car cover ${formatINR(q.carValue)}) — ${q.benefit}`
      ),
    ];
    if (estimate.needsPhotos) {
      lines.push(
        '',
        estimate.needsFullPhotos
          ? 'Note: Because the old policy expired more than 3 months ago, we will need clear photos of all sides of the car and the RC card before starting the policy.'
          : 'Note: Because the old policy has expired, a quick phone photo check of the car is needed before starting the policy.'
      );
    }
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2200);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Simple Inputs */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Car Details
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Enter simple car details below to get an instant cover value and discount estimate.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-[15px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Car Number
              </label>
              <input
                type="text"
                value={carNumber}
                onChange={(e) => setCarNumber(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 rounded-xl text-[15px] font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              New Car Price (₹)
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Approximate showroom price when the car was bought brand new.
            </p>
            <input
              type="number"
              min={200000}
              max={20000000}
              step={50000}
              value={newCarPrice}
              onChange={(e) => setNewCarPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl text-[15px] font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {QUICK_PRICES.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setNewCarPrice(preset.value)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    newCarPrice === preset.value
                      ? 'bg-[#5B52F0] text-white border-[#5B52F0]'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                How Old is the Car?
              </label>
              <select
                value={carAgeYears}
                onChange={(e) => setCarAgeYears(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-[15px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                <option value={0}>Brand New (0 yrs)</option>
                <option value={1}>1 Year Old</option>
                <option value={2}>2 Years Old</option>
                <option value={3}>3 Years Old</option>
                <option value={4}>4 Years Old</option>
                <option value={5}>5 Years Old</option>
                <option value={6}>6 Years Old</option>
                <option value={7}>7 Years Old</option>
                <option value={8}>8+ Years Old</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Years Without a Claim
              </label>
              <select
                disabled={claimedLastYear}
                value={claimFreeYears}
                onChange={(e) => setClaimFreeYears(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-[15px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              >
                <option value={0}>None (0% off)</option>
                <option value={1}>1 Year (20% off)</option>
                <option value={2}>2 Years (25% off)</option>
                <option value={3}>3 Years (35% off)</option>
                <option value={4}>4 Years (45% off)</option>
                <option value={5}>5+ Years (50% off)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Is the Old Insurance Still Active?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'active', label: 'Yes, Active' },
                { id: 'expired_recent', label: 'Expired < 3 mo' },
                { id: 'expired_long', label: 'Expired > 3 mo' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExpiryStatus(opt.id as ExpiryStatus)}
                  className={`px-2.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    expiryStatus === opt.id
                      ? 'bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#4F46E5] dark:text-indigo-300 border-[#5B52F0]'
                      : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={claimedLastYear}
              onChange={(e) => setClaimedLastYear(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#5B52F0]"
            />
            <span>Customer claimed insurance last year</span>
          </label>
        </section>

        {/* Right Clear Results & Quote Comparison */}
        <section className="lg:col-span-7 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Car Cover Value Today
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatINR(estimate.fairCarValue)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Fair range: {formatINR(estimate.minValue)} – {formatINR(estimate.maxValue)}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Safe-Driver Discount
                </div>
                <div
                  className={`font-mono text-2xl font-bold mt-1 tabular-nums ${
                    estimate.discountPercent > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {estimate.discountPercent}% Off
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {estimate.lostDiscount
                    ? 'Lost because expired over 3 months'
                    : claimedLastYear
                    ? 'No discount after a claim'
                    : 'Reward for claim-free driving'}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Car Photo Check
                </div>
                <div
                  className={`text-base font-bold mt-1.5 ${
                    estimate.needsFullPhotos
                      ? 'text-rose-600 dark:text-rose-400'
                      : estimate.needsPhotos
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {estimate.needsFullPhotos
                    ? 'Full Photos + RC Needed'
                    : estimate.needsPhotos
                    ? 'Quick Phone Photos Needed'
                    : 'Not Needed'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {estimate.needsPhotos
                    ? 'Required because old policy expired'
                    : 'Direct renewal without photos'}
                </div>
              </div>
            </div>

            {estimate.needsPhotos && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} />
                <p className="leading-relaxed">
                  <strong>What to tell the customer:</strong> Because the old insurance has expired,
                  the company needs clear daytime photos of all four sides of the car and the RC
                  card before activating the new policy.
                </p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Helpful Extra Covers to Suggest
                </h3>
                <span className="text-sm font-semibold text-[#5B52F0] dark:text-indigo-400">
                  Approx. {formatINR(estimate.estimatedYearly)} / year
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {estimate.suggestedCovers.map((cover) => (
                  <div
                    key={cover.title}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                      <ShieldCheck size={15} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{cover.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {cover.meaning}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Simple Company Price Comparison Scratchpad */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Compare Prices for Customer
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Write down prices from each company and copy a simple WhatsApp message for the customer.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyQuote}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-4 h-4" strokeWidth={1.75} />
                    Copied for WhatsApp
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={1.75} />
                    Copy Quote for Customer
                  </>
                )}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wide">
                    <th className="py-2.5 pr-3">S.No</th>
                    <th className="py-2.5 pr-3">Company</th>
                    <th className="py-2.5 px-3">Car Cover (₹)</th>
                    <th className="py-2.5 px-3">Yearly Price (₹)</th>
                    <th className="py-2.5 pl-3">Main Benefit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {PARTNER_APPS.slice(0, 4).map((app, idx) => {
                    const row = companyQuotes[app] || { carValue: 0, yearlyPrice: 0, benefit: '' };
                    return (
                      <tr key={app}>
                        <td className="py-3 pr-3 font-mono font-extrabold text-black dark:text-white tabular-nums">
                          {idx + 1}.
                        </td>
                        <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {app}
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            value={row.carValue}
                            onChange={(e) =>
                              setCompanyQuotes((prev) => ({
                                ...prev,
                                [app]: { ...row, carValue: Number(e.target.value) },
                              }))
                            }
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            value={row.yearlyPrice}
                            onChange={(e) =>
                              setCompanyQuotes((prev) => ({
                                ...prev,
                                [app]: { ...row, yearlyPrice: Number(e.target.value) },
                              }))
                            }
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-sm text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-3 pl-3">
                          <input
                            type="text"
                            value={row.benefit}
                            onChange={(e) =>
                              setCompanyQuotes((prev) => ({
                                ...prev,
                                [app]: { ...row, benefit: e.target.value },
                              }))
                            }
                            className="w-full min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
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
