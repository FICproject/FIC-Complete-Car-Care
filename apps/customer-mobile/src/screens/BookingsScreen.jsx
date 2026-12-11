import React, { useState } from 'react';
import { CalendarCheck, MapPin, CreditCard, X, CheckCircle2, Activity } from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const STAGES = [
  'Booking Confirmed',
  'Vehicle Picked Up',
  'Workshop Check-in',
  'Diagnostic Inspection',
  'Estimate Approved',
  'Service In Progress',
  'Quality Check',
  'Ready for Delivery',
  'Delivered',
];

export default function BookingsScreen() {
  const { bookings, cancelBooking, payBooking } = useCustomer();
  const [tab, setTab] = useState('active'); // 'active' | 'history'
  const [trackBooking, setTrackBooking] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [paidMsg, setPaidMsg] = useState('');

  const active = bookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status));
  const history = bookings.filter((b) => ['Completed', 'Cancelled'].includes(b.status));
  const list = tab === 'active' ? active : history;

  const handlePay = () => {
    if (!payTarget) return;
    if (payBooking) payBooking(payTarget.id);
    setPaidMsg(`Payment completed for ${payTarget.serviceName || 'Service'}.`);
    setPayTarget(null);
    setTimeout(() => setPaidMsg(''), 3500);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-2 gap-2 bg-neutral-200/70 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`py-2 rounded-lg text-xs font-semibold ${
            tab === 'active' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
          }`}
        >
          Active ({active.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`py-2 rounded-lg text-xs font-semibold ${
            tab === 'history' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
          }`}
        >
          History ({history.length})
        </button>
      </div>

      {paidMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          {paidMsg}
        </div>
      )}

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center">
          <CalendarCheck className="w-10 h-10 text-neutral-300 mx-auto mb-2" strokeWidth={1.75} />
          <p className="text-sm font-semibold text-neutral-800">No {tab} bookings</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-neutral-900">{b.serviceName || 'Car Service'}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {b.vehicleName || b.regNumber} • {b.date} {b.slot ? `• ${b.slot}` : ''}
                  </p>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800">
                  {b.status}
                </span>
              </div>

              {b.centerName && (
                <p className="text-xs text-neutral-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400" strokeWidth={1.75} />
                  {b.centerName}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setTrackBooking(b)}
                  className="flex-1 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Track Live
                </button>
                {b.status !== 'Cancelled' && b.paymentStatus !== 'Paid' && (
                  <button
                    type="button"
                    onClick={() => setPayTarget(b)}
                    className="px-3.5 py-2 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-800 flex items-center gap-1"
                  >
                    <CreditCard className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Pay
                  </button>
                )}
                {tab === 'active' && (
                  <button
                    type="button"
                    onClick={() => cancelBooking && cancelBooking(b.id)}
                    className="px-3 py-2 rounded-xl border border-neutral-200 text-xs font-semibold text-red-600"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 9-Stage Live Tracking Modal */}
      {trackBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-neutral-900">Live 9-Stage Tracking</h3>
                <p className="text-xs text-neutral-500">{trackBooking.serviceName}</p>
              </div>
              <button onClick={() => setTrackBooking(null)} className="p-1.5 rounded-lg bg-neutral-100">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="space-y-3">
              {STAGES.map((stage, idx) => {
                const done = idx <= 2;
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        done ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-400'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <span className={`text-xs font-medium ${done ? 'text-neutral-900 font-semibold' : 'text-neutral-400'}`}>
                      {stage}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-900">Complete Payment</h3>
              <button onClick={() => setPayTarget(null)} className="p-1.5 rounded-lg bg-neutral-100">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between">
              <span className="text-xs text-neutral-600">{payTarget.serviceName}</span>
              <span className="text-base font-bold text-neutral-900">
                ₹{Number(payTarget.price || 1999).toLocaleString('en-IN')}
              </span>
            </div>
            <button
              type="button"
              onClick={handlePay}
              className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
            >
              Pay Now (UPI / Card)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
