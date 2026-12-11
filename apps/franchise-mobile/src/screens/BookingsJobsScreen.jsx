import React, { useState } from 'react';
import { Search, UserPlus, CheckCircle2, XCircle, AlertTriangle, Wrench } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export default function BookingsJobsScreen({ initialTab = 'bookings' }) {
  const { data, updateBookingStatus, assignTechnicianToBooking, updateEmergencyStatus } = useFranchise();
  const { bookings = [], jobs = [], technicians = [], emergencyBookings = [] } = data;
  const [tab, setTab] = useState(initialTab); // 'bookings' | 'jobs' | 'emergency'
  const [search, setSearch] = useState('');
  const [assignTarget, setAssignTarget] = useState(null);

  const q = search.trim().toLowerCase();

  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-3 gap-1.5 bg-neutral-200/70 p-1 rounded-xl">
        {[
          { id: 'bookings', label: `Bookings (${bookings.length})` },
          { id: 'jobs', label: `Jobs (${jobs.length})` },
          { id: 'emergency', label: `SOS (${emergencyBookings.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 rounded-lg text-xs font-semibold ${
              tab === t.id ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ID, customer, vehicle..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm"
        />
      </div>

      {tab === 'bookings' && (
        <div className="space-y-3">
          {bookings
            .filter((b) => !q || (b.customerName || '').toLowerCase().includes(q) || (b.id || '').toLowerCase().includes(q))
            .map((b) => (
              <div key={b.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-bold text-neutral-900">{b.customerName || b.id}</p>
                    <p className="text-xs text-neutral-500">{b.vehicleName || b.regNumber} • {b.serviceName}</p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-800">
                    {b.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-100">
                  {b.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateBookingStatus && updateBookingStatus(b.id, 'Confirmed')}
                        className="px-3 py-1.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => updateBookingStatus && updateBookingStatus(b.id, 'Cancelled')}
                        className="px-3 py-1.5 rounded-xl border border-neutral-200 text-red-600 text-xs font-semibold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> Reject
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setAssignTarget(b)}
                    className="px-3 py-1.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-800 flex items-center gap-1"
                  >
                    <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} /> Assign Tech
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {tab === 'jobs' && (
        <div className="space-y-3">
          {jobs
            .filter((j) => !q || (j.vehicle || j.id || '').toLowerCase().includes(q))
            .map((j) => (
              <div key={j.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4" strokeWidth={1.75} /> {j.id} • {j.vehicle}
                  </p>
                  <span className="text-xs font-semibold text-neutral-600">{j.progress || 0}%</span>
                </div>
                <p className="text-xs text-neutral-500">Technician: {j.technician || 'Unassigned'} • {j.status}</p>
              </div>
            ))}
        </div>
      )}

      {tab === 'emergency' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-xl border border-neutral-200 p-3">
              <p className="text-[11px] text-neutral-500 font-semibold">Total Emergency</p>
              <p className="text-lg font-bold text-neutral-900">{emergencyBookings.length}</p>
            </div>
            <div className="bg-red-50 rounded-xl border border-red-200 p-3">
              <p className="text-[11px] text-red-600 font-semibold">New Requests</p>
              <p className="text-lg font-bold text-red-700">{emergencyBookings.filter((e) => e.status === 'New').length}</p>
            </div>
          </div>

          {emergencyBookings.map((e) => (
            <div key={e.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-red-600" strokeWidth={1.75} />
                    {e.serviceType || e.category}
                  </p>
                  <p className="text-xs text-neutral-500">{e.customerName} • {e.vehicleName}</p>
                  <p className="text-xs text-neutral-500">{e.location}</p>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-neutral-100">{e.status}</span>
              </div>
              {e.status === 'New' && updateEmergencyStatus && (
                <button
                  type="button"
                  onClick={() => updateEmergencyStatus(e.id, 'Accepted')}
                  className="w-full py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold"
                >
                  Accept Emergency Request
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-neutral-900">Assign Technician</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {technicians.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (assignTechnicianToBooking) assignTechnicianToBooking(assignTarget.id, t.id);
                    setAssignTarget(null);
                  }}
                  className="w-full p-3 rounded-xl border border-neutral-200 flex items-center justify-between text-left"
                >
                  <span className="text-sm font-semibold text-neutral-900">{t.name}</span>
                  <span className="text-xs text-neutral-500">{t.availability}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAssignTarget(null)}
              className="w-full py-2.5 rounded-xl border border-neutral-200 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
