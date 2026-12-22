import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Wrench,
  CheckCircle2,
  XCircle,
  Users,
  IndianRupee,
  AlertTriangle,
  Bell,
} from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export default function DashboardPage() {
  const { data } = useFranchise();
  const { bookings, jobs, technicians, inventory, invoices, notifications, emergencyBookings = [], kpis = {} } = data;

  const totalRevenue = Number(kpis.revenue ?? invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.total, 0));
  const pendingPayments = Number(kpis.pendingPayments ?? invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + i.total, 0));
  const lowStock = inventory.filter((p) => p.qty <= p.minQty);

  const stats = [
    { label: 'Total Bookings', value: Number(kpis.totalBookings ?? bookings.length), icon: CalendarCheck, to: '/franchise/bookings', badge: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600', activeBadge: 'bg-indigo-600 text-white' },
    { label: 'Pending Bookings', value: Number(kpis.pendingBookings ?? bookings.filter((b) => b.status === 'Pending').length), icon: Clock, to: '/franchise/bookings', badge: 'bg-amber-50 text-amber-600 group-hover:bg-amber-500', activeBadge: 'bg-amber-500 text-white' },
    { label: 'Active Services', value: Number(kpis.activeJobs ?? jobs.filter((j) => j.status === 'In Progress').length), icon: Wrench, to: '/franchise/jobs', badge: 'bg-sky-50 text-sky-600 group-hover:bg-sky-600', activeBadge: 'bg-sky-600 text-white' },
    { label: 'Completed Services', value: Number(kpis.completedJobs ?? bookings.filter((b) => b.status === 'Completed').length), icon: CheckCircle2, to: '/franchise/bookings', badge: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600', activeBadge: 'bg-emerald-600 text-white' },
    { label: 'Cancelled Bookings', value: Number(kpis.cancelledBookings ?? bookings.filter((b) => b.status === 'Cancelled').length), icon: XCircle, to: '/franchise/bookings', badge: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600', activeBadge: 'bg-rose-600 text-white' },
    { label: 'Available Technicians', value: `${Number(kpis.availableTechnicians ?? technicians.filter((t) => t.availability === 'Available').length)}/${Number(kpis.totalTechnicians ?? technicians.length)}`, icon: Users, to: '/franchise/technicians', badge: 'bg-violet-50 text-violet-600 group-hover:bg-violet-600', activeBadge: 'bg-violet-600 text-white' },
    { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: IndianRupee, to: '/franchise/finance', badge: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600', activeBadge: 'bg-emerald-600 text-white' },
    { label: 'Pending Payments', value: `₹${pendingPayments.toLocaleString('en-IN')}`, icon: IndianRupee, to: '/franchise/payments', badge: 'bg-amber-50 text-amber-600 group-hover:bg-amber-500', activeBadge: 'bg-amber-500 text-white' },
    { label: 'Low Stock Alerts', value: lowStock.length, icon: AlertTriangle, to: '/franchise/inventory', badge: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600', activeBadge: 'bg-rose-600 text-white' },
    { label: 'Emergency Bookings', value: Number(kpis.emergencyBookings ?? emergencyBookings.length), icon: AlertTriangle, to: '/franchise/emergency-bookings', badge: 'bg-red-50 text-red-600 group-hover:bg-red-600', activeBadge: 'bg-red-600 text-white' },
  ];

  return (
    <div className="space-y-6" style={{ fontFamily: "'Poppins', 'Inter', system-ui, sans-serif" }}>
      <div className="rounded-2xl bg-gradient-to-r from-[#1E293B] to-[#5B4BDB] text-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Franchise Dashboard</h1>
          <p className="text-sm font-medium text-[#F8FAFC] mt-1">
            {data.profile.businessName} • Real-time operations overview
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-medium text-white self-start sm:self-auto shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          Hub Online
        </span>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              to={s.to}
              style={{ animationDelay: `${idx * 45}ms` }}
              className="animate-card-enter group bg-white hover:bg-white rounded-2xl border border-[#E2E8F0] shadow-sm hover:shadow-md p-5 hover:border-slate-300 active:scale-[0.98] transition-all flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider font-normal text-slate-500">{s.label}</p>
                <p className="text-2xl font-extrabold tracking-tight text-[#0F172A] mt-1">{s.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${s.activeBadge}`}>
                <Icon className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Today's Appointments & Active Services */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-[#0F172A] text-sm">Today's Appointments</h2>
            <Link to="/franchise/bookings" className="text-xs font-medium text-[#3978D5] hover:underline">
              View All
            </Link>
          </div>
          {bookings.slice(0, 3).map((b) => (
            <div key={b.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex justify-between items-center text-xs">
              <div>
                <p className="font-medium text-[#1E293B]">{b.id} • {b.customerName}</p>
                <p className="text-slate-500">{b.vehicleBrand} {b.vehicleModel} ({b.regNumber}) • {b.time}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#EAF4FF] text-[#3978D5] font-medium">{b.status}</span>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE8F5] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-[#1E293B] text-sm">Active Services</h2>
            <Link to="/franchise/jobs" className="text-xs font-medium text-[#3978D5] hover:underline">
              Manage Jobs
            </Link>
          </div>
          {jobs.map((j) => (
            <div key={j.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
              <div className="flex justify-between font-medium text-[#1E293B]">
                <span>{j.id} • {j.vehicle}</span>
                <span className="text-[#3978D5]">{j.progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-[#3978D5] rounded-full" style={{ width: `${j.progress}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technician Availability, Inventory Alerts & Notifications */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-[#DCE8F5] p-5 space-y-3">
          <h2 className="font-medium text-[#1E293B] text-sm">Technician Availability</h2>
          {technicians.map((t) => (
            <div key={t.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50">
              <div>
                <p className="font-medium text-[#1E293B]">{t.name}</p>
                <p className="text-slate-500">{t.specialization}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full font-medium ${t.availability === 'Available' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {t.availability}
              </span>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE8F5] p-5 space-y-3">
          <h2 className="font-medium text-[#1E293B] text-sm">Inventory Alerts</h2>
          {lowStock.map((p) => (
            <div key={p.id} className="p-2.5 rounded-xl bg-[#EAF4FF] border border-red-100 text-xs flex justify-between items-center">
              <div>
                <p className="font-medium text-[#1E293B]">{p.name}</p>
                <p className="text-red-600">Min: {p.minQty} • Left: {p.qty}</p>
              </div>
              <Link to="/franchise/inventory" className="font-medium text-[#3978D5] hover:underline">Restock</Link>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE8F5] p-5 space-y-3">
          <h2 className="font-medium text-[#1E293B] text-sm flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#3978D5]" /> Recent Notifications
          </h2>
          {notifications.slice(0, 3).map((n) => (
            <Link key={n.id} to={n.to} className="block p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs">
              <p className="font-medium text-[#1E293B]">{n.title}</p>
              <p className="text-slate-500">{n.message}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
