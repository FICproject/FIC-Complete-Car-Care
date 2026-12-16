import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  Fuel,
  Gauge,
  ShieldCheck,
  ThermometerSnowflake,
  Wrench,
} from 'lucide-react';

const BODY_TYPES = [
  { id: 'hatchback', label: 'Hatchback', multiplier: 1.0, example: 'Swift, i20, Baleno' },
  { id: 'sedan', label: 'Sedan', multiplier: 1.18, example: 'City, Virtus, Verna' },
  { id: 'suv', label: 'SUV / MUV', multiplier: 1.38, example: 'Creta, Nexon, XUV700' },
  { id: 'luxury', label: 'Luxury', multiplier: 1.95, example: 'BMW, Audi, Mercedes' },
];

const FUEL_TYPES = [
  { id: 'petrol', label: 'Petrol', delta: 0 },
  { id: 'diesel', label: 'Diesel', delta: 550 },
  { id: 'cng', label: 'CNG', delta: 400 },
  { id: 'ev', label: 'EV / Hybrid', delta: -350 },
];

const SYMPTOMS = [
  {
    id: 'routine',
    label: 'Routine Periodic Care',
    badge: 'Scheduled Maintenance',
    addonPrice: 0,
    addonHours: 0,
    extraItems: [],
  },
  {
    id: 'ac',
    label: 'Weak AC Cooling',
    badge: 'AC & Cabin Care',
    addonPrice: 1299,
    addonHours: 1.0,
    extraItems: ['AC Gas Top-Up & Leak Pressure Check', 'Cooling Coil & Cabin Filter Sanitization'],
  },
  {
    id: 'brakes',
    label: 'Brake Squeal / Vibration',
    badge: 'Safety Priority',
    addonPrice: 999,
    addonHours: 1.0,
    extraItems: ['Front & Rear Brake Pad Thickness Audit', 'Caliper Pin Lubrication & Rotor Skim Check'],
  },
  {
    id: 'detailing',
    label: 'Dull Paint & Interior Odor',
    badge: 'Spa & Detailing',
    addonPrice: 1499,
    addonHours: 1.5,
    extraItems: ['3-Stage Foam Wash & Wax Protection', 'Deep Interior Vacuum & Anti-Bacterial Mist'],
  },
  {
    id: 'highway',
    label: 'Highway Road-Trip Prep',
    badge: 'Trip Readiness',
    addonPrice: 799,
    addonHours: 0.5,
    extraItems: ['4-Wheel Alignment, Balancing & Tyre Tread Check', 'Battery Load, Wiper & Headlamp Focus Check'],
  },
];

const KM_MILESTONES = [10000, 30000, 50000, 80000];

function formatInr(amount) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function CarCareEstimatorSection() {
  const navigate = useNavigate();
  const [bodyId, setBodyId] = useState('suv');
  const [fuelId, setFuelId] = useState('petrol');
  const [odometerKm, setOdometerKm] = useState(30000);
  const [symptomId, setSymptomId] = useState('routine');
  const [serviceMode, setServiceMode] = useState('pickup');

  const blueprint = useMemo(() => {
    const body = BODY_TYPES.find((b) => b.id === bodyId) || BODY_TYPES[0];
    const fuel = FUEL_TYPES.find((f) => f.id === fuelId) || FUEL_TYPES[0];
    const symptom = SYMPTOMS.find((s) => s.id === symptomId) || SYMPTOMS[0];

    const isMajorMilestone = odometerKm >= 40000 && odometerKm % 20000 === 0;
    const isHighMileage = odometerKm >= 60000;

    // Base package calculation aligned with Indian periodic car care pricing
    let baseCccp = 2699;
    let packageTitle = 'Essential 40-Point Periodic Care';
    let estHours = 2.5;
    let urgencyLabel = 'Preventive Care';
    let urgencyTone = 'text-emerald-700';

    if (fuelId === 'ev') {
      baseCccp = isHighMileage ? 3199 : 2399;
      packageTitle = isHighMileage
        ? 'EV High-Mileage Health & Brake Care'
        : 'EV Smart Diagnostics & Safety Service';
      estHours = isHighMileage ? 3.0 : 2.0;
    } else if (isHighMileage) {
      baseCccp = 4499;
      packageTitle = `Comprehensive ${Math.round(odometerKm / 1000)}k km Major Overhaul`;
      estHours = 4.0;
      urgencyLabel = 'Major Milestone';
      urgencyTone = 'text-[#E5091B]';
    } else if (odometerKm >= 30000 || isMajorMilestone) {
      baseCccp = 3499;
      packageTitle = `Standard ${Math.round(odometerKm / 1000)}k km Complete Service`;
      estHours = 3.0;
      urgencyLabel = 'Recommended Now';
      urgencyTone = 'text-amber-700';
    }

    if (symptomId !== 'routine') {
      packageTitle = `${packageTitle.split(' ').slice(0, 3).join(' ')} + ${symptom.badge}`;
      if (symptomId === 'brakes') {
        urgencyLabel = 'Safety Priority';
        urgencyTone = 'text-[#E5091B]';
      }
    }

    const rawCccp = (baseCccp + fuel.delta) * body.multiplier + symptom.addonPrice;
    const cccpPrice = Math.max(1799, Math.round(rawCccp / 50) * 50 - 1);
    const dealerPrice = Math.round((cccpPrice * 1.54) / 50) * 50;
    const savings = dealerPrice - cccpPrice;
    const savingsPct = Math.round((savings / dealerPrice) * 100);
    const totalHours = (estHours + symptom.addonHours).toFixed(1).replace(/\.0$/, '');

    // Tailored inclusions checklist (fuel + mileage + symptom aware)
    const checklist = [];
    if (fuelId === 'ev') {
      checklist.push('HV Battery Cell Balance & OBD-II Thermal Scan');
      checklist.push('Regenerative Braking & Brake Fluid Moisture Check');
      checklist.push('Cabin HEPA Filter Replacement & Coolant Top-Up');
    } else {
      checklist.push(
        `Fully Synthetic Engine Oil & OEM Oil Filter (${fuel.label})`
      );
      checklist.push('Air Filter Cleaning, Spark Plug / Injector Inspection');
      if (fuelId === 'diesel') {
        checklist.push('Diesel Fuel Filter Drain & EGR Carbon Check');
      } else if (fuelId === 'cng') {
        checklist.push('CNG Line Leak Safety Test & Reducer Pressure Check');
      } else {
        checklist.push('Coolant, Brake Fluid & Windshield Washer Top-Up');
      }
    }

    if (odometerKm >= 40000) {
      checklist.push('Suspension Bushes, Driveshaft Boot & Underbody Audit');
    } else {
      checklist.push('40-Point Safety Inspection & Complimentary Interior Vac');
    }

    symptom.extraItems.forEach((item) => checklist.push(item));

    return {
      body,
      fuel,
      symptom,
      packageTitle,
      cccpPrice,
      dealerPrice,
      savings,
      savingsPct,
      totalHours,
      urgencyLabel,
      urgencyTone,
      checklist: checklist.slice(0, 5),
    };
  }, [bodyId, fuelId, odometerKm, symptomId]);

  const handleBookPlan = () => {
    const params = new URLSearchParams({
      body: blueprint.body.label,
      fuel: blueprint.fuel.label,
      km: String(odometerKm),
      plan: blueprint.packageTitle,
      mode: serviceMode,
    });
    navigate(`/book?${params.toString()}`);
  };

  return (
    <section className="py-12 bg-white">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Interactive Care Planner Controls */}
        <div className="lg:col-span-6 space-y-5 lg:pl-4">
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E5091B]">
              Instant Car Care Blueprint
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171717] tracking-tight leading-tight">
              What Does Your Car Need Today?
            </h2>
            <p className="text-sm text-neutral-600 max-w-lg leading-relaxed">
              Skip the guesswork and surprise workshop bills. Choose your car type, mileage, and driving feel to build a transparent CCCP care plan in seconds.
            </p>
          </div>

          {/* Step 1: Body Style */}
          <div className="space-y-2">
            <div className="flex items-center justify-between max-w-lg">
              <span className="text-xs font-bold text-[#171717] inline-flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                1. Car Segment
              </span>
              <span className="text-[11px] text-neutral-400">{blueprint.body.example}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg">
              {BODY_TYPES.map((b) => {
                const active = bodyId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBodyId(b.id)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#171717] border-[#171717] text-white shadow-sm'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Fuel Type */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#171717] inline-flex items-center gap-1.5">
              <Fuel className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
              2. Powertrain
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg">
              {FUEL_TYPES.map((f) => {
                const active = fuelId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFuelId(f.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-red-50 border-[#E5091B] text-[#E5091B]'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Odometer Slider */}
          <div className="space-y-2 max-w-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#171717] inline-flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                3. Current Odometer
              </span>
              <span className="font-mono text-sm font-extrabold tabular-nums text-[#171717]">
                {odometerKm.toLocaleString('en-IN')} km
              </span>
            </div>
            <input
              type="range"
              min={5000}
              max={100000}
              step={5000}
              value={odometerKm}
              onChange={(e) => setOdometerKm(Number(e.target.value))}
              aria-label="Current odometer reading in kilometers"
              className="w-full accent-[#E5091B] cursor-pointer h-2 bg-neutral-200 rounded-lg"
            />
            <div className="flex items-center justify-between text-[11px] text-neutral-500">
              <span>5,000 km</span>
              <div className="flex items-center gap-1.5">
                {KM_MILESTONES.map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setOdometerKm(km)}
                    className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold transition cursor-pointer ${
                      odometerKm === km
                        ? 'bg-[#171717] text-white'
                        : 'bg-[#F5F5F5] text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    {km / 1000}k
                  </button>
                ))}
              </div>
              <span>1,00,000 km</span>
            </div>
          </div>

          {/* Step 4: Driving Feel / Concern */}
          <div className="space-y-2 max-w-lg">
            <span className="text-xs font-bold text-[#171717] inline-flex items-center gap-1.5">
              <ThermometerSnowflake className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
              4. Anything You&apos;ve Noticed Lately?
            </span>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((sym) => {
                const active = symptomId === sym.id;
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => setSymptomId(sym.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#E5091B] border-[#E5091B] text-white shadow-xs'
                        : 'bg-[#F5F5F5] border-neutral-200 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {sym.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleBookPlan}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold shadow-sm transition cursor-pointer"
            >
              <span>Book This Care Plan</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <Link
              to="/services"
              className="px-6 py-3 rounded-full bg-white border border-neutral-200 text-[#171717] text-xs font-semibold hover:border-[#E5091B] transition"
            >
              Explore All Services →
            </Link>
          </div>
        </div>

        {/* Right Column: Live CCCP Care Blueprint Card (Matches Existing Neutral Framed Tray) */}
        <div className="lg:col-span-6">
          <div className="bg-[#F5F5F5] rounded-2xl p-5 sm:p-6 border border-neutral-200 max-w-lg w-full mx-auto">
            <div className="bg-white rounded-xl p-5 sm:p-6 border border-neutral-200 shadow-sm space-y-5">
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-neutral-500 uppercase">
                <span className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#E5091B] text-white flex items-center justify-center text-[10px] font-extrabold">
                    CC
                  </span>
                  <span>Care Blueprint</span>
                </span>
                <span className={`text-[11px] font-bold normal-case ${blueprint.urgencyTone}`}>
                  {blueprint.urgencyLabel}
                </span>
              </div>

              {/* Dynamic Title & Config Summary */}
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-[#171717] leading-snug">
                  {blueprint.packageTitle}
                </h3>
                <p className="text-xs text-neutral-500 font-medium tabular-nums">
                  {blueprint.body.label} · {blueprint.fuel.label} ·{' '}
                  {odometerKm.toLocaleString('en-IN')} km · Est. {blueprint.totalHours} hrs
                </p>
              </div>

              {/* Transparent Price Comparison Box */}
              <div className="rounded-xl bg-[#FAFAFA] border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    CCCP Transparent Estimate
                  </p>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="font-mono text-2xl font-extrabold tabular-nums text-[#171717]">
                      {formatInr(blueprint.cccpPrice)}
                    </span>
                    <span className="font-mono text-xs line-through tabular-nums text-neutral-400">
                      {formatInr(blueprint.dealerPrice)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-extrabold text-emerald-700 font-mono tabular-nums">
                    Save {formatInr(blueprint.savings)}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-0.5">
                    {blueprint.savingsPct}% less than dealership
                  </div>
                </div>
              </div>

              {/* Dynamic Included Checklist */}
              <div className="space-y-2.5 pt-1 border-t border-neutral-100">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Tailored Inclusions
                  </p>
                  <span className="text-[11px] font-semibold text-neutral-500 inline-flex items-center gap-1">
                    <Wrench className="w-3 h-3 text-[#E5091B]" strokeWidth={1.75} />
                    OEM Parts
                  </span>
                </div>
                <ul className="space-y-2">
                  {blueprint.checklist.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs text-neutral-700 leading-snug"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Service Mode Toggle */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setServiceMode('pickup')}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    serviceMode === 'pickup'
                      ? 'border-[#171717] bg-[#F5F5F5] text-[#171717]'
                      : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-300'
                  }`}
                >
                  <div className="text-xs font-bold">Doorstep Pickup</div>
                  <div className="text-[10px] text-emerald-700 font-semibold">Free Pickup &amp; Drop</div>
                </button>
                <button
                  type="button"
                  onClick={() => setServiceMode('hub')}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    serviceMode === 'hub'
                      ? 'border-[#171717] bg-[#F5F5F5] text-[#171717]'
                      : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-300'
                  }`}
                >
                  <div className="text-xs font-bold">Express Hub Visit</div>
                  <div className="text-[10px] text-neutral-500 font-medium">Lounge &amp; Live Bay View</div>
                </button>
              </div>

              {/* Bottom CTA + Trust Line */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleBookPlan}
                  className="w-full py-2.5 rounded-lg bg-[#171717] hover:bg-neutral-800 text-white text-xs font-semibold transition inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Lock In Estimate &amp; Pick Time Slot</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400 pt-1 border-t border-neutral-100">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-neutral-500" strokeWidth={1.75} />
                    6-Month Service Warranty
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-neutral-500" strokeWidth={1.75} />
                    Pay Only After QC Approval
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
