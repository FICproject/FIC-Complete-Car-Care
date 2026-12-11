import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { useTech } from '../store/techStore';

export default function ScheduleScreen() {
  const { data } = useTech();
  const { schedule = [], jobs = [] } = data;
  const items = schedule.length > 0 ? schedule : jobs;

  return (
    <div className="p-4 space-y-3">
      <h2 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
        <Calendar className="w-4 h-4" strokeWidth={1.75} /> Assigned Schedule
      </h2>
      {items.length === 0 ? (
        <p className="text-xs text-neutral-500 text-center py-8">No scheduled jobs.</p>
      ) : (
        items.map((item, idx) => (
          <div key={item.id || idx} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-neutral-900">{item.serviceName || item.title || item.vehicle}</p>
              <p className="text-xs text-neutral-500">{item.customerName || 'Workshop Shift'}</p>
            </div>
            <span className="text-xs font-semibold text-neutral-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" strokeWidth={1.75} /> {item.slot || item.time || '10:00 AM'}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
