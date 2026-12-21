import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, ClipboardList, CheckCircle2, IndianRupee, Clock, Calendar, Bell } from 'lucide-react';
import { useTech } from '../store/techStore';

export default function TechDashboard() {
  const { state, updateState } = useTech();
  const { technician, requests, jobs, payments, notifications } = state;

  const newReqs = requests.filter((r) => r.status === 'New').length;
  const assignedReqs = requests.filter((r) => r.status === 'Assigned').length;
  const acceptedJobs = jobs.filter((j) => j.status === 'Accepted').length;
  const inProgressJobs = jobs.filter((j) => j.status === 'In Progress').length;
  const completedJobs = jobs.filter((j) => j.status === 'Completed').length;
  const totalEarnings = payments.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.netPayable, 0);
  const pendingPay = payments.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.netPayable, 0);

  return (
    <div className="space-y-6">
      <div
        className="text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ background: 'linear-gradient(90deg, #046C4E 0%, #058A5E 100%)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold text-white">Welcome, {technician.name}</h1>
          <p className="text-xs text-white/85 mt-1">
            {technician.id} • {technician.city} • Working Hours: {technician.workingHours}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              updateState((prev) => ({
                ...prev,
                technician: { ...prev.technician, available: !prev.technician.available },
              }))
            }
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              technician.available ? 'bg-[#EA6B26] text-white' : 'bg-white/15 text-white/80'
            }`}
          >
            {technician.available ? 'Available for Jobs' : 'Unavailable'}
          </button>
          <Link to="/jobs" className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-white text-xs font-semibold">
            View My Jobs
          </Link>
          <Link to="/schedule" className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-white text-xs font-semibold">
            Manage Schedule
          </Link>
        </div>
      </div>

      {/* 5 Essential KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Earnings', value: `₹${totalEarnings.toLocaleString()}`, icon: IndianRupee, to: '/earnings', cardClass: 'bg-[#FFF8F1] border-[#FDE6D2]', iconBox: 'bg-[#EA6B26] text-white' },
          { label: 'Total Jobs', value: jobs.length, icon: Wrench, to: '/jobs', cardClass: 'bg-[#ECFDF5] border-[#A7F3D0]', iconBox: 'bg-[#0D9488] text-white' },
          { label: 'New Requests', value: newReqs, icon: ClipboardList, to: '/requests', cardClass: 'bg-[#F0FDFA] border-[#CCFBF1]', iconBox: 'bg-[#0D9488] text-white' },
          { label: 'In Progress', value: inProgressJobs, icon: Clock, to: '/jobs', cardClass: 'bg-[#FFF8F1] border-[#FDE6D2]', iconBox: 'bg-[#EA6B26] text-white' },
          { label: 'Completed', value: completedJobs, icon: CheckCircle2, to: '/jobs', cardClass: 'bg-[#F0FDFA] border-[#CCFBF1]', iconBox: 'bg-[#0D9488] text-white' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              to={s.to}
              className={`${s.cardClass} rounded-2xl border p-5 shadow-sm cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-3`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-600">{s.label}</p>
                <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{s.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${s.iconBox}`}>
                <Icon className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-[#1E293B]">Active & Today's Work</h2>
            <Link to="/jobs" className="text-xs font-semibold text-[#058A5E]">All Jobs</Link>
          </div>
          {jobs.slice(0, 3).map((j) => (
            <div key={j.id} className="p-4 rounded-xl border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#1E293B]">{j.id}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F0FDFA] text-[#0F766E] text-xs font-semibold">{j.status}</span>
                </div>
                <p className="font-semibold text-sm text-[#1E293B] mt-1">{j.vehicle} — {j.category}</p>
                <p className="text-xs text-[#64748B]">{j.customerName} • {j.appointment}</p>
              </div>
              <Link to={`/jobs/${j.id}`} className="shrink-0 whitespace-nowrap min-w-[100px] text-center justify-center inline-flex items-center px-3.5 py-2 rounded-xl bg-[#058A5E] hover:bg-[#047857] text-white text-xs font-semibold transition-colors">
                Open Job
              </Link>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-[#1E293B] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#EA6B26]" /> Recent Notifications
            </h2>
            <Link to="/notifications" className="text-xs font-semibold text-[#058A5E]">View All</Link>
          </div>
          {notifications.slice(0, 4).map((n) => (
            <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <p className="font-bold text-[#0B1F3A]">{n.title}</p>
              <p className="text-slate-600 mt-0.5">{n.message}</p>
              <p className="text-[10px] text-slate-400 mt-1">{n.time}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
