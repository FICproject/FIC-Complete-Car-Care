import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Phone,
  Clock,
  Star,
  Navigation,
  LocateFixed,
  List,
  Map as MapIcon,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

export default function ServiceCentersPage() {
  const { customer, setSelectedCenterId, liveFranchises } = useCustomer();
  const navigate = useNavigate();

  const [centers, setCenters] = useState([]);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [pickupOnly, setPickupOnly] = useState(false);
  const [sortBy, setSortBy] = useState('nearest'); // 'nearest' | 'rating'
  const [locationMsg, setLocationMsg] = useState('');
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [highlightedId, setHighlightedId] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (customer?.pincode) params.set('pincode', customer.pincode);
    if (customer?.city) params.set('city', customer.city);
    fetch(`/api/v1/public/service-centers?${params.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setCenters(json.data);
          if (json.data[0]?.id) setHighlightedId((prev) => prev || json.data[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [customer?.pincode, customer?.city, liveFranchises]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationMsg('Geolocation is not supported by your browser. Please enter your city or PIN code.');
      return;
    }
    setLocationMsg('Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          if (!res.ok) throw new Error('Reverse geocoding failed');
          const data = await res.json();
          const addr = data?.address || {};
          const area = addr.suburb || addr.neighbourhood || addr.residential || addr.road || '';
          const district = addr.state_district || addr.county || addr.city || addr.town || '';
          const state = addr.state || '';
          const fullAddress = [area, district, state].filter(Boolean).join(', ') || data?.display_name || '';
          if (!fullAddress) throw new Error('Empty address');
          setQuery(fullAddress);
          setLocationMsg(`Location detected: ${fullAddress}. Showing nearest centers.`);
        } catch {
          setLocationMsg('Unable to fetch detailed address. You can search manually by city or 6-digit PIN code.');
        }
      },
      () => {
        setLocationMsg('Location permission denied. You can search manually by city or 6-digit PIN code.');
      }
    );
  };

  const filtered = centers.filter((c) => {
    const q = query.trim().toLowerCase();
    const tokens = q.split(/[\s,]+/).filter((t) => t.length >= 3);
    const matchesQuery =
      !q ||
      c.city.toLowerCase().includes(q) ||
      c.pincode.includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      tokens.some(
        (t) =>
          c.city.toLowerCase().includes(t) ||
          c.address.toLowerCase().includes(t) ||
          c.name.toLowerCase().includes(t)
      );
    const matchesPickup = !pickupOnly || c.pickupDrop !== false;
    return matchesQuery && matchesPickup;
  }).sort((a, b) => {
    if (sortBy === 'rating') return b.rating - a.rating;
    return parseFloat(a.distance) - parseFloat(b.distance);
  });

  const handleBookCenter = (centerId) => {
    setSelectedCenterId(centerId);
    navigate(`/book?center=${centerId}`);
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#E5091B]">Service Centers</span>
            <h1 className="text-3xl font-extrabold text-[#171717] mt-1">Find a Service Center Near You</h1>
            <p className="text-sm text-neutral-600 mt-1">
              Discover trusted CCCP service centers near your location. Compare available services, check center details, and book your vehicle service conveniently.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by city (Bengaluru, Mumbai), area, or 6-digit PIN code..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#E5091B]"
              />
            </div>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-[#171717]"
            >
              <LocateFixed className="w-4 h-4 text-[#E5091B]" /> Use My Current Location
            </button>
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setLocationMsg('');
                }}
                className="px-4 py-2.5 rounded-xl bg-neutral-100 text-xs font-semibold text-neutral-700"
              >
                Clear
              </button>
            )}
          </div>
          {locationMsg && <p className="text-xs text-neutral-600 font-medium">{locationMsg}</p>}
        </div>

        {/* Filters & View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-neutral-200">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={pickupOnly}
                onChange={(e) => setPickupOnly(e.target.checked)}
                className="rounded text-[#E5091B]"
              />
              Pickup & Drop Available
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-neutral-300 text-xs font-semibold bg-white"
            >
              <option value="nearest">Sort: Nearest First</option>
              <option value="rating">Sort: Highest Rated</option>
            </select>
          </div>

          <div className="flex gap-1.5 bg-neutral-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === 'list' ? 'bg-[#E5091B] text-white' : 'text-neutral-600'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === 'map' ? 'bg-[#E5091B] text-white' : 'text-neutral-600'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Map View
            </button>
          </div>
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center space-y-3">
            <p className="font-bold text-[#171717]">No service centers found near your selected location.</p>
            <button onClick={() => setQuery('')} className="px-5 py-2 rounded-full bg-[#E5091B] text-white text-xs font-semibold">
              Show All Service Centers
            </button>
          </div>
        ) : viewMode === 'map' ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {(() => {
              const active = filtered.find((c) => c.id === highlightedId) || filtered[0];
              const getCoords = (ctr, idx = 0) => {
                const lat = Number(ctr?.lat || ctr?.latitude);
                const lng = Number(ctr?.lng || ctr?.longitude);
                if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
                  return { lat, lng };
                }
                const offsets = [
                  [0, 0],
                  [0.018, 0.022],
                  [-0.015, 0.019],
                  [0.021, -0.018],
                  [-0.02, -0.02],
                ];
                const [dLat, dLng] = offsets[idx % offsets.length];
                return { lat: 12.9716 + dLat, lng: 77.5946 + dLng };
              };
              const activeIdx = Math.max(0, filtered.findIndex((c) => c.id === active?.id));
              const { lat, lng } = getCoords(active, activeIdx);
              const bbox = `${(lng - 0.03).toFixed(4)},${(lat - 0.02).toFixed(4)},${(lng + 0.03).toFixed(4)},${(lat + 0.02).toFixed(4)}`;
              const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(4)},${lng.toFixed(4)}`;

              return (
                <>
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200 overflow-hidden flex flex-col min-h-[440px] shadow-sm">
                    <div className="relative flex-1 min-h-[340px] bg-slate-100">
                      <iframe
                        title={`Map of ${active?.name || 'Service Center'}`}
                        src={osmUrl}
                        className="w-full h-full min-h-[340px] border-0"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3 bg-white border-t border-neutral-200 flex items-center gap-2 overflow-x-auto">
                      {filtered.map((ctr) => (
                        <button
                          key={ctr.id}
                          type="button"
                          onClick={() => setHighlightedId(ctr.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                            active?.id === ctr.id
                              ? 'bg-[#E5091B] border-[#E5091B] text-white shadow-sm'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          {ctr.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between space-y-4 shadow-sm">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold">
                            {active.city}{active.pincode ? ` • ${active.pincode}` : ''}
                          </span>
                          <h2 className="text-xl font-bold text-[#171717] mt-2">{active.name}</h2>
                        </div>
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600 shrink-0">
                          <Star className="w-4 h-4 fill-amber-400" /> {active.rating}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#E5091B] shrink-0 mt-0.5" />
                        <span>{active.address}</span>
                      </p>
                      <p className="text-xs text-neutral-500 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-neutral-400 shrink-0" />
                        <span>
                          {active.phone}
                          {active.hours ? ` • ${active.hours}` : ''}
                        </span>
                      </p>
                      {active.services?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {active.services.map((s) => (
                            <span key={s} className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-700 text-[11px]">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 pt-3 border-t border-neutral-100">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCenter(active)}
                          className="w-full py-2.5 rounded-full border text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                          View Details
                        </button>
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(active.address || active.name)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full py-2.5 rounded-full border text-xs font-semibold hover:bg-neutral-50 inline-flex items-center justify-center gap-1"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#E5091B]" /> Get Directions
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBookCenter(active.id)}
                        className="w-full py-2.5 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold cursor-pointer"
                      >
                        Book Service
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {filtered.map((ctr) => (
              <div
                key={ctr.id}
                onClick={() => setSelectedCenter(ctr)}
                className="h-full flex flex-col justify-between cursor-pointer bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className="flex-1 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#E5091B] text-xs font-semibold">
                      {ctr.city} • {ctr.pincode}
                    </span>
                    <h2 className="text-xl font-bold text-[#171717] mt-2">{ctr.name}</h2>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600">
                      <Star className="w-4 h-4 fill-amber-400" /> {ctr.rating}
                    </span>
                    {ctr.distanceKm != null && (
                      <p className="text-xs text-neutral-500 mt-0.5">{ctr.distanceKm} km away</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-neutral-600">
                  <p className="flex items-start gap-2"><MapPin className="w-4 h-4 text-[#E5091B] shrink-0" /> {ctr.address}</p>
                  <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-neutral-400" /> {ctr.phone}</p>
                  <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-neutral-400" /> {ctr.hours}</p>
                </div>

                  <div className="flex flex-wrap gap-1.5">
                    {ctr.services.map((s) => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-700 text-[11px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCenter(ctr);
                    }}
                    className="px-3.5 py-2 rounded-full border text-xs font-semibold hover:bg-neutral-50"
                  >
                    View Details
                  </button>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(ctr.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border text-xs font-semibold hover:bg-neutral-50"
                  >
                    <Navigation className="w-3.5 h-3.5 text-[#E5091B]" /> Get Directions
                  </a>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBookCenter(ctr.id);
                    }}
                    className="ml-auto px-4 py-2 rounded-full bg-[#E5091B] hover:bg-[#C80818] text-white text-xs font-semibold"
                  >
                    Book Service
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Service Center Details Modal */}
      {selectedCenter &&
        createPortal(
          <div onClick={() => setSelectedCenter(null)} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b pb-3">
                <div>
                  <span className="text-xs font-bold text-[#E5091B] uppercase">{selectedCenter.city} • {selectedCenter.pincode}</span>
                  <h2 className="text-2xl font-extrabold text-[#171717]">{selectedCenter.name}</h2>
                </div>
                <button onClick={() => setSelectedCenter(null)} className="p-1.5 rounded-full hover:bg-neutral-100">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2 text-sm text-neutral-600">
                <p><strong>Address:</strong> {selectedCenter.address}</p>
                <p><strong>Phone:</strong> {selectedCenter.phone}</p>
                <p><strong>Working Hours:</strong> {selectedCenter.hours}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#171717] mb-2">Available Services</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {selectedCenter.services.map((s) => (
                    <span key={s} className="flex items-center gap-1.5 text-neutral-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="pt-3 flex flex-wrap gap-2 border-t">
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(selectedCenter.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-full border text-xs font-semibold"
                >
                  Get Directions
                </a>
                <a href={`tel:${selectedCenter.phone}`} className="px-4 py-2.5 rounded-full border text-xs font-semibold">
                  Call Center
                </a>
                <button
                  onClick={() => {
                    const id = selectedCenter.id;
                    setSelectedCenter(null);
                    handleBookCenter(id);
                  }}
                  className="ml-auto px-5 py-2.5 rounded-full bg-[#E5091B] text-white text-xs font-semibold"
                >
                  Book Service
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
