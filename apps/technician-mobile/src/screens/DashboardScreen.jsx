import React from 'react';
import { Briefcase, Clock, CheckCircle2, IndianRupee } from 'lucide-react';
import { useTech } from '../store/techStore';

export default function DashboardScreen({ onNavigate, onOpenSubpage }) {
  const { data, toggleAvailability } = useTech();
  const { profile = {}, requests = [], jobs = [], earnings = [] } = data;

  const activeJobs = jobs.filter((j) => j.status !== 'Completed' && j.status !== 'Cancelled');
  const completedJobs = jobs.filter((j) => j.status === 'Completed');
  const totalEarned = earnings.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const isOnline = profile.availability === 'Available' || profile.isOnline;

  const stats = [
    { label: 'New Requests', value: requests.length, icon: Clock, action: () => onNavigate('jobs') },
    { label: 'Active Jobs', value: activeJobs.length, icon: Briefcase, action: () => onNavigate('jobs') },
    { label: 'Completed', value: completedJobs.length, icon: CheckCircle2, action: () => onNavigate('jobs') },
    { label: 'Earnings', value: `₹${totalEarned.toLocaleString('en-IN')}`, icon: IndianRupee, action: () => onOpenSubpage('earnings') },
  ];

  return (
    <div className="p-4 space-y-5">
      <div className="bg-neutral-900 text-white rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-neutral-300">Technician</p>
          <h2 className="text-lg font-bold mt-0.5">{profile.name || 'Field Technician'}</h2>
        </div>
        <button
          type="button"
          onClick={() => toggleAvailability && toggleAvailability()}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
            isOnline ? 'bg-emerald-500 text-white' : 'bg-neutral-700 text-neutral-200'
          }`}
        >
          {isOnline ? 'Online' : 'Offline'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              type="button"
              onClick={s.action}
              className="bg-white rounded-2xl border border-neutral-200 p-3.5 text-left flex items-center justify-between active:bg-neutral-50"
            >
              <div>
                <p className="text-[11px] font-semibold text-neutral-500 uppercase">{s.label}</p>
                <p className="text-lg font-extrabold text-neutral-900 mt-0.5">{s.value}</p>
              </div>
              <Icon className="w-5 h-5 text-neutral-700 shrink-0" strokeWidth={1.75} />
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-900">Active Assignments</h3>
          <button type="button" onClick={() => onNavigate('jobs')} className="text-xs font-semibold text-neutral-600">
            View All
          </button>
        </div>
        {activeJobs.length === 0 ? (
          <p className="text-xs text-neutral-500">No active jobs right now.</p>
        ) : (
          <div className="space-y-2">
            {activeJobs.slice(0, 3).map((j) => (
              <div key={j.id} className="p-3 rounded-xl bg-neutral-50 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-neutral-900">{j.serviceName || j.vehicle}</p>
                  <p className="text-neutral-500">{j.customerName} • {j.location || 'Workshop'}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 font-semibold">
                  {j.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
