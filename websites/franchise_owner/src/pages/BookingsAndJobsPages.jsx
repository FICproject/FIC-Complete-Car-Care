import React, { useState } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  UserPlus,
  RefreshCw,
  X,
  Phone,
  Eye,
  Car,
  Wrench,
  MapPin,
  FileText,
  Truck,
} from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Customer Cancelled': 'bg-red-50 text-red-700 border-red-200',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
  'QC Pending': 'bg-purple-50 text-purple-700 border-purple-200',
  'QC Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'QC Rejected': 'bg-rose-50 text-rose-700 border-rose-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function ServiceBookingsPage() {
  const { data, acceptBooking, rejectBooking, updateBooking, deliverBooking, refreshLiveData, loadingLive } = useFranchise();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [assignBooking, setAssignBooking] = useState(null);
  const [viewBooking, setViewBooking] = useState(null);
  const [techSearch, setTechSearch] = useState('');
  const [selectedTechId, setSelectedTechId] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');

  const filtered = data.bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      b.id.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.regNumber.toLowerCase().includes(q) ||
      b.serviceCategory.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const handleAccept = async (booking) => {
    setBusyId(booking.id);
    setActionError('');
    try {
      await acceptBooking(booking.backendId || booking.id);
    } catch (err) {
      setActionError(err.message || 'Failed to accept booking');
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    setActionError('');
    try {
      await rejectBooking(rejectId, rejectReason.trim());
      setRejectId(null);
      setRejectReason('');
    } catch (err) {
      setActionError(err.message || 'Failed to reject booking');
    }
  };

  const handleDeliver = async (booking) => {
    setBusyId(booking.id);
    setActionError('');
    try {
      await deliverBooking(booking.backendId || booking.id);
    } catch (err) {
      setActionError(err.message || 'Failed to mark delivered');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Service Bookings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live bookings locked to your workshop. Assign technicians and track estimates & QC status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshLiveData()}
          disabled={loadingLive}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          Refresh Bookings
        </button>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Booking ID, Customer, Vehicle Reg No, or Service..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-xl text-sm bg-white"
        >
          {['All', 'Pending', 'Confirmed', 'Assigned', 'In Progress', 'QC Pending', 'QC Approved', 'Completed', 'Cancelled'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-semibold">
                <tr>
                  <th className="px-4 py-3">S.NO</th>
                  <th className="px-4 py-3">BOOKING ID &amp; MODE</th>
                  <th className="px-4 py-3">CUSTOMER</th>
                  <th className="px-4 py-3">VEHICLE</th>
                  <th className="px-4 py-3">SERVICE &amp; SLOT</th>
                  <th className="px-4 py-3">AMOUNT</th>
                  <th className="px-4 py-3">PAYMENT STATUS</th>
                  <th className="px-4 py-3">STATUS</th>
                  <th className="px-4 py-3 text-right">TECHNICIAN &amp; ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                      No service bookings found
                    </td>
                  </tr>
                ) : (
                  filtered.map((b, idx) => {
                    const assignedTech = data.technicians.find((t) => (t.id && t.id === b.technicianId) || (t._id && t._id === b.technicianId) || (t.techCode && t.techCode === b.technicianCode));
                    const techName = b.technicianName || b.assignedTechnician?.name || b.assignedTechId?.name || b.technician?.name || assignedTech?.name || '';
                    const techCode = b.technicianCode || b.assignedTechnician?.techCode || b.assignedTechId?.employeeCode || b.assignedTechId?.techCode || assignedTech?.techCode || '';
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 font-semibold text-slate-500 tabular-nums">{idx + 1}</td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono font-bold text-[#0F172A]">{b.id}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {b.deliveryMode === 'doorstep' ? 'Doorstep Pickup' : 'In-Bay Shop Visit'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0F172A]">{b.customerName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{b.mobile}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0F172A]">{b.vehicleBrand} {b.vehicleModel}</p>
                          <p className="font-mono text-[11px] text-slate-500 mt-0.5">{b.regNumber} • {b.fuelType}</p>
                        </td>
                        <td className="px-4 py-3.5 max-w-[240px]">
                          <p className="font-semibold text-[#0F172A] line-clamp-2">{b.serviceCategory}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{b.date} • {b.time}</p>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                          {(() => {
                            const total = Number(b.totalAmount || b.amount || 0);
                            const paid = Number(b.advancePaid ?? b.paidAmount ?? 0);
                            const due = Number(b.balanceDue ?? b.remainingAmount ?? Math.max(0, total - paid));
                            return (
                              <div className="space-y-0.5">
                                <p className="font-bold text-[#0F172A]">Total: ₹{total.toLocaleString('en-IN')}</p>
                                <p className="text-[11px] font-semibold text-emerald-700">Paid: ₹{paid.toLocaleString('en-IN')}</p>
                                <p className="text-[11px] text-slate-500">Due: ₹{due.toLocaleString('en-IN')}</p>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {(() => {
                            const total = Number(b.totalAmount || b.amount || 0);
                            const paid = Number(b.advancePaid ?? b.paidAmount ?? 0);
                            const due = Number(b.balanceDue ?? b.remainingAmount ?? Math.max(0, total - paid));
                            const pStatus = String(b.paymentStatus || '');
                            const isFullPaid = (due === 0 && total > 0) || pStatus.toLowerCase() === 'paid';
                            const isAdvance = !isFullPaid && ((paid > 0 && due > 0) || pStatus.toLowerCase().includes('advance'));
                            return (
                              <span
                                className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${
                                  isFullPaid
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : isAdvance
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {isFullPaid ? 'Paid' : isAdvance ? '25% Advance Paid' : 'Pending'}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${STATUS_BADGE[b.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {['booked', 'pending', 'awaiting_payment'].includes(b.rawStatus) && (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyId === b.id}
                                  onClick={() => handleAccept(b)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === b.id}
                                  onClick={() => {
                                    setRejectId(b.backendId || b.id);
                                    setRejectReason('');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-[11px] font-semibold cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            {(techName || b.status === 'Assigned' || b.status === 'Technician Assigned') ? (
                              <div className="inline-flex items-center gap-1.5">
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 truncate max-w-[160px]">
                                  {techName || b.assignedTechId?.name || 'Technician'}{techCode ? ` (${techCode})` : ''}
                                </span>
                                {!['Completed', 'Cancelled', 'Customer Cancelled'].includes(b.status) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssignBooking(b);
                                    setSelectedTechId(b.assignedTechId?._id || b.assignedTechId || '');
                                    setTechSearch('');
                                    setConfirmStep(false);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-semibold text-[#2563EB] cursor-pointer"
                                >
                                  <UserPlus className="w-3 h-3" strokeWidth={1.75} />
                                  Reassign
                                </button>
                                )}
                              </div>
                            ) : !['Completed', 'Cancelled', 'Customer Cancelled'].includes(b.status) ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setAssignBooking(b);
                                  setSelectedTechId('');
                                  setTechSearch('');
                                  setConfirmStep(false);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} /> Assign Technician
                              </button>
                            ) : null}
                            {b.rawStatus === 'qc_approved' && (
                              <button
                                type="button"
                                disabled={busyId === b.id}
                                onClick={() => handleDeliver(b)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                <Truck className="w-3.5 h-3.5" strokeWidth={1.75} />
                                {busyId === b.id ? 'Delivering...' : 'Mark Delivered'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setViewBooking(b)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#0F172A] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" strokeWidth={1.75} /> Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      {/* Booking Details Modal */}
      {viewBooking && (
        <div className="fixed inset-0 z-[9999] !mt-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Booking {viewBooking.id}</h3>
                <p className="text-xs text-slate-500">
                  {viewBooking.serviceCategory} • {viewBooking.date} at {viewBooking.time}
                </p>
              </div>
              <button type="button" onClick={() => setViewBooking(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto divide-y divide-slate-100 text-xs space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Customer</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{viewBooking.customerName}</p>
                  <p className="text-slate-600 mt-0.5">
                    {viewBooking.mobile}
                    {viewBooking.email && viewBooking.email !== '—' ? ` • ${viewBooking.email}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Vehicle</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {viewBooking.vehicleBrand} {viewBooking.vehicleModel}
                  </p>
                  <p className="font-mono text-slate-600 mt-0.5">{viewBooking.regNumber} ({viewBooking.fuelType})</p>
                </div>
              </div>

              <div className="pt-4 grid sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Delivery Mode</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">
                    {viewBooking.deliveryMode === 'doorstep' ? 'Doorstep / Pickup' : 'In-Bay Shop Visit'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Service Pincode</p>
                  <p className="font-mono font-semibold text-[#0F172A] mt-0.5">{viewBooking.pincode || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Total Estimate</p>
                  <p className="font-bold text-[#0F172A] mt-0.5 tabular-nums">₹{Number(viewBooking.amount || 0).toLocaleString('en-IN')}</p>
                  {(() => {
                    const total = Number(viewBooking.amount || 0);
                    const paid = Number(viewBooking.advancePaid ?? viewBooking.paidAmount ?? (String(viewBooking.paymentStatus || '').toLowerCase() === 'paid' ? total : 0));
                    const bal = Number(viewBooking.balanceDue ?? Math.max(0, total - paid));
                    return (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Paid: ₹{paid.toLocaleString('en-IN')} · Bal: ₹{bal.toLocaleString('en-IN')}
                      </p>
                    );
                  })()}
                </div>
              </div>

              {(() => {
                const tech = data.technicians.find((t) => (t.id && t.id === viewBooking.technicianId) || (t._id && t._id === viewBooking.technicianId) || (t.techCode && t.techCode === viewBooking.technicianCode));
                const tName = viewBooking.technicianName || viewBooking.assignedTechnician?.name || viewBooking.assignedTechId?.name || viewBooking.technician?.name || tech?.name;
                const tCode = viewBooking.technicianCode || viewBooking.assignedTechnician?.techCode || viewBooking.assignedTechId?.employeeCode || viewBooking.assignedTechId?.techCode || tech?.techCode || viewBooking.technicianId;
                const tPhone = viewBooking.technicianPhone || viewBooking.assignedTechnician?.phone || viewBooking.assignedTechId?.phone || tech?.phone;
                const tSpec = viewBooking.technicianSpecialization || viewBooking.assignedTechnician?.specialization || tech?.specialization;
                return (
                  <div className="pt-4 space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Assigned Technician</p>
                    {(tName || viewBooking.status === 'Assigned' || viewBooking.status === 'Technician Assigned') ? (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
                        <span><strong>Name:</strong> {tName || 'Assigned Technician'}</span>
                        {tCode && <span><strong>ID:</strong> {tCode}</span>}
                        {tPhone && <span><strong>Contact:</strong> {tPhone}</span>}
                        {tSpec && <span><strong>Specialization:</strong> {tSpec}</span>}
                      </div>
                    ) : (
                      <p className="text-slate-500">Not Assigned</p>
                    )}
                  </div>
                );
              })()}

              <div className="pt-4 space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Customer Complaint / Notes</p>
                <p className="text-slate-700 leading-relaxed">{viewBooking.complaint}</p>
                {viewBooking.pickupAddress && (
                  <p className="text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                    Pickup Address: {viewBooking.pickupAddress}
                  </p>
                )}
              </div>

              <div className="pt-4 space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Extra-Work Estimates ({viewBooking.estimates?.length || 0})
                </p>
                {!viewBooking.estimates || viewBooking.estimates.length === 0 ? (
                  <p className="text-slate-500">No additional work estimates submitted by technician.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {viewBooking.estimates.map((est, i) => (
                      <div key={est._id || i} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#0F172A]">{est.description || est.title || 'Additional Part / Labor'}</p>
                          <p className="text-slate-500">{est.reason || 'Technician recommendation'}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-[#0F172A] tabular-nums">₹{Number(est.amount || est.totalCost || 0).toLocaleString('en-IN')}</p>
                          <span className="text-[10px] uppercase font-semibold text-slate-500">{est.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Quality Check Status</p>
                <p className="font-semibold text-[#0F172A] capitalize">{(viewBooking.qcStatus || 'not_started').replace(/_/g, ' ')}</p>
                {viewBooking.qcNotes && <p className="text-slate-600">{viewBooking.qcNotes}</p>}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2">
              {viewBooking.rawStatus === 'qc_approved' && (
                <button
                  type="button"
                  onClick={async () => {
                    await handleDeliver(viewBooking);
                    setViewBooking(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Truck className="w-3.5 h-3.5" strokeWidth={1.75} /> Mark Vehicle Delivered
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectId && (
        <div className="fixed inset-0 z-50 !mt-0 bg-black/50 flex items-center justify-center p-4">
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
        <div className="fixed inset-0 z-50 !mt-0 bg-black/50 flex items-center justify-center p-4">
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
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={techSearch}
                onChange={(e) => setTechSearch(e.target.value)}
                placeholder="Search technicians by name or specialization..."
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {data.technicians.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  No technicians registered under your workshop yet. Add one under Technician Management.
                </p>
              ) : (
                data.technicians
                  .filter((t) => {
                    const q = techSearch.toLowerCase();
                    return !q || t.name.toLowerCase().includes(q) || (t.specialization || '').toLowerCase().includes(q);
                  })
                  .map((t) => {
                    const isAvailable = t.status === 'Active';
                    const isSelected = selectedTechId === t.id;
                    const initials = t.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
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
                              <span className="text-[10px] font-mono text-slate-400">{t.code || t.id}</span>
                            </div>
                            <p className="text-xs text-slate-500 truncate">{t.specialization || 'General Service'}</p>
                            <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" strokeWidth={1.75} /> {t.mobile}
                              </span>
                              <span>• {t.assignedJobs ?? 0} active jobs</span>
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold shrink-0 ${
                            isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {t.availability}
                        </span>
                      </button>
                    );
                  })
              )}
            </div>

            {confirmStep && selectedTechId && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0F172A]">
                Confirm assigning <strong>{data.technicians.find((t) => t.id === selectedTechId)?.name}</strong> to <strong>{assignBooking.id}</strong>? The technician will immediately see this job on the Technician Portal.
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
                onClick={async () => {
                  if (!confirmStep) {
                    setConfirmStep(true);
                    return;
                  }
                  await updateBooking(assignBooking.backendId || assignBooking.id, {
                    technicianId: selectedTechId,
                    status: 'Assigned',
                  });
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
  const { data, deliverBooking, refreshLiveData, loadingLive } = useFranchise();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [viewJob, setViewJob] = useState(null);
  const [deliveringId, setDeliveringId] = useState('');

  const jobs = data.jobs || [];
  const kpis = [
    { label: 'Total Jobs', value: jobs.length, filter: 'All' },
    { label: 'Pending Assignment', value: jobs.filter((j) => j.status === 'Pending Assignment').length, filter: 'Pending Assignment' },
    { label: 'Assigned', value: jobs.filter((j) => j.status === 'Assigned').length, filter: 'Assigned' },
    { label: 'In Progress', value: jobs.filter((j) => j.status === 'In Progress').length, filter: 'In Progress' },
    { label: 'Pending QC', value: jobs.filter((j) => j.status === 'Pending Verification').length, filter: 'Pending Verification' },
    { label: 'QC Approved', value: jobs.filter((j) => j.status === 'QC Approved').length, filter: 'QC Approved' },
    { label: 'Delivered', value: jobs.filter((j) => j.status === 'Closed').length, filter: 'Closed' },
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

  const handleDeliver = async (job) => {
    setDeliveringId(job.id);
    try {
      await deliverBooking(job.backendId || job.bookingId);
      setViewJob(null);
    } finally {
      setDeliveringId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Job Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track live bay execution from technician assignment through Service Supervisor QC to final vehicle handover.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(statusFilter !== 'All' || search) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setSearch('');
              }}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Clear Filters
            </button>
          )}
          <button
            type="button"
            onClick={() => refreshLiveData()}
            disabled={loadingLive}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            Refresh
          </button>
        </div>
      </div>

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => setStatusFilter(k.filter)}
            className={`text-left bg-white rounded-2xl border p-3.5 transition-all ${
              statusFilter === k.filter ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20' : 'border-slate-200'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-500 truncate">{k.label}</p>
            <p className="text-xl font-extrabold text-[#0F172A] mt-1 tabular-nums">{k.value}</p>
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
          <option value="Pending Verification">Pending QC</option>
          <option value="QC Approved">QC Approved</option>
          <option value="Closed">Delivered</option>
        </select>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="p-3.5">Job / Booking</th>
                <th className="p-3.5">Customer & Vehicle</th>
                <th className="p-3.5">Service</th>
                <th className="p-3.5">Technician</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Progress</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">No jobs found.</td>
                </tr>
              ) : (
                filtered.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-mono font-bold text-[#0F172A]">{j.bookingId}</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#0F172A]">{j.customer}</p>
                      <p className="text-[11px] text-slate-500">{j.vehicle}</p>
                    </td>
                    <td className="p-3.5 text-slate-600">{j.service}</td>
                    <td className="p-3.5 text-slate-700 font-medium">{j.technicianName || 'Unassigned'}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700">
                        {j.status}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-[#0F172A] tabular-nums">{j.progress}%</td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewJob(j)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                        >
                          Details
                        </button>
                        {j.rawStatus === 'qc_approved' && (
                          <button
                            type="button"
                            disabled={deliveringId === j.id}
                            onClick={() => handleDeliver(j)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium"
                          >
                            <Truck className="w-3.5 h-3.5" strokeWidth={1.75} />
                            {deliveringId === j.id ? 'Delivering...' : 'Deliver'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewJob && (
        <div className="fixed inset-0 z-50 !mt-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden text-xs">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">{viewJob.bookingId} — {viewJob.service}</h3>
                <p className="text-slate-500">{viewJob.date} • {viewJob.time}</p>
              </div>
              <button type="button" onClick={() => setViewJob(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="p-6 divide-y divide-slate-100 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Customer</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">{viewJob.customer}</p>
                  <p className="text-slate-500">{viewJob.mobile}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Vehicle</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">{viewJob.vehicle}</p>
                </div>
              </div>
              <div className="pt-3 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Technician</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">{viewJob.technicianName || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Progress / Stage</p>
                  <p className="font-semibold text-[#0F172A] mt-0.5">{viewJob.status} ({viewJob.progress}%)</p>
                </div>
              </div>
              {viewJob.qcNotes && (
                <div className="pt-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">QC Notes</p>
                  <p className="text-slate-700 mt-0.5">{viewJob.qcNotes}</p>
                </div>
              )}
              {viewJob.estimates?.length > 0 && (
                <div className="pt-3 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Extra-Work Estimates</p>
                  {viewJob.estimates.map((e, idx) => (
                    <div key={e._id || idx} className="flex justify-between py-1">
                      <span className="text-slate-700">{e.description || e.title} ({e.status})</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">₹{Number(e.amount || 0).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              {viewJob.rawStatus === 'qc_approved' && (
                <button
                  type="button"
                  disabled={deliveringId === viewJob.id}
                  onClick={() => handleDeliver(viewJob)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Truck className="w-3.5 h-3.5" strokeWidth={1.75} /> Mark Delivered & Settle
                </button>
              )}
              <button type="button" onClick={() => setViewJob(null)} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
