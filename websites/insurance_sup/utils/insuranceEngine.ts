import { FuelVariant } from '../data/indianCars';

export type RtoZone = 'A' | 'B';

export type SubYearAge = 'under_6m' | '6m_to_1y';

export type NcbPercent = 0 | 20 | 25 | 35 | 45 | 50;

export interface AddonSelection {
  engineProtection: boolean;
  returnToInvoice: boolean;
  roadsideAssistance: boolean;
  consumables: boolean;
  ncbProtector: boolean;
}

export interface PolicyInputs {
  exShowroomINR: number;
  variant: FuelVariant;
  manufacturingYear: number;
  subYearAge: SubYearAge;
  idvOffsetPct: number; // -10 to +10
  rtoZone: RtoZone;
  ncbPct: NcbPercent;
  includePaCover: boolean;
  addons: AddonSelection;
}

export interface DepreciationInfo {
  ageYears: number;
  ageBracketLabel: string;
  depreciationPct: number;
  isMarketAgreedSlab: boolean;
  baseIDV: number;
  adjustedIDV: number;
  minIDV: number;
  maxIDV: number;
  depreciatedAmount: number;
  idvDeltaFromStandard: number;
}

export interface PremiumLineItem {
  label: string;
  amount: number;
  isDiscount?: boolean;
  note?: string;
}

export interface PlanPrediction {
  id: 'third-party' | 'comprehensive' | 'zero-dep';
  name: string;
  audienceTag: string;
  summary: string;
  recommended: boolean;
  recommendationNote?: string;
  eligibilityWarning?: string;
  subtotal: number;
  gstAmount: number;
  totalAnnualPremium: number;
  monthlyEquivalent: number;
  lineItems: PremiumLineItem[];
}

export interface ForecastPoint {
  yearOffset: number;
  calendarYear: number;
  ageLabel: string;
  depreciationPct: number;
  projectedIDV: number;
}

export interface ValuationResult {
  depreciation: DepreciationInfo;
  tariffSlabLabel: string;
  odTariffRatePct: number;
  thirdPartyBase: number;
  plans: PlanPrediction[];
  forecast: ForecastPoint[];
  addonCosts: {
    engineProtection: number;
    returnToInvoice: number;
    roadsideAssistance: number;
    consumables: number;
    ncbProtector: number;
  };
  addonEligibility: {
    returnToInvoice: boolean;
    consumables: boolean;
    ncbProtector: boolean;
    zeroDepStandard: boolean;
  };
}

export const IRDAI_DEPRECIATION_SLABS = [
  { bracket: 'Not exceeding 6 months', pct: 5, basis: 'IRDAI Statutory' },
  { bracket: '6 months to 1 year', pct: 15, basis: 'IRDAI Statutory' },
  { bracket: '1 year to 2 years', pct: 20, basis: 'IRDAI Statutory' },
  { bracket: '2 years to 3 years', pct: 30, basis: 'IRDAI Statutory' },
  { bracket: '3 years to 4 years', pct: 40, basis: 'IRDAI Statutory' },
  { bracket: '4 years to 5 years', pct: 50, basis: 'IRDAI Statutory' },
  { bracket: 'Exceeding 5 years', pct: null, basis: 'Mutually agreed market value (55%–75% est.)' },
] as const;

export const NCB_OPTIONS: { value: NcbPercent; label: string; years: string }[] = [
  { value: 0, label: '0%', years: 'New / Claim made' },
  { value: 20, label: '20%', years: '1 claim-free yr' },
  { value: 25, label: '25%', years: '2 claim-free yrs' },
  { value: 35, label: '35%', years: '3 claim-free yrs' },
  { value: 45, label: '45%', years: '4 claim-free yrs' },
  { value: 50, label: '50%', years: '5+ claim-free yrs' },
];

export const CURRENT_YEAR = new Date().getFullYear();

export const MANUFACTURING_YEARS: number[] = Array.from(
  { length: 15 },
  (_, idx) => CURRENT_YEAR - idx
);

const GST_RATE = 0.18;
const PA_OWNER_DRIVER_BASE = 375;
/** Standard Indian direct/online insurer discount on IMT raw OD tariff */
const ONLINE_INSURER_OD_DISCOUNT = 0.52;

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function formatINRCompact(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatINR(amount);
}

export function getDepreciationForAge(
  ageYears: number,
  subYearAge: SubYearAge
): { pct: number; label: string; isMarketAgreed: boolean } {
  if (ageYears <= 0) {
    return subYearAge === 'under_6m'
      ? { pct: 5, label: 'Not exceeding 6 months', isMarketAgreed: false }
      : { pct: 15, label: '6 months to 1 year', isMarketAgreed: false };
  }
  if (ageYears === 1) {
    return { pct: 20, label: '1 to 2 years', isMarketAgreed: false };
  }
  if (ageYears === 2) {
    return { pct: 30, label: '2 to 3 years', isMarketAgreed: false };
  }
  if (ageYears === 3) {
    return { pct: 40, label: '3 to 4 years', isMarketAgreed: false };
  }
  if (ageYears === 4) {
    return { pct: 50, label: '4 to 5 years', isMarketAgreed: false };
  }
  if (ageYears === 5) {
    return { pct: 55, label: '5 to 6 years (Market est.)', isMarketAgreed: true };
  }
  if (ageYears === 6) {
    return { pct: 60, label: '6 to 7 years (Market est.)', isMarketAgreed: true };
  }
  if (ageYears === 7) {
    return { pct: 65, label: '7 to 8 years (Market est.)', isMarketAgreed: true };
  }
  if (ageYears === 8) {
    return { pct: 68, label: '8 to 9 years (Market est.)', isMarketAgreed: true };
  }
  if (ageYears === 9) {
    return { pct: 70, label: '9 to 10 years (Market est.)', isMarketAgreed: true };
  }
  if (ageYears <= 11) {
    return { pct: 73, label: '10 to 12 years (Market est.)', isMarketAgreed: true };
  }
  return { pct: 75, label: '12+ years (Market est.)', isMarketAgreed: true };
}

function getCapacityTier(variant: FuelVariant): {
  tier: 'small' | 'mid' | 'large';
  tpBase: number;
  slabLabel: string;
} {
  if (variant.fuelType === 'Electric') {
    const kw = variant.motorKW ?? 50;
    if (kw <= 30) {
      return { tier: 'small', tpBase: 1780, slabLabel: 'EV ≤ 30 kW' };
    }
    if (kw <= 65) {
      return { tier: 'mid', tpBase: 2904, slabLabel: 'EV 30–65 kW' };
    }
    return { tier: 'large', tpBase: 6712, slabLabel: 'EV > 65 kW' };
  }

  const cc = variant.engineCC ?? 1197;
  if (cc <= 1000) {
    return { tier: 'small', tpBase: 2094, slabLabel: '≤ 1,000 cc' };
  }
  if (cc <= 1500) {
    return { tier: 'mid', tpBase: 3416, slabLabel: '1,001–1,500 cc' };
  }
  return { tier: 'large', tpBase: 7897, slabLabel: '> 1,500 cc' };
}

function getImtOdRatePct(
  zone: RtoZone,
  ageYears: number,
  tier: 'small' | 'mid' | 'large'
): number {
  const zoneA = {
    under5: { small: 3.127, mid: 3.283, large: 3.44 },
    fiveTo10: { small: 3.283, mid: 3.447, large: 3.612 },
    over10: { small: 3.362, mid: 3.529, large: 3.698 },
  };
  const zoneB = {
    under5: { small: 3.039, mid: 3.191, large: 3.343 },
    fiveTo10: { small: 3.191, mid: 3.351, large: 3.51 },
    over10: { small: 3.267, mid: 3.43, large: 3.596 },
  };

  const table = zone === 'A' ? zoneA : zoneB;
  if (ageYears < 5) return table.under5[tier];
  if (ageYears <= 10) return table.fiveTo10[tier];
  return table.over10[tier];
}

export function calculateValuationAndPlans(inputs: PolicyInputs): ValuationResult {
  const ageYears = Math.max(0, CURRENT_YEAR - inputs.manufacturingYear);
  const dep = getDepreciationForAge(ageYears, inputs.subYearAge);

  const safeExShowroom = Math.max(100000, inputs.exShowroomINR);
  const baseIDV = Math.round(safeExShowroom * (1 - dep.pct / 100));
  const minIDV = Math.round(baseIDV * 0.9);
  const maxIDV = Math.round(baseIDV * 1.1);
  const adjustedIDV = Math.round(baseIDV * (1 + inputs.idvOffsetPct / 100));

  const depreciation: DepreciationInfo = {
    ageYears,
    ageBracketLabel: dep.label,
    depreciationPct: dep.pct,
    isMarketAgreedSlab: dep.isMarketAgreed,
    baseIDV,
    adjustedIDV,
    minIDV,
    maxIDV,
    depreciatedAmount: Math.max(0, safeExShowroom - baseIDV),
    idvDeltaFromStandard: adjustedIDV - baseIDV,
  };

  const capacity = getCapacityTier(inputs.variant);
  const imtOdRatePct = getImtOdRatePct(inputs.rtoZone, ageYears, capacity.tier);
  const grossImtOd = Math.round((adjustedIDV * imtOdRatePct) / 100);
  const insurerOdDiscount = Math.round(grossImtOd * ONLINE_INSURER_OD_DISCOUNT);
  const discountedOd = grossImtOd - insurerOdDiscount;
  const ncbDiscount = Math.round((discountedOd * inputs.ncbPct) / 100);
  const netOd = Math.max(0, discountedOd - ncbDiscount);

  const paCost = inputs.includePaCover ? PA_OWNER_DRIVER_BASE : 0;

  // Add-on eligibility and transparent cost estimation
  const addonEligibility = {
    returnToInvoice: ageYears <= 3,
    consumables: ageYears <= 5,
    ncbProtector: inputs.ncbPct >= 20,
    zeroDepStandard: ageYears <= 5,
  };

  const addonCosts = {
    engineProtection: Math.max(950, Math.round(adjustedIDV * 0.0018)),
    returnToInvoice: Math.max(1200, Math.round(adjustedIDV * 0.0024)),
    roadsideAssistance: 499,
    consumables: Math.max(650, Math.round(adjustedIDV * 0.0011)),
    ncbProtector: Math.max(550, Math.round(ncbDiscount * 0.14)),
  };

  const activeAddons: PremiumLineItem[] = [];
  if (inputs.addons.engineProtection) {
    activeAddons.push({ label: 'Engine & Gearbox Cover', amount: addonCosts.engineProtection });
  }
  if (inputs.addons.returnToInvoice && addonEligibility.returnToInvoice) {
    activeAddons.push({ label: 'Return to Invoice (RTI)', amount: addonCosts.returnToInvoice });
  }
  if (inputs.addons.roadsideAssistance) {
    activeAddons.push({ label: '24×7 Roadside Assistance', amount: addonCosts.roadsideAssistance });
  }
  if (inputs.addons.consumables && addonEligibility.consumables) {
    activeAddons.push({ label: 'Consumables Cover', amount: addonCosts.consumables });
  }
  if (inputs.addons.ncbProtector && addonEligibility.ncbProtector) {
    activeAddons.push({ label: 'NCB Protector', amount: addonCosts.ncbProtector });
  }
  const activeAddonsTotal = activeAddons.reduce((sum, item) => sum + item.amount, 0);

  // 1. Third-Party Plan
  const tpLineItems: PremiumLineItem[] = [
    {
      label: `IRDAI Third-Party (${capacity.slabLabel})`,
      amount: capacity.tpBase,
    },
  ];
  if (inputs.includePaCover) {
    tpLineItems.push({ label: 'PA Owner-Driver (₹15L Cover)', amount: paCost });
  }
  const tpSubtotal = capacity.tpBase + paCost;
  const tpGst = Math.round(tpSubtotal * GST_RATE);
  const tpTotal = tpSubtotal + tpGst;

  // 2. Standard Comprehensive Plan
  const compLineItems: PremiumLineItem[] = [
    {
      label: `IMT Own Damage (${imtOdRatePct.toFixed(3)}% Zone ${inputs.rtoZone})`,
      amount: grossImtOd,
    },
    {
      label: `Insurer Online OD Discount (${Math.round(ONLINE_INSURER_OD_DISCOUNT * 100)}%)`,
      amount: insurerOdDiscount,
      isDiscount: true,
    },
  ];
  if (inputs.ncbPct > 0) {
    compLineItems.push({
      label: `No Claim Bonus (${inputs.ncbPct}% on OD)`,
      amount: ncbDiscount,
      isDiscount: true,
    });
  }
  compLineItems.push({
    label: `IRDAI Third-Party (${capacity.slabLabel})`,
    amount: capacity.tpBase,
  });
  if (inputs.includePaCover) {
    compLineItems.push({ label: 'PA Owner-Driver (₹15L Cover)', amount: paCost });
  }
  compLineItems.push(...activeAddons);

  const compSubtotal = netOd + capacity.tpBase + paCost + activeAddonsTotal;
  const compGst = Math.round(compSubtotal * GST_RATE);
  const compTotal = compSubtotal + compGst;

  // 3. Zero-Depreciation (Bumper-to-Bumper) Plan
  const zeroDepMultiplier =
    ageYears <= 1 ? 0.2 : ageYears <= 3 ? 0.25 : ageYears <= 5 ? 0.32 : 0.42;
  const zeroDepLoading = Math.max(1850, Math.round(discountedOd * zeroDepMultiplier));

  const zeroDepLineItems: PremiumLineItem[] = [
    ...compLineItems.slice(0, inputs.ncbPct > 0 ? 3 : 2),
    {
      label: `Zero-Depreciation Cover (${Math.round(zeroDepMultiplier * 100)}% OD load)`,
      amount: zeroDepLoading,
    },
    ...compLineItems.slice(inputs.ncbPct > 0 ? 3 : 2),
  ];

  const zeroDepSubtotal = compSubtotal + zeroDepLoading;
  const zeroDepGst = Math.round(zeroDepSubtotal * GST_RATE);
  const zeroDepTotal = zeroDepSubtotal + zeroDepGst;

  // Recommendation logic based on vehicle age
  const recommendZeroDep = ageYears <= 4;
  const recommendComp = ageYears >= 5 && ageYears <= 9;
  const recommendTp = ageYears >= 10;

  const plans: PlanPrediction[] = [
    {
      id: 'third-party',
      name: 'Third-Party Liability',
      audienceTag: 'Statutory minimum · Older cars',
      summary:
        'Covers legal liability for third-party injury, death, or property damage. Excludes damage to your own vehicle.',
      recommended: recommendTp,
      recommendationNote: recommendTp
        ? 'Cost-effective for vehicles over 10 years old'
        : undefined,
      subtotal: tpSubtotal,
      gstAmount: tpGst,
      totalAnnualPremium: tpTotal,
      monthlyEquivalent: Math.round(tpTotal / 12),
      lineItems: tpLineItems,
    },
    {
      id: 'comprehensive',
      name: 'Standard Comprehensive',
      audienceTag: 'Balanced protection · Everyday value',
      summary:
        'Covers own vehicle damage, theft, fire, and natural calamities alongside mandatory third-party cover. Standard part depreciation applies.',
      recommended: recommendComp,
      recommendationNote: recommendComp
        ? 'Best balance of value & own-damage protection for 5–9 yr vehicles'
        : undefined,
      subtotal: compSubtotal,
      gstAmount: compGst,
      totalAnnualPremium: compTotal,
      monthlyEquivalent: Math.round(compTotal / 12),
      lineItems: compLineItems,
    },
    {
      id: 'zero-dep',
      name: 'Zero-Depreciation',
      audienceTag: 'Bumper-to-bumper · Cars ≤ 5 yrs',
      summary:
        'Pays 100% of approved repair & replacement cost for plastic, rubber, fiber, and metal parts without depreciation deductions.',
      recommended: recommendZeroDep,
      recommendationNote: recommendZeroDep
        ? 'Recommended for maximum claim payout on vehicles ≤ 5 years old'
        : undefined,
      eligibilityWarning:
        ageYears > 5 && ageYears <= 7
          ? 'Car exceeds 5 yrs: available via select insurers with inspection & co-pay.'
          : ageYears > 7
            ? 'Most Indian insurers restrict Zero-Dep beyond 7 yrs. Estimate shown for reference.'
            : undefined,
      subtotal: zeroDepSubtotal,
      gstAmount: zeroDepGst,
      totalAnnualPremium: zeroDepTotal,
      monthlyEquivalent: Math.round(zeroDepTotal / 12),
      lineItems: zeroDepLineItems,
    },
  ];

  // Build 5-year forward IDV depreciation projection from current vehicle age
  const forecast: ForecastPoint[] = Array.from({ length: 6 }, (_, offset) => {
    const projectedAge = ageYears + offset;
    const subAge: SubYearAge = offset === 0 ? inputs.subYearAge : '6m_to_1y';
    const d = getDepreciationForAge(projectedAge, subAge);
    return {
      yearOffset: offset,
      calendarYear: CURRENT_YEAR + offset,
      ageLabel:
        offset === 0
          ? 'Current'
          : `+${offset} yr${offset > 1 ? 's' : ''}`,
      depreciationPct: d.pct,
      projectedIDV: Math.round(safeExShowroom * (1 - d.pct / 100)),
    };
  });

  return {
    depreciation,
    tariffSlabLabel: capacity.slabLabel,
    odTariffRatePct: imtOdRatePct,
    thirdPartyBase: capacity.tpBase,
    plans,
    forecast,
    addonCosts,
    addonEligibility,
  };
}
