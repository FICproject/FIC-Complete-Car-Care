import React, { useState, useEffect } from 'react';
import SlidingHeroPhrase from '../components/SlidingHeroPhrase';
import { createPortal } from 'react-dom';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Clock,
  Wrench,
  Award,
  MapPin,
  Star,
  ChevronDown,
  ChevronUp,
  Tag,
  CheckCircle2,
  Search,
  Phone,
  Mail,
  Copy,
  Check,
  Calendar,
  Send,
  Loader2,
  X,
} from 'lucide-react';
import { SERVICES_CATALOG, SERVICE_CENTERS, OFFERS_DATA, INSURANCE_CATALOG } from '../data/mockData';
import { normalizeReg, isValidIndianReg, lookupVehicleDemo } from '../data/vehicleLookup';
import BecomePartnerPage from './BecomePartnerPage';
import { useCustomer } from '../context/CustomerContext';

const EMERGENCY_SERVICES = {
  Breakdown: {
    title: 'Breakdown',
    desc: 'On-road help when your engine stops or struggles mid-journey.',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-12',
  },
  'Battery Down': {
    title: 'Battery Down',
    desc: 'Quick battery jump-start or on-spot replacement to get you moving again.',
    image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-6',
  },
  'Jump Start': {
    title: 'Jump Start',
    desc: 'Quick battery jump-start or on-spot replacement to get you moving again.',
    image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-6',
  },
  'Flat Tyre': {
    title: 'Flat Tyre',
    desc: "Fast puncture repair or spare wheel replacement wherever you're stranded.",
    image: 'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-7',
  },
  'Accident Support': {
    title: 'Accident Support',
    desc: 'Immediate on-site assistance, documentation help, and safe vehicle recovery.',
    image: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-10',
  },
  'Fuel Delivery': {
    title: 'Fuel Delivery',
    desc: 'Emergency petrol or diesel delivered straight to your location when you run dry.',
    image: 'https://images.unsplash.com/photo-1632823471565-1ecdf5c6da44?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-1',
  },
  Towing: {
    title: 'Towing',
    desc: 'Safe, damage-free flatbed or wheel-lift towing to the nearest authorized service center.',
    image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-1',
  },
  Lockout: {
    title: 'Lockout',
    desc: 'Damage-free car door unlocking when your keys are locked inside or misplaced.',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=700&q=80',
    serviceId: 'srv-1',
  },
};

export function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useCustomer();
  const [openFaq, setOpenFaq] = useState(0);
  const [selectedEmergency, setSelectedEmergency] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedEmergency(null);
    };
    if (selectedEmergency) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKey);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedEmergency]);
  const [regInput, setRegInput] = useState('KA 03 MN 4821');
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [vehicleResult, setVehicleResult] = useState(null);
  const [showVehicleModal, setShowVehicleModal] = useState(false);

  const handleVehicleLookup = async () => {
    const normalized = normalizeReg(regInput);
    if (!normalized) {
      setRegError('Please enter a vehicle registration number.');
      return;
    }
    if (!isValidIndianReg(normalized)) {
      setRegError('Enter a valid Indian registration number (e.g., KA 03 MN 4821).');
      return;
    }
    setRegError('');
    setRegLoading(true);
    try {
      const data = await lookupVehicleDemo(regInput);
      setVehicleResult(data);
    } catch {
      setRegError('Unable to fetch vehicle details. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };
  const faqs = [
    { q: 'How do I book a car service with CCCP?', a: 'Click "Book Your Service", select your vehicle, choose services, pick a center and time slot, and confirm.' },
    { q: 'Do you use genuine OEM spare parts?', a: 'Yes, all CCCP certified service centers use 100% genuine OEM/OES spare parts with a 6-month warranty.' },
    { q: 'Can I track my car service progress live?', a: 'Yes! Track all 9 stages from inspection to delivery in real time from your dashboard.' },
    { q: 'What if additional repairs are found?', a: 'Our technician shares a digital estimate with comments. No extra work is done without your approval.' },
  ];

  return (
    <div className="bg-white text-slate-800">
      <section
        id="home"
        className="scroll-mt-20 relative text-[#171717] overflow-hidden bg-cover bg-right md:bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=80')",
        }}
      >
        {/* Smooth semi-transparent white-to-transparent gradient overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.75) 38%, rgba(255,255,255,0.2) 65%, rgba(255,255,255,0) 100%)',
          }}
        />
        {/* Left-Side Content */}
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-12 pt-10 lg:pt-14 pb-24 lg:pb-28">
          <div className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.2] mb-7 sm:mb-8 text-[#171717]">
              Complete Car Care, <SlidingHeroPhrase />
            </h1>
            <p className="text-base sm:text-lg text-neutral-700 leading-relaxed mb-7 max-w-xl">
              Experience transparent pricing, certified technicians, live 9-stage service tracking, and doorstep convenience across our network of modern service hubs.
            </p>
            <div className="flex flex-wrap gap-3 mb-7">
              <Link to="/book" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white font-semibold text-sm shadow-md">
                Book a Service <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/services" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-neutral-50 text-[#171717] font-semibold text-sm border border-neutral-200 shadow-sm">
                Explore Services
              </Link>
            </div>
            <div className="flex flex-wrap gap-2.5 text-xs font-medium text-neutral-700">
              {['Trusted Service', 'Transparent Journey', 'Complete Car Care', 'Support When Needed'].map((badge) => (
                <span key={badge} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-neutral-200 shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#E5091B]" /> {badge}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Floating Quick-Category Strip (no RTO or Shop) */}
      <section className="relative z-10 -mt-12 px-4 sm:px-6 lg:px-12 mb-8">
        <div className="max-w-6xl mx-auto w-full min-h-[172px] bg-white rounded-2xl shadow-xl border border-neutral-200 px-6 py-4 overflow-hidden flex items-center">
          <div className="animate-marquee-ltr gap-8 items-center">
            {[...Array(4)].flatMap((_, copyIdx) =>
              [
                { to: '/services', title: 'Service', sub: 'CAR CARE', image: '/images/service.jpg' },
                { to: '/centers', title: 'Service Center', sub: 'WORKSHOPS', image: '/images/service-center.jpg' },
                { to: '/insurance', title: 'Insurance', sub: 'POLICIES', image: '/images/insurance.jpg' },
                { to: '/become-partner', title: 'Become a Partner', sub: 'FRANCHISE', image: '/images/become-partner.jpg' },
                { to: '/contact', title: 'Support', sub: 'ASSISTANCE', image: '/images/support.jpg' },
              ].map((item) => (
                <Link
                  key={`${copyIdx}-${item.title}`}
                  to={item.to}
                  className="group p-2.5 rounded-xl hover:bg-red-50/50 transition-all flex flex-col items-center text-center shrink-0 w-36 sm:w-44"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-24 h-16 rounded-xl object-cover mb-2.5 shadow-sm group-hover:scale-105 transition-transform"
                  />
                  <p className="font-bold text-sm text-[#171717]">{item.title}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mt-0.5">{item.sub}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      <section id="services" className="scroll-mt-20 py-16 bg-[#F5F5F5]">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-bold text-[#171717]">Popular Car Services</h2>
              <p className="text-slate-600 mt-1">Transparent starting prices with OEM-grade quality.</p>
            </div>
            <Link to="/services" className="text-sm font-semibold text-[#E5091B] inline-flex items-center gap-1">
              View All 12 Services <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SERVICES_CATALOG.slice(0, 4).map((srv) => (
              <div key={srv.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
                <img src={srv.image} alt={srv.name} className="h-44 w-full object-cover" />
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-xs font-semibold text-[#E5091B] uppercase">{srv.category}</span>
                  <h3 className="text-lg font-bold text-[#171717] mt-1">{srv.name}</h3>
                  <p className="text-sm text-slate-600 mt-2 flex-1">{srv.shortDesc}</p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-lg font-bold text-[#171717]">₹{srv.price.toLocaleString()}</span>
                    <Link to={`/services/${srv.id}`} className="px-3.5 py-2 rounded-lg bg-[#171717] text-white text-xs font-semibold">
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: 'Transparent Pricing',
              desc: 'Approve every repair estimate digitally before work begins.',
              image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80',
            },
            {
              icon: Wrench,
              title: 'Certified Technicians',
              desc: 'Trained specialists equipped with modern diagnostic tools.',
              image: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=600&q=80',
            },
            {
              icon: Clock,
              title: 'Live 9-Stage Tracking',
              desc: 'Follow your car from check-in to quality check and delivery.',
              image: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=600&q=80',
            },
            {
              icon: Award,
              title: '6-Month Warranty',
              desc: 'Peace of mind on all genuine spare parts and labour.',
              image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=600&q=80',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-[#F5F5F5]/60 overflow-hidden shadow-sm hover:shadow-md transition-all">
                <img src={item.image} alt={item.title} className="h-36 w-full object-cover" />
                <div className="p-5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-[#E5091B] flex items-center justify-center mb-3">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-lg font-bold text-[#171717] mb-1.5">{item.title}</h3>
                  <p className="text-sm text-slate-600">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Vehicle Details / Know Your Car Better */}
      <section className="py-10 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-12 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-4 lg:pl-16">
            <span className="inline-block px-3 py-1 rounded-full bg-red-50 text-[#E5091B] text-[11px] font-bold uppercase tracking-wider">
              Vehicle Details
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171717]">Know Your Car Better.</h2>
            <p className="text-sm font-semibold text-neutral-800">Check Vehicle Details Using Your Registration Number.</p>
            <p className="text-sm text-neutral-500 max-w-md">
              Enter your vehicle registration number and continue securely through CCCP to access vehicle-related information and services.
            </p>
            <div className="flex items-center max-w-sm bg-white border border-neutral-300 rounded-xl overflow-hidden shadow-sm">
              <span className="px-3.5 py-3 bg-[#171717] text-white text-xs font-bold">IND</span>
              <input
                type="text"
                value={regInput}
                onChange={(e) => {
                  setRegInput(e.target.value.toUpperCase());
                  if (regError) setRegError('');
                }}
                placeholder="KA 03 MN 4821"
                className="w-full px-3.5 py-2.5 text-sm font-mono font-semibold text-[#171717] focus:outline-none"
              />
            </div>
            {regError && <p className="text-xs font-medium text-[#E5091B]">{regError}</p>}
            {vehicleResult && !regError && (
              <p className="text-xs font-medium text-emerald-700">
                Demo vehicle record loaded for {vehicleResult.regNumber}.
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                disabled={regLoading}
                onClick={handleVehicleLookup}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold shadow-sm disabled:opacity-60"
              >
                {regLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {regLoading ? 'Checking...' : 'Check Vehicle Details'}
              </button>
              <Link to="/services" className="px-6 py-3 rounded-full bg-white border border-neutral-200 text-[#171717] text-xs font-semibold hover:border-[#E5091B]">
                Explore Services →
              </Link>
            </div>
          </div>

          <div className="bg-[#F5F5F5] rounded-2xl p-6 border border-neutral-200 max-w-md w-full mx-auto">
            <div
              onClick={() => vehicleResult && setShowVehicleModal(true)}
              className={`bg-white rounded-xl p-5 border border-neutral-200 shadow-sm space-y-4 ${vehicleResult ? 'cursor-pointer hover:border-[#E5091B] transition-colors' : ''}`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-neutral-500 uppercase">
                <span className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#E5091B] text-white flex items-center justify-center text-[10px]">CC</span>
                  Registration Card
                </span>
                {vehicleResult && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-[#E5091B]">Demo Data</span>
                )}
              </div>
              <div className="px-4 py-2.5 rounded-lg border border-neutral-200 text-center font-mono font-bold text-[#171717] tracking-widest">
                {vehicleResult ? vehicleResult.regNumber : regInput || 'KA 03 MN 4821'}
              </div>
              <div className="pt-2 border-t border-neutral-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-2">What You Can Access</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-neutral-600">
                  <span>Vehicle Make</span>
                  <span className="text-right font-semibold text-[#171717] truncate">{vehicleResult ? vehicleResult.makeModel : 'â€¢â€¢â€¢'}</span>
                  <span>Fuel Type</span>
                  <span className="text-right font-semibold text-[#171717]">{vehicleResult ? vehicleResult.fuelType : 'â€¢â€¢â€¢'}</span>
                  <span>Insurance Status</span>
                  <span className="text-right">
                    {vehicleResult ? (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${vehicleResult.insuranceStatus === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {vehicleResult.insuranceStatus}
                      </span>
                    ) : (
                      <span className="font-mono">â€¢â€¢â€¢</span>
                    )}
                  </span>
                </div>
                {vehicleResult ? (
                  <button
                    type="button"
                    onClick={() => setShowVehicleModal(true)}
                    className="mt-3 w-full py-2 rounded-lg bg-[#171717] text-white text-xs font-semibold hover:bg-neutral-800"
                  >
                    View Full Vehicle Report
                  </button>
                ) : (
                  <p className="text-[11px] text-neutral-400 mt-3 pt-2 border-t border-neutral-100">
                    Click Check Vehicle Details to preview sample record.
                  </p>
                )}
              </div>
            </div>
          </div>

          {showVehicleModal && vehicleResult && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-dropdown">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#171717]">Vehicle Report â€” {vehicleResult.regNumber}</h3>
                    <p className="text-[11px] text-neutral-500">Demonstration / Mock Data Only</p>
                  </div>
                  <button onClick={() => setShowVehicleModal(false)} className="p-1 text-neutral-400 hover:text-[#171717]">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F5F5F5] space-y-1">
                    <p className="font-bold text-[#E5091B] uppercase text-[10px]">Vehicle Information</p>
                    <p><strong>Make & Model:</strong> {vehicleResult.makeModel}</p>
                    <p><strong>Fuel Type:</strong> {vehicleResult.fuelType}</p>
                    <p><strong>Class:</strong> {vehicleResult.vehicleClass}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F5F5] space-y-1">
                    <p className="font-bold text-[#E5091B] uppercase text-[10px]">Registration Information</p>
                    <p><strong>Reg Year:</strong> {vehicleResult.regYear}</p>
                    <p><strong>Owner:</strong> {vehicleResult.ownerMasked}</p>
                    <p><strong>RTO:</strong> {vehicleResult.rtoOffice}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F5F5] space-y-1">
                    <p className="font-bold text-[#E5091B] uppercase text-[10px]">Insurance Information</p>
                    <p><strong>Status:</strong> {vehicleResult.insuranceStatus}</p>
                    <p><strong>Expiry:</strong> {vehicleResult.insuranceExpiry}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F5F5] space-y-1">
                    <p className="font-bold text-[#E5091B] uppercase text-[10px]">Pollution Certificate</p>
                    <p><strong>PUC Status:</strong> {vehicleResult.pucStatus}</p>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button onClick={() => setShowVehicleModal(false)} className="px-5 py-2 rounded-full bg-[#171717] text-white text-xs font-semibold">
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Dark Charcoal Emergency Assistance */}
      <section id="insurance" className="scroll-mt-20 py-12 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Car Insurance Services</span>
              <h2 className="text-3xl font-bold text-[#171717] mt-1">Protect Your Car With Trusted Insurance</h2>
              <p className="text-slate-600 mt-1">Cashless repairs at all CCCP hubs, instant policy renewals, and dedicated claim assistance.</p>
            </div>
            <div className="flex gap-3">
              <Link to="/contact" className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-[#171717]">
                Get Insurance Assistance
              </Link>
              <Link
                to="/login"
                state={{ from: '/insurance' }}
                onClick={() => sessionStorage.setItem('cccp_return_to', '/insurance')}
                className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold"
              >
                Login to View My Insurance
              </Link>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {INSURANCE_CATALOG.map((ins) => (
              <div key={ins.id} className="p-6 rounded-2xl border border-slate-200 bg-[#F5F5F5]/60 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-[#E5091B] text-[11px] font-semibold mb-3">
                    {ins.badge}
                  </span>
                  <h3 className="text-lg font-bold text-[#171717]">{ins.name}</h3>
                  <p className="text-xs font-semibold text-slate-500 mt-1">{ins.provider}</p>
                  <p className="text-xs text-slate-600 mt-3">{ins.coverage}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                    {ins.benefits.map((b) => (
                      <li key={b} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={isAuthenticated ? `/insurance?plan=${ins.id}` : '/login'}
                  state={isAuthenticated ? undefined : { from: `/insurance?plan=${ins.id}` }}
                  onClick={() => {
                    if (!isAuthenticated) {
                      sessionStorage.setItem('cccp_return_to', `/insurance?plan=${ins.id}`);
                    }
                  }}
                  className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#E5091B] hover:underline"
                >
                  View Insurance Details <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 bg-[#171717] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-bold">How CCCP Works</h2>
            <p className="text-slate-300 mt-1 text-sm">Four simple steps to a stress-free car service.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Select Vehicle & Service', desc: 'Pick your car and choose from 12+ transparent service packages.' },
              { step: '02', title: 'Choose Center & Slot', desc: 'Select a nearby CCCP hub and your preferred date and time.' },
              { step: '03', title: 'Track Live Progress', desc: 'Monitor inspection, approve extra repairs, and watch progress live.' },
              { step: '04', title: 'Pay & Drive Happy', desc: 'Pay securely online, download your GST invoice, and rate your experience.' },
            ].map((s) => (
              <div key={s.step} className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700 hover:border-[#E5091B]/60 transition-all duration-200">
                <span className="text-3xl font-extrabold text-[#E5091B]">{s.step}</span>
                <h3 className="text-lg font-bold mt-2 mb-1.5">{s.title}</h3>
                <p className="text-sm text-slate-300">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="py-16 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Testimonials</span>
            <h2 className="text-3xl font-bold text-[#171717] mt-1">What Our Customers Say</h2>
          </div>
          <div className="overflow-hidden">
            <div className="animate-marquee-ltr gap-6">
              {[...Array(4)].flatMap((_, copyIdx) =>
                [
                  { name: 'Aarav Sharma', car: 'Hyundai Creta', text: 'The 9-stage live tracking and upfront estimate approval gave me complete peace of mind.' },
                  { name: 'Priya Menon', car: 'Honda City', text: 'Booked an AC service in 2 minutes. The car was picked up on time and returned spotless.' },
                  { name: 'Rohan Kulkarni', car: 'Tata Nexon', text: 'Transparent billing with zero surprises. Best car care experience I have had.' },
                ].map((t) => (
                  <div
                    key={`${copyIdx}-${t.name}`}
                    className="bg-[#F5F5F5] p-6 rounded-2xl border border-slate-200 shadow-sm w-80 sm:w-96 shrink-0"
                  >
                    <div className="flex gap-1 text-amber-400 mb-3">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed mb-4">"{t.text}"</p>
                    <p className="text-xs font-semibold text-[#171717]">
                      {t.name} <span className="font-normal text-slate-500">• {t.car}</span>
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section id="centers" className="scroll-mt-20 py-16 bg-[#F5F5F5]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Service Centers</span>
              <h2 className="text-3xl font-bold text-[#171717] mt-1">Certified CCCP Workshops</h2>
            </div>
            <Link to="/centers" className="text-sm font-semibold text-[#E5091B] inline-flex items-center gap-1">
              Find All Centers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {SERVICE_CENTERS.slice(0, 3).map((ctr) => (
              <div key={ctr.id} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm hover:-translate-y-1 transition-all">
                <div className="flex justify-between items-center mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold">{ctr.city}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600"><Star className="w-3.5 h-3.5 fill-amber-400" /> {ctr.rating}</span>
                </div>
                <h3 className="text-lg font-bold text-[#171717]">{ctr.name}</h3>
                <p className="text-xs text-neutral-600 mt-2">{ctr.address}</p>
                <p className="text-xs text-neutral-400 mt-2">{ctr.hours}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="emergency" className="scroll-mt-20 py-24 bg-[#171717] text-white">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E5091B]/20 border border-[#E5091B]/40 text-red-300 text-[11px] font-bold uppercase tracking-wider">
              Emergency Assistance
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Help When Your Car Needs It Most.
            </h2>
            <p className="text-sm text-neutral-300">Roadside assistance for common vehicle emergencies when you need support.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.keys(EMERGENCY_SERVICES).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelectedEmergency(EMERGENCY_SERVICES[item])}
                  className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 hover:border-[#E5091B]/60 text-left text-xs font-semibold text-neutral-200 transition-all"
                >
                  {item}
                </button>
              ))}
            </div>
            <Link to="/contact" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold shadow-md">
              Get Emergency Help <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-xl max-w-md w-full mx-auto text-center">
            <img
              src="https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=800&q=80"
              alt="Roadside Assistance"
              className="h-56 w-full object-cover rounded-xl"
            />
            <span className="inline-block mt-3 px-4 py-1.5 rounded-full bg-[#F5F5F5] text-[#171717] text-xs font-bold">
              24x7 Roadside Support
            </span>
          </div>
        </div>
      </section>

      {selectedEmergency &&
        createPortal(
          <div
            onClick={() => setSelectedEmergency(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <div className="relative bg-[#F5F5F7] p-6 sm:p-8 flex items-center justify-center">
                <img
                  src={selectedEmergency.image}
                  alt={selectedEmergency.title}
                  className="h-56 w-full object-cover rounded-2xl"
                />
                <button
                  type="button"
                  onClick={() => setSelectedEmergency(null)}
                  aria-label="Close modal"
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center text-neutral-600 hover:text-[#171717]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 sm:p-8 space-y-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#E5091B]">Service Details</p>
                <h3 className="text-2xl font-extrabold text-[#171717]">{selectedEmergency.title}</h3>
                <p className="text-sm sm:text-base text-neutral-600">{selectedEmergency.desc}</p>
                <div className="pt-3 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const sId = selectedEmergency.serviceId;
                      setSelectedEmergency(null);
                      navigate(`/book?service=${sId}`);
                    }}
                    className="flex-1 py-3 px-5 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-sm font-semibold"
                  >
                    Book This Service →
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEmergency(null)}
                    className="flex-1 py-3 px-5 rounded-full bg-white border border-neutral-300 text-[#171717] text-sm font-semibold hover:bg-neutral-50"
                  >
                    Keep Exploring
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <section id="about" className="scroll-mt-20 py-16 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-12">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">About Us</span>
            <h2 className="text-3xl font-bold text-[#171717] mt-1">About CCCP – Complete Car Care</h2>
            <p className="text-sm text-neutral-600 mt-2">
              CCCP brings together certified multi-brand workshops, trained technicians, genuine spare parts, and digital service tracking under one unified customer platform.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-neutral-200 bg-[#F5F5F5]">
              <h3 className="text-lg font-bold text-[#171717] mb-1.5">Our Mission</h3>
              <p className="text-sm text-neutral-600">To eliminate uncertainty in automotive maintenance by delivering honest diagnostics, standardized pricing, and real-time visibility.</p>
            </div>
            <div className="p-6 rounded-2xl border border-neutral-200 bg-[#F5F5F5]">
              <h3 className="text-lg font-bold text-[#171717] mb-1.5">Our Vision</h3>
              <p className="text-sm text-neutral-600">To be India's most trusted automotive care network, known for technical excellence and customer-first transparency.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Partner With Us Section */}
      <section id="partner" className="scroll-mt-20">
        <BecomePartnerPage />
      </section>

      {/* Contact Us Section */}
      <section id="contact" className="scroll-mt-20 py-16 bg-[#F5F5F5]">
        <div className="w-full px-4 sm:px-6 lg:px-12 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Contact Us</span>
            <h2 className="text-2xl font-bold text-[#171717] mt-1 mb-4">Get in Touch</h2>
            <form onSubmit={(e) => { e.preventDefault(); alert('Thank you! Your message has been sent.'); }} className="grid sm:grid-cols-2 gap-4">
              <input required placeholder="Full Name" className="px-4 py-2.5 rounded-xl border text-sm" />
              <input required type="email" placeholder="Email Address" className="px-4 py-2.5 rounded-xl border text-sm" />
              <input required placeholder="Phone Number" className="px-4 py-2.5 rounded-xl border text-sm" />
              <input required placeholder="Subject" className="px-4 py-2.5 rounded-xl border text-sm" />
              <textarea required rows={3} placeholder="How can we help you?" className="sm:col-span-2 px-4 py-2.5 rounded-xl border text-sm" />
              <button type="submit" className="sm:col-span-2 w-fit px-6 py-3 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold">
                Send Message
              </button>
            </form>
          </div>
          <div className="bg-[#171717] text-white rounded-2xl p-6 space-y-4 h-fit text-sm">
            <h3 className="text-lg font-bold">Customer Support</h3>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#E5091B]" /> 1800-102-2227 (Toll Free)</p>
            <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#E5091B]" /> support@cccpcarcare.com</p>
            <p className="flex items-start gap-2"><MapPin className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5" /> 128, 12th Main Road, Indiranagar, Bengaluru 560038</p>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#F5F5F5]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-[#171717] text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)} className="w-full flex items-center justify-between px-5 py-4 text-left font-semibold text-[#171717]">
                  <span>{faq.q}</span>
                  {openFaq === idx ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>
                {openFaq === idx && <div className="px-5 pb-4 text-sm text-slate-600 border-t pt-3">{faq.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="bg-[#F5F5F5] min-h-screen text-slate-800">
      <section className="bg-[#171717] text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-4xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">About Us</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-1">About CCCP â€“ Complete Car Care</h1>
          <p className="text-slate-300 mt-3 text-base">
            CCCP brings together certified multi-brand workshops, trained technicians, genuine spare parts, and digital service tracking under one unified customer platform.
          </p>
        </div>
      </section>
      <div className="w-full px-4 sm:px-6 lg:px-8 py-12 grid md:grid-cols-2 gap-6">
        <div className="p-8 rounded-2xl border border-slate-200 bg-white shadow-sm hover:-translate-y-1 transition-all">
          <h2 className="text-xl font-bold text-[#171717] mb-2">Our Mission</h2>
          <p className="text-sm text-slate-600 leading-relaxed">To eliminate uncertainty in automotive maintenance by delivering honest diagnostics, standardized pricing, and real-time visibility.</p>
        </div>
        <div className="p-8 rounded-2xl border border-slate-200 bg-white shadow-sm hover:-translate-y-1 transition-all">
          <h2 className="text-xl font-bold text-[#171717] mb-2">Our Vision</h2>
          <p className="text-sm text-slate-600 leading-relaxed">To be India's most trusted automotive care network, known for technical excellence and customer-first transparency.</p>
        </div>
      </div>
    </div>
  );
}

export function ServicesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', ...Array.from(new Set(SERVICES_CATALOG.map((s) => s.category)))];
  const filtered = SERVICES_CATALOG.filter(
    (s) => (category === 'All' || s.category === category) && s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-12">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-[#171717] mb-6">Our Car Care Services</h1>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-8 flex flex-col md:flex-row gap-4 justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search services..." className="w-full pl-10 pr-4 py-2 rounded-xl border text-sm" />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${category === cat ? 'bg-[#E5091B] text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((srv) => (
            <div
              key={srv.id}
              onClick={() => navigate(`/services/${srv.id}`)}
              className="group cursor-pointer bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
            >
              <div className="overflow-hidden h-44">
                <img src={srv.image} alt={srv.name} className="h-44 w-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <span className="text-xs font-semibold text-[#E5091B]">{srv.category}</span>
                <h2 className="text-xl font-bold text-[#171717] mt-1">{srv.name}</h2>
                <p className="text-sm text-slate-600 mt-2 flex-1">{srv.shortDesc}</p>
                <div className="mt-4 pt-4 border-t flex items-center justify-between">
                  <span className="text-lg font-extrabold text-[#171717]">₹{srv.price.toLocaleString()}</span>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/services/${srv.id}`} onClick={(e) => e.stopPropagation()} className="px-3 py-2 rounded-xl border text-xs font-semibold">View Details</Link>
                    <Link to={`/centers?service=${srv.id}`} onClick={(e) => e.stopPropagation()} className="px-3 py-2 rounded-xl border border-[#E5091B] text-[#E5091B] text-xs font-semibold">Find Service Centers</Link>
                    <Link to={`/book?service=${srv.id}`} onClick={(e) => e.stopPropagation()} className="px-3 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Book Now</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ServiceDetailsPage() {
  const { id } = useParams();
  const service = SERVICES_CATALOG.find((s) => s.id === id) || SERVICES_CATALOG[0];
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Services
        </Link>
        <div className="bg-white rounded-2xl border overflow-hidden grid lg:grid-cols-2">
          <img src={service.image} alt={service.name} className="h-72 lg:h-full w-full object-cover" />
          <div className="p-8 space-y-4">
            <span className="px-3 py-1 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold">{service.category}</span>
            <h1 className="text-3xl font-extrabold text-[#171717]">{service.name}</h1>
            <p className="text-slate-600">{service.shortDesc}</p>
            <p className="text-2xl font-extrabold text-[#171717]">₹{service.price.toLocaleString()} <span className="text-xs font-normal text-slate-500">â€¢ {service.duration}</span></p>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {service.included.map((i) => (
                <li key={i} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> {i}</li>
              ))}
            </ul>
            <div className="flex gap-3">
              <Link to={`/centers?service=${service.id}`} className="inline-block flex-1 text-center py-3 rounded-xl border border-[#E5091B] text-[#E5091B] font-semibold">
                Find Service Centers
              </Link>
              <Link to={`/book?service=${service.id}`} className="inline-block flex-1 text-center py-3 rounded-xl bg-[#E5091B] text-white font-semibold">
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ServiceCentersPage() {
  const [query, setQuery] = useState('');
  const { setSelectedCenterId } = useCustomer();
  const navigate = useNavigate();
  const filtered = SERVICE_CENTERS.filter(
    (c) => c.city.toLowerCase().includes(query.toLowerCase()) || c.pincode.includes(query) || c.name.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-12">
      <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6">
        <h1 className="text-3xl font-extrabold text-[#171717]">CCCP Service Centers</h1>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by city or pincode..." className="w-full max-w-md px-4 py-2.5 rounded-xl border bg-white text-sm" />
        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((ctr) => (
            <div key={ctr.id} className="bg-white rounded-2xl border p-6 space-y-3">
              <div className="flex justify-between">
                <h2 className="text-xl font-bold text-[#171717]">{ctr.name}</h2>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600"><Star className="w-4 h-4 fill-amber-400" /> {ctr.rating}</span>
              </div>
              <p className="text-sm text-slate-600 flex items-start gap-2"><MapPin className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5" /> {ctr.address}</p>
              <p className="text-xs text-slate-500">{ctr.phone} â€¢ {ctr.hours}</p>
              <button onClick={() => { setSelectedCenterId(ctr.id); navigate(`/book?center=${ctr.id}`); }} className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold">
                Select & Book Here
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OffersPage() {
  const [copied, setCopied] = useState(null);
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-12">
      <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6">
        <h1 className="text-3xl font-extrabold text-[#171717]">Offers & Service Packages</h1>
        <div className="grid md:grid-cols-2 gap-6">
          {OFFERS_DATA.map((off) => (
            <div key={off.id} className="bg-white rounded-2xl border p-6 space-y-3">
              <div className="flex justify-between items-center">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold"><Tag className="w-3.5 h-3.5" /> {off.badge}</span>
                <span className="text-xl font-extrabold text-[#171717]">{off.discountText}</span>
              </div>
              <h2 className="text-xl font-bold text-[#171717]">{off.title}</h2>
              <p className="text-sm text-slate-600">{off.description}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Valid till {off.validTill}</p>
              <button onClick={() => { navigator.clipboard?.writeText(off.code); setCopied(off.code); }} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 font-mono text-sm font-bold">
                {copied === off.code ? <><Check className="w-4 h-4 text-emerald-600" /> Copied!</> : <><Copy className="w-4 h-4" /> {off.code}</>}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-12">
      <div className="w-full px-4 sm:px-6 lg:px-8 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl border p-8">
          <h1 className="text-2xl font-extrabold text-[#171717] mb-4">Contact Us</h1>
          {sent ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
              <p className="font-bold text-[#171717]">Message Sent! Our team will respond shortly.</p>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="space-y-4">
              <input required placeholder="Full Name" className="w-full px-4 py-2.5 rounded-xl border text-sm" />
              <input required type="email" placeholder="Email Address" className="w-full px-4 py-2.5 rounded-xl border text-sm" />
              <input required placeholder="Phone Number" className="w-full px-4 py-2.5 rounded-xl border text-sm" />
              <input required placeholder="Subject" className="w-full px-4 py-2.5 rounded-xl border text-sm" />
              <textarea required rows={4} placeholder="Message..." className="w-full px-4 py-2.5 rounded-xl border text-sm" />
              <button type="submit" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E5091B] text-white font-semibold text-sm">
                <Send className="w-4 h-4" /> Send Message
              </button>
            </form>
          )}
        </div>
        <div className="bg-[#171717] text-white rounded-2xl p-6 space-y-4 h-fit text-sm">
          <h2 className="text-lg font-bold">Support Details</h2>
          <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#E5091B]" /> 1800-102-2227</p>
          <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#E5091B]" /> support@cccpcarcare.com</p>
        </div>
      </div>
    </div>
  );
}
