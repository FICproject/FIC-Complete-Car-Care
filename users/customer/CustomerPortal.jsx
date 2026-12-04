import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarPlus,
  Car,
  ShieldCheck,
  Share2,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { useAuth } from '@cccp/shared-ui';
import { DashboardLayout } from '@cccp/shared-ui';
import { StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'Home', path: '/customer/dashboard', icon: LayoutDashboard },
  { label: 'Book Car Care', path: '/customer/book', icon: CalendarPlus },
  { label: 'My Garage', path: '/customer/garage', icon: Car },
  { label: 'Insurance & Refer', path: '/customer/insurance', icon: ShieldCheck },
];

export function CustomerPortal() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [services, setServices] = useState([]);
  const [franchises, setFranchises] = useState([]);

  const [bookForm, setBookForm] = useState({
    vehicleId: '',
    serviceId: '',
    serviceMode: 'shop_visit',
    servicePincode: '560001',
    franchiseId: '',
    scheduledDate: '2026-12-05',
    timeSlot: '10:00 AM - 11:30 AM',
  });
  const [newCar, setNewCar] = useState({ registrationNumber: '', make: '', model: '', year: 2023 });
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const [v, b, s] = await Promise.all([
        api.get('/vehicles'),
        api.get('/bookings'),
        api.get('/public/catalog'),
      ]);
      setVehicles(v.data || []);
      setBookings(b.data?.bookings || []);
      setEstimates(b.data?.estimates || []);
      setServices(s.data || []);
      if (v.data?.[0]) setBookForm((prev) => ({ ...prev, vehicleId: v.data[0]._id }));
      if (s.data?.[0]) setBookForm((prev) => ({ ...prev, serviceId: s.data[0]._id }));
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const searchFranchises = async () => {
    const res = await api.get(`/public/franchises-by-pincode?pincode=${bookForm.servicePincode}&mode=${bookForm.serviceMode}`);
    setFranchises(res.data || []);
    if (res.data?.[0]) setBookForm((prev) => ({ ...prev, franchiseId: res.data[0]._id }));
  };

  const handleBook = async (e) => {
    e.preventDefault();
    await api.post('/bookings', bookForm);
    setMsg('Booking confirmed and locked to your selected franchise.');
    loadData();
  };

  const handleEstimateDecision = async (bookingId, estId, decision) => {
    await api.patch(`/bookings/${bookingId}/estimates/${estId}/decision`, { customerDecision: decision });
    setMsg(`Estimate ${decision}.`);
    loadData();
  };

  const handleAddCar = async (e) => {
    e.preventDefault();
    await api.post('/vehicles', newCar);
    setNewCar({ registrationNumber: '', make: '', model: '', year: 2023 });
    setMsg('Vehicle added to My Garage.');
    loadData();
  };

  return (
    <DashboardLayout navItems={NAV} title={`Welcome back, ${user?.name}`}>
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}

      {/* Live Bookings & Estimate Approvals */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-6 space-y-4">
        <h2 className="font-bold text-base text-slate-900">Live Service Tracker ({bookings.length})</h2>
        {bookings.map((b) => {
          const pendingEst = estimates.find((e) => String(e.bookingId) === String(b._id) && e.customerDecision === 'pending');
          return (
            <div key={b._id} className="p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-sm text-[#0F294A]">{b.bookingCode} • {b.vehicleSnapshot?.registrationNumber}</span>
                  <div className="text-xs text-slate-600">{b.servicePackage?.serviceName} • Selected Garage: {b.franchiseId?.garageName}</div>
                </div>
                <StatusBadge status={b.status} />
              </div>

              {pendingEst && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs text-amber-900">
                    <strong>Action Needed:</strong> Extra Work Estimate v{pendingEst.version} (₹{pendingEst.totalAmount})
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEstimateDecision(b._id, pendingEst._id, 'approved')} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                      Approve
                    </button>
                    <button onClick={() => handleEstimateDecision(b._id, pendingEst._id, 'rejected')} className="px-3 py-1.5 rounded bg-red-600 text-white text-xs font-semibold">
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 3-Step Customer-Selected Booking Wizard */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleBook} className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-base text-slate-900">Book Car Care (Customer-Selected Franchise)</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">1. Select Vehicle</label>
              <select value={bookForm.vehicleId} onChange={(e) => setBookForm({ ...bookForm, vehicleId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>{v.registrationNumber} ({v.make} {v.model})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">2. Select Service Package</label>
              <select value={bookForm.serviceId} onChange={(e) => setBookForm({ ...bookForm, serviceId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                {services.map((s) => (
                  <option key={s._id} value={s._id}>{s.serviceName} (₹{s.basePrice})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mode</label>
              <select value={bookForm.serviceMode} onChange={(e) => setBookForm({ ...bookForm, serviceMode: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm">
                <option value="shop_visit">Shop Visit</option>
                <option value="doorstep">Doorstep</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit Pincode</label>
              <input value={bookForm.servicePincode} onChange={(e) => setBookForm({ ...bookForm, servicePincode: e.target.value })} maxLength={6} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <button type="button" onClick={searchFranchises} className="px-4 py-2 rounded-lg bg-[#D97706] text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <MapPin size={15} strokeWidth={1.75} />
              <span>Find Garages</span>
            </button>
          </div>

          {franchises.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">3. Choose Preferred Verified Franchise</label>
              <select value={bookForm.franchiseId} onChange={(e) => setBookForm({ ...bookForm, franchiseId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                {franchises.map((f) => (
                  <option key={f._id} value={f._id}>{f.garageName} ({f.city} • Rating {f.rating})</option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" disabled={!bookForm.franchiseId} className="w-full py-2.5 rounded-lg bg-[#0F294A] disabled:opacity-50 text-white text-sm font-semibold">
            Confirm Booking & Lock Franchise
          </button>
        </form>

        {/* My Garage Quick Add */}
        <form onSubmit={handleAddCar} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-base text-slate-900">My Garage ({vehicles.length} Cars)</h2>
          <div className="space-y-2">
            {vehicles.map((v) => (
              <div key={v._id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between">
                <span className="font-bold">{v.registrationNumber}</span>
                <span>{v.make} {v.model} ({v.year})</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-slate-700">Add New Vehicle</div>
            <input placeholder="Reg No. (KA-01-XX-0000)" value={newCar.registrationNumber} onChange={(e) => setNewCar({ ...newCar, registrationNumber: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs uppercase" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Make (e.g. Maruti)" value={newCar.make} onChange={(e) => setNewCar({ ...newCar, make: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <input placeholder="Model (e.g. Swift)" value={newCar.model} onChange={(e) => setNewCar({ ...newCar, model: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold">Add to My Garage</button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
