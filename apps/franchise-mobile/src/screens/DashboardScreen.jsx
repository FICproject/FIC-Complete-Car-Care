import React from 'react';
import {
  CalendarCheck,
  Clock,
  Wrench,
  CheckCircle2,
  XCircle,
  Users,
  IndianRupee,
  AlertTriangle,
} from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export default function DashboardScreen({ onNavigate, onOpenSubpage }) {
  const { data } = useFranchise();
  const { bookings, jobs, technicians, inventory, invoices, emergencyBookings = [] } = data;

  const totalRevenue = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.total, 0);
  const pendingPayments = invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + i.total, 0);
  const lowStock = inventory.filter((p) => p.qty <= p.minQty);

  const stats = [
    { label: 'Total Bookings', value: bookings.length, icon: CalendarCheck, action: () => onNavigate('bookings') },
    { label: 'Pending Bookings', value: bookings.filter((b) => b.status === 'Pending').length, icon: Clock, action: () => onNavigate('bookings') },
    { label: 'Active Services', value: jobs.filter((j) => j.status === 'In Progress').length, icon: Wrench, action: () => onNavigate('bookings') },
    { label: 'Completed', value: bookings.filter((b) => b.status === 'Completed').length, icon: CheckCircle2, action: () => onNavigate('bookings') },
    { label: 'Cancelled', value: bookings.filter((b) => b.status === 'Cancelled').length, icon: XCircle, action: () => onNavigate('bookings') },
    { label: 'Technicians', value: `${technicians.filter((t) => t.availability === 'Available').length}/${technicians.length}`, icon: Users, action: () => onNavigate('operations') },
    { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: IndianRupee, action: () => onOpenSubpage('finance') },
    { label: 'Pending Pay', value: `₹${pendingPayments.toLocaleString('en-IN')}`, icon: IndianRupee, action: () => onOpenSubpage('finance') },
    { label: 'Low Stock', value: lowStock.length, icon: AlertTriangle, action: () => onOpenSubpage('inventory') },
    { label: 'Emergency', value: emergencyBookings.length, icon: AlertTriangle, action: () => onNavigate('emergency') },
  ];

  return (
    <div className="p-4 space-y-5">
      <div className="bg-neutral-900 text-white rounded-2xl p-4">
        <p className="text-xs text-neutral-300">Live Hub Operations</p>
        <h2 className="text-lg font-bold mt-0.5">{data.profile?.businessName || 'Franchise Hub'}</h2>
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

      {/* Today's Appointments */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-900">Recent Bookings</h3>
          <button type="button" onClick={() => onNavigate('bookings')} className="text-xs font-semibold text-neutral-600">
            View All
          </button>
        </div>
        <div className="space-y-2.5">
          {bookings.slice(0, 3).map((b) => (
            <div key={b.id} className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 text-xs">
              <div>
                <p className="font-bold text-neutral-900">{b.customerName || b.id}</p>
                <p className="text-neutral-500">{b.vehicleName || b.regNumber} • {b.slot || b.date}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white border border-neutral-200 font-semibold text-neutral-800">
                {b.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
