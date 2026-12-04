import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Car,
  Wrench,
  BadgeCheck,
  Camera,
  ShieldCheck,
  IndianRupee,
  Droplets,
  Shield,
  Gauge,
  ArrowRight,
  Share2,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';

export function LandingPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [pincode, setPincode] = useState('560001');
  const [franchises, setFranchises] = useState([]);
  const [searched, setSearched] = useState(false);

  const [quoteReg, setQuoteReg] = useState('');
  const [quotePhone, setQuotePhone] = useState('');
  const [quoteMsg, setQuoteMsg] = useState('');

  useEffect(() => {
    api.get('/public/catalog').then((res) => setServices(res.data || [])).catch(() => {});
  }, []);

  const handleFindFranchises = async (e) => {
    e.preventDefault();
    try {
      const res = await api.get(`/public/franchises-by-pincode?pincode=${pincode}`);
      setFranchises(res.data || []);
      setSearched(true);
    } catch {
      setFranchises([]);
      setSearched(true);
    }
  };

  const handleQuickQuote = async (e) => {
    e.preventDefault();
    try {
      await api.post('/public/insurance-quote', {
        vehicleRegNo: quoteReg,
        customerPhone: quotePhone,
        inquiryType: 'Renewal',
      });
      setQuoteMsg('Quote request received. Our Insurance Supervisor will call you shortly.');
      setQuoteReg('');
      setQuotePhone('');
    } catch (err) {
      setQuoteMsg(err.message);
    }
  };

  const pkgIcons = [Droplets, Wrench, Shield, Gauge];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0F294A] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/fic-logo.jpg"
              alt="FIC Complete Car Care"
              className="h-11 w-11 rounded-full object-cover bg-white p-0.5 border-2 border-amber-400"
            />
            <div>
              <div className="font-bold text-base tracking-wide">FIC CCCP</div>
              <div className="text-[11px] text-amber-400">Complete Care. Always.</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
            <a href="#packages" className="hover:text-amber-400 transition">Services</a>
            <a href="#insurance" className="hover:text-amber-400 transition">Car Insurance</a>
            <a href="#franchise" className="hover:text-amber-400 transition">Partner With Us</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white hover:bg-white/10 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#D97706] hover:bg-amber-600 text-white transition"
            >
              Book Car Care
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#0F294A] via-[#13335C] to-[#091A30] text-white py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-amber-300">
              <BadgeCheck size={14} strokeWidth={1.75} />
              <span>Forge India Connect Pvt. Ltd. — Verified Automotive Network</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
              Complete Car Care & Insurance — Photo-Verified at Trusted Local Garages or Your Doorstep.
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-2xl">
              Choose your preferred verified garage by 6-digit pincode. Track live Before & After photo proof, approve estimates transparently, and manage motor insurance in one place.
            </p>

            {/* Pincode Finder Bar */}
            <form
              onSubmit={handleFindFranchises}
              className="bg-white rounded-xl p-2 shadow-xl flex flex-col sm:flex-row gap-2 text-slate-900"
            >
              <div className="flex items-center gap-2 px-3 py-2 flex-1 border-b sm:border-b-0 sm:border-r border-slate-200">
                <MapPin size={18} strokeWidth={1.75} className="text-[#D97706]" />
                <input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="6-Digit Pincode (e.g. 560001)"
                  maxLength={6}
                  className="w-full text-sm font-medium outline-none"
                />
              </div>
              <div className="flex items-center gap-2 px-3 py-2 flex-1">
                <Car size={18} strokeWidth={1.75} className="text-[#0F294A]" />
                <span className="text-sm text-slate-600">Shop Visit & Doorstep</span>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <span>Find Garages</span>
                <ArrowRight size={16} strokeWidth={1.75} />
              </button>
            </form>

            {searched && (
              <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {franchises.length} Verified Garage(s) in Pincode {pincode}
                </div>
                {franchises.length === 0 ? (
                  <p className="text-sm text-slate-300">No active garages mapped to {pincode} yet. Try 560001 or 560002.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {franchises.map((f) => (
                      <div key={f._id} className="bg-white text-slate-900 rounded-lg p-3 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-sm">{f.garageName}</div>
                          <div className="text-xs text-slate-500">{f.city} • Rating {f.rating}</div>
                        </div>
                        <button
                          onClick={() => navigate('/login')}
                          className="text-xs font-semibold px-3 py-1.5 rounded bg-[#0F294A] text-white"
                        >
                          Select
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-5 pt-2 text-xs sm:text-sm text-slate-200">
              <span className="flex items-center gap-1.5"><BadgeCheck size={16} strokeWidth={1.75} className="text-amber-400" /> Verified Garages</span>
              <span className="flex items-center gap-1.5"><Camera size={16} strokeWidth={1.75} className="text-amber-400" /> Before/After Proof</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={16} strokeWidth={1.75} className="text-amber-400" /> Insurer Quotes</span>
              <span className="flex items-center gap-1.5"><IndianRupee size={16} strokeWidth={1.75} className="text-amber-400" /> Transparent Pricing</span>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-6 text-center max-w-sm w-full">
              <img
                src="/fic-logo.jpg"
                alt="FIC Complete Car Care Emblem"
                className="w-56 h-56 mx-auto rounded-full object-cover shadow-2xl border-4 border-amber-400 bg-white"
              />
              <div className="mt-5 font-bold text-lg text-white">FIC Complete Car Care</div>
              <p className="text-xs text-slate-300 mt-1">
                6-Role Unified Automotive & Partner-Mediated Insurance Ecosystem
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Packages */}
      <section id="packages" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Popular Car Care Packages</h2>
            <p className="text-sm text-slate-600 mt-1">Database-driven packages available for Shop Visit & Doorstep</p>
          </div>
          <Link to="/register" className="text-sm font-semibold text-[#0F294A] hover:text-[#D97706] flex items-center gap-1">
            <span>View All</span>
            <ArrowRight size={15} strokeWidth={1.75} />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((svc, idx) => {
            const Icon = pkgIcons[idx % pkgIcons.length];
            return (
              <div key={svc._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-lg bg-[#0F294A]/10 text-[#0F294A] flex items-center justify-center mb-4">
                    <Icon size={22} strokeWidth={1.75} />
                  </div>
                  <div className="text-xs font-semibold text-[#D97706] uppercase tracking-wider">{svc.categoryName}</div>
                  <h3 className="font-bold text-base text-slate-900 mt-1">{svc.serviceName}</h3>
                  <div className="mt-3 text-xl font-extrabold text-[#0F294A]">Starts at ₹{svc.basePrice}</div>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {(svc.highlights || []).slice(0, 3).map((h) => (
                      <li key={h} className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} strokeWidth={1.75} className="text-emerald-600 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/login"
                  className="mt-5 w-full py-2.5 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <span>Book Package</span>
                  <ArrowRight size={14} strokeWidth={1.75} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Insurance & Referral */}
      <section id="insurance" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-700">
              <ShieldCheck size={22} strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Renew or Buy Car Insurance</h3>
              <p className="text-xs text-slate-500">Partner-mediated quotes from authorized insurers</p>
            </div>
          </div>
          <form onSubmit={handleQuickQuote} className="space-y-3 mt-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={quoteReg}
                onChange={(e) => setQuoteReg(e.target.value)}
                placeholder="Car Reg No. (e.g. KA-01-MJ-4321)"
                required
                className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#0F294A]"
              />
              <input
                value={quotePhone}
                onChange={(e) => setQuotePhone(e.target.value)}
                placeholder="10-Digit Mobile Number"
                required
                className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#0F294A]"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-sm font-semibold inline-flex items-center gap-2 transition"
            >
              <span>Get Insurance Quotes</span>
              <ArrowRight size={15} strokeWidth={1.75} />
            </button>
            {quoteMsg && <p className="text-xs font-medium text-emerald-700">{quoteMsg}</p>}
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-lg bg-amber-50 text-[#D97706]">
                <Share2 size={22} strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="font-bold text-lg">Refer a Friend & Track Rewards</h3>
                <p className="text-xs text-slate-500">Know someone whose car insurance is due?</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mt-2">
              Share their vehicle details through your FIC CCCP account and track policy issuance live. Technicians earn Admin-configured referral incentives on every issued policy.
            </p>
          </div>
          <Link
            to="/login"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#0F294A] hover:text-[#D97706]"
          >
            <span>Open Referral Hub</span>
            <ArrowRight size={15} strokeWidth={1.75} />
          </Link>
        </div>
      </section>

      {/* Franchise Banner */}
      <section id="franchise" className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-[#0F294A] text-white rounded-2xl p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
              <Building2 size={18} strokeWidth={1.75} />
              <span>FRANCHISE PARTNER NETWORK</span>
            </div>
            <h2 className="text-2xl font-bold">Own a Car Garage or Detailing Studio? Join FIC CCCP with ₹0 Upfront Fee.</h2>
            <p className="text-sm text-slate-300">
              Pincode-wise customer bookings • Wholesale tool procurement • Digital bay & technician software
            </p>
          </div>
          <Link
            to="/franchise/register"
            className="px-6 py-3 rounded-xl bg-[#D97706] hover:bg-amber-600 text-white font-semibold text-sm whitespace-nowrap flex items-center gap-2 transition"
          >
            <span>Register Your Garage</span>
            <ArrowRight size={16} strokeWidth={1.75} />
          </Link>
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Forge India Connect Pvt. Ltd. • FIC Complete Car Care Project (FIC CCCP) • Partner-Mediated Insurance Assistance
      </footer>
    </div>
  );
}
