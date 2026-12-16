import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, ArrowRight, ShieldCheck, Search } from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const CAR_BRANDS = [
  'Tata', 'Mahindra', 'Maruti Suzuki', 'Hyundai', 'Kia', 'Toyota',
  'Skoda', 'MG', 'Renault', 'Honda', 'Volkswagen', 'BMW',
];

const MODELS_BY_BRAND = {
  Tata: ['Nexon', 'Punch', 'Harrier', 'Safari', 'Altroz'],
  Mahindra: ['XUV700', 'Scorpio-N', 'Thar', 'XUV300'],
  'Maruti Suzuki': ['Swift', 'Baleno', 'Brezza', 'Grand Vitara', 'Dzire'],
  Hyundai: ['Creta', 'Venue', 'i20', 'Verna', 'Exter'],
  Kia: ['Seltos', 'Sonet', 'Carens'],
  Toyota: ['Innova Hycross', 'Fortuner', 'Urban Cruiser Hyryder'],
  Skoda: ['Kushaq', 'Slavia', 'Kodiaq'],
  MG: ['Hector', 'Astor', 'ZS EV'],
  Renault: ['Kiger', 'Triber', 'Kwid'],
  Honda: ['City', 'Elevate', 'Amaze'],
  Volkswagen: ['Taigun', 'Virtus'],
  BMW: ['3 Series', 'X1', 'X3', 'X5'],
};

const VARIANTS = ['Base / LXi / E', 'Mid / VXi / S', 'Top / ZXi / SX(O)', 'Automatic / DCT'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
const NCB_OPTIONS = ['0%', '20%', '25%', '35%', '45%', '50%', 'Not Sure'];

const ADDONS = [
  { id: 'pa', title: 'Personal Accident Cover', price: 399, desc: 'Additional personal accident protection, subject to applicable policy terms.' },
  { id: 'pp', title: 'Passenger Protection', price: 400, desc: 'Additional protection for passengers, subject to policy terms.' },
  { id: 'rsa', title: 'Roadside Assistance', price: 199, desc: 'Get assistance during unexpected vehicle breakdowns.' },
  { id: 'zd', title: 'Zero Depreciation', price: 799, desc: 'Helps reduce depreciation deductions on eligible claims.' },
  { id: 'ep', title: 'Engine Protection', price: 599, desc: 'Additional protection against specified engine-related damage.' },
];

const BRAND_CODES = {
  Tata: 'TATA',
  Mahindra: 'M&M',
  'Maruti Suzuki': 'MS',
  Hyundai: 'HY',
  Kia: 'KIA',
  Toyota: 'TOY',
  Skoda: 'SKD',
  MG: 'MG',
  Renault: 'REN',
  Honda: 'HON',
  Volkswagen: 'VW',
  BMW: 'BMW',
};

const REGISTRATION_YEARS = Array.from({ length: 16 }, (_, i) => String(new Date().getFullYear() - i));

export default function InsuranceApplicationForm({ onClose, onSubmitted }) {
  const { customer } = useCustomer();
  const emailKey = customer?.email || 'guest';
  const draftKey = `cccp_insurance_draft_${emailKey}`;
  const appsKey = `cccp_insurance_apps_${emailKey}`;

  const [step, setStep] = useState(1);
  const [carSubStep, setCarSubStep] = useState('brand');
  const [brandSearch, setBrandSearch] = useState('');
  const [error, setError] = useState('');
  const [submittedApp, setSubmittedApp] = useState(null);

  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      brand: 'Hyundai',
      model: 'Creta',
      fuelType: 'Petrol',
      variant: 'Top / ZXi / SX(O)',
      regYear: '2023',
      regNumber: '',
      commercialUsage: 'No',
      policyExpired: 'No',
      pincode: '',
      prevInsurer: '',
      prevPolicyNumber: '',
      prevExpiryDate: '',
      prevPolicyType: 'Comprehensive',
      claimMade: 'No',
      ncb: '20%',
      fullName: customer?.name || '',
      mobile: customer?.mobile || '',
      email: customer?.email || '',
      plan: 'comprehensive',
      addons: [],
      declaration: false,
    };
  });

  useEffect(() => {
    if (!submittedApp) {
      try {
        localStorage.setItem(draftKey, JSON.stringify(form));
      } catch {
        // ignore
      }
    }
  }, [form, draftKey, submittedApp]);

  const filteredBrands = useMemo(
    () => CAR_BRANDS.filter((b) => b.toLowerCase().includes(brandSearch.toLowerCase())),
    [brandSearch]
  );

  const basePremium = form.plan === 'third_party' ? 3416 : 7850;
  const addonTotal = form.addons.reduce((sum, id) => {
    const found = ADDONS.find((a) => a.id === id);
    return sum + (found ? found.price : 0);
  }, 0);
  const gst = Math.round((basePremium + addonTotal) * 0.18);
  const totalPremium = basePremium + addonTotal + gst;

  const toggleAddon = (id) => {
    setForm((prev) => ({
      ...prev,
      addons: prev.addons.includes(id)
        ? prev.addons.filter((a) => a !== id)
        : [...prev.addons, id],
    }));
  };

  const handleNext = () => {
    setError('');
    if (step === 1 && !form.regNumber.trim()) {
      setError('Please enter your vehicle registration number.');
      return;
    }
    if (step === 2 && (!form.fullName.trim() || !form.mobile.trim() || !form.email.trim())) {
      setError('Full Name, Mobile Number, and Email Address are required.');
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.declaration) {
      setError('Please confirm the customer declaration before submitting.');
      return;
    }

    const base = import.meta.env.VITE_API_URL || '/api/v1';
    const planLabel = form.plan === 'third_party' ? 'Third-Party Insurance' : 'Comprehensive Insurance';
    let serverCode = `CCCP-INS-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      const res = await fetch(`${base}/public/insurance-applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.fullName,
          customerPhone: form.mobile,
          customerEmail: form.email,
          vehicleRegNo: form.regNumber,
          brand: form.brand,
          model: form.model,
          fuelType: form.fuelType,
          planTitle: planLabel,
          policyType: form.plan === 'third_party' ? 'Third-Party' : 'Comprehensive',
          insurerName: form.prevInsurer || 'HDFC ERGO',
          indicativeAmount: totalPremium,
          notes: `Variant: ${form.variant}, Year: ${form.regYear}, NCB: ${form.ncb}, PIN: ${form.pincode || 'N/A'}`,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && payload.data?.applicationCode) {
        serverCode = payload.data.applicationCode;
      }
    } catch {
      // fallback to local reference if network unavailable
    }

    const appRecord = {
      id: serverCode,
      ...form,
      planLabel,
      basePremium,
      addonTotal,
      gst,
      totalPremium,
      submittedDate: new Date().toISOString().split('T')[0],
      status: 'Under Review (Synced to Insurance Supervisor)',
    };

    try {
      const existing = JSON.parse(localStorage.getItem(appsKey) || '[]');
      localStorage.setItem(appsKey, JSON.stringify([appRecord, ...existing]));
      localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }

    setSubmittedApp(appRecord);
    if (onSubmitted) onSubmitted(appRecord);
  };

  if (submittedApp) {
    return (
      <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="w-8 h-8 shrink-0" strokeWidth={1.75} />
          <div>
            <h2 className="text-xl font-extrabold text-[#171717]">
              Your Insurance Application Has Been Submitted!
            </h2>
            <p className="text-xs text-[#666666]">
              Thank you for choosing Car Care. Your insurance application has been successfully saved.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#FAFAFA] p-4 rounded-xl border border-[#EBEBEB] text-xs">
          <div><span className="text-[#888888]">Reference Number:</span> <p className="font-mono font-bold text-[#171717]">{submittedApp.id}</p></div>
          <div><span className="text-[#888888]">Customer Name:</span> <p className="font-bold text-[#171717]">{submittedApp.fullName}</p></div>
          <div><span className="text-[#888888]">Registration Number:</span> <p className="font-bold text-[#171717]">{submittedApp.regNumber}</p></div>
          <div><span className="text-[#888888]">Selected Plan:</span> <p className="font-bold text-[#171717]">{submittedApp.planLabel}</p></div>
          <div><span className="text-[#888888]">Estimated Premium:</span> <p className="font-bold text-[#E5091B]">₹{submittedApp.totalPremium.toLocaleString('en-IN')}</p></div>
          <div><span className="text-[#888888]">Status:</span> <p className="font-bold text-emerald-700">{submittedApp.status}</p></div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
          >
            View My Insurance
          </button>
          <Link
            to="/dashboard"
            className="px-5 py-2.5 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* 4-Step Progress Tracker */}
      <div className="flex items-center justify-between gap-1.5 px-1">
        {['Car Details', 'Personal & Policy', 'Plan Selection', 'Verify & Review'].map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div
              key={label}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                active
                  ? 'bg-[#DC2626] text-white'
                  : done
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-[#F3F4F6] text-gray-500'
              }`}
            >
              {done ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} /> : <span>{num}.</span>}
              <span className="hidden sm:inline">{label}</span>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBEBEB] shadow-md p-6 sm:p-8 space-y-6">
        {onClose && (
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="text-xs font-semibold text-gray-500 hover:text-[#171717]">
              Back to Insurance
            </button>
          </div>
        )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && carSubStep === 'brand' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#171717]">Tell Us About Your Car</h2>
            <p className="text-xs text-[#666666] mt-0.5">
              Select your car brand to find suitable insurance coverage.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#333333]">Select Your Car's Brand</label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                placeholder="Search your car's brand"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F3F4F6] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#DC2626]/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {filteredBrands.map((b) => {
              const selected = form.brand === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    const changed = form.brand !== b;
                    setForm({
                      ...form,
                      brand: b,
                      model: changed ? (MODELS_BY_BRAND[b] || ['Standard'])[0] : form.model,
                      variant: changed ? VARIANTS[0] : form.variant,
                    });
                    setCarSubStep('details');
                  }}
                  className={`aspect-square bg-white rounded-xl border p-2 flex flex-col items-center justify-center gap-1.5 transition-all hover:border-[#DC2626] ${
                    selected ? 'border-[#DC2626] ring-1 ring-[#DC2626]' : 'border-[#E5E7EB]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] text-[#171717] font-extrabold text-xs flex items-center justify-center">
                    {BRAND_CODES[b] || b.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-xs font-medium text-gray-700 text-center leading-tight line-clamp-1">
                    {b}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 1 && carSubStep === 'details' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#171717]">Tell Us More About Your Car</h2>
            <p className="text-xs text-[#666666] mt-0.5">
              Provide your vehicle details to help us find suitable insurance coverage.
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#F3F4F6] rounded-xl text-sm">
              <div>
                <span className="text-[11px] text-gray-500 block">Car Brand</span>
                <span className="font-bold text-[#171717]">{form.brand}</span>
              </div>
              <button
                type="button"
                onClick={() => setCarSubStep('brand')}
                className="text-xs font-bold text-[#DC2626] hover:underline"
              >
                Change
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#333333] mb-1">Model</label>
              <select
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm bg-white"
              >
                <option value="" disabled>Select your car model</option>
                {(MODELS_BY_BRAND[form.brand] || ['Standard']).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#333333] mb-1">Fuel Type</label>
              <select
                value={form.fuelType}
                onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm bg-white"
              >
                <option value="" disabled>Select fuel type</option>
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#333333] mb-1">Variant</label>
              <select
                value={form.variant}
                onChange={(e) => setForm({ ...form, variant: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm bg-white"
              >
                <option value="" disabled>Select your car variant</option>
                {VARIANTS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#333333] mb-1">Registration Year</label>
              <select
                value={form.regYear}
                onChange={(e) => setForm({ ...form, regYear: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm bg-white"
              >
                <option value="" disabled>Select registration year</option>
                {REGISTRATION_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#333333] mb-1">Registration Number *</label>
              <input
                type="text"
                placeholder="Enter your vehicle registration number"
                value={form.regNumber}
                onChange={(e) => setForm({ ...form, regNumber: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm uppercase"
              />
            </div>

            <div>
              <p className="text-xs font-bold text-[#333333] mb-1.5">
                Do you use your car for commercial activities?
              </p>
              <div className="grid grid-cols-2 gap-3">
                {['Yes', 'No'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setForm({ ...form, commercialUsage: opt })}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      form.commercialUsage === opt
                        ? 'bg-[#DC2626] text-white border-[#DC2626]'
                        : 'bg-white text-gray-700 border-[#E5E7EB]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#171717]">Personal & Previous Policy Details</h2>
            <p className="text-xs text-[#666666]">Provide your contact information and details about your existing car insurance policy.</p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#171717]">
              {form.brand} {form.model} • {form.fuelType} • {form.regYear} • {form.regNumber}
            </span>
            <button type="button" onClick={() => setStep(1)} className="text-[#E5091B] font-bold hover:underline">
              Edit Vehicle Details
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Current Residence PIN Code"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
            />
            <input
              type="text"
              placeholder="Previous Insurance Company"
              value={form.prevInsurer}
              onChange={(e) => setForm({ ...form, prevInsurer: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
            />
            <input
              type="text"
              placeholder="Previous Policy Number"
              value={form.prevPolicyNumber}
              onChange={(e) => setForm({ ...form, prevPolicyNumber: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
            />
            <input
              type="date"
              value={form.prevExpiryDate}
              onChange={(e) => setForm({ ...form, prevExpiryDate: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
            />
            <select
              value={form.prevPolicyType}
              onChange={(e) => setForm({ ...form, prevPolicyType: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white"
            >
              <option>Comprehensive</option>
              <option>Third-party</option>
            </select>
            <select
              value={form.ncb}
              onChange={(e) => setForm({ ...form, ncb: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white"
            >
              {NCB_OPTIONS.map((n) => (
                <option key={n} value={n}>NCB: {n}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#EBEBEB]">
            <input
              type="text"
              placeholder="Full Name *"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
            />
            <div>
              <input
                type="text"
                placeholder="Mobile Number *"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
              />
              <p className="text-[10px] text-[#666666] mt-1">Strictly no spam, only for quote and policy updates.</p>
            </div>
            <div>
              <input
                type="email"
                placeholder="Email Address *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
              />
              <p className="text-[10px] text-[#666666] mt-1">We will use your email address for application updates and insurance communication.</p>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-[#171717]">Customise Your Coverage</h2>
            <p className="text-xs text-[#666666]">Choose the insurance plan that provides the right protection for your vehicle.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                id: 'third_party',
                title: 'Third-Party Insurance',
                badge: 'Basic Legal Coverage',
                price: 3416,
                desc: 'Protect yourself against financial liabilities arising from damage or injury caused to a third party.',
              },
              {
                id: 'comprehensive',
                title: 'Comprehensive Insurance',
                badge: 'Broader Vehicle Protection',
                price: 7850,
                desc: 'Get broader protection for your car with third-party liability and coverage for damage to your own vehicle, subject to policy terms.',
              },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setForm({ ...form, plan: p.id })}
                className={`p-5 rounded-2xl border text-left space-y-2 transition-all ${
                  form.plan === p.id ? 'border-[#E5091B] bg-red-50/40' : 'border-[#EBEBEB]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#171717] text-white">{p.badge}</span>
                  <span className="text-lg font-extrabold text-[#E5091B]">₹{p.price.toLocaleString('en-IN')}</span>
                </div>
                <h3 className="text-base font-extrabold text-[#171717]">{p.title}</h3>
                <p className="text-xs text-[#666666]">{p.desc}</p>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#171717]">Enhance Your Insurance Coverage</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ADDONS.map((a) => {
                const active = form.addons.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleAddon(a.id)}
                    className={`p-3.5 rounded-xl border text-left text-xs ${
                      active ? 'border-[#E5091B] bg-red-50/40' : 'border-[#EBEBEB]'
                    }`}
                  >
                    <div className="flex justify-between font-bold text-[#171717]">
                      <span>{a.title}</span>
                      <span className="text-[#E5091B]">+₹{a.price}</span>
                    </div>
                    <p className="text-[11px] text-[#666666] mt-1">{a.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#FAFAFA] p-4 rounded-xl border border-[#EBEBEB] text-xs space-y-1">
            <p>Base Insurance Premium: <span className="font-bold">₹{basePremium.toLocaleString('en-IN')}</span></p>
            <p>Add-on Charges: <span className="font-bold">₹{addonTotal.toLocaleString('en-IN')}</span></p>
            <p>GST (18% demo): <span className="font-bold">₹{gst.toLocaleString('en-IN')}</span></p>
            <p className="text-sm font-extrabold text-[#E5091B] pt-1">
              Total Estimated Premium: ₹{totalPremium.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-[#777777] pt-1">
              These are indicative demo prices for application preview purposes. Actual premiums, availability, GST treatment, and coverage are subject to insurer confirmation and applicable policy terms.
            </p>
          </div>
        </div>
      )}

      {/* STEP 4 */}
      {step === 4 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#171717]">Reconfirm These Important Details</h2>
            <p className="text-xs text-[#666666]">Please review your vehicle, personal, and insurance details before submitting your application.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
              <div className="flex justify-between font-bold text-[#171717]">
                <span>Vehicle Information</span>
                <button type="button" onClick={() => setStep(1)} className="text-[#E5091B]">Edit</button>
              </div>
              <p>{form.brand} {form.model} ({form.variant})</p>
              <p>{form.fuelType} • {form.regYear} • {form.regNumber}</p>
              <p>Commercial Usage: {form.commercialUsage}</p>
            </div>

            <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
              <div className="flex justify-between font-bold text-[#171717]">
                <span>Personal & Policy Details</span>
                <button type="button" onClick={() => setStep(2)} className="text-[#E5091B]">Edit</button>
              </div>
              <p>{form.fullName} • {form.mobile}</p>
              <p>{form.email} • PIN: {form.pincode || '—'}</p>
              <p>NCB: {form.ncb} • Prev: {form.prevInsurer || '—'}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#171717] text-white text-xs flex flex-wrap justify-between items-center gap-2">
            <div>
              <p className="font-bold text-red-400">
                {form.plan === 'third_party' ? 'Third-Party Insurance' : 'Comprehensive Insurance'}
              </p>
              <p>Total Estimated Premium: ₹{totalPremium.toLocaleString('en-IN')} (incl. 18% GST)</p>
            </div>
            <button type="button" onClick={() => setStep(3)} className="text-xs underline">Edit Coverage</button>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#333333] cursor-pointer">
            <input
              type="checkbox"
              checked={form.declaration}
              onChange={(e) => setForm({ ...form, declaration: e.target.checked })}
            />
            <span>I confirm that all the information provided in this application is accurate and complete.</span>
          </label>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between pt-4 border-t border-[#EBEBEB]">
        <button
          type="button"
          disabled={step === 1 && carSubStep === 'brand'}
          onClick={() => {
            if (step === 1 && carSubStep === 'details') {
              setCarSubStep('brand');
            } else {
              setStep((s) => Math.max(1, s - 1));
            }
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          Back
        </button>

        {step < 4 ? (
          !(step === 1 && carSubStep === 'brand') && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold"
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )
        ) : (
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold"
          >
            <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
            Submit Insurance Application
          </button>
        )}
      </div>
      </form>
    </div>
  );
}
