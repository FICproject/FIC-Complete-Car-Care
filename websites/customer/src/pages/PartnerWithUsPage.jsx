import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Handshake,
  Users,
  CalendarCheck,
  Settings,
  TrendingUp,
  CheckCircle2,
  Building2,
  Wrench,
  FileText,
  Upload,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const STORAGE_KEY = 'cccp_partner_applications';

const BENEFITS = [
  { title: 'Reach More Customers', desc: 'Connect with car owners actively searching for trusted service hubs.', icon: Users },
  { title: 'Receive Digital Service Bookings', desc: 'Get scheduled appointments and emergency requests directly.', icon: CalendarCheck },
  { title: 'Manage Business Services Easily', desc: 'Track jobs, estimates, and customer updates in one place.', icon: Settings },
  { title: 'Grow Your Automotive Business', desc: 'Increase workshop utilization and repeat customer retention.', icon: TrendingUp },
];

const CATEGORIES = [
  'Multi-Brand Service Centers',
  'Authorized Service Centers',
  'Independent Garages',
  'Car Wash and Detailing Centers',
  'Towing Service Providers',
  'Roadside Assistance Providers',
  'Spare Parts Dealers',
];

const OFFERABLE_SERVICES = [
  'General Car Service',
  'Engine Repair',
  'AC Service',
  'Brake Repair',
  'Battery Replacement',
  'Wheel Alignment',
  'Tyre Replacement',
  'Car Washing',
  'Towing Service',
  'Fuel Delivery',
  'Puncture Assistance',
  'Breakdown Assistance',
];

const WORKFLOW_STEPS = [
  'Register Your Business.',
  'Submit Required Documents.',
  'Admin Reviews Your Application.',
  'Get Partner Approval.',
  'Access Your Partner Dashboard.',
  'Receive and Manage Customer Bookings.',
];

const REQUIREMENTS = [
  'Valid business information.',
  'Business contact details.',
  'Physical business address or operating location.',
  'Applicable business registration documents.',
  'Available automotive services.',
  'Agreement to platform terms and service quality requirements.',
];

const FORM_SERVICES = [
  'General Service',
  'Mechanical Repair',
  'Electrical Service',
  'AC Service',
  'Tyre Service',
  'Car Wash',
  'Towing',
  'Fuel Delivery',
  'Roadside Assistance',
];

function loadApplications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function PartnerWithUsPage() {
  const { customer } = useCustomer();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState(loadApplications);
  const existingApp = applications.find((a) => a.customerEmail === customer?.email);

  const [showForm, setShowForm] = useState(searchParams.get('apply') === 'true');
  const [step, setStep] = useState(1);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    businessName: '',
    ownerName: customer?.name || '',
    businessType: 'Multi-Brand Service Center',
    experienceYears: '',
    description: '',
    gstNumber: '',
    mobile: customer?.mobile || '',
    businessEmail: customer?.email || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    mapsLocation: '',
    coverageRadius: '15 KM',
    services: ['General Service'],
    regCert: '',
    gstCert: '',
    idProof: '',
    addressProof: '',
    workshopPhotos: '',
    termsAccepted: false,
  });

  const toggleService = (svc) => {
    setForm((prev) => ({
      ...prev,
      services: prev.services.includes(svc)
        ? prev.services.filter((s) => s !== svc)
        : [...prev.services, svc],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.businessName.trim() || !form.ownerName.trim()) {
      setFormError('Business Name and Owner Name are required.');
      return;
    }
    if (!form.mobile.trim() || !form.address.trim() || !form.city.trim()) {
      setFormError('Contact mobile, address, and city are required.');
      return;
    }
    if (form.services.length === 0) {
      setFormError('Please select at least one service.');
      return;
    }
    if (!form.termsAccepted) {
      setFormError('Please accept the Terms and Conditions to submit.');
      return;
    }

    const newApp = {
      id: `CCCP-PARTNER-${Math.floor(100000 + Math.random() * 900000)}`,
      customerEmail: customer?.email || 'guest',
      ...form,
      status: 'Submitted',
      submittedAt: new Date().toISOString().split('T')[0],
    };

    const next = [newApp, ...applications];
    setApplications(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setShowForm(false);
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-8">
        {/* A. Page Header */}
        <div className="bg-[#171717] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-400">
              <Handshake className="w-4 h-4" strokeWidth={1.75} />
              CCCP Partner Network
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Partner With Us</h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Join our Car Care network and grow your automotive business by connecting with customers looking for trusted vehicle services.
            </p>
          </div>
          {!existingApp && !showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-3 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-sm font-bold shrink-0 shadow-md"
            >
              Register Your Business
            </button>
          )}
        </div>

        {/* Existing Application Status */}
        {existingApp && (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EBEBEB] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#888888]">
                  Partner Application Status
                </p>
                <h2 className="text-xl font-extrabold text-[#171717] mt-0.5">
                  {existingApp.businessName} ({existingApp.id})
                </h2>
              </div>
              <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 self-start">
                Status: {existingApp.status}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[#888888]">Owner</p>
                <p className="font-bold text-[#171717]">{existingApp.ownerName}</p>
              </div>
              <div>
                <p className="text-[#888888]">Location</p>
                <p className="font-bold text-[#171717]">
                  {existingApp.city}, {existingApp.state} {existingApp.pincode}
                </p>
              </div>
              <div>
                <p className="text-[#888888]">Submitted On</p>
                <p className="font-bold text-[#171717]">{existingApp.submittedAt}</p>
              </div>
            </div>
            <div className="text-xs">
              <p className="text-[#888888] mb-1">Services Offered</p>
              <div className="flex flex-wrap gap-1.5">
                {existingApp.services.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg bg-[#F5F5F5] font-semibold text-[#171717]">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Multi-Step Registration Form */}
        {showForm && !existingApp && (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBEBEB] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#171717]">
                  Partner Registration — Step {step} of 4
                </h2>
                <p className="text-xs text-[#666666]">
                  {step === 1 && 'Business Information'}
                  {step === 2 && 'Contact & Location'}
                  {step === 3 && 'Services Offered'}
                  {step === 4 && 'Documents & Submission'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs font-semibold text-[#666666] hover:text-[#171717]"
              >
                Cancel
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#E5091B]">
                {formError}
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Business Name *"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="Business Owner Name *"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <select
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Years of Experience"
                  value={form.experienceYears}
                  onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="GST Number (if applicable)"
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm uppercase"
                />
                <textarea
                  rows={2}
                  placeholder="Business Description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="sm:col-span-2 px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Mobile Number *"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="email"
                  placeholder="Business Email"
                  value={form.businessEmail}
                  onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="Complete Business Address *"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="sm:col-span-2 px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="City *"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="PIN Code"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="Service Coverage Radius (e.g., 15 KM)"
                  value={form.coverageRadius}
                  onChange={(e) => setForm({ ...form, coverageRadius: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            )}

            {step === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {FORM_SERVICES.map((svc) => {
                  const selected = form.services.includes(svc);
                  return (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => toggleService(svc)}
                      className={`p-3 rounded-xl border text-left text-xs font-bold ${
                        selected
                          ? 'border-[#E5091B] bg-red-50 text-[#E5091B]'
                          : 'border-[#E5E5E5] text-[#171717]'
                      }`}
                    >
                      {svc}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    { key: 'regCert', label: 'Business Registration Certificate' },
                    { key: 'gstCert', label: 'GST Certificate (if applicable)' },
                    { key: 'idProof', label: 'Owner Identity Proof' },
                    { key: 'addressProof', label: 'Business Address Proof' },
                    { key: 'workshopPhotos', label: 'Workshop Photos' },
                  ].map((doc) => (
                    <label
                      key={doc.key}
                      className="flex items-center gap-2 p-3 border border-dashed border-[#CCCCCC] rounded-xl cursor-pointer hover:border-[#E5091B]"
                    >
                      <Upload className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                      <span className="truncate">
                        {form[doc.key] ? `${doc.label}: ${form[doc.key]}` : doc.label}
                      </span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) setForm({ ...form, [doc.key]: f.name });
                        }}
                      />
                    </label>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-[#333333] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.termsAccepted}
                    onChange={(e) => setForm({ ...form, termsAccepted: e.target.checked })}
                  />
                  <span>
                    I agree to the{' '}
                    <Link to="/terms#partners" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#171717] underline hover:text-[#E5091B]">
                      CCCP Partner Terms &amp; Conditions
                    </Link>{' '}
                    and service quality standards.
                  </span>
                </label>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#EBEBEB]">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                Previous
              </button>
              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(4, s + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold"
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-xs font-bold"
                >
                  Submit Application
                </button>
              )}
            </div>
          </form>
        )}

        {/* B. Why Become Our Partner? */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#171717]">Why Become Our Partner?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="bg-white rounded-2xl border border-[#EBEBEB] p-5 space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-sm font-bold text-[#171717]">{b.title}</h3>
                  <p className="text-xs text-[#666666]">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* C. Partnership Categories */}
        <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#171717] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#E5091B]" strokeWidth={1.75} />
            Partnership Categories
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CATEGORIES.map((cat) => (
              <div key={cat} className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] text-xs font-bold text-[#171717]">
                {cat}
              </div>
            ))}
          </div>
        </section>

        {/* D. Services You Can Offer */}
        <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#171717] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#E5091B]" strokeWidth={1.75} />
            Services You Can Offer
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {OFFERABLE_SERVICES.map((svc) => (
              <div key={svc} className="p-3 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] text-xs font-semibold text-[#333333]">
                {svc}
              </div>
            ))}
          </div>
        </section>

        {/* E. How Partnership Works & F. Partner Requirements */}
        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-3">
            <h2 className="text-lg font-extrabold text-[#171717]">How Partnership Works</h2>
            <ol className="space-y-2 text-xs text-[#444444]">
              {WORKFLOW_STEPS.map((st, idx) => (
                <li key={st} className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#E5091B] text-white font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-semibold">{st}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-3">
            <h2 className="text-lg font-extrabold text-[#171717] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#E5091B]" strokeWidth={1.75} />
              Partner Requirements
            </h2>
            <ul className="space-y-2 text-xs text-[#444444]">
              {REQUIREMENTS.map((req) => (
                <li key={req} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
