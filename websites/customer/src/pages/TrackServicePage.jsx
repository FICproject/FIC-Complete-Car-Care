import React from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Wrench,
  Clock,
  Car,
  MapPin,
  Calendar,
  PhoneCall,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const STAGES = [
  { title: 'Booking Confirmed', desc: 'Your service appointment has been confirmed.' },
  { title: 'Vehicle Received', desc: 'Vehicle checked in at the CCCP service bay.' },
  { title: 'Inspection Started', desc: 'Certified technician has begun multi-point inspection.' },
  { title: 'Inspection Completed', desc: 'Diagnostic report and estimate finalized.' },
  { title: 'Service In Progress', desc: 'Active maintenance and parts replacement underway.' },
  { title: 'Quality Check', desc: 'Final safety and performance verification.' },
  { title: 'Service Completed', desc: 'All requested services completed.' },
  { title: 'Vehicle Ready for Delivery', desc: 'Your car is washed and ready for pickup.' },
  { title: 'Vehicle Delivered', desc: 'Handed over with 6-month service warranty.' },
];

export default function TrackServicePage() {
  const { bookings } = useCustomer();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const bookingId = searchParams.get('booking') || bookings[0]?.id || '';
  const booking = bookings.find((b) => b.id === bookingId || b._id === bookingId) || bookings[0];

  const activeIndex = booking
    ? booking.currentStageIndex ??
      (booking.rawStatus === 'delivered'
        ? 8
        : booking.rawStatus === 'completed' || booking.status === 'Completed'
        ? 6
        : booking.rawStatus === 'qc_pending'
        ? 5
        : booking.rawStatus === 'in_progress' || booking.rawStatus === 'rework_required' || booking.status === 'In Progress'
        ? 4
        : booking.rawStatus === 'assigned'
        ? 2
        : booking.rawStatus === 'booked' || booking.rawStatus === 'confirmed' || booking.status === 'Confirmed'
        ? 1
        : 0)
    : 0;

  const progressPct = booking ? Math.round(((activeIndex + 1) / STAGES.length) * 100) : 0;

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        {/* Back & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#666666] hover:text-[#171717]"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              Back
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">
              Live Service Tracking
            </h1>
          </div>

          {bookings.length > 1 && (
            <select
              value={booking?.id || ''}
              onChange={(e) => setSearchParams({ booking: e.target.value })}
              className="px-4 py-2.5 border border-[#E5E5E5] rounded-xl text-xs font-semibold bg-white focus:outline-none focus:border-[#E5091B]"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} — {b.vehicleName || b.vehicleLabel}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Booking Summary Card */}
        {!booking ? (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-10 text-center space-y-2">
            <Car className="w-10 h-10 text-[#CCCCCC] mx-auto" strokeWidth={1.75} />
            <h2 className="text-lg font-bold text-[#171717]">No active service booking</h2>
            <p className="text-xs text-[#666666]">Book a service to track live workshop status updates here.</p>
          </div>
        ) : (
          <div className="bg-[#171717] text-white rounded-2xl p-6 space-y-5 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-white/10">
                    {booking.id}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#E5091B] text-white">
                    {booking.status || STAGES[activeIndex]?.title}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold mt-2">
                  {booking.vehicleName || booking.vehicleLabel || 'Your Vehicle'}
                </h2>
                <p className="text-xs text-neutral-300 mt-0.5">
                  {booking.serviceName || booking.services?.join(', ') || 'General Car Service'}
                </p>
                {booking.technician?.name && (
                  <p className="text-xs text-emerald-300 mt-1.5 font-semibold">
                    Assigned Technician: {booking.technician.name}
                    {booking.technician.phone ? ` • ${booking.technician.phone}` : ''}
                  </p>
                )}
              </div>

              <div className="text-left sm:text-right text-xs text-neutral-300 space-y-1">
                <p className="inline-flex items-center gap-1.5 sm:justify-end">
                  <MapPin className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                  {booking.centerName || 'CCCP Service Hub'}
                </p>
                <p className="inline-flex items-center gap-1.5 sm:justify-end block">
                  <Calendar className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                  {booking.date} • {booking.timeSlot || '10:00 AM'}
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-neutral-300">
                <span>
                  Stage {activeIndex + 1} of {STAGES.length}
                </span>
                <span>{progressPct}% Complete</span>
              </div>
              <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E5091B] rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* 9-Stage Timeline */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#171717]">
            9-Stage Service Progress
          </h3>
          <div className="space-y-3">
            {STAGES.map((stage, idx) => {
              const isDone = idx < activeIndex;
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={stage.title}
                  className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
                    isCurrent
                      ? 'border-[#E5091B] bg-red-50/40'
                      : isDone
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : 'border-[#F0F0F0] bg-[#FAFAFA]'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-[#E5091B] text-white'
                        : isDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#E5E5E5] text-[#777777]'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                    ) : isCurrent ? (
                      <Wrench className="w-4 h-4" strokeWidth={2} />
                    ) : (
                      <Clock className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-bold ${
                          isCurrent ? 'text-[#E5091B]' : isDone ? 'text-[#171717]' : 'text-[#888888]'
                        }`}
                      >
                        {idx + 1}. {stage.title}
                      </p>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isCurrent
                            ? 'bg-[#E5091B] text-white'
                            : isDone
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-neutral-200 text-neutral-500'
                        }`}
                      >
                        {isCurrent ? 'In Progress' : isDone ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-[#666666] mt-0.5">{stage.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <Link
            to="/bookings"
            className="px-5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
          >
            Back to My Bookings
          </Link>
          <Link
            to="/emergency"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-bold hover:bg-black"
          >
            <PhoneCall className="w-4 h-4" strokeWidth={1.75} />
            Need Help?
          </Link>
        </div>
      </div>
    </div>
  );
}
