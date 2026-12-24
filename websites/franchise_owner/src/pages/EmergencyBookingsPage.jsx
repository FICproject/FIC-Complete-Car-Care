import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Truck,
  Fuel,
  CircleDot,
  BatteryCharging,
  Wrench,
  KeyRound,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  UserPlus,
  X,
  MapPin,
  Phone,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

const EMERGENCY_CATEGORIES = [
  'Towing Service',
  'Fuel Delivery',
  'Puncture Assistance',
  'Battery Jump Start',
  'Breakdown Assistance',
  'Lockout Assistance',
];

function getCategoryMeta(cat) {
  switch (cat) {
    case 'Towing Service':
      return { icon: Truck, badge: 'bg-red-50 text-red-700 border-red-200' };
    case 'Fuel Delivery':
      return { icon: Fuel, badge: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'Puncture Assistance':
      return { icon: CircleDot, badge: 'bg-orange-50 text-orange-700 border-orange-200' };
    case 'Battery Jump Start':
      return { icon: BatteryCharging, badge: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 'Breakdown Assistance':
      return { icon: Wrench, badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'Lockout Assistance':
      return { icon: KeyRound, badge: 'bg-purple-50 text-purple-700 border-purple-200' };
    default:
      return { icon: AlertTriangle, badge: 'bg-slate-50 text-slate-700 border-slate-200' };
  }
}

export default function EmergencyBookingsPage() {
  const { data, updateEmergencyBooking, refreshLiveData, loadingLive } = useFranchise();
  const [directBookings, setDirectBookings] = useState([]);
  const bookings = (data.emergencyBookings && data.emergencyBookings.length > 0) ? data.emergencyBookings : directBookings;

  React.useEffect(() => {
    refreshLiveData?.();
    const token = sessionStorage.getItem('cccp_franchise_session_v2') || localStorage.getItem('cccp_franchise_session_v2') || '';
    if (!token) return;
    fetch('/api/v1/emergency-bookings', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json().catch(() => null))
      .then((json) => {
        if (Array.isArray(json?.data)) {
          setDirectBookings(
            json.data.map((e) => ({
              id: e.ticketCode || e._id,
              backendId: e._id,
              customerName: e.customerName || 'Customer',
              mobile: e.customerPhone || e.phone || '—',
              vehicle: e.vehicleModel || 'Vehicle',
              regNo: e.vehicleRegNo || '—',
              category: e.issueType || 'Breakdown Assistance',
              location: e.locationText || e.location || '—',
              status: e.status ? e.status.charAt(0).toUpperCase() + e.status.slice(1) : 'New',
              priority: e.priority || 'High',
              createdAt: e.createdAt ? new Date(e.createdAt).toLocaleString('en-IN') : '',
              technicianName: e.assignedTechName || '',
              notes: e.notes || '',
            }))
          );
        }
      })
      .catch(() => { });
  }, []);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('latest');

  const [viewBooking, setViewBooking] = useState(null);
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [assignBooking, setAssignBooking] = useState(null);
  const [techSearch, setTechSearch] = useState('');
  const [selectedTechId, setSelectedTechId] = useState('');

  const handleUpdate = async (id, patch) => {
    await updateEmergencyBooking(id, patch);
  };

  const filtered = useMemo(() => {
    const list = bookings.filter((b) => {
      const q = search.toLowerCase();
      const matchesQ =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.mobile.toLowerCase().includes(q) ||
        b.regNumber.toLowerCase().includes(q);
      const matchesCat = catFilter === 'All' || b.serviceCategory === catFilter;
      const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
      const matchesPriority = priorityFilter === 'All' || b.priority === priorityFilter;
      return matchesQ && matchesCat && matchesStatus && matchesPriority;
    });
    return sortOrder === 'oldest' ? [...list].reverse() : list;
  }, [bookings, search, catFilter, statusFilter, priorityFilter, sortOrder]);

  const kpis = [
    { label: 'Total Emergency Bookings', value: bookings.length, filter: 'All', icon: AlertTriangle, color: 'bg-slate-50 text-[#1E293B] border-slate-200', iconBg: 'bg-white text-slate-700' },
    { label: 'New Requests', value: bookings.filter((b) => b.status === 'New').length, filter: 'New', icon: AlertTriangle, color: 'bg-red-50 text-red-700 border-red-200', iconBg: 'bg-white text-red-600' },
    { label: 'Assigned / Active', value: bookings.filter((b) => ['Accepted', 'Assigned', 'In Progress'].includes(b.status)).length, filter: 'Assigned', icon: UserPlus, color: 'bg-blue-50 text-blue-700 border-blue-200', iconBg: 'bg-white text-blue-600' },
    { label: 'Completed Bookings', value: bookings.filter((b) => b.status === 'Completed').length, filter: 'Completed', icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', iconBg: 'bg-white text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-600" strokeWidth={1.75} /> Emergency Bookings
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Live roadside assistance requests submitted by customers across all six emergency categories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshLiveData()}
          disabled={loadingLive}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E293B] w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          Refresh Requests
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => setStatusFilter(k.filter)}
              className={`text-left rounded-2xl border p-5 transition-all flex items-center justify-between gap-3 ${k.color} ${statusFilter === k.filter ? 'ring-2 ring-[#2563EB]/30' : ''
                }`}
            >
              <div>
                <p className="text-xs font-semibold">{k.label}</p>
                <p className="text-2xl font-extrabold mt-1 tabular-nums">{k.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}>
                <Icon className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Ticket ID, Customer Name, Mobile, or Reg No..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
            <option value="All">All Emergency Services</option>
            {EMERGENCY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
            {['All', 'New', 'Accepted', 'Assigned', 'In Progress', 'Completed', 'Rejected'].map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
            {['All', 'Critical', 'High', 'Medium'].map((p) => (
              <option key={p} value={p}>{p === 'All' ? 'All Priorities' : p}</option>
            ))}
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Emergency Bookings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase">
            <tr>
              <th className="p-3.5 w-14">S.No</th>
              <th className="p-3.5">Ticket ID</th>
              <th className="p-3.5">Customer & Contact</th>
              <th className="p-3.5">Vehicle</th>
              <th className="p-3.5">Emergency Service</th>
              <th className="p-3.5">Location</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">No emergency bookings found.</td>
              </tr>
            ) : (
              filtered.map((b, idx) => {
                const meta = getCategoryMeta(b.serviceCategory);
                const CatIcon = meta.icon;
                return (
                  <tr key={b.id} className={`hover:bg-slate-50 ${b.status === 'New' ? 'bg-red-50/30' : ''}`}>
                    <td className="p-3.5 font-mono font-extrabold text-black tabular-nums">{idx + 1}.</td>
                    <td className="p-3.5">
                      <p className="font-mono font-bold text-[#1E293B]">{b.id}</p>
                      <p className="text-[11px] text-slate-400">{b.date} • {b.time}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#1E293B]">{b.customerName}</p>
                      <p className="text-[11px] text-slate-500">{b.mobile}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#1E293B]">{b.vehicleBrand} {b.vehicleModel}</p>
                      <p className="text-[11px] font-mono text-slate-500">{b.regNumber}</p>
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold ${meta.badge}`}>
                        <CatIcon className="w-3.5 h-3.5" strokeWidth={1.75} /> {b.serviceCategory}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 min-w-[180px] max-w-[240px]">
                      <p className="text-xs text-slate-700 leading-snug line-clamp-2" title={b.address}>
                        {b.locationText || b.address || ''} {b.pincode ? `(${b.pincode})` : ''}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-[#1E293B] text-[11px] font-semibold">
                        {b.status}
                      </span>
                      {b.technicianName && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{b.technicianName}</p>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewBooking(b)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                        {b.status === 'New' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdate(b.backendId || b.id, { status: 'Accepted' })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                            >
                              <CheckCircle2 className="w-3 h-3" strokeWidth={1.75} /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectId(b.backendId || b.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold"
                            >
                              <XCircle className="w-3 h-3" strokeWidth={1.75} /> Reject
                            </button>
                          </>
                        )}
                        {b.status === 'Accepted' && (
                          <button
                            type="button"
                            onClick={() => {
                              setAssignBooking(b);
                              setSelectedTechId('');
                              setTechSearch('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-semibold"
                          >
                            <UserPlus className="w-3 h-3" strokeWidth={1.75} /> Assign
                          </button>
                        )}
                        {(b.status === 'Assigned' || b.status === 'In Progress') && (
                          <button
                            type="button"
                            onClick={() => handleUpdate(b.backendId || b.id, { status: 'Completed' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                          >
                            <CheckCircle2 className="w-3 h-3" strokeWidth={1.75} /> Complete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* View Details Modal */}
      {viewBooking && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#1E293B]">Emergency Request — {viewBooking.id}</h3>
                <p className="text-xs text-[#64748B]">{viewBooking.serviceCategory} • {viewBooking.date} at {viewBooking.time}</p>
              </div>
              <button type="button" onClick={() => setViewBooking(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto divide-y divide-slate-100 text-xs space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Customer Details</p>
                  <p className="text-sm font-semibold text-[#1E293B] mt-0.5">{viewBooking.customerName}</p>
                  <p className="text-slate-600 mt-0.5">{viewBooking.mobile}</p>
                  <p className="text-slate-500">{viewBooking.email}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Vehicle Details</p>
                  <p className="text-sm font-semibold text-[#1E293B] mt-0.5">
                    {viewBooking.vehicleBrand} {viewBooking.vehicleModel}
                  </p>
                  <p className="font-mono text-slate-600 mt-0.5">{viewBooking.regNumber} • {viewBooking.vehicleType}</p>
                </div>
              </div>

              <div className="pt-4 space-y-1.5">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Emergency Breakdown Notes</p>
                <p className="font-semibold text-red-700">{viewBooking.serviceCategory} ({viewBooking.priority} Priority)</p>
                <p className="text-slate-700 leading-relaxed">{viewBooking.problemDescription}</p>
                {viewBooking.fuelType && (
                  <p className="text-slate-600">Fuel Required: {viewBooking.fuelType} ({viewBooking.fuelQuantity})</p>
                )}
                {viewBooking.destinationLocation && (
                  <p className="text-slate-600">Towing Route: {viewBooking.pickupLocation} → {viewBooking.destinationLocation}</p>
                )}
              </div>

              <div className="pt-4 space-y-2.5">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Customer Location</p>
                {(() => {
                  const fullAddress =
                    viewBooking.locationText ||
                    viewBooking.address ||
                    [viewBooking.street, viewBooking.area, viewBooking.city, viewBooking.district, viewBooking.state, viewBooking.pincode]
                      .filter(Boolean)
                      .join(', ');
                  const lat = viewBooking.latitude ?? viewBooking.lat ?? viewBooking.coordinates?.lat;
                  const lng = viewBooking.longitude ?? viewBooking.lng ?? viewBooking.coordinates?.lng;
                  const hasCoords = lat !== undefined && lat !== null && lng !== undefined && lng !== null && lat !== '' && lng !== '';
                  const mapDest = hasCoords ? `${lat},${lng}` : encodeURIComponent(fullAddress || viewBooking.pincode || '');
                  const phone = viewBooking.customerPhone || viewBooking.mobile || '';
                  return (
                    <div className="space-y-2 text-xs text-slate-700">
                      <p className="font-medium text-slate-900">{fullAddress || 'Address not provided'}</p>
                      <div className="grid grid-cols-2 gap-1.5 text-slate-600">
                        {viewBooking.landmark && <p><strong>Landmark:</strong> {viewBooking.landmark}</p>}
                        {viewBooking.city && <p><strong>City:</strong> {viewBooking.city}</p>}
                        {viewBooking.district && <p><strong>District:</strong> {viewBooking.district}</p>}
                        {viewBooking.state && <p><strong>State:</strong> {viewBooking.state}</p>}
                        {viewBooking.pincode && <p><strong>Pincode:</strong> {viewBooking.pincode}</p>}
                        {hasCoords && <p><strong>GPS:</strong> {lat}, {lng}</p>}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        {mapDest && (
                          <>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${mapDest}&travelmode=driving`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A2A5E] hover:bg-[#0d3575] text-white text-xs font-semibold transition-colors"
                            >
                              View Direction <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </a>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${mapDest}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                            >
                              View Location on Map <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </a>
                          </>
                        )}
                        {phone && (
                          <a
                            href={`tel:${phone}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                          >
                            Call Customer
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectId && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!rejectReason.trim()) return;
              await handleUpdate(rejectId, { status: 'Rejected', rejectReason });
              setRejectId(null);
              setRejectReason('');
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-bold text-[#1E293B]">Reject Emergency Request</h3>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter mandatory rejection reason..."
              className="w-full p-3 border border-slate-200 rounded-xl text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectId(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold">Confirm Reject</button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Technician Modal */}
      {assignBooking && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1E293B]">Assign Roadside Technician</h3>
                <p className="text-xs text-[#64748B]">{assignBooking.id} • {assignBooking.serviceCategory}</p>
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
                placeholder="Search technicians by name or skill..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {data.technicians
                .filter((t) => !techSearch.trim() || t.name.toLowerCase().includes(techSearch.toLowerCase()))
                .map((t) => {
                  const isAvailable = t.status === 'Active';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedTechId(t.id)}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 ${!isAvailable
                        ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                        : selectedTechId === t.id
                          ? 'bg-blue-50 border-[#2563EB] ring-2 ring-[#2563EB]/20'
                          : 'bg-white border-slate-200 hover:border-blue-300'
                        }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-[#1E293B]">{t.name}</p>
                        <p className="text-[11px] text-slate-500">{t.specialization || 'Roadside & Mechanical'}</p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" strokeWidth={1.75} /> {t.mobile}
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold ${isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                        {t.availability}
                      </span>
                    </button>
                  );
                })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setAssignBooking(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button
                type="button"
                disabled={!selectedTechId}
                onClick={async () => {
                  const tech = data.technicians.find((t) => t.id === selectedTechId);
                  await handleUpdate(assignBooking.backendId || assignBooking.id, {
                    technicianId: selectedTechId,
                    technicianName: tech?.name || '',
                    status: 'Assigned',
                  });
                  setAssignBooking(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] disabled:opacity-50 text-white text-xs font-semibold"
              >
                Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
