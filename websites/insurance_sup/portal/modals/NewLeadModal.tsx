import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle } from 'lucide-react';
import {
  FUEL_TYPES,
  LEAD_SOURCES,
  PLAN_TYPES,
  POLICY_TYPES,
  type FuelType,
  type LeadSource,
  type PlanType,
  type PolicyType,
} from '../../types/insurance';
import type { NewLeadInput } from '../../services/insuranceStore';

interface NewLeadModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: NewLeadInput) => Promise<void>;
}

const NCB_SLABS = [0, 20, 25, 35, 45, 50];

export const NewLeadModal: React.FC<NewLeadModalProps> = ({ open, onClose, onSubmit }) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [carMake, setCarMake] = useState('');
  const [carModel, setCarModel] = useState('');
  const [carVariant, setCarVariant] = useState('');
  const [fuelType, setFuelType] = useState<FuelType>('Petrol');
  const [regYear, setRegYear] = useState<number>(2023);
  const [rtoCode, setRtoCode] = useState('KA-03');
  const [policyType, setPolicyType] = useState<PolicyType>('Renewal');
  const [previousExpiryDate, setPreviousExpiryDate] = useState('');
  const [claimMadeLastYear, setClaimMadeLastYear] = useState(false);
  const [ncbPercent, setNcbPercent] = useState<number>(25);
  const [source, setSource] = useState<LeadSource>('Website Quote Form');
  const [referrerName, setReferrerName] = useState('');
  const [referrerGarage, setReferrerGarage] = useState('');
  const [referrerPhone, setReferrerPhone] = useState('');
  const [lockedRewardAmount, setLockedRewardAmount] = useState<number>(500);
  const [planType, setPlanType] = useState<PlanType>('Zero-Dep');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      setError('Enter the customer full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Enter a valid 10-digit customer mobile number.');
      return;
    }
    if (regNumber.trim().length < 3) {
      setError('Enter the car registration number (or "NEW CAR").');
      return;
    }
    if (!carMake.trim() || !carModel.trim()) {
      setError('Enter both car make and model.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        customerName,
        customerPhone,
        regNumber,
        carMake,
        carModel,
        carVariant,
        fuelType,
        regYear,
        rtoCode,
        policyType,
        previousExpiryDate,
        claimMadeLastYear,
        ncbPercent: claimMadeLastYear ? 0 : ncbPercent,
        source,
        referrerName,
        referrerGarage,
        referrerPhone,
        lockedRewardAmount: source === 'Technician Referral' ? lockedRewardAmount : 0,
        planType,
        notes,
      });
      setCustomerName('');
      setCustomerPhone('');
      setRegNumber('');
      setCarMake('');
      setCarModel('');
      setCarVariant('');
      setNotes('');
      setReferrerName('');
      setReferrerGarage('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save lead.');
    } finally {
      setSaving(false);
    }
  };

  const modal = (
    <div className="fixed inset-0 z-[100] !mt-0 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-lead-title"
        className="w-full max-w-2xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3 bg-gradient-to-r from-[#0b2545] to-[#163a6b] text-white flex items-center justify-between">
          <div>
            <h2
              id="new-lead-title"
              className="font-display text-base font-bold text-white"
            >
              Add Incoming Insurance Lead
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Capture the 5 essential SOP inputs to start partner mobile app lookup
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Customer & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Karthik Subramanian"
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                10-Digit Mobile Number *
              </label>
              <input
                type="tel"
                required
                maxLength={15}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. 9845123409"
                className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* 2. Vehicle Details */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Vehicle Identification
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Reg Number / New Car *
                </label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                  placeholder="KA-03-MN-4410"
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Make *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={carMake}
                  onChange={(e) => setCarMake(e.target.value)}
                  placeholder="Hyundai"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Model *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="Creta"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Variant
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={carVariant}
                  onChange={(e) => setCarVariant(e.target.value)}
                  placeholder="SX 1.5 IVT"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Fuel Type
                </label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as FuelType)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                >
                  {FUEL_TYPES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Reg Year
                  </label>
                  <input
                    type="number"
                    min={1995}
                    max={2030}
                    value={regYear}
                    onChange={(e) => setRegYear(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    RTO
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={rtoCode}
                    onChange={(e) => setRtoCode(e.target.value.toUpperCase())}
                    placeholder="KA-03"
                    className="w-full px-2.5 py-2 rounded-lg text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Policy History & NCB */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Policy Status, Claim History & NCB
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Policy Type
                </label>
                <select
                  value={policyType}
                  onChange={(e) => setPolicyType(e.target.value as PolicyType)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                >
                  {POLICY_TYPES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Previous Expiry Date
                </label>
                <input
                  type="date"
                  value={previousExpiryDate}
                  onChange={(e) => setPreviousExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Desired Plan Type
                </label>
                <select
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value as PlanType)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                >
                  {PLAN_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 items-center">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={claimMadeLastYear}
                  onChange={(e) => {
                    setClaimMadeLastYear(e.target.checked);
                    if (e.target.checked) setNcbPercent(0);
                  }}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Claim made in previous policy year (resets NCB to 0%)</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Eligible NCB %
                </label>
                <select
                  disabled={claimMadeLastYear}
                  value={claimMadeLastYear ? 0 : ncbPercent}
                  onChange={(e) => setNcbPercent(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-50"
                >
                  {NCB_SLABS.map((slab) => (
                    <option key={slab} value={slab}>
                      {slab}% NCB
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 4. Intake Source & Referral Stamping */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Lead Source & Referral Attribution
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Intake Channel
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as LeadSource)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {source === 'Technician Referral' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Locked Referral Reward (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={lockedRewardAmount}
                    onChange={(e) => setLockedRewardAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>

            {source !== 'Website Quote Form' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Referrer / Advisor Name
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={referrerName}
                    onChange={(e) => setReferrerName(e.target.value)}
                    placeholder="Rajesh Kumar"
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Workshop / Garage Name
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={referrerGarage}
                    onChange={(e) => setReferrerGarage(e.target.value)}
                    placeholder="AutoCare Hub"
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Technician Mobile
                  </label>
                  <input
                    type="tel"
                    maxLength={15}
                    value={referrerPhone}
                    onChange={(e) => setReferrerPhone(e.target.value)}
                    placeholder="9845601122"
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Supervisor Verification Notes
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Customer coverage preference, dealer quote comparison, or lapsed inspection details..."
              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#0F294A] hover:bg-[#163a6b] disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              {saving ? 'Adding to Queue...' : 'Add Lead to Queue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
