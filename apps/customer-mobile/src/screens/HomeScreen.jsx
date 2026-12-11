import React from 'react';
import {
  Siren,
  ArrowRight,
  Truck,
  Fuel,
  Disc,
  BatteryCharging,
  Wrench,
  ShieldCheck,
  MapPin,
  Clock,
  CheckCircle2,
  ChevronRight,
  Headphones,
  MessageSquare,
  Shield,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

export default function HomeScreen({ onNavigate, onOpenSubpage }) {
  const { customer, bookings } = useCustomer();
  const activeBookings = bookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status));
  const latestActive = activeBookings[0] || {
    id: 'CCCP12345',
    serviceName: 'Roadside Assistance',
    eta: '15 mins',
  };
  const recentCompleted =
    bookings.find((b) => b.status === 'Completed') || {
      id: 'CCCP12344',
      date: 'Dec 08, 2026 • 04:25 PM',
      status: 'Completed',
    };

  const services = [
    { label: 'Towing Service', icon: Truck },
    { label: 'Fuel Delivery', icon: Fuel },
    { label: 'Puncture Assistance', icon: Disc },
    { label: 'Battery Jump Start', icon: BatteryCharging },
    { label: 'Minor Repairs', icon: Wrench },
    { label: 'Insurance Support', icon: ShieldCheck, isInsurance: true },
  ];

  return (
    <div className="bg-[#F4F7FB] min-h-full pb-6">
      {/* Top Hero Banner */}
      <div className="relative bg-gradient-to-b from-[#DCEBFF] via-[#EAF3FF] to-[#F4F7FB] px-4 pt-5 pb-12 overflow-hidden">
        <div className="relative z-10 max-w-[62%]">
          <h2 className="text-xl font-extrabold text-[#0F172A] leading-tight">
            Hello, {customer?.name?.split(' ')[0] || 'Customer'}
          </h2>
          <p className="text-xs text-[#475569] mt-1 font-medium">
            Drive Safe, We&apos;re Here to Help!
          </p>
        </div>
        <img
          src="https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=600&q=80"
          alt="Customer Car"
          className="absolute right-1 bottom-4 w-36 h-24 object-contain pointer-events-none drop-shadow-md"
        />
      </div>

      <div className="px-4 -mt-8 space-y-5 relative z-20">
        {/* Request Assistance Floating Card */}
        <button
          type="button"
          onClick={() => onOpenSubpage('emergency')}
          className="w-full bg-white rounded-2xl border border-[#F1D5D5] shadow-md px-4 py-3.5 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-red-50 text-[#E11D2E] flex items-center justify-center shrink-0">
              <Siren className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-base font-extrabold text-[#0F172A]">Request Assistance</p>
              <p className="text-xs text-[#64748B]">Get help in minutes</p>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#0B4DA2] text-white flex items-center justify-center shrink-0 shadow-sm">
            <ArrowRight className="w-5 h-5" strokeWidth={1.75} />
          </div>
        </button>

        {/* Our Services (3x2 Grid) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F172A] border-l-2 border-[#0B4DA2] pl-2">
              Our Services
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="text-xs font-bold text-[#0B4DA2] inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => (s.isInsurance ? onOpenSubpage('insurance') : onNavigate('services'))}
                  className="bg-white rounded-2xl border border-[#E2E8F0] p-3 flex flex-col items-center justify-center text-center gap-2 shadow-sm active:scale-95 transition-transform"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0B4DA2] flex items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <span className="text-[11px] font-bold text-[#0F172A] leading-tight">
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Your Active Booking Blue Banner */}
        <div className="bg-gradient-to-r from-[#0B3B82] to-[#1251A3] text-white rounded-2xl p-4 flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-white" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-blue-100 font-medium">Your Active Booking</p>
              <p className="text-sm font-extrabold truncate">#{latestActive.id}</p>
              <p className="text-[11px] text-blue-100 flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3" strokeWidth={1.75} /> ETA: {latestActive.eta || '15 mins'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1"
          >
            Track Live <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Recent Bookings */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F172A] border-l-2 border-[#0B4DA2] pl-2">
              Recent Bookings
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-bold text-[#0B4DA2] inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="w-full bg-white rounded-2xl border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3 text-left shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0F172A]">#{recentCompleted.id}</p>
                <p className="text-[11px] text-[#64748B]">{recentCompleted.date}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                {recentCompleted.status}
              </span>
              <ChevronRight className="w-4 h-4 text-[#94A3B8]" strokeWidth={1.75} />
            </div>
          </button>
        </div>

        {/* Bottom Support Strip */}
        <div className="bg-[#EAF1FB] rounded-2xl border border-[#D6E4F7] p-3 grid grid-cols-3 gap-2 text-center">
          <button
            type="button"
            onClick={() => onOpenSubpage('support')}
            className="flex flex-col items-center gap-1 py-1"
          >
            <Headphones className="w-5 h-5 text-[#0B4DA2]" strokeWidth={1.75} />
            <span className="text-xs font-bold text-[#0F172A]">Need Help?</span>
            <span className="text-[10px] text-[#64748B]">Call Us</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenSubpage('support')}
            className="flex flex-col items-center gap-1 py-1 border-x border-[#D6E4F7]"
          >
            <MessageSquare className="w-5 h-5 text-[#0B4DA2]" strokeWidth={1.75} />
            <span className="text-xs font-bold text-[#0F172A]">Live Chat</span>
            <span className="text-[10px] text-[#64748B]">Get Support</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenSubpage('emergency')}
            className="flex flex-col items-center gap-1 py-1"
          >
            <Shield className="w-5 h-5 text-[#0B4DA2]" strokeWidth={1.75} />
            <span className="text-xs font-bold text-[#0F172A]">Safety Tips</span>
            <span className="text-[10px] text-[#64748B]">Stay Safe</span>
          </button>
        </div>
      </div>
    </div>
  );
}
