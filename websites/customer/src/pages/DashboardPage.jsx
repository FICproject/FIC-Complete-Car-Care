import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Car,
  CarFront,
  ClipboardList,
  Clock,
  ShieldCheck,
  Calendar,
  Wrench,
  CheckCircle2,
  Bell,
  Shield,
  Sparkles,
  Droplets,
  Battery,
  CircleDot,
  Wind,
  PhoneCall,
  Download,
  RefreshCw,
  QrCode,
  Tag,
  ArrowRight,
  X,
  CreditCard,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import EmergencyAssistanceSection from '../components/EmergencyAssistanceSection';

const MEMBERSHIP_PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: 499,
    durationMonths: 1,
    durationLabel: '1 Month',
    totalCredits: 3,
    summary: '3 Exterior Washes',
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 999,
    durationMonths: 3,
    durationLabel: '3 Months',
    totalCredits: 8,
    summary: '6 Exterior Washes & 2 Interior Cleaning Sessions',
  },
  {
    id: 'annual',
    name: 'Annual',
    price: 2999,
    durationMonths: 12,
    durationLabel: '12 Months',
    totalCredits: 30,
    summary: '24 Exterior Washes & 6 Interior Cleaning Sessions',
  },
];

const EXTRA_SERVICES = [
  { title: 'Car Wash', desc: 'Foam wash & exterior shine', icon: Droplets },
  { title: 'Car Detailing', desc: 'Deep interior & ceramic care', icon: Car },
  { title: 'Battery Replacement', desc: 'OEM battery & load test', icon: Battery },
  { title: 'Tyre Replacement', desc: 'Alignment, balancing & tyres', icon: CircleDot },
  { title: 'Windshield Repair', desc: 'Glass replacement & sealing', icon: Shield },
  { title: 'AC Maintenance', desc: 'Gas recharge & cooling check', icon: Wind },
  { title: 'Roadside Assistance', desc: '24/7 emergency towing & jumpstart', icon: PhoneCall },
];

export default function DashboardPage() {
  const { customer, vehicles, bookings, notifications } = useCustomer();

  const storageKey = `cccp_wash_membership_${customer?.email || 'guest'}`;
  const [membership, setMembership] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [membershipPlans, setMembershipPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadPlans = () => {
      fetch('/api/v1/membership-plans')
        .then((r) => r.json())
        .then((res) => {
          if (!active) return;
          const list = Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.plans)
            ? res.plans
            : Array.isArray(res)
            ? res
            : [];
          const activePlans = list
            .filter((p) => p.isActive !== false)
            .map((p) => {
              const ext = Number(p.serviceCredits?.exteriorWash ?? 0);
              const intl = Number(p.serviceCredits?.interiorCleaning ?? 0);
              const dur = Number(p.duration || p.durationMonths || 1);
              return {
                id: p._id || p.id,
                name: p.name,
                price: Number(p.price || 0),
                durationMonths: dur,
                durationLabel: `${dur} ${dur === 1 ? 'Month' : 'Months'}`,
                totalCredits: ext + intl,
                summary:
                  p.description ||
                  [ext ? `${ext} Exterior Washes` : '', intl ? `${intl} Interior Cleaning Sessions` : '']
                    .filter(Boolean)
                    .join(' & ') ||
                  'Car Wash Membership',
              };
            });
          setMembershipPlans(activePlans);
        })
        .catch(() => {
          if (active) setMembershipPlans([]);
        })
        .finally(() => {
          if (active) setPlansLoading(false);
        });
    };
    loadPlans();
    window.addEventListener('focus', loadPlans);
    return () => {
      active = false;
      window.removeEventListener('focus', loadPlans);
    };
  }, []);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [gatewayMethod, setGatewayMethod] = useState('UPI');
  const [gatewayProcessing, setGatewayProcessing] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const upcomingBookings = useMemo(
    () => bookings.filter((b) => ['Confirmed', 'Pending'].includes(b.status)),
    [bookings]
  );
  const inProgressBookings = useMemo(
    () => bookings.filter((b) => b.status === 'In Progress'),
    [bookings]
  );
  const completedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'Completed'),
    [bookings]
  );

  const handleActivateMembership = (plan) => {
    const now = new Date();
    const expiry = new Date(now);
    expiry.setMonth(expiry.getMonth() + plan.durationMonths);

    const newMembership = {
      id: `CCCP-WASH-${Math.floor(100000 + Math.random() * 900000)}`,
      planId: plan.id,
      planName: plan.name,
      price: plan.price,
      summary: plan.summary,
      purchaseDate: now.toISOString().split('T')[0],
      expiryDate: expiry.toISOString().split('T')[0],
      totalCredits: plan.totalCredits,
      usedCredits: 0,
      status: 'Active',
    };

    setMembership(newMembership);
    try {
      localStorage.setItem(storageKey, JSON.stringify(newMembership));
    } catch {
      // ignore storage errors
    }
    setShowPaymentModal(false);
    setSelectedPlan(null);
    showToast(`${plan.name} Car Wash Membership activated! ID: ${newMembership.id}`);
  };

  const handleDownloadCard = () => {
    if (!membership) return;
    const text = [
      'CCCP Complete Car Care — Digital Car Wash Membership Card',
      `Customer: ${customer?.name || 'Customer'}`,
      `Membership ID: ${membership.id}`,
      `Plan: ${membership.planName} (${membership.summary})`,
      `Purchase Date: ${membership.purchaseDate}`,
      `Expiry Date: ${membership.expiryDate}`,
      `Credits: ${membership.totalCredits - membership.usedCredits} remaining of ${membership.totalCredits}`,
      `Status: ${membership.status}`,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${membership.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Digital Membership Card downloaded.');
  };

  return (
    <div className="bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-100 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-8">
        {/* 1. Automotive Image Welcome Banner */}
        <div
          className="relative rounded-2xl overflow-hidden bg-cover bg-center text-white shadow-md"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1600&q=80')",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.92) 0%, rgba(30,41,59,0.78) 55%, rgba(185,28,28,0.45) 100%)',
            }}
          />
          <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Welcome Back, {customer?.name || 'Customer'}!
              </h1>
              <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                Your complete car care journey starts here. Manage your vehicles, book services, and keep your car running smoothly.
              </p>
              <p className="text-xs text-neutral-300 pt-1">
                {customer?.email} • {customer?.mobile}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/vehicles?add=true"
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold transition-colors border border-white/20"
              >
                Add Vehicle
              </Link>
              <Link
                to="/book"
                className="px-5 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-xs font-bold transition-colors shadow-sm"
              >
                Book a Service
              </Link>
            </div>
          </div>
        </div>

        {toast && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm font-medium">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
              {toast}
            </span>
            <button onClick={() => setToast('')}>
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* 2. Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Vehicles', value: vehicles.length, icon: CarFront, to: '/vehicles' },
            { label: 'Total Bookings', value: bookings.length, icon: ClipboardList, to: '/bookings' },
            { label: 'Upcoming Services', value: upcomingBookings.length, icon: Clock, to: '/bookings?tab=Upcoming' },
            { label: 'Completed Services', value: completedBookings.length, icon: ShieldCheck, to: '/bookings?tab=Completed' },
          ].map((s, idx) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.label}
                to={s.to}
                style={{ animationDelay: `${idx * 75}ms`, animationFillMode: 'both' }}
                className="animate-page-enter group bg-white rounded-2xl border border-[#EBEBEB] p-5 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-[#E5091B]/50 active:scale-[0.98] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-[#666666]">{s.label}</p>
                  <p className="text-2xl font-extrabold text-[#171717] mt-1">{s.value}</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-[#E5091B] group-hover:text-white group-hover:scale-105">
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Emergency Assistance History (banner hidden on Dashboard) */}
        <EmergencyAssistanceSection hideBanner />

        {/* 12. Car Wash Membership Section */}
        <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-[#171717] flex items-center gap-2">
                <Droplets className="w-5 h-5 text-[#E5091B]" strokeWidth={1.75} />
                Car Wash Membership
              </h2>
              <p className="text-xs text-[#666666] mt-0.5">
                Save on regular exterior & interior car washes across all participating CCCP hubs.
              </p>
            </div>
            {membership && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Status: {membership.status}
              </span>
            )}
          </div>

          {membership ? (
            <div className="grid lg:grid-cols-3 gap-6 items-stretch">
              {/* Digital Membership Card */}
              <div className="lg:col-span-2 relative overflow-hidden bg-gradient-to-r from-[#071A38] via-[#0B3A7D] to-[#0878F9] text-white rounded-2xl p-6 flex flex-col justify-between space-y-5 shadow-lg">
                {/* Gold left accent curve */}
                <div className="absolute -left-6 -top-10 w-24 h-44 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 rotate-12 opacity-90" />
                <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-sky-300/20 to-transparent pointer-events-none" />

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="pl-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-400 text-[#0B2545] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                      CCCP Digital Wash Pass
                    </span>
                    <h3 className="text-2xl font-extrabold mt-2.5 tracking-tight">{membership.planName} Plan</h3>
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-md bg-white/15 text-sky-100 text-xs font-medium">
                      {membership.summary}
                    </span>
                  </div>
                  <div className="bg-white text-[#0B2545] p-2.5 rounded-xl flex flex-col items-center shadow-md">
                    <QrCode className="w-12 h-12" strokeWidth={1.5} />
                    <span className="text-[9px] font-extrabold mt-1">SCAN AT HUB</span>
                  </div>
                </div>

                <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t border-white/15 pt-4">
                  <div className="sm:border-r sm:border-white/15 pr-2">
                    <p className="text-sky-200/80 text-[11px]">Member</p>
                    <p className="font-bold truncate">{customer?.name}</p>
                  </div>
                  <div className="sm:border-r sm:border-white/15 pr-2">
                    <p className="text-sky-200/80 text-[11px]">Membership ID</p>
                    <p className="font-mono font-bold">{membership.id}</p>
                  </div>
                  <div className="sm:border-r sm:border-white/15 pr-2">
                    <p className="text-sky-200/80 text-[11px]">Purchased</p>
                    <p className="font-bold">{membership.purchaseDate}</p>
                  </div>
                  <div>
                    <p className="text-sky-200/80 text-[11px]">Expires</p>
                    <p className="font-bold">{membership.expiryDate}</p>
                  </div>
                </div>
              </div>

              {/* Credits & Actions */}
              <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                    <p className="text-lg font-extrabold text-[#171717]">{membership.totalCredits}</p>
                    <p className="text-[11px] text-[#666666]">Total</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                    <p className="text-lg font-extrabold text-[#666666]">{membership.usedCredits}</p>
                    <p className="text-[11px] text-[#666666]">Used</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                    <p className="text-lg font-extrabold text-[#E5091B]">
                      {membership.totalCredits - membership.usedCredits}
                    </p>
                    <p className="text-[11px] text-[#666666]">Left</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Link
                    to="/book?service=Car%20Wash"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
                  >
                    Book Car Wash
                  </Link>
                  <button
                    onClick={handleDownloadCard}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                  >
                    <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Download Membership Card
                  </button>
                  <button
                    onClick={() => {
                      const plan = membershipPlans.find((p) => p.id === membership.planId) || membershipPlans[0];
                      if (plan) {
                        setSelectedPlan(plan);
                        setShowPaymentModal(true);
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Renew Membership
                  </button>
                </div>
              </div>
            </div>
          ) : membershipPlans.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#FAFAFA] p-8 text-center">
              <p className="text-sm font-semibold text-[#171717]">No membership plans available right now.</p>
              <p className="text-xs text-[#666666] mt-1">Check back soon for active Car Wash Membership plans.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {membershipPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="border border-[#EBEBEB] rounded-2xl p-5 flex flex-col justify-between hover:border-[#E5091B] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-extrabold text-[#171717]">{plan.name}</h3>
                      <span className="text-xs font-semibold bg-[#F5F5F5] px-2.5 py-1 rounded-full text-[#555555]">
                        {plan.durationLabel}
                      </span>
                    </div>
                    <p className="text-2xl font-extrabold text-[#E5091B] mt-2">
                      ₹{plan.price.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-[#666666] mt-2">{plan.summary}</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPlan(plan);
                      setShowPaymentModal(true);
                    }}
                    className="mt-5 w-full py-2.5 rounded-xl bg-[#171717] hover:bg-[#E5091B] text-white text-xs font-bold transition-colors"
                  >
                    Select {plan.name} Plan
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. My Vehicles & 4/5. Upcoming Bookings + Live Tracking */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#171717]">Upcoming & Live Bookings</h2>
              <Link to="/bookings" className="text-xs font-bold text-[#E5091B] hover:underline">
                View All
              </Link>
            </div>
            {[...inProgressBookings, ...upcomingBookings].slice(0, 3).map((b) => (
              <div key={b.id} className="p-4 rounded-xl border border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#171717]">{b.id}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-[#E5091B]">
                      {b.status}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-[#171717] mt-1">{b.vehicleName || b.vehicleLabel}</p>
                  <p className="text-xs text-[#666666]">
                    {b.serviceName || b.services?.join(', ')} • {b.date} • {b.centerName || 'CCCP Hub'}
                  </p>
                </div>
                <Link
                  to={`/track?booking=${b.id}`}
                  className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold text-center"
                >
                  Track Live
                </Link>
              </div>
            ))}
            {inProgressBookings.length === 0 && upcomingBookings.length === 0 && (
              <p className="text-xs text-[#666666]">No upcoming or active bookings right now.</p>
            )}
          </div>

          {/* Notifications */}
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-3">
            <h2 className="font-extrabold text-[#171717] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
              Notifications
            </h2>
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-[#F5F5F5] text-xs">
                <p className="font-bold text-[#171717]">{n.title}</p>
                <p className="text-[#666666] mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Extra Services */}
        <section className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
          <h2 className="font-extrabold text-[#171717]">Extra Services</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {EXTRA_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <Link
                  key={svc.title}
                  to={`/book?service=${encodeURIComponent(svc.title)}`}
                  className="p-3.5 rounded-xl border border-[#EBEBEB] hover:border-[#E5091B] hover:bg-red-50/40 transition-all text-center flex flex-col items-center"
                >
                  <Icon className="w-5 h-5 text-[#E5091B] mb-2" strokeWidth={1.75} />
                  <p className="text-xs font-bold text-[#171717]">{svc.title}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 7/8/9. Offers & Insurance Overview */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 flex items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#E5091B]">
                <Tag className="w-3.5 h-3.5" strokeWidth={1.75} />
                Offers & Discounts
              </span>
              <h3 className="text-lg font-extrabold text-[#171717] mt-1">Flat 15% Off Periodic Service</h3>
              <p className="text-xs text-[#666666] mt-0.5">Use code CCCP15 at checkout.</p>
            </div>
            <Link to="/book" className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold shrink-0">
              Claim
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 flex items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-blue-600">
                <Shield className="w-3.5 h-3.5" strokeWidth={1.75} />
                Insurance Overview
              </span>
              <h3 className="text-lg font-extrabold text-[#171717] mt-1">Zero-Dep & Cashless Claims</h3>
              <p className="text-xs text-[#666666] mt-0.5">Manage policies & renewals in one place.</p>
            </div>
            <Link to="/insurance" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-bold text-[#171717] shrink-0">
              View <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </div>

      {/* Membership Payment Gateway Modal */}
      {showPaymentModal &&
        selectedPlan &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
              {/* Gateway Header */}
              <div className="bg-gradient-to-r from-[#0B2545] to-[#163B6B] px-6 py-4 flex items-center justify-between text-white">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">FIC Secure Pay</p>
                  <h3 className="text-base font-extrabold">
                    {selectedPlan.name} Membership
                  </h3>
                </div>
                <button
                  onClick={() => { if (!gatewayProcessing) setShowPaymentModal(false); }}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                >
                  <X className="w-4 h-4 text-white" strokeWidth={2} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Summary */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold text-slate-900">{selectedPlan.summary}</p>
                    <p className="text-slate-500">Validity: {selectedPlan.durationLabel}</p>
                  </div>
                  <p className="text-xl font-extrabold text-[#0B2545]">
                    ₹{selectedPlan.price.toLocaleString('en-IN')}
                  </p>
                </div>

                {/* Payment Method Picker */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700">Choose Payment Method</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['UPI', 'Card', 'Net Banking', 'Wallet'].map((method) => (
                      <button
                        key={method}
                        type="button"
                        disabled={gatewayProcessing}
                        onClick={() => setGatewayMethod(method)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                          gatewayMethod === method
                            ? 'border-[#0B2545] bg-[#EDF6FF] text-[#0B2545]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <button
                  disabled={gatewayProcessing}
                  onClick={() => {
                    setGatewayProcessing(true);
                    setTimeout(() => {
                      handleActivateMembership(selectedPlan);
                      setGatewayProcessing(false);
                    }, 900);
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0B2545] to-[#0878F9] hover:opacity-95 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition"
                >
                  <CreditCard className="w-4 h-4" strokeWidth={1.75} />
                  {gatewayProcessing
                    ? 'Processing Payment...'
                    : `Pay ₹${selectedPlan.price.toLocaleString('en-IN')} via ${gatewayMethod}`}
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  Secured by FIC Payment Gateway • Instant activation
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
