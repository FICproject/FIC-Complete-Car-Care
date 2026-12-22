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
  FileCheck2,
  PhoneCall,
  Building2,
  Umbrella,
  Car,
} from 'lucide-react';
import { SERVICES_CATALOG, SERVICE_CENTERS, OFFERS_DATA, INSURANCE_CATALOG } from '../data/mockData';
import CarCareEstimatorSection from '../components/CarCareEstimatorSection';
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

const DEFAULT_CAR_SERVICES = [
  {
    id: 'default-general-service',
    name: 'General Car Service',
    category: 'PERIODIC',
    shortDesc: 'Complete 40-point inspection, engine oil & filter replacement, fluid top-ups, and brake check.',
    description: 'Comprehensive periodic maintenance including synthetic engine oil change, oil & air filter replacement, coolant & brake fluid top-up, and 40-point safety inspection.',
    image: '/images/service-center.jpg',
    duration: '120 mins',
    price: 2499,
    startingPrice: 2499,
  },
  {
    id: 'default-engine-diagnostics',
    name: 'Engine Diagnostics & Tune-Up',
    category: 'ENGINE',
    shortDesc: 'OBD-II computerized fault scanning, spark plug check, and fuel injector cleaning.',
    description: 'Full OBD-II diagnostic scan, ignition & spark plug inspection, throttle body cleaning, and engine performance tuning.',
    image: '/images/service-center.jpg',
    duration: '90 mins',
    price: 1499,
    startingPrice: 1499,
  },
  {
    id: 'default-ac-gas-refill',
    name: 'AC Gas Refill & Cooling Check',
    category: 'AC & ELECTRICAL',
    shortDesc: 'AC refrigerant top-up, compressor pressure test, and cabin filter sanitization.',
    description: 'Complete AC system leak test, R134a refrigerant refill, condenser cleaning, and cooling coil sanitization.',
    image: '/images/service-center.jpg',
    duration: '75 mins',
    price: 1799,
    startingPrice: 1799,
  },
  {
    id: 'default-full-detailing',
    name: 'Full Exterior & Interior Car Detailing',
    category: 'DETAILING',
    shortDesc: 'Multi-stage exterior machine polish, wax protection, and deep interior steam sanitization.',
    description: 'Restorative exterior rubbing & polishing, UV wax coating, upholstery shampooing, and interior steam sanitization.',
    image: '/images/service-center.jpg',
    duration: '240 mins',
    price: 2999,
    startingPrice: 2999,
  },
  {
    id: 'default-wheel-alignment',
    name: '3D Wheel Alignment & Balancing',
    category: 'WHEELS & TYRES',
    shortDesc: 'Precision 3D laser wheel alignment, 4-wheel computerized balancing, and tyre rotation.',
    description: 'Computerized 3D wheel alignment, weight balancing for all 4 wheels, and tyre tread & pressure check.',
    image: '/images/service-center.jpg',
    duration: '60 mins',
    price: 999,
    startingPrice: 999,
  },
  {
    id: 'default-brake-overhaul',
    name: 'Brake Pad & Rotor Service',
    category: 'BRAKES & SUSPENSION',
    shortDesc: 'Front & rear brake pad inspection, caliper greasing, and brake disc skimming.',
    description: 'Complete brake system inspection, pad replacement/cleaning, caliper pin lubrication, and brake fluid bleed.',
    image: '/images/service-center.jpg',
    duration: '90 mins',
    price: 1899,
    startingPrice: 1899,
  },
];

function mergeServices(liveList = []) {
  const base = (Array.isArray(liveList) ? liveList : []).map((s, idx) => ({
    ...s,
    id: s.id || s._id || s.code || `live-srv-${idx}`,
  }));
  const seen = new Set(base.map((s) => (s.name || '').trim().toLowerCase()));
  const extras = DEFAULT_CAR_SERVICES.filter((d) => !seen.has(d.name.trim().toLowerCase()));
  return [...base, ...extras];
}

export function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, liveCatalog, liveFranchises } = useCustomer();
  const [openFaq, setOpenFaq] = useState(0);
  const [selectedEmergency, setSelectedEmergency] = useState(null);
  const [liveInsurancePlans, setLiveInsurancePlans] = useState([]);

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || '/api/v1';
    fetch(`${apiBase}/public/insurance-plans`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setLiveInsurancePlans(res.data.slice(0, 4));
        }
      })
      .catch(() => {});
  }, []);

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
        <div className="relative z-10 max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14 pt-10 lg:pt-14 pb-24 lg:pb-28">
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
      <section className="relative z-10 -mt-12 px-5 sm:px-8 lg:px-14 mb-8">
        <div className="max-w-7xl mx-auto w-full min-h-[172px] bg-white rounded-2xl shadow-xl border border-neutral-200 px-6 py-4 overflow-hidden flex items-center">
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

      <section id="services" className="scroll-mt-20 py-10 bg-[#F5F5F5]">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-6">
            <div>
              <h2 className="text-3xl font-bold text-[#171717]">Popular Car Services</h2>
              <p className="text-slate-600 mt-1">Transparent starting prices with OEM-grade quality.</p>
            </div>
            <Link to="/services" className="text-sm font-semibold text-[#E5091B] inline-flex items-center gap-1">
              Find All Services <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
            {mergeServices(liveCatalog).slice(0, 4).map((srv, idx) => {
              const serviceId = srv.id || srv._id || srv.code || `srv-${idx}`;
              return (
              <div key={serviceId} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
                <img src={srv.image || '/images/service-center.jpg'} alt={srv.name} className="h-44 w-full object-cover rounded-t-xl" />
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-xs font-semibold text-[#E5091B] uppercase">{srv.category}</span>
                  <h3 className="text-lg font-bold text-[#171717] mt-1">{srv.name}</h3>
                  <p className="text-sm text-slate-600 mt-2 flex-1 line-clamp-2">{srv.shortDesc || srv.description}</p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-lg font-bold text-[#171717]">₹{Number(srv.price || srv.startingPrice || 0).toLocaleString()}</span>
                    <Link to={`/services/${serviceId}`} className="px-4 py-2 rounded-full bg-[#1E293B] text-white text-xs font-semibold">
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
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

      {/* Interactive Car Care Blueprint & Savings Estimator */}
      <CarCareEstimatorSection />

      {/* Car Insurance Services */}
      <section id="insurance" className="scroll-mt-20 py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-10">
          {/* Header & Primary CTAs */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E5091B]">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                Car Insurance Services
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171717] mt-1.5 tracking-tight">
                Protect Your Car With Trusted Insurance
              </h2>
              <p className="text-slate-600 mt-2.5 text-sm sm:text-base leading-relaxed">
                Get supervisor-assisted car insurance renewals, new-car policies, and expired policy inspections with cashless repairs across CCCP workshops, transparent IDV comparison, and zero-hassle claim support.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/contact"
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-slate-400 text-xs sm:text-sm font-semibold text-[#171717] transition-colors inline-flex items-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                Get Insurance Assistance
              </Link>
              <Link
                to={isAuthenticated ? '/insurance' : '/login'}
                state={isAuthenticated ? undefined : { from: '/insurance' }}
                onClick={() => {
                  if (!isAuthenticated) {
                    sessionStorage.setItem('cccp_return_to', '/insurance');
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors inline-flex items-center gap-1.5"
              >
                {isAuthenticated ? 'Apply / View My Insurance' : 'Login to Apply for Insurance'}
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          {/* 4 Key Insurance Value Pillars */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Building2,
                title: '400+ Cashless Garages',
                desc: 'Direct cashless accident repair settlement at certified CCCP workshops and partner hubs.',
              },
              {
                icon: PhoneCall,
                title: 'Dedicated Insurance Desk',
                desc: 'An Insurance Supervisor compares live partner quotes for your exact car variant and IDV.',
              },
              {
                icon: Award,
                title: 'Up to 50% NCB Protected',
                desc: 'Retain your No-Claim Bonus seamlessly when renewing or switching insurers before expiry.',
              },
              {
                icon: FileCheck2,
                title: 'Live Policy Tracking',
                desc: 'Track quote review, OTP confirmation, policy number, and expiry dates inside your account.',
              },
            ].map((item) => {
              const PillarIcon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center">
                    <PillarIcon className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-sm font-bold text-[#171717]">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* 4 Core Coverage Plans Explained */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h3 className="text-xl font-bold text-[#171717]">Choose the Right Coverage for Your Car</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Select a plan below to pre-fill your insurance request form after signing in.
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Supports New Car · Renewal · Expired Break-In
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  id: 'zero-dep',
                  planType: 'Zero-Dep',
                  badge: 'Most Popular',
                  name: 'Zero-Depreciation Shield',
                  idealFor: 'Best for cars up to 5 years old',
                  coverage: '100% claim payout on plastic, fibre, glass, and rubber parts without depreciation deductions.',
                  benefits: [
                    'Zero deduction on replaced parts',
                    'Cashless repairs at CCCP hubs',
                    'Optional Engine & Consumables cover',
                  ],
                },
                {
                  id: 'comprehensive',
                  planType: 'Comprehensive',
                  badge: 'All-Round Cover',
                  name: 'Comprehensive Car Cover',
                  idealFor: 'Balanced protection for daily drivers',
                  coverage: 'Complete protection covering own-damage, theft, fire, natural calamities, and third-party liability.',
                  benefits: [
                    'Accident, fire & flood protection',
                    'Full third-party legal liability',
                    'Carry forward up to 50% NCB',
                  ],
                },
                {
                  id: 'standalone-od',
                  planType: 'Standalone OD',
                  badge: 'Smart Renewal',
                  name: 'Standalone Own-Damage',
                  idealFor: 'Cars with active 3-year TP cover',
                  coverage: 'Renew only your vehicle own-damage protection while keeping your existing multi-year third-party policy.',
                  benefits: [
                    'Avoid paying twice for TP cover',
                    'Customize IDV & zero-dep add-ons',
                    'Fast digital renewal in minutes',
                  ],
                },
                {
                  id: 'third-party',
                  planType: 'Third-Party',
                  badge: 'IRDAI Mandatory',
                  name: 'Third-Party Liability',
                  idealFor: 'Mandatory road-legal minimum cover',
                  coverage: 'Essential statutory coverage protecting you against third-party injury, death, or property damage.',
                  benefits: [
                    '100% Motor Vehicles Act compliant',
                    'Owner-driver personal accident option',
                    'Instant digital policy copy',
                  ],
                },
              ].map((plan) => {
                const targetUrl = `/insurance?planType=${encodeURIComponent(plan.planType)}`;
                return (
                  <div
                    key={plan.id}
                    className="p-6 rounded-2xl border border-slate-200 bg-white hover:border-red-300 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <span className="inline-block px-2.5 py-1 rounded-md bg-red-50 text-[#E5091B] text-[11px] font-bold mb-3">
                        {plan.badge}
                      </span>
                      <h4 className="text-base font-bold text-[#171717]">{plan.name}</h4>
                      <p className="text-xs font-medium text-slate-500 mt-1">{plan.idealFor}</p>
                      <p className="text-xs text-slate-600 mt-3 leading-relaxed">{plan.coverage}</p>
                      <ul className="mt-4 space-y-2 text-xs text-slate-700">
                        {plan.benefits.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" strokeWidth={1.75} />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      to={isAuthenticated ? targetUrl : '/login'}
                      state={isAuthenticated ? undefined : { from: targetUrl }}
                      onClick={() => {
                        if (!isAuthenticated) {
                          sessionStorage.setItem('cccp_return_to', targetUrl);
                        }
                      }}
                      className="mt-5 pt-4 border-t border-slate-100 inline-flex items-center justify-between text-xs font-bold text-[#E5091B] hover:text-[#C80818]"
                    >
                      <span>Apply for {plan.planType}</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Published Partner Plans (when available from backend) */}
          {(liveInsurancePlans.length > 0 || INSURANCE_CATALOG.length > 0) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#171717]">Live Featured Insurer Plans</h3>
                  <p className="text-xs text-slate-500">Published directly by our Insurance Supervisor desk for instant comparison.</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {liveInsurancePlans.map((p) => {
                  const mappedPlanType =
                    String(p.planCategory || '').toLowerCase().includes('zero')
                      ? 'Zero-Dep'
                      : String(p.planCategory || '').toLowerCase().includes('third')
                      ? 'Third-Party'
                      : 'Comprehensive';
                  const targetUrl = `/insurance?planType=${encodeURIComponent(mappedPlanType)}`;
                  return (
                    <div key={p._id || p.planTitle} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[#E5091B]">{p.insurerName}</span>
                        <h4 className="text-sm font-bold text-[#171717] mt-0.5">{p.planTitle}</h4>
                        <p className="text-xs text-slate-500 mt-1">
                          {[p.brand, p.model, p.fuelType].filter(Boolean).join(' · ') || p.planCategory}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#171717]">
                          {p.indicativeAmount ? `₹${Number(p.indicativeAmount).toLocaleString('en-IN')}` : 'Custom Quote'}
                        </span>
                        <Link
                          to={isAuthenticated ? targetUrl : '/login'}
                          state={isAuthenticated ? undefined : { from: targetUrl }}
                          onClick={() => {
                            if (!isAuthenticated) sessionStorage.setItem('cccp_return_to', targetUrl);
                          }}
                          className="text-xs font-bold text-[#E5091B] hover:underline inline-flex items-center gap-1"
                        >
                          Request <ArrowRight className="w-3 h-3" strokeWidth={1.75} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Partner Insurers + Popular Add-On Covers */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Umbrella className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                <h3 className="text-base font-bold text-[#171717]">Trusted Insurance Partners</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { name: 'ACKO General Insurance', meta: 'Instant digital issuance · 240+ cashless hubs' },
                  { name: 'ICICI Lombard', meta: '400+ cashless garages · Return-to-Invoice cover' },
                  { name: 'HDFC ERGO', meta: '380+ cashless garages · Engine & flood protection' },
                  { name: 'Bajaj Allianz', meta: '350+ cashless garages · 24/7 roadside assistance' },
                ].map((partner) => (
                  <div key={partner.name} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-sm font-bold text-[#171717]">{partner.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{partner.meta}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Car className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                  <h3 className="text-base font-bold text-[#171717]">Optional Add-On Covers Available</h3>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-700">
                  {[
                    'Zero Depreciation',
                    'Engine & Gearbox Protect',
                    '24/7 Roadside Assistance',
                    'Consumables Cover',
                    'Return to Invoice (RTI)',
                    'Key & Lock Replacement',
                    'Tyre & Alloy Protect',
                    'NCB Protection Cover',
                  ].map((addon) => (
                    <div key={addon} className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={1.75} />
                      <span>{addon}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-4 pt-3 border-t border-slate-100">
                Need help picking add-ons? Submit your car details after login and our Insurance Supervisor will recommend the optimal combination.
              </p>
            </div>
          </div>

          {/* 4-Step Supervisor-Assisted Workflow */}
          <div className="rounded-2xl bg-[#171717] text-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                  How Car Insurance Works at CCCP
                </span>
                <h3 className="text-xl sm:text-2xl font-bold mt-1">
                  Simple 4-Step Supervisor-Assisted Process
                </h3>
              </div>
              <Link
                to={isAuthenticated ? '/insurance' : '/login'}
                state={isAuthenticated ? undefined : { from: '/insurance' }}
                onClick={() => {
                  if (!isAuthenticated) {
                    sessionStorage.setItem('cccp_return_to', '/insurance');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold transition-colors shrink-0"
              >
                Start Your Insurance Form
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Submit Vehicle Details',
                  desc: 'Log in and open the Insurance tab to fill your registration number, car make/model, policy type, and NCB.',
                },
                {
                  step: '02',
                  title: 'Supervisor Compares Quotes',
                  desc: 'Our Insurance Supervisor verifies your RC & claim history and fetches live quotes across partner insurers.',
                },
                {
                  step: '03',
                  title: 'Approve Quote & OTP',
                  desc: 'Review your IDV, add-ons, and final premium on call, and share the insurer OTP for confirmation.',
                },
                {
                  step: '04',
                  title: 'Updated Live in Account',
                  desc: 'Once issued, your insurer name, policy number, premium, and next expiry date update directly in your portal.',
                },
              ].map((st) => (
                <div key={st.step} className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <span className="font-mono text-lg font-extrabold text-[#E5091B]">{st.step}</span>
                  <h4 className="text-sm font-bold text-white mt-1.5">{st.title}</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 bg-[#171717] text-white">
        <div className="w-full px-4 sm:px-6 lg:px-8">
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
        <div className="w-full px-4 sm:px-6 lg:px-8">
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
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Service Centers</span>
              <h2 className="text-3xl font-bold text-[#171717] mt-1">Certified CCCP Workshops</h2>
            </div>
            <Link to="/centers" className="text-sm font-semibold text-[#E5091B] inline-flex items-center gap-1">
              Find All Centers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {(() => {
              const defaults = [
                {
                  id: 'default-indiranagar',
                  city: 'Bengaluru',
                  rating: '4.8',
                  name: 'CCCP Hub – Indiranagar',
                  address: 'Indiranagar, Bengaluru, Karnataka – 560038',
                  hours: 'Mon – Sun: 8:00 AM – 8:00 PM',
                },
                {
                  id: 'default-koramangala',
                  city: 'Bengaluru',
                  rating: '4.7',
                  name: 'CCCP Express – Koramangala',
                  address: 'Koramangala, Bengaluru, Karnataka – 560034',
                  hours: 'Mon – Sun: 8:00 AM – 8:00 PM',
                },
                {
                  id: 'default-whitefield',
                  city: 'Bengaluru',
                  rating: '4.9',
                  name: 'CCCP Flagship – Whitefield',
                  address: 'Whitefield, Bengaluru, Karnataka – 560066',
                  hours: 'Mon – Sun: 8:00 AM – 8:00 PM',
                },
              ];
              const approved = (liveFranchises || []).map((f, idx) => ({
                id: f._id || f.id || f.franchiseCode || `franchise-${idx}`,
                city: f.city || 'Bengaluru',
                rating: f.rating || '4.8',
                name: f.garageName || f.workshopName || f.name,
                address: [f.address, f.city, f.state, f.pincode].filter(Boolean).join(', '),
                hours: f.workingHours || 'Mon – Sun: 8:00 AM – 8:00 PM',
              }));
              const seen = new Set(defaults.map((d) => d.name.toLowerCase()));
              const merged = [...defaults, ...approved.filter((a) => a.name && !seen.has(a.name.toLowerCase()))];
              return merged.map((ctr, idx) => (
                <div key={ctr.id || `${ctr.name}-${idx}`} className="bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-semibold text-[#E5091B]">{ctr.city}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {ctr.rating}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#171717]">{ctr.name}</h3>
                  <p className="text-xs text-slate-600 mt-2">{ctr.address}</p>
                  <p className="text-xs text-slate-400 mt-3">{ctr.hours}</p>
                </div>
              ));
            })()}
          </div>
        </div>
      </section>

      <section id="emergency" className="scroll-mt-20 py-20 bg-[#171717] text-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 grid lg:grid-cols-2 gap-10 items-center">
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
        <div className="w-full px-4 sm:px-6 lg:px-8">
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
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 grid lg:grid-cols-3 gap-8">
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
        <div className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-10">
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
      <section className="bg-[#171717] text-white py-14">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">About Us</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold mt-1">About CCCP – Complete Car Care</h1>
            <p className="text-slate-300 mt-3 text-base">
              CCCP brings together certified multi-brand workshops, trained technicians, genuine spare parts, and digital service tracking under one unified customer platform.
            </p>
          </div>
        </div>
      </section>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 py-12 grid md:grid-cols-2 gap-6">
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
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/services/public')
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setServices(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ['All', ...Array.from(new Set(services.map((s) => s.category)))];
  const filtered = services.filter(
    (s) => (category === 'All' || s.category === category) && (s.name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14">
        <h1 className="text-3xl font-extrabold text-[#171717] mb-6">Our Car Care Services</h1>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-8 flex flex-col md:flex-row gap-4 justify-between">
          <div className="relative w-full md:w-64 shrink-0 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search services..." className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#E5091B]" />
          </div>
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 overflow-x-auto">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)} className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${category === cat ? 'bg-[#E5091B] text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[320px] flex flex-col items-center justify-center text-center p-8">
            <div className="w-14 h-14 rounded-full bg-red-50 text-[#E5091B] flex items-center justify-center mb-4">
              <Search className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#171717]">No services found</h2>
            <p className="text-sm text-slate-500 max-w-md mt-1.5">
              {search || category !== 'All'
                ? 'No services match your current search or category filter.'
                : 'There are currently no car care services available.'}
            </p>
            {(search || category !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold hover:bg-red-700 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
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
                  <div className="flex gap-2">
                    <Link to={`/services/${srv.id}`} onClick={(e) => e.stopPropagation()} className="px-3 py-2 rounded-xl border text-xs font-semibold">View Details</Link>
                    <Link to={`/book?service=${srv.id}`} onClick={(e) => e.stopPropagation()} className="px-3 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-semibold">Book Now</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}

export function ServiceDetailsPage() {
  const { id } = useParams();
  const [liveService, setLiveService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/services/public')
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const list = Array.isArray(json?.data) ? json.data : [];
        const match = list.find(
          (s) => String(s.id) === String(id) || String(s.masterServiceId) === String(id)
        );
        if (match) setLiveService(match);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const service =
    liveService ||
    SERVICES_CATALOG.find((s) => String(s.id) === String(id)) ||
    (!loading ? SERVICES_CATALOG[0] : null);

  if (loading && !service) {
    return (
      <div className="bg-[#F5F5F5] min-h-screen py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14">
          <div className="bg-white rounded-2xl border p-8 text-sm text-slate-500">Loading service details...</div>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="bg-[#F5F5F5] min-h-screen py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-4">
          <Link to="/services" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
            <ArrowLeft className="w-4 h-4" /> Back to Services
          </Link>
          <div className="bg-white rounded-2xl border p-8 text-sm text-slate-600">Service not found.</div>
        </div>
      </div>
    );
  }

  const includedList = Array.isArray(service.included) ? service.included : [];

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 mb-6 hover:text-[#171717]">
          <ArrowLeft className="w-4 h-4" /> Back to Services
        </Link>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 lg:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="w-full max-h-[440px] rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center">
            <img
              src={service.image || '/images/service-center.jpg'}
              alt={service.name}
              onError={(e) => { e.currentTarget.src = '/images/service-center.jpg'; }}
              className="w-full max-h-[440px] object-contain rounded-xl"
            />
          </div>
          <div className="flex flex-col justify-center space-y-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-red-50 text-[#DC2626] text-sm font-semibold">{service.category}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#171717] leading-tight">{service.name}</h1>
            <p className="text-base text-slate-600 leading-relaxed">{service.shortDesc || service.description}</p>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-2xl font-bold text-[#171717]">
                ₹{Number(service.price || service.startingPrice || 0).toLocaleString()}
              </span>
              <span className="text-sm text-slate-500">• {service.duration || '90 mins'}</span>
            </div>
            {includedList.length > 0 && (
              <ul className="space-y-1.5 text-sm text-slate-700">
                {includedList.map((i) => (
                  <li key={i} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {i}</li>
                ))}
              </ul>
            )}
            {Array.isArray(service.centers) && service.centers.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Available Service Centers</p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {service.centers.map((c, idx) => (
                    <div key={c.franchiseServiceId || idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold text-[#171717]">{c.centerName}</p>
                        {(c.address || c.city) && (
                          <p className="text-slate-600">{[c.address, c.city].filter(Boolean).join(', ')}</p>
                        )}
                        {c.phone && <p className="text-slate-500">Phone: {c.phone}</p>}
                      </div>
                      <span className="text-xs font-bold text-[#171717] shrink-0">₹{Number(c.price || 0).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Link
              to={`/book?service=${service.id}`}
              className="w-full h-[52px] flex items-center justify-center rounded-xl bg-[#DC2626] hover:bg-red-700 text-white font-semibold transition-colors"
            >
              Book This Service
            </Link>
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
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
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
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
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
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 grid lg:grid-cols-3 gap-8">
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
