import React from 'react';
import {
  IndianRupee,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  Package,
} from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export default function ManageScreen({ activeSubpage, onOpenSubpage }) {
  const { data, logout, markAllNotificationsRead } = useFranchise();
  const { invoices = [], notifications = [], profile = {} } = data;
  const unread = notifications.filter((n) => !n.read).length;

  if (activeSubpage === 'finance') {
    const paid = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.total, 0);
    const pending = invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + i.total, 0);
    return (
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Total Revenue</p>
            <p className="text-lg font-bold text-neutral-900">₹{paid.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-white rounded-2xl border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Pending</p>
            <p className="text-lg font-bold text-neutral-900">₹{pending.toLocaleString('en-IN')}</p>
          </div>
        </div>
        {invoices.map((inv) => (
          <div key={inv.id} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-neutral-900">{inv.id}</p>
              <p className="text-xs text-neutral-500">{inv.customerName || 'Customer'}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-neutral-900">₹{Number(inv.total).toLocaleString('en-IN')}</p>
              <span className="text-[11px] font-semibold text-neutral-600">{inv.status}</span>
            </div>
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
          <p className="text-xs text-neutral-500 mt-1">{profile.businessName || 'CCCP Franchise Hub'}</p>
        </div>
      </div>
    );
  }

  const menu = [
    { id: 'finance', label: 'Finance & Invoices', icon: IndianRupee },
    { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'inventory', label: 'Inventory Alerts', icon: Package },
    { id: 'notifications', label: `Notifications${unread ? ` (${unread})` : ''}`, icon: Bell },
    { id: 'settings', label: 'Hub Settings & Profile', icon: Settings },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="bg-white rounded-2xl border border-neutral-200 p-4">
        <p className="text-base font-bold text-neutral-900">{profile.ownerName || 'Vikramaditya Rao'}</p>
        <p className="text-xs text-neutral-500">{profile.businessName || 'Indiranagar Hub'}</p>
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
