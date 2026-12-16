import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle } from 'lucide-react';
import {
  getTodayISO,
  PARTNER_APPS,
  type ClaimType,
  type IssuedPolicy,
} from '../../types/insurance';
import type { NewClaimInput } from '../../services/insuranceStore';

interface NewClaimModalProps {
  open: boolean;
  policies: IssuedPolicy[];
  onClose: () => void;
  onSubmit: (input: NewClaimInput) => Promise<void>;
}

const FIC_PARTNER_GARAGES = [
  'AutoCare Hub, Indiranagar',
  'Apex Auto Service, Koramangala',
  'Metro Car Works, Whitefield',
  'Precision Motors FIC Bay, HSR Layout',
];

export const NewClaimModal: React.FC<NewClaimModalProps> = ({
  open,
  policies,
  onClose,
  onSubmit,
}) => {
  const [policyNumber, setPolicyNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [vehicleSummary, setVehicleSummary] = useState('');
  const [insurerName, setInsurerName] = useState<string>('ACKO');
  const [incidentDate, setIncidentDate] = useState(getTodayISO());
  const [incidentSummary, setIncidentSummary] = useState('');
  const [claimType, setClaimType] = useState<ClaimType>('Cashless');
  const [partnerGarage, setPartnerGarage] = useState(FIC_PARTNER_GARAGES[0]);
  const [estimatedAmount, setEstimatedAmount] = useState<number>(18000);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handlePrefillFromPolicy = (polId: string) => {
    const found = policies.find((p) => p.id === polId);
    if (!found) return;
    setPolicyNumber(found.policyNumber);
    setCustomerName(found.customerName);
    setCustomerPhone(found.customerPhone);
    setRegNumber(found.regNumber);
    setVehicleSummary(found.vehicleSummary);
    setInsurerName(found.insurerName);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (policyNumber.trim().length < 3 || customerName.trim().length < 2) {
      setError('Policy number and customer name are required.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit customer mobile number.');
      return;
    }
    if (!incidentSummary.trim()) {
      setError('Describe the accident or damage incident.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        policyNumber,
        customerName,
        customerPhone,
        regNumber,
        vehicleSummary,
        insurerName,
        incidentDate,
        incidentSummary,
        claimType,
        partnerGarage,
        estimatedAmount,
      });
      setPolicyNumber('');
      setCustomerName('');
      setCustomerPhone('');
      setRegNumber('');
      setVehicleSummary('');
      setIncidentSummary('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log claim.');
    } finally {
      setSaving(false);
    }
  };

  const modal = (
    <div className="fixed inset-0 z-[100] !mt-0 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-claim-title"
        className="w-full max-w-xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3 bg-gradient-to-r from-[#0b2545] to-[#163a6b] text-white flex items-center justify-between">
          <div>
            <h2
              id="new-claim-title"
              className="font-display text-base font-bold text-white"
            >
              Log Accident / Repair Claim
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Start cashless FIC garage coordination or reimbursement document tracking
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {policies.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Quick Prefill from Issued Policy Vault (Optional)
              </label>
              <select
                defaultValue=""
                onChange={(e) => handlePrefillFromPolicy(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="">Choose an existing vault policy...</option>
                {policies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.regNumber} — {p.customerName} ({p.policyNumber})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Policy Number *
              </label>
              <input
                type="text"
                required
                maxLength={64}
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value.toUpperCase())}
                placeholder="ICICI-3001-2026-441908"
                className="w-full px-3 py-2 rounded-lg text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Insurer *
              </label>
              <select
                value={insurerName}
                onChange={(e) => setInsurerName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {PARTNER_APPS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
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
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Customer Mobile *
              </label>
              <input
                type="tel"
                required
                maxLength={15}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Registration Number *
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Vehicle Model *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={vehicleSummary}
                onChange={(e) => setVehicleSummary(e.target.value)}
                placeholder="Hyundai Creta SX (Petrol, 2023)"
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Claim Type
              </label>
              <select
                value={claimType}
                onChange={(e) => setClaimType(e.target.value as ClaimType)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="Cashless">Cashless (FIC Partner Garage)</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Incident Date
              </label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                FIC Partner Garage
              </label>
              <input
                type="text"
                list="fic-garages-list"
                maxLength={120}
                value={partnerGarage}
                onChange={(e) => setPartnerGarage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <datalist id="fic-garages-list">
                {FIC_PARTNER_GARAGES.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Estimated Repair Cost (₹)
              </label>
              <input
                type="number"
                min={0}
                max={5000000}
                value={estimatedAmount}
                onChange={(e) => setEstimatedAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Incident & Damage Description *
            </label>
            <textarea
              rows={2}
              required
              maxLength={400}
              value={incidentSummary}
              onChange={(e) => setIncidentSummary(e.target.value)}
              placeholder="e.g. Front bumper and right fender damage in low-speed traffic collision."
              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {saving ? 'Logging Claim...' : 'Log Claim Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
