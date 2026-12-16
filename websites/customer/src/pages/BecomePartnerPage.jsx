import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  TrendingUp,
  Users,
  Headphones,
  Megaphone,
  Compass,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  FileCheck,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const PARTNER_FAQS = [
  { q: 'Who can become a CCCP Partner?', a: 'Existing garage owners, car service centre operators, detailing studio owners, and new automotive investors.' },
  { q: 'What is the typical onboarding timeline?', a: 'Once your application and documents are submitted, review and location verification take 7–10 business days.' },
  { q: 'What documents are required?', a: 'Identity Proof, Address Proof, PAN Card, and (if applicable) GST Certificate, Business Registration, and Property Documents.' },
];

export default function BecomePartnerPage() {
  const { isAuthenticated, customer } = useCustomer();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [openFaq, setOpenFaq] = useState(0);
  const [submittedApp, setSubmittedApp] = useState(() => {
    try {
      const saved = sessionStorage.getItem('cccp_partner_submitted');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [form, setForm] = useState(() => {
    try {
      const draft = sessionStorage.getItem('cccp_partner_draft');
      if (draft) return JSON.parse(draft);
    } catch {
      // ignore
    }
    return {
      fullName: customer?.name || '',
      mobile: customer?.mobile || '',
      email: customer?.email || '',
      address: customer?.address || '',
      businessType: 'Existing Garage Owner',
      businessName: '',
      experience: '3+ Years',
      occupation: '',
      regDetails: '',
      gstNumber: '',
      state: 'Karnataka',
      city: 'Bengaluru',
      proposedAddress: '',
      pincode: '',
      propertyStatus: 'Owned',
      workshopSpace: '2000 sq. ft.',
      investmentCapacity: '₹10L - ₹25L',
      initialCapital: '',
      fundingReq: 'Self-Funded',
      startDate: '2027-01-15',
      idProof: 'Aadhaar_Card.pdf',
      addressProof: 'Utility_Bill.pdf',
      panCard: 'PAN_Card.pdf',
    };
  });

  useEffect(() => {
    sessionStorage.setItem('cccp_partner_draft', JSON.stringify(form));
  }, [form]);

  useEffect(() => {
    if (searchParams.get('apply') === 'true' && isAuthenticated) {
      document.getElementById('partner-application')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [searchParams, isAuthenticated]);

  const handleApplyNow = () => {
    navigate('/franchise-register');
  };

  const handleSubmitApplication = () => {
    if (!isAuthenticated) {
      handleApplyNow();
      return;
    }
    const appRecord = {
      id: `PRT-APP-${Math.floor(10000 + Math.random() * 90000)}`,
      businessName: form.businessName || `${form.fullName} Auto Care`,
      city: form.city,
      pincode: form.pincode,
      status: 'Pending',
      submittedDate: new Date().toISOString().split('T')[0],
    };
    setSubmittedApp(appRecord);
    sessionStorage.setItem('cccp_partner_submitted', JSON.stringify(appRecord));
    sessionStorage.removeItem('cccp_partner_draft');
  };

  return (
    <div className="bg-white text-[#171717]">
      {/* Section 1: Hero */}
      <section className="relative bg-[#171717] text-white overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=1600&q=80"
          alt="CCCP Automotive Workshop"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14 py-20 lg:py-24">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#E5091B]/20 border border-[#E5091B]/40 text-red-300 text-xs font-bold uppercase tracking-wider mb-4">
            CCCP Franchise Partnership
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight mb-3">Become a CCCP Partner</h1>
          <p className="text-xl font-semibold text-red-300 mb-4">Build Your Automotive Business with CCCP</p>
          <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mb-8">
            Partner with India's growing digital car care network. Gain access to steady customer bookings, centralized procurement, operational playbooks, and brand trust.
          </p>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleApplyNow} className="px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-sm font-semibold shadow-md">
              Apply Now <ArrowRight className="w-4 h-4 inline ml-1" />
            </button>
            <a href="#benefits" className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/20">
              Explore Benefits
            </a>
          </div>
        </div>
      </section>

      {/* Section 2: Why Become a CCCP Partner */}
      <section id="benefits" className="py-16 bg-[#F5F5F5]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14">
          <h2 className="text-3xl font-bold text-[#171717] mb-8">Why Become a CCCP Partner?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: ShieldCheck, title: 'Trusted CCCP Brand', desc: 'Operate under an established, quality-certified automotive care brand.' },
              { icon: TrendingUp, title: 'Business Growth Opportunities', desc: 'Increase workshop utilization with recurring periodic & repair bookings.' },
              { icon: Users, title: 'Customer Network', desc: 'Tap into CCCP’s digital customer base across web and mobile apps.' },
              { icon: Headphones, title: 'Business Support', desc: 'Dedicated franchise onboarding, billing, and escalation support.' },
              { icon: Megaphone, title: 'Marketing Support', desc: 'National & hyperlocal digital campaigns to drive workshop footfall.' },
              { icon: Compass, title: 'Operational Guidance', desc: 'Standardized SOPs, technician training, and quality checklists.' },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
                  <div className="w-10 h-10 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-lg text-[#171717] mb-1">{b.title}</h3>
                  <p className="text-sm text-neutral-600">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Partnership Opportunities */}
      <section className="py-16 bg-white">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14">
          <h2 className="text-3xl font-bold text-[#171717] mb-8">Partnership Opportunities</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Existing Garage Owners', desc: 'Upgrade your workshop with CCCP tech & steady bookings.', image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80' },
              { title: 'Car Service Centre Owners', desc: 'Scale multi-bay operations with standardized SOPs.', image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80' },
              { title: 'Car Detailing Business Owners', desc: 'Add periodic maintenance & insurance coordination.', image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=600&q=80' },
              { title: 'New Business Investors', desc: 'Launch a turnkey CCCP hub with full setup guidance.', image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80' },
            ].map((opp) => (
              <div key={opp.title} className="rounded-2xl border border-neutral-200 overflow-hidden bg-[#F5F5F5] shadow-sm">
                <img src={opp.image} alt={opp.title} className="h-36 w-full object-cover" />
                <div className="p-5">
                  <h3 className="font-bold text-base text-[#171717]">{opp.title}</h3>
                  <p className="text-xs text-neutral-600 mt-1.5">{opp.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: How It Works */}
      <section className="py-14 bg-[#171717] text-white">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14">
          <h2 className="text-3xl font-bold mb-8 text-center">How Partnership Onboarding Works</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { s: '01', t: 'Submit Your Application', d: 'Complete the 5-step partner application online.' },
              { s: '02', t: 'CCCP Application Review', d: 'Our franchise team evaluates your profile.' },
              { s: '03', t: 'Business & Location Verification', d: 'Site inspection and commercial discussion.' },
              { s: '04', t: 'Approval & Onboarding', d: 'Sign MOU, activate hub, and start receiving bookings.' },
            ].map((item) => (
              <div key={item.s} className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-2xl font-extrabold text-[#E5091B]">{item.s}</span>
                <h3 className="font-bold text-base mt-2 mb-1">{item.t}</h3>
                <p className="text-xs text-neutral-300">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Partner Application Form */}
      <section id="partner-application" className="scroll-mt-20 py-16 bg-[#F5F5F5]">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-10">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#171717]">Partner Application Form</h2>
                <p className="text-xs text-neutral-500">Step {step} of 6 {step === 6 ? '(Review & Submit)' : ''}</p>
              </div>
              <span className="text-xs font-bold text-[#E5091B] bg-red-50 px-3 py-1 rounded-full">
                {Math.round((step / 6) * 100)}%
              </span>
            </div>

            {!isAuthenticated ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-sm text-neutral-600 max-w-md mx-auto">
                  Complete our dedicated 4-step Franchise Owner registration form with your workshop details, KYC, and settlement bank account — no customer login required.
                </p>
                <button
                  type="button"
                  onClick={handleApplyNow}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold shadow-sm transition cursor-pointer"
                >
                  <span>Start Franchise Owner Registration</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            ) : submittedApp ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                <h3 className="text-xl font-bold text-[#171717]">Application Submitted!</h3>
                <p className="text-sm text-neutral-600">
                  Application ID: <strong className="font-mono">{submittedApp.id}</strong> • Status: <strong className="text-[#E5091B]">{submittedApp.status}</strong>
                </p>
              </div>
            ) : (
              <>
                {step === 1 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <input placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Mobile Number" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Residential Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                  </div>
                )}
                {step === 2 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <select value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm">
                      <option>Existing Garage Owner</option><option>Car Service Centre Owner</option><option>Detailing Studio</option><option>New Investor</option>
                    </select>
                    <input placeholder="Existing Business Name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Business Experience" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="GST Number (Optional)" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                  </div>
                )}
                {step === 3 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <input placeholder="Preferred State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Preferred City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Proposed Business Address" value={form.proposedAddress} onChange={(e) => setForm({ ...form, proposedAddress: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                  </div>
                )}
                {step === 4 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <input placeholder="Investment Capacity" value={form.investmentCapacity} onChange={(e) => setForm({ ...form, investmentCapacity: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Available Initial Capital" value={form.initialCapital} onChange={(e) => setForm({ ...form, initialCapital: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input placeholder="Funding Requirements" value={form.fundingReq} onChange={(e) => setForm({ ...form, fundingReq: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                    <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="px-4 py-2.5 rounded-xl border text-sm" />
                  </div>
                )}
                {step === 5 && (
                  <div className="space-y-3 text-sm">
                    <div className="p-3 rounded-xl bg-[#F5F5F5] flex justify-between"><span>Identity Proof</span><span className="font-mono text-xs text-emerald-700">{form.idProof}</span></div>
                    <div className="p-3 rounded-xl bg-[#F5F5F5] flex justify-between"><span>Address Proof</span><span className="font-mono text-xs text-emerald-700">{form.addressProof}</span></div>
                    <div className="p-3 rounded-xl bg-[#F5F5F5] flex justify-between"><span>PAN Card</span><span className="font-mono text-xs text-emerald-700">{form.panCard}</span></div>
                  </div>
                )}
                {step === 6 && (
                  <div className="p-4 rounded-xl bg-[#F5F5F5] space-y-1.5 text-sm">
                    <p><strong>Applicant:</strong> {form.fullName} ({form.mobile})</p>
                    <p><strong>Business:</strong> {form.businessType} — {form.businessName || 'New Hub'}</p>
                    <p><strong>Location:</strong> {form.city}, {form.state} ({form.pincode})</p>
                    <p><strong>Investment:</strong> {form.investmentCapacity}</p>
                  </div>
                )}

                <div className="flex justify-between pt-4 border-t">
                  <button disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded-xl border text-xs font-semibold disabled:opacity-40">
                    <ArrowLeft className="w-3.5 h-3.5 inline mr-1" /> Previous
                  </button>
                  {step < 6 ? (
                    <button onClick={() => setStep((s) => s + 1)} className="px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">
                      Next <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
                    </button>
                  ) : (
                    <button onClick={handleSubmitApplication} className="px-5 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">
                      Submit Application
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Section 6: Track Application */}
      {isAuthenticated && submittedApp && (
        <section className="py-10 bg-white">
          <div className="max-w-3xl mx-auto px-6">
            <div className="p-6 rounded-2xl border border-neutral-200 bg-[#F5F5F5] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileCheck className="w-6 h-6 text-[#E5091B]" />
                <div>
                  <p className="font-bold text-sm text-[#171717]">{submittedApp.id} — {submittedApp.businessName}</p>
                  <p className="text-xs text-neutral-500">Submitted on {submittedApp.submittedDate}</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">{submittedApp.status}</span>
            </div>
          </div>
        </section>
      )}

      {/* Section 7: FAQ */}
      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-[#171717] text-center mb-8">Partnership FAQs</h2>
          <div className="space-y-3">
            {PARTNER_FAQS.map((f, i) => (
              <div key={i} className="border border-neutral-200 rounded-xl overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="w-full flex justify-between items-center px-5 py-4 text-left font-semibold text-sm">
                  <span>{f.q}</span>
                  {openFaq === i ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openFaq === i && <div className="px-5 pb-4 text-sm text-neutral-600 border-t pt-3">{f.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: Contact Support */}
      <section className="py-12 bg-[#F5F5F5]">
        <div className="max-w-3xl mx-auto px-6 text-center space-y-3">
          <h2 className="text-2xl font-bold text-[#171717]">Need Partnership Assistance?</h2>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-neutral-600">
            <span className="inline-flex items-center gap-2"><Phone className="w-4 h-4 text-[#E5091B]" /> 1800-102-2227</span>
            <span className="inline-flex items-center gap-2"><Mail className="w-4 h-4 text-[#E5091B]" /> partners@cccpcarcare.com</span>
          </div>
          <Link to="/contact" className="inline-block mt-2 px-5 py-2.5 rounded-full bg-[#171717] text-white text-xs font-semibold">
            Contact Support Team
          </Link>
        </div>
      </section>
    </div>
  );
}
