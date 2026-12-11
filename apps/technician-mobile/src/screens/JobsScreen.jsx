import React, { useState } from 'react';
import { MapPin, Phone, CheckCircle2, XCircle, Navigation, Wrench } from 'lucide-react';
import { useTech } from '../store/techStore';

const NEXT_STATUS = {
  Accepted: 'On the Way',
  'On the Way': 'Arrived',
  Arrived: 'In Progress',
  'In Progress': 'Completed',
};

export default function JobsScreen() {
  const { data, acceptRequest, rejectRequest, updateJobStatus } = useTech();
  const { requests = [], jobs = [] } = data;
  const [tab, setTab] = useState('active'); // 'requests' | 'active' | 'history'

  const activeJobs = jobs.filter((j) => j.status !== 'Completed' && j.status !== 'Cancelled');
  const historyJobs = jobs.filter((j) => j.status === 'Completed' || j.status === 'Cancelled');

  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-3 gap-1.5 bg-neutral-200/70 p-1 rounded-xl">
        {[
          { id: 'requests', label: `Requests (${requests.length})` },
          { id: 'active', label: `Active (${activeJobs.length})` },
          { id: 'history', label: `History (${historyJobs.length})` },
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

      {tab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <p className="text-xs text-neutral-500 text-center py-8">No new job requests.</p>
          ) : (
            requests.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-bold text-neutral-900">{r.serviceName || 'Service Request'}</p>
                    <p className="text-xs text-neutral-500">{r.customerName} • {r.vehicle}</p>
                    <p className="text-xs text-neutral-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} /> {r.location}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => acceptRequest && acceptRequest(r.id)}
                    className="flex-1 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectRequest && rejectRequest(r.id)}
                    className="px-4 py-2 rounded-xl border border-neutral-200 text-red-600 text-xs font-semibold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'active' && (
        <div className="space-y-3">
          {activeJobs.length === 0 ? (
            <p className="text-xs text-neutral-500 text-center py-8">No active jobs.</p>
          ) : (
            activeJobs.map((j) => {
              const nextStatus = NEXT_STATUS[j.status] || 'Completed';
              return (
                <div key={j.id} className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                        <Wrench className="w-4 h-4" strokeWidth={1.75} /> {j.serviceName || j.vehicle}
                      </p>
                      <p className="text-xs text-neutral-500">{j.customerName} • {j.vehicle}</p>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-neutral-100">
                      {j.status}
                    </span>
                  </div>

                  {j.location && (
                    <p className="text-xs text-neutral-600 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-neutral-400" strokeWidth={1.75} />
                      {j.location}
                    </p>
                  )}

                  <div className="flex gap-2 pt-2 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => updateJobStatus && updateJobStatus(j.id, nextStatus)}
                      className="flex-1 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold"
                    >
                      Mark: {nextStatus}
                    </button>
                    {j.location && (
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(j.location)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl border border-neutral-200 text-neutral-800"
                        aria-label="Navigate"
                      >
                        <Navigation className="w-4 h-4" strokeWidth={1.75} />
                      </a>
                    )}
                    {j.phone && (
                      <a
                        href={`tel:${j.phone}`}
                        className="p-2 rounded-xl border border-neutral-200 text-neutral-800"
                        aria-label="Call Customer"
                      >
                        <Phone className="w-4 h-4" strokeWidth={1.75} />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-2.5">
          {historyJobs.map((j) => (
            <div key={j.id} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-neutral-900">{j.serviceName || j.vehicle}</p>
                <p className="text-xs text-neutral-500">{j.customerName} • {j.date || 'Completed'}</p>
              </div>
              <span className="text-xs font-semibold text-neutral-600">{j.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
