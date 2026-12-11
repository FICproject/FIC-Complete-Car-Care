import React, { useState } from 'react';
import { Search, CheckCircle2, XCircle, Wrench, UserPlus, RefreshCw, X, Phone } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export function ServiceBookingsPage() {
  const { data, updateBooking } = useFranchise();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [assignBooking, setAssignBooking] = useState(null);
  const [techSearch, setTechSearch] = useState('');
  const [selectedTechId, setSelectedTechId] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);

  const filtered = data.bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchesQ = !q || b.id.toLowerCase().includes(q) || b.customerName.toLowerCase().includes(q) || b.regNumber.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const handleReject = (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    updateBooking(rejectId, { status: 'Cancelled', rejectReason });
    setRejectId(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Service Bookings</h1>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Booking ID, Customer, or Registration..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-xl text-sm bg-white"
        >
          {['All', 'Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium text-[#0F172A]">{b.id}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600">{b.status}</span>
              </div>
              <p className="font-medium text-sm text-[#0F172A]">
                {b.customerName} ({b.mobile}) • {b.vehicleBrand} {b.vehicleModel} ({b.regNumber})
              </p>
              <p className="text-xs text-slate-500">
                {b.serviceCategory} • {b.date} at {b.time} • ₹{b.amount.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-slate-600">Complaint: {b.complaint}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {b.status === 'Pending' && (
                <>
                  <button
                    onClick={() => updateBooking(b.id, { status: 'Confirmed' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => setRejectId(b.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </>
              )}

              {b.status !== 'Pending' && b.status !== 'Cancelled' && (() => {
                const assignedTech = data.technicians.find((t) => t.id === b.technicianId);
                if (assignedTech) {
                  const initials = assignedTech.name.split(' ').map((n) => n[0]).join('').slice(0, 2);
                  return (
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100">
                        <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center">
                          {initials}
                        </span>
                        <span className="text-xs font-medium text-[#0F172A]">{assignedTech.name}</span>
                      </div>
                      {b.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAssignBooking(b);
                            setSelectedTechId(b.technicianId || '');
                            setTechSearch('');
                            setConfirmStep(false);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Reassign
                        </button>
                      )}
                    </div>
                  );
                }
                if (b.status === 'Confirmed' || b.status === 'Assigned') {
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setAssignBooking(b);
                        setSelectedTechId('');
                        setTechSearch('');
                        setConfirmStep(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-medium shadow-sm"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Assign Technician
                    </button>
                  );
                }
                return null;
              })()}
            </div>
          </div>
        ))}
      </div>

      {rejectId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleReject} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-medium text-[#0F172A]">Reject Booking {rejectId}</h3>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter mandatory rejection reason..."
              className="w-full p-3 border border-slate-200 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectId(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-medium">Confirm Reject</button>
            </div>
          </form>
        </div>
      )}

      {assignBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Assign Technician</h3>
                <p className="text-xs text-slate-500">
                  {assignBooking.id} • {assignBooking.customerName} • {assignBooking.vehicleBrand} {assignBooking.vehicleModel} ({assignBooking.regNumber})
                </p>
                <p className="text-[11px] text-slate-400">
                  {assignBooking.serviceCategory} • {assignBooking.date} at {assignBooking.time}
                </p>
              </div>
              <button type="button" onClick={() => setAssignBooking(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={techSearch}
                onChange={(e) => setTechSearch(e.target.value)}
                placeholder="Search technicians by name or specialization..."
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {data.technicians
                .filter((t) => {
                  const q = techSearch.toLowerCase();
                  return !q || t.name.toLowerCase().includes(q) || (t.specialization || '').toLowerCase().includes(q);
                })
                .map((t) => {
                  const isAvailable = t.availability === 'Available';
                  const isSelected = selectedTechId === t.id;
                  const initials = t.name.split(' ').map((n) => n[0]).join('').slice(0, 2);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        setSelectedTechId(t.id);
                        setConfirmStep(false);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        !isAvailable
                          ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'bg-blue-50 border-[#2563EB] ring-2 ring-[#2563EB]/20'
                          : 'bg-white border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-[#0F172A] truncate">{t.name}</p>
                            <span className="text-[10px] font-mono text-slate-400">{t.id}</span>
                          </div>
                          <p className="text-xs text-slate-500 truncate">{t.specialization || 'General Service'}</p>
                          <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {t.mobile || '+91 98450 11223'}</span>
                            <span>• {t.assignedJobs ?? 0} active jobs</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700'
                            : t.availability === 'Busy'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {t.availability}
                      </span>
                    </button>
                  );
                })}
            </div>

            {confirmStep && selectedTechId && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0F172A] flex items-center justify-between">
                <span>
                  Confirm assigning <strong>{data.technicians.find((t) => t.id === selectedTechId)?.name}</strong> to <strong>{assignBooking.id}</strong>?
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAssignBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedTechId}
                onClick={() => {
                  if (!confirmStep) {
                    setConfirmStep(true);
                    return;
                  }
                  updateBooking(assignBooking.id, { technicianId: selectedTechId, status: 'Assigned' });
                  setAssignBooking(null);
                  setConfirmStep(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] disabled:opacity-50 text-white text-xs font-semibold hover:bg-blue-700"
              >
                {confirmStep ? 'Yes, Assign Technician' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function JobManagementPage() {
  const { data, updateJob } = useFranchise();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewJob, setViewJob] = useState(null);

  const jobs = data.jobs || [];
  const kpis = [
    { label: 'Total Jobs', value: jobs.length, filter: 'All' },
    { label: 'Pending Jobs', value: jobs.filter((j) => j.status === 'Pending Assignment').length, filter: 'Pending Assignment' },
    { label: 'Assigned Jobs', value: jobs.filter((j) => j.status === 'Assigned').length, filter: 'Assigned' },
    { label: 'In Progress', value: jobs.filter((j) => j.status === 'In Progress').length, filter: 'In Progress' },
    { label: 'Pending Verification', value: jobs.filter((j) => j.status === 'Pending Verification').length, filter: 'Pending Verification' },
    { label: 'Completed Jobs', value: jobs.filter((j) => j.status === 'Closed' || j.status === 'Completed').length, filter: 'Closed' },
    { label: 'Cancelled Jobs', value: jobs.filter((j) => j.status === 'Cancelled').length, filter: 'Cancelled' },
  ];

  const filtered = jobs.filter((j) => {
    const q = search.trim().toLowerCase();
    const matchStatus = statusFilter === 'All' || j.status === statusFilter;
    const matchSearch =
      !q ||
      (j.id || '').toLowerCase().includes(q) ||
      (j.customer || '').toLowerCase().includes(q) ||
      (j.vehicle || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Job Management</h1>
        {(statusFilter !== 'All' || search) && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('All');
              setSearch('');
            }}
            className="text-xs font-semibold text-[#2563EB] hover:underline self-start"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => setStatusFilter(k.filter)}
            className={`text-left bg-white rounded-2xl border p-3.5 shadow-sm transition-all ${
              statusFilter === k.filter ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20' : 'border-slate-200'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-500 truncate">{k.label}</p>
            <p className="text-xl font-extrabold text-[#0F172A] mt-1">{k.value}</p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Job ID, customer name, or vehicle..."
          className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Pending Assignment">Pending Assignment</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Pending Verification">Pending Verification</option>
          <option value="Closed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="p-3.5">Job ID</th>
                <th className="p-3.5">Customer & Vehicle</th>
                <th className="p-3.5">Service</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Progress</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((j) => (
                <tr key={j.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-mono font-bold text-[#0F172A]">{j.id}</td>
                  <td className="p-3.5">
                    <p className="font-semibold text-[#0F172A]">{j.customer}</p>
                    <p className="text-[11px] text-slate-500">{j.vehicle}</p>
                  </td>
                  <td className="p-3.5 text-slate-600">{j.service}</td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-600">
                      {j.status}
                    </span>
                  </td>
                  <td className="p-3.5 font-semibold text-[#0F172A]">{j.progress}%</td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewJob(j)}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                      >
                        View Details
                      </button>
                      {j.status === 'Pending Verification' && (
                        <button
                          type="button"
                          onClick={() => updateJob(j.id, { status: 'Closed', reportStatus: 'Approved' })}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium"
                        >
                          Approve & Close
                        </button>
                      )}
                      {j.status !== 'Closed' && (
                        <button
                          type="button"
                          onClick={() => updateJob(j.id, { status: 'In Progress', progress: Math.min(100, j.progress + 25) })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0F172A] text-white text-xs font-medium"
                        >
                          <Wrench className="w-3.5 h-3.5" /> Advance
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {viewJob && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0F172A]">{viewJob.id} — {viewJob.service}</h3>
              <button type="button" onClick={() => setViewJob(null)} className="text-slate-500 font-bold">✕</button>
            </div>
            <p><span className="text-slate-500">Customer:</span> <span className="font-semibold">{viewJob.customer}</span></p>
            <p><span className="text-slate-500">Vehicle:</span> <span className="font-semibold">{viewJob.vehicle}</span></p>
            <p><span className="text-slate-500">Status:</span> <span className="font-semibold">{viewJob.status} ({viewJob.progress}%)</span></p>
          </div>
        </div>
      )}
    </div>
  );
}
