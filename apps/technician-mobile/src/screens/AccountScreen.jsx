import React from 'react';
import { IndianRupee, Bell, User, Settings, LogOut, ChevronRight } from 'lucide-react';
import { useTech } from '../store/techStore';

export default function AccountScreen({ activeSubpage, onOpenSubpage }) {
  const { data, logout, markAllNotificationsRead } = useTech();
  const { profile = {}, earnings = [], notifications = [] } = data;
  const unread = notifications.filter((n) => !n.read).length;

  if (activeSubpage === 'earnings') {
    const total = earnings.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    return (
      <div className="p-4 space-y-3">
        <div className="bg-neutral-900 text-white rounded-2xl p-4">
          <p className="text-xs text-neutral-300">Total Earnings</p>
          <p className="text-2xl font-bold mt-0.5">₹{total.toLocaleString('en-IN')}</p>
        </div>
        {earnings.map((e, i) => (
          <div key={e.id || i} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-neutral-900">{e.jobName || e.serviceName || 'Completed Job'}</p>
              <p className="text-xs text-neutral-500">{e.date || 'Paid'}</p>
            </div>
            <span className="text-sm font-bold text-neutral-900">₹{Number(e.amount || 0).toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
    );
  }

  if (activeSubpage === 'notifications') {
    return (
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-semibold text-neutral-500">{unread} unread</span>
          {unread > 0 && (
            <button type="button" onClick={markAllNotificationsRead} className="text-xs font-semibold text-neutral-900">
              Mark all read
            </button>
          )}
        </div>
        {notifications.map((n) => (
          <div key={n.id} className="bg-white rounded-2xl border border-neutral-200 p-4">
            <p className="text-sm font-semibold text-neutral-900">{n.title || 'Alert'}</p>
            <p className="text-xs text-neutral-600 mt-0.5">{n.message}</p>
          </div>
        ))}
      </div>
    );
  }

  if (activeSubpage) {
    return (
      <div className="p-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-5">
          <p className="text-sm font-bold text-neutral-900 capitalize">{activeSubpage}</p>
          <p className="text-xs text-neutral-500 mt-1">{profile.name || 'Field Technician'} • {profile.specialty || 'Multi-Brand'}</p>
        </div>
      </div>
    );
  }

  const menu = [
    { id: 'earnings', label: 'Earnings & Payments', icon: IndianRupee },
    { id: 'notifications', label: `Notifications${unread ? ` (${unread})` : ''}`, icon: Bell },
    { id: 'profile', label: 'Profile & Skills', icon: User },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="bg-white rounded-2xl border border-neutral-200 p-4">
        <p className="text-base font-bold text-neutral-900">{profile.name || 'Field Technician'}</p>
        <p className="text-xs text-neutral-500">{profile.email || 'tech@cccp.in'}</p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100">
        {menu.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onOpenSubpage(m.id)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-neutral-800">
                <Icon className="w-4 h-4 text-neutral-500" strokeWidth={1.75} />
                {m.label}
              </span>
              <ChevronRight className="w-4 h-4 text-neutral-400" strokeWidth={1.75} />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={logout}
        className="w-full py-3 rounded-2xl bg-white border border-neutral-200 text-red-600 text-sm font-semibold flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" strokeWidth={1.75} /> Logout
      </button>
    </div>
  );
}
