import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, AlertTriangle, Building2, FileCheck2 } from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { useAuth } from '@cccp/shared-ui';

export function FranchiseRegister() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '', phone: '', email: '', password: '', panNumber: '', aadhaarNumber: '',
    garageName: '', address: '', state: 'Karnataka', district: 'Bengaluru Urban', city: 'Bengaluru', pincode: '',
    bayCount: 3, premisesType: 'rented', techCount: 2,
    supportedModes: ['shop_visit', 'doorstep'],
    authorizedServices: ['Foam & Interior Detailing', 'Periodic Car Maintenance'],
    gstin: '', tradeLicenseNo: '',
    bankDetails: { accountHolder: '', accountNumber: '', ifsc: '', upiId: '' },
    mouSigned: true,
  });

  const toggleMode = (mode) => {
    setForm((prev) => ({
      ...prev,
      supportedModes: prev.supportedModes.includes(mode)
        ? prev.supportedModes.filter((m) => m !== mode)
        : [...prev.supportedModes, mode],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register/franchise', form);
      saveSession({
        token: res.data.token,
        user: { name: form.name, email: form.email, phone: form.phone, role: 'franchise_owner' },
        kycStatus: 'pending',
        franchise: res.data.franchise,
      });
      navigate('/franchise/kyc-status');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F294A] mb-6">
          <ArrowLeft size={16} strokeWidth={1.75} />
          <span>Back to FIC CCCP Home</span>
        </Link>

        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="bg-[#0F294A] text-white p-6">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
              <Building2 size={16} strokeWidth={1.75} />
              <span>Zero Upfront Fee • Service-Based Royalty Model</span>
            </div>
            <h1 className="text-xl font-bold mt-1">Franchise Partner Onboarding Wizard</h1>
            <div className="grid grid-cols-3 gap-2 mt-4">
              {['1. Owner & Identity', '2. Garage & Modes', '3. KYC, Bank & MOU'].map((label, i) => (
                <div
                  key={label}
                  className={`text-xs font-semibold py-2 px-3 rounded-lg text-center ${
                    step === i + 1 ? 'bg-[#D97706] text-white' : step > i + 1 ? 'bg-emerald-600 text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

            {step === 1 && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Full Name *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">10-Digit Mobile *</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Email *</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Password *</label>
                  <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner PAN Number</label>
                  <input value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Aadhaar Number</label>
                  <input value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Garage / Studio Name *</label>
                    <input value={form.garageName} onChange={(e) => setForm({ ...form, garageName: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Primary 6-Digit Pincode *</label>
                    <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} required maxLength={6} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Service Bays</label>
                    <input type="number" value={form.bayCount} onChange={(e) => setForm({ ...form, bayCount: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Delivery Modes Supported</label>
                  <div className="flex gap-4 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={form.supportedModes.includes('shop_visit')} onChange={() => toggleMode('shop_visit')} />
                      <span>Shop Visit</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={form.supportedModes.includes('doorstep')} onChange={() => toggleMode('doorstep')} />
                      <span>Doorstep Service</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">15-Digit GSTIN</label>
                    <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm uppercase" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Trade License / Shop Act No.</label>
                    <input value={form.tradeLicenseNo} onChange={(e) => setForm({ ...form, tradeLicenseNo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Settlement Bank Account</label>
                    <input value={form.bankDetails.accountNumber} onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, accountNumber: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Settlement UPI ID</label>
                    <input value={form.bankDetails.upiId} onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, upiId: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                  </div>
                </div>
                <label className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                  <input type="checkbox" checked={form.mouSigned} onChange={(e) => setForm({ ...form, mouSigned: e.target.checked })} required />
                  <FileCheck2 size={16} strokeWidth={1.75} className="text-[#0F294A]" />
                  <span>I confirm signing the FIC CCCP Commercial & Royalty MOU Agreement.</span>
                </label>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-slate-200">
              {step > 1 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium">
                  Back
                </button>
              ) : <div />}

              {step < 3 ? (
                <button type="button" onClick={() => setStep(step + 1)} className="px-5 py-2.5 rounded-lg bg-[#0F294A] text-white text-sm font-semibold inline-flex items-center gap-2">
                  <span>Continue</span>
                  <ArrowRight size={15} strokeWidth={1.75} />
                </button>
              ) : (
                <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-lg bg-[#D97706] text-white text-sm font-semibold inline-flex items-center gap-2">
                  <span>{submitting ? 'Submitting...' : 'Submit for Admin Review'}</span>
                  <ArrowRight size={15} strokeWidth={1.75} />
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function FranchiseKycHolding() {
  const { franchise, kycStatus, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl ${kycStatus === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
            <AlertTriangle size={28} strokeWidth={1.75} />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Application Status: {kycStatus === 'rejected' ? 'Rejected' : 'Verification & MOU Under Admin Review'}
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1">{franchise?.garageName || 'Your Garage Application'}</h1>
            <p className="text-sm text-slate-600 mt-1">
              Your garage profile is being verified by FIC Main Admin before pincode & service activation.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 font-semibold text-emerald-800">
            <CheckCircle2 size={16} strokeWidth={1.75} />
            <span>Step 1: Identity Submitted</span>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2 font-semibold text-amber-800">
            <Clock size={16} strokeWidth={1.75} />
            <span>Step 2: Garage & KYC Review</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 font-semibold text-slate-700">
            <Clock size={16} strokeWidth={1.75} />
            <span>Step 3: Pincode & MOU Map</span>
          </div>
        </div>

        {franchise?.rejectionReason && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            <strong>Admin Remark:</strong> {franchise.rejectionReason}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            Sign Out
          </button>
          <Link to="/" className="text-sm font-semibold text-[#0F294A] hover:text-[#D97706]">
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
