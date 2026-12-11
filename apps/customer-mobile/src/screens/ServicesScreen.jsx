import React, { useState, useMemo } from 'react';
import { Search, Clock, CheckCircle2, X, Wrench } from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import { SERVICES_CATALOG, SERVICE_CENTERS } from '../data/mockData';

const CATEGORIES = [
  'All',
  'AC & Electrical',
  'Brakes & Suspension',
  'Wheels & Tyres',
  'Battery & Electrical',
  'General Maintenance',
];

export default function ServicesScreen({ onBooked }) {
  const { vehicles, addBooking } = useCustomer();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedService, setSelectedService] = useState(null);
  const [bookingService, setBookingService] = useState(null);

  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || '');
  const [centerId, setCenterId] = useState(SERVICE_CENTERS[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [slot, setSlot] = useState('10:00 AM');
  const [pickup, setPickup] = useState(true);
  const [bookedMsg, setBookedMsg] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SERVICES_CATALOG.filter((s) => {
      const matchCat = category === 'All' || s.category === category;
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [search, category]);

  const handleConfirmBooking = (e) => {
    e.preventDefault();
    const v = vehicles.find((x) => x.id === vehicleId) || vehicles[0];
    const c = SERVICE_CENTERS.find((x) => x.id === centerId) || SERVICE_CENTERS[0];
    addBooking({
      serviceId: bookingService.id,
      serviceName: bookingService.name,
      price: bookingService.price,
      vehicleId: v?.id,
      vehicleName: v ? `${v.brand} ${v.model}` : 'My Vehicle',
      regNumber: v?.regNumber || '',
      centerId: c?.id,
      centerName: c?.name || 'CCCP Hub',
      date,
      slot,
      pickup,
      status: 'Confirmed',
    });
    setBookingService(null);
    setBookedMsg(`Booking confirmed for ${bookingService.name}!`);
    setTimeout(() => {
      setBookedMsg('');
      if (onBooked) onBooked();
    }, 1500);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="relative">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search car services..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm"
        />
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
              category === cat
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {bookedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          {bookedMsg}
        </div>
      )}

      {/* Service Cards */}
      <div className="space-y-3">
        {filtered.map((s) => (
          <div
            key={s.id}
            onClick={() => setSelectedService(s)}
            className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3 active:bg-neutral-50 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold text-neutral-500 uppercase">
                  {s.category}
                </span>
                <h3 className="text-base font-bold text-neutral-900 mt-0.5">{s.name}</h3>
              </div>
              <span className="text-base font-extrabold text-neutral-900">
                ₹{Number(s.price).toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-xs text-neutral-600 line-clamp-2">{s.description}</p>
            <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
              <span className="text-xs text-neutral-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.75} /> {s.duration || '2-3 hrs'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBookingService(s);
                }}
                className="px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold"
              >
                Book Now
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Service Details Modal */}
      {selectedService && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">{selectedService.name}</h3>
              <button onClick={() => setSelectedService(null)} className="p-1.5 rounded-lg bg-neutral-100">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="text-xs text-neutral-600">{selectedService.description}</p>
            <div className="flex items-center justify-between py-2 border-y border-neutral-100 text-sm">
              <span className="text-neutral-500">Estimated Price</span>
              <span className="font-bold text-neutral-900">
                ₹{Number(selectedService.price).toLocaleString('en-IN')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setBookingService(selectedService);
                setSelectedService(null);
              }}
              className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
            >
              Book This Service
            </button>
          </div>
        </div>
      )}

      {/* Book Service Modal */}
      {bookingService && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <form
            onSubmit={handleConfirmBooking}
            className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <Wrench className="w-4 h-4" strokeWidth={1.75} />
                Book {bookingService.name}
              </h3>
              <button type="button" onClick={() => setBookingService(null)} className="p-1.5 rounded-lg bg-neutral-100">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">Select Vehicle</label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand} {v.model} ({v.regNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">Service Center</label>
              <select
                value={centerId}
                onChange={(e) => setCenterId(e.target.value)}
                className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white"
              >
                {SERVICE_CENTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.area || c.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 mb-1">Time Slot</label>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white"
                >
                  <option>09:00 AM</option>
                  <option>10:00 AM</option>
                  <option>11:30 AM</option>
                  <option>02:00 PM</option>
                  <option>04:00 PM</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-neutral-700">
              <input
                type="checkbox"
                checked={pickup}
                onChange={(e) => setPickup(e.target.checked)}
                className="rounded"
              />
              Request Doorstep Pickup & Drop
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
            >
              Confirm Booking (₹{Number(bookingService.price).toLocaleString('en-IN')})
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
