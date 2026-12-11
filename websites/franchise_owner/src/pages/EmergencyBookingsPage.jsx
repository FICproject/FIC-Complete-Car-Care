import React, { useState, useMemo, useEffect } from 'react';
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

const STORAGE_KEY = 'cccp_franchise_emergency_bookings_v1';

const INITIAL_EMERGENCY_BOOKINGS = [
  {
    id: 'EMG-2026-401',
    customerName: 'Aarav Sharma',
    mobile: '+91 98765 43210',
    email: 'aarav.sharma@example.com',
    vehicleBrand: 'Hyundai',
    vehicleModel: 'Creta',
    regNumber: 'KA-03-MN-4821',
    vehicleType: 'SUV',
    serviceCategory: 'Towing Service',
    problemDescription: 'Engine stalled on Outer Ring Road; needs flatbed towing to Indiranagar Hub.',
    pickupLocation: 'Outer Ring Road, Marathahalli',
    destinationLocation: 'FIC Indiranagar Hub',
    address: 'Outer Ring Road, Near Marathahalli Bridge',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    pincode: '560037',
    lat: 12.9592,
    lng: 77.6974,
    date: '2026-12-09',
    time: '10:15 AM',
    priority: 'Critical',
    status: 'New',
    technicianId: '',
  },
  {
    id: 'EMG-2026-402',
    customerName: 'Priya Nair',
    mobile: '+91 98451 99887',
    email: 'priya.nair@example.com',
    vehicleBrand: 'Maruti Suzuki',
    vehicleModel: 'Swift',
    regNumber: 'KA-01-AB-9012',
    vehicleType: 'Hatchback',
    serviceCategory: 'Fuel Delivery',
    problemDescription: 'Ran out of petrol near Indiranagar 100ft Road.',
    fuelType: 'Petrol',
    fuelQuantity: '5 Litres',
    address: '100 Feet Road, Indiranagar',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    pincode: '560038',
    lat: 12.9716,
    lng: 77.6412,
    date: '2026-12-09',
    time: '11:05 AM',
    priority: 'High',
    status: 'Accepted',
    technicianId: '',
  },
  {
    id: 'EMG-2026-403',
    customerName: 'Rohan Mehta',
    mobile: '+91 99001 77665',
    email: 'rohan.mehta@example.com',
    vehicleBrand: 'Tata',
    vehicleModel: 'Nexon',
    regNumber: 'KA-05-CD-3344',
    vehicleType: 'SUV',
    serviceCategory: 'Battery Jump Start',
    problemDescription: 'Car battery dead after headlights left on overnight.',
    address: '12th Main, HAL 2nd Stage',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    pincode: '560008',
    date: '2026-12-09',
    time: '09:30 AM',
    priority: 'Medium',
    status: 'Assigned',
    technicianId: 'TECH-101',
  },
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
  const { data } = useFranchise();
  const [bookings, setBookings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_EMERGENCY_BOOKINGS;
    } catch {
      return INITIAL_EMERGENCY_BOOKINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // ignore storage errors
    }
  }, [bookings]);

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

  const updateEmergency = (id, patch) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const filtered = useMemo(() => {
    const list = bookings.filter((b) => {
      const q = search.toLowerCase();
      const matchesQ =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.mobile.toLowerCase().includes(q);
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
    { label: 'Assigned Bookings', value: bookings.filter((b) => b.status === 'Assigned').length, filter: 'Assigned', icon: UserPlus, color: 'bg-blue-50 text-blue-700 border-blue-200', iconBg: 'bg-white text-blue-600' },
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
            Manage incoming roadside assistance requests across all six emergency service categories.
          </p>
        </div>
      </div>

      {/* 4 Essential KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => setStatusFilter(k.filter)}
              className={`text-left rounded-2xl border p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3 ${k.color} ${
                statusFilter === k.filter ? 'ring-2 ring-[#2563EB]/30' : ''
              }`}
            >
              <div>
                <p className="text-xs font-semibold">{k.label}</p>
                <p className="text-2xl font-extrabold mt-1">{k.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${k.iconBg}`}>
                <Icon className="w-5 h-5" strokeWidth={1.75} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Booking ID, Customer Name, or Mobile..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
            <option value="All">All Emergency Services</option>
            {EMERGENCY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
            {['All', 'New', 'Pending', 'Accepted', 'Assigned', 'In Progress', 'Completed', 'Rejected'].map((s) => (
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
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase">
            <tr>
              <th className="p-3.5 w-12">S.No.</th>
              <th className="p-3.5">Booking ID</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Contact</th>
              <th className="p-3.5">Vehicle</th>
              <th className="p-3.5">Emergency Service</th>
              <th className="p-3.5">Location</th>
              <th className="p-3.5">Date & Time</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-8 text-center text-slate-500">No emergency bookings found.</td>
              </tr>
            ) : (
              filtered.map((b, idx) => {
                const meta = getCategoryMeta(b.serviceCategory);
                const CatIcon = meta.icon;
                return (
                  <tr key={b.id} className={`hover:bg-slate-50 ${b.status === 'New' ? 'bg-red-50/30' : ''}`}>
                    <td className="p-3.5 font-semibold text-slate-500">{idx + 1}</td>
                    <td className="p-3.5 font-mono font-bold text-[#1E293B]">{b.id}</td>
                    <td className="p-3.5 font-semibold text-[#1E293B]">{b.customerName}</td>
                    <td className="p-3.5 text-slate-600">{b.mobile}</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#1E293B]">{b.vehicleBrand} {b.vehicleModel}</p>
                      <p className="text-[11px] text-slate-500">{b.regNumber}</p>
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${meta.badge}`}>
                        <CatIcon className="w-3.5 h-3.5" strokeWidth={1.75} /> {b.serviceCategory}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 min-w-[200px] max-w-[260px]">
                      <p className="text-xs text-slate-700 leading-snug line-clamp-2" title={b.address}>
                        {b.address}
                      </p>
                      {b.address && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                        >
                          <MapPin className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                          View Location
                        </a>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-600 whitespace-nowrap">{b.date} • {b.time}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[#1E293B] text-[11px] font-semibold">
                        {b.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewBooking(b)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {b.status === 'New' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateEmergency(b.id, { status: 'Accepted' })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectId(b.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold"
                            >
                              <XCircle className="w-3 h-3" /> Reject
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
                            <UserPlus className="w-3 h-3" /> Assign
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1E293B]">Emergency Booking Details — {viewBooking.id}</h3>
                <p className="text-xs text-[#64748B]">{viewBooking.serviceCategory} • {viewBooking.date} at {viewBooking.time}</p>
              </div>
              <button type="button" onClick={() => setViewBooking(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 space-y-1">
                <p className="font-bold text-[#1E293B] mb-1">Customer Details</p>
                <p>Name: <span className="font-semibold">{viewBooking.customerName}</span></p>
                <p>Mobile: <span className="font-semibold">{viewBooking.mobile}</span></p>
                <p>Email: <span className="font-semibold">{viewBooking.email}</span></p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 space-y-1">
                <p className="font-bold text-[#1E293B] mb-1">Vehicle Details</p>
                <p>Vehicle: <span className="font-semibold">{viewBooking.vehicleBrand} {viewBooking.vehicleModel}</span></p>
                <p>Reg No: <span className="font-semibold">{viewBooking.regNumber}</span></p>
                <p>Type: <span className="font-semibold">{viewBooking.vehicleType}</span></p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-red-50/60 border border-red-100 text-xs space-y-1.5">
              <p className="font-bold text-[#1E293B]">Emergency Service Details</p>
              <p>Category: <span className="font-semibold text-red-700">{viewBooking.serviceCategory}</span></p>
              <p>Problem: <span className="text-slate-700">{viewBooking.problemDescription}</span></p>
              {viewBooking.serviceCategory === 'Fuel Delivery' && (
                <p>Fuel: <span className="font-semibold">{viewBooking.fuelType} ({viewBooking.fuelQuantity})</span></p>
              )}
              {viewBooking.serviceCategory === 'Towing Service' && (
                <p>Route: <span className="font-semibold">{viewBooking.pickupLocation} → {viewBooking.destinationLocation}</span></p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 text-xs space-y-1.5">
              <p className="font-bold text-[#1E293B] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#2563EB]" /> Location Details
              </p>
              <p>{viewBooking.address}, {viewBooking.district}, {viewBooking.state} – {viewBooking.pincode}</p>
              {viewBooking.lat && viewBooking.lng && (
                <a
                  href={`https://maps.google.com/?q=${viewBooking.lat},${viewBooking.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#2563EB] font-semibold hover:underline"
                >
                  Open in Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rejectReason.trim()) return;
              updateEmergency(rejectId, { status: 'Rejected', rejectReason });
              setRejectId(null);
              setRejectReason('');
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-bold text-[#1E293B]">Reject Emergency Request {rejectId}</h3>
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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1E293B]">Assign Compatible Technician</h3>
                <p className="text-xs text-[#64748B]">{assignBooking.id} • {assignBooking.serviceCategory}</p>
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
                placeholder="Search technicians by name or skill..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {data.technicians
                .filter((t) => !techSearch.trim() || t.name.toLowerCase().includes(techSearch.toLowerCase()))
                .map((t) => {
                  const isAvailable = t.availability === 'Available';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedTechId(t.id)}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        !isAvailable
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
                          <Phone className="w-3 h-3" /> {t.mobile || '+91 98450 11223'}
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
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
                onClick={() => {
                  updateEmergency(assignBooking.id, { technicianId: selectedTechId, status: 'Assigned' });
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
