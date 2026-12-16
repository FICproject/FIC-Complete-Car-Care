import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  PhoneCall,
  MapPin,
  Car,
  X,
  CheckCircle2,
  Navigation,
  Truck,
  Fuel,
  CircleDot,
  Battery,
  Wrench,
  KeyRound,
  Upload,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';
import {
  getEmergencyRequests,
  createEmergencyRequest,
  updateEmergencyRequestStatus,
  cancelEmergencyRequest,
} from '../utils/localStore';

const ISSUE_TYPE_MAP = {
  'Towing Service': 'Towing Needed',
  'Fuel Delivery': 'Fuel Empty',
  'Puncture Assistance': 'Flat Tire',
  'Battery Jump Start': 'Dead Battery',
  'Breakdown Assistance': 'Engine Breakdown',
  'Lockout Assistance': 'Key Lockout',
};

const EMERGENCY_SERVICES = [
  { id: 'Towing Service', title: 'Towing Service', desc: 'Vehicle breakdown and transportation', icon: Truck },
  { id: 'Fuel Delivery', title: 'Fuel Delivery', desc: 'Emergency petrol or diesel delivery', icon: Fuel },
  { id: 'Puncture Assistance', title: 'Puncture Assistance', desc: 'Flat tyre repair and replacement', icon: CircleDot },
  { id: 'Battery Jump Start', title: 'Battery Jump Start', desc: 'Dead battery emergency assistance', icon: Battery },
  { id: 'Breakdown Assistance', title: 'Breakdown Assistance', desc: 'General mechanical roadside help', icon: Wrench },
  { id: 'Lockout Assistance', title: 'Lockout Assistance', desc: 'Keys locked inside the vehicle', icon: KeyRound },
];

const DEMO_STATUSES = [
  'Request Submitted',
  'Searching for Assistance',
  'Provider Assigned (Demo)',
  'Provider on the Way (Demo)',
  'Provider Arrived (Demo)',
  'Assistance Completed',
];

export default function EmergencyAssistanceSection({ standalone = false, hideBanner = false }) {
  const navigate = useNavigate();
  const { vehicles, customer, updateProfile, createEmergencyBooking, emergencyRequests } = useCustomer();
  const [requests, setRequests] = useState(() => getEmergencyRequests());
  const [showForm, setShowForm] = useState(false);
  const [detailReq, setDetailReq] = useState(null);
  const [trackingReq, setTrackingReq] = useState(null);
  const [submittingSos, setSubmittingSos] = useState(false);

  const mergedRequests = [
    ...(emergencyRequests || []).map((t) => ({
      id: t.ticketCode || t._id,
      serviceType: t.issueType || 'Breakdown Assistance',
      vehicleName: t.vehicleModel || 'Vehicle',
      vehicleType: 'Car',
      fuelType: '',
      locationSummary: t.locationText || '',
      description: t.notes || '',
      contact: t.customerPhone || '',
      status: t.status ? String(t.status).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Pending',
      assignedHub: t.franchiseId?.garageName || 'Nearest CCCP Hub',
      etaMinutes: t.etaMinutes || 25,
      date: t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : 'Today',
      time: t.createdAt ? new Date(t.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
    })),
    ...requests.filter((localR) => !(emergencyRequests || []).some((srv) => srv.ticketCode === localR.id)),
  ];

  const [serviceType, setServiceType] = useState('Towing Service');
  const [vehicleName, setVehicleName] = useState('');
  const [vehicleType, setVehicleType] = useState('SUV');
  const [fuelType, setFuelType] = useState('Petrol');
  const [additionalDetails, setAdditionalDetails] = useState('');

  const [locationMode, setLocationMode] = useState('live');
  const [locating, setLocating] = useState(false);
  const [detectedAddress, setDetectedAddress] = useState('');
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [manualLoc, setManualLoc] = useState({
    street: '',
    landmark: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    instructions: '',
  });

  const [description, setDescription] = useState('');
  const [altContact, setAltContact] = useState(customer?.mobile || '');
  const [imagePreview, setImagePreview] = useState('');
  const [formError, setFormError] = useState('');

  const handleSelectVehicle = (vId) => {
    const found = vehicles.find((v) => v.id === vId);
    if (!found) return;
    setVehicleName(`${found.brand} ${found.model}`);
    setVehicleType(found.vehicleType || 'SUV');
    setFuelType(found.fuelType || 'Petrol');
  };

  const handleShareLiveLocation = () => {
    if (locating) return;
    setGeoError('');
    setLocationConfirmed(false);
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser. Please enter your address manually.');
      return;
    }
    setLocating(true);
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
          const streetVal = [addr.house_number, addr.road, addr.suburb || addr.neighbourhood || addr.residential]
            .filter(Boolean)
            .join(', ');
          const landmarkVal = addr.building || addr.amenity || addr.tourism || '';
          const cityVal = addr.city || addr.town || addr.municipality || addr.village || '';
          const districtVal = addr.state_district || addr.county || '';
          const stateVal = addr.state || '';
          const pincodeVal = addr.postcode || '';

          setManualLoc((prev) => ({
            ...prev,
            street: streetVal || prev.street,
            landmark: landmarkVal || prev.landmark,
            city: cityVal || prev.city,
            district: districtVal || prev.district,
            state: stateVal || prev.state,
            pincode: pincodeVal || prev.pincode,
          }));

          const summary = [cityVal, stateVal, pincodeVal].filter(Boolean).join(', ');
          const readable = summary || data?.display_name || '';
          if (!readable) throw new Error('Empty address');
          setDetectedAddress(readable);
          setLocationConfirmed(true);
        } catch {
          setGeoError('Unable to fetch your address. Please enter your location manually.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err?.code === 1) {
          setGeoError('Location access denied. Please enable location permission or enter your address manually.');
        } else {
          setGeoError('Unable to retrieve your device location. Please enter your location manually.');
        }
      }
    );
  };

  const getLocationSummary = () => {
    const parts = [
      manualLoc.street,
      manualLoc.landmark,
      manualLoc.city,
      manualLoc.district,
      manualLoc.state,
      manualLoc.pincode,
    ].filter(Boolean);
    return parts.join(', ') || detectedAddress;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!manualLoc.street.trim() || !manualLoc.city.trim()) {
      setFormError('Street / Area and City are mandatory.');
      return;
    }
    const locSummary = getLocationSummary();
    if (!locSummary) {
      setFormError('Please share your live location or enter your location manually.');
      return;
    }
    if (!description.trim()) {
      setFormError('Please enter a brief emergency description.');
      return;
    }

    setSubmittingSos(true);
    const liveRes = await createEmergencyBooking({
      customerName: customer?.name || 'Customer',
      customerPhone: altContact || customer?.mobile || '9880112233',
      vehicleModel: vehicleName.trim() || `${vehicleType} (${fuelType})`,
      issueType: ISSUE_TYPE_MAP[serviceType] || 'Engine Breakdown',
      locationText: locSummary,
      pincode: manualLoc.pincode || customer?.pincode || '560038',
      notes: [description.trim(), additionalDetails.trim()].filter(Boolean).join(' — '),
    });
    setSubmittingSos(false);

    if (!liveRes?.success) {
      createEmergencyRequest({
        serviceType,
        vehicleName: vehicleName.trim() || 'Vehicle',
        vehicleType,
        fuelType,
        additionalDetails,
        locationSummary: locSummary,
        description: description.trim(),
        contact: altContact || customer?.mobile || 'Not provided',
        imagePreview,
      });
      setRequests(getEmergencyRequests());
    }

    if (locSummary) {
      updateProfile({ address: locSummary });
    }
    setShowForm(false);
    if (!standalone) {
      navigate('/emergency');
    }
  };

  const handleAdvanceDemoStatus = (req) => {
    const idx = DEMO_STATUSES.indexOf(req.status);
    if (idx === -1 || idx >= DEMO_STATUSES.length - 1) return;
    const nextStatus = DEMO_STATUSES[idx + 1];
    const updatedList = updateEmergencyRequestStatus(req.id, nextStatus);
    setRequests(updatedList);
    setTrackingReq(updatedList.find((r) => r.id === req.id));
  };

  const handleCancelReq = (req) => {
    const updatedList = cancelEmergencyRequest(req.id);
    setRequests(updatedList);
    setTrackingReq(updatedList.find((r) => r.id === req.id));
  };

  return (
    <section className="space-y-6">
      {!standalone && !hideBanner ? (
        /* Prominent SOS Card on Dashboard */
        <div className="bg-gradient-to-r from-[#E5091B] to-[#B80716] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-white" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold">Need Emergency Roadside Assistance?</h2>
              <p className="text-xs sm:text-sm text-red-100 mt-1">
                Vehicle breakdown? Get quick access to towing, fuel delivery, puncture repair and other emergency services.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => setShowForm(true)}
              className="px-5 py-2.5 rounded-xl bg-white text-[#E5091B] hover:bg-red-50 text-xs font-extrabold tracking-wide shadow-sm"
            >
              REQUEST EMERGENCY HELP
            </button>
            <a
              href="#emergency-history"
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              View Emergency Requests
            </a>
          </div>
        </div>
      ) : standalone ? (
        /* 6 Emergency Service Category Cards on Dedicated Page */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EMERGENCY_SERVICES.map((svc) => {
            const Icon = svc.icon;
            return (
              <div
                key={svc.id}
                className="bg-white rounded-2xl border border-[#EBEBEB] p-5 flex flex-col justify-between hover:border-[#E5091B] transition-colors"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-base font-semibold text-[#171717]">{svc.title}</h3>
                  <p className="text-xs text-[#666666] mt-1">{svc.desc}</p>
                </div>
                <button
                  onClick={() => {
                    setServiceType(svc.id);
                    setShowForm(true);
                  }}
                  className="mt-4 w-full py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-xs font-bold"
                >
                  Select {svc.title}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Emergency Booking History (shown on /emergency standalone page) */}
      {standalone && (
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#171717]">Emergency Booking History</h2>
          {mergedRequests.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-[#CCCCCC] mx-auto" strokeWidth={1.75} />
              <p className="text-sm font-bold text-[#171717]">No emergency requests submitted yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mergedRequests.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#171717]">{r.id}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5091B] text-white">
                          Emergency
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-[#E5091B] border border-red-200">
                        {r.status}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#171717]">{r.serviceType}</p>
                    <p className="text-xs text-[#555555]">
                      {r.vehicleName || 'Vehicle'} • {r.vehicleType || 'Car'} • {r.fuelType || 'Petrol'}
                    </p>
                    <p className="text-xs text-[#666666]">{r.locationSummary}</p>
                    <p className="text-[11px] text-[#888888]">
                      {r.date} {r.time ? `• ${r.time}` : ''}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#EBEBEB] flex justify-end">
                    <button
                      onClick={() => setDetailReq(r)}
                      className="px-4 py-1.5 rounded-xl border border-[#E5E5E5] bg-white text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Emergency Request Form Modal */}
      {showForm &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 z-10 bg-white border-b border-[#EBEBEB] px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-[#171717]">Request Emergency Assistance</h2>
                  <p className="text-xs text-[#666666]">Frontend demonstration — stored locally in your browser.</p>
                </div>
                <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-[#F5F5F5]">
                  <X className="w-5 h-5 text-[#666666]" strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#E5091B]">
                    {formError}
                  </div>
                )}

                {/* Service Selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-[#E5091B]">
                    1. Select Emergency Service *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {EMERGENCY_SERVICES.map((svc) => {
                      const Icon = svc.icon;
                      const active = serviceType === svc.id;
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => setServiceType(svc.id)}
                          className={`p-3.5 rounded-xl border text-left transition-all ${active ? 'border-[#E5091B] bg-red-50/60' : 'border-[#E5E5E5] hover:border-[#CCCCCC]'
                            }`}
                        >
                          <Icon className="w-5 h-5 text-[#E5091B] mb-1.5" strokeWidth={1.75} />
                          <p className="text-xs font-bold text-[#171717]">{svc.title}</p>
                          <p className="text-[11px] text-[#666666] mt-0.5">{svc.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* A. Vehicle Information */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-[#E5091B]">
                      2. Vehicle Information
                    </label>
                    {vehicles.length > 0 && (
                      <select
                        onChange={(e) => handleSelectVehicle(e.target.value)}
                        defaultValue=""
                        className="px-3 py-1.5 border border-[#E5E5E5] rounded-xl text-xs bg-white"
                      >
                        <option value="" disabled>
                          Autofill from My Vehicles...
                        </option>
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.brand} {v.model} ({v.regNumber})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={vehicleName}
                      onChange={(e) => setVehicleName(e.target.value)}
                      placeholder="Brand & Model (Optional)"
                      className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                    />
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    >
                      <option>Car</option>
                      <option>SUV</option>
                      <option>Van</option>
                      <option>Other</option>
                    </select>
                    <select
                      value={fuelType}
                      onChange={(e) => setFuelType(e.target.value)}
                      className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    >
                      <option>Petrol</option>
                      <option>Diesel</option>
                      <option>Electric</option>
                      <option>CNG</option>
                    </select>
                  </div>
                </div>

                {/* B. Location Information */}
                <div className="space-y-3 bg-[#FAFAFA] p-4 rounded-2xl border border-[#EBEBEB]">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-[#E5091B]">
                    3. Location Information *
                  </label>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={locating}
                      onClick={handleShareLiveLocation}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716] disabled:opacity-60"
                    >
                      <MapPin className="w-4 h-4" strokeWidth={1.75} />
                      {locating ? 'Detecting your location...' : 'Share My Live Location'}
                    </button>
                    {detectedAddress && (
                      <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                        <span>
                          Location detected: {detectedAddress} {locationConfirmed ? '(Confirmed)' : ''}
                        </span>
                      </p>
                    )}
                    {geoError && <p className="text-xs text-[#E5091B]">{geoError}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    <input
                      type="text"
                      placeholder="Street / Area *"
                      value={manualLoc.street}
                      onChange={(e) => setManualLoc({ ...manualLoc, street: e.target.value })}
                      className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Building / Landmark"
                      value={manualLoc.landmark}
                      onChange={(e) => setManualLoc({ ...manualLoc, landmark: e.target.value })}
                      className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      placeholder="City *"
                      value={manualLoc.city}
                      onChange={(e) => setManualLoc({ ...manualLoc, city: e.target.value })}
                      className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      placeholder="District"
                      value={manualLoc.district}
                      onChange={(e) => setManualLoc({ ...manualLoc, district: e.target.value })}
                      className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={manualLoc.state}
                      onChange={(e) => setManualLoc({ ...manualLoc, state: e.target.value })}
                      className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      placeholder="PIN Code"
                      value={manualLoc.pincode}
                      onChange={(e) => setManualLoc({ ...manualLoc, pincode: e.target.value })}
                      className="px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white"
                    />
                  </div>
                </div>

                {/* C. Additional Information */}
                <div className="space-y-3">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-[#E5091B]">
                    4. Emergency Description & Contact
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the issue (e.g., engine won't start, flat rear tyre) *"
                    className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={altContact}
                      onChange={(e) => setAltContact(e.target.value)}
                      placeholder="Alternative Contact Number (Optional)"
                      className="px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm"
                    />
                    <label className="flex items-center gap-2 px-3.5 py-2.5 border border-dashed border-[#CCCCCC] rounded-xl text-xs text-[#666666] cursor-pointer">
                      <Upload className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                      <span>{imagePreview ? 'Breakdown image attached' : 'Upload breakdown photo (Optional)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setImagePreview(file.name);
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-5 py-2.5 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#E5091B] hover:bg-[#B80716] text-white text-xs sm:text-sm font-extrabold"
                  >
                    REQUEST EMERGENCY ASSISTANCE
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Emergency Request Tracking Modal */}
      {trackingReq &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#171717]">
                    Emergency Tracking — {trackingReq.id}
                  </h3>
                  <p className="text-xs text-[#666666]">
                    Simulated demonstration tracking (frontend-only).
                  </p>
                </div>
                <button onClick={() => setTrackingReq(null)} className="p-2 rounded-xl hover:bg-[#F5F5F5]">
                  <X className="w-5 h-5 text-[#666666]" strokeWidth={1.75} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAFAFA] p-4 rounded-xl">
                <div>
                  <p className="text-[#888888]">Service</p>
                  <p className="font-bold text-[#171717]">{trackingReq.serviceType}</p>
                </div>
                <div>
                  <p className="text-[#888888]">Vehicle</p>
                  <p className="font-bold text-[#171717]">{trackingReq.regNumber}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[#888888]">Location</p>
                  <p className="font-bold text-[#171717]">{trackingReq.locationSummary}</p>
                </div>
              </div>

              {trackingReq.status !== 'Cancelled' ? (
                <div className="space-y-2">
                  {DEMO_STATUSES.map((st, idx) => {
                    const currentIdx = DEMO_STATUSES.indexOf(trackingReq.status);
                    const done = idx <= currentIdx;
                    return (
                      <div
                        key={st}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs ${done ? 'border-[#E5091B] bg-red-50/50 font-bold text-[#171717]' : 'border-[#EBEBEB] text-[#888888]'
                          }`}
                      >
                        <CheckCircle2
                          className={`w-4 h-4 ${done ? 'text-[#E5091B]' : 'text-[#CCCCCC]'}`}
                          strokeWidth={1.75}
                        />
                        <span>{st}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-50 text-[#E5091B] text-xs font-bold">
                  This emergency request was cancelled.
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#EBEBEB]">
                <div className="flex gap-2">
                  {trackingReq.status !== 'Cancelled' && trackingReq.status !== 'Assistance Completed' && (
                    <>
                      <button
                        onClick={() => handleAdvanceDemoStatus(trackingReq)}
                        className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold"
                      >
                        Simulate Next Demo Status
                      </button>
                      <button
                        onClick={() => handleCancelReq(trackingReq)}
                        className="px-4 py-2 rounded-xl border border-red-200 text-[#E5091B] text-xs font-semibold"
                      >
                        Cancel Request
                      </button>
                    </>
                  )}
                </div>
                <button
                  onClick={() => setTrackingReq(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* View Details Read-Only Modal */}
      {detailReq &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 bg-white border-b border-[#EBEBEB] px-6 py-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-[#171717]">
                    Emergency Request Details — {detailReq.id}
                  </h3>
                  <p className="text-xs text-[#666666]">Read-only summary of your submitted request.</p>
                </div>
                <button onClick={() => setDetailReq(null)} className="p-2 rounded-xl hover:bg-[#F5F5F5]">
                  <X className="w-5 h-5 text-[#666666]" strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
                  <p className="font-extrabold uppercase tracking-wider text-[#E5091B]">A. Request Information</p>
                  <p><span className="font-semibold">Request ID:</span> {detailReq.id}</p>
                  <p><span className="font-semibold">Service Type:</span> {detailReq.serviceType}</p>
                  <p><span className="font-semibold">Submitted:</span> {detailReq.date} {detailReq.time ? `• ${detailReq.time}` : ''}</p>
                  <p><span className="font-semibold">Status:</span> {detailReq.status}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
                  <p className="font-extrabold uppercase tracking-wider text-[#E5091B]">B. Vehicle Information</p>
                  <p><span className="font-semibold">Brand & Model:</span> {detailReq.vehicleName || 'Not provided'}</p>
                  <p><span className="font-semibold">Vehicle Type:</span> {detailReq.vehicleType || 'Not provided'}</p>
                  <p><span className="font-semibold">Fuel Type:</span> {detailReq.fuelType || 'Not provided'}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
                  <p className="font-extrabold uppercase tracking-wider text-[#E5091B]">C. Location Information</p>
                  <p><span className="font-semibold">Complete Address:</span> {detailReq.locationSummary || 'Not provided'}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
                  <p className="font-extrabold uppercase tracking-wider text-[#E5091B]">D. Emergency Issue Details</p>
                  <p><span className="font-semibold">Issue Description:</span> {detailReq.description || 'Not provided'}</p>
                  <p><span className="font-semibold">Additional Notes:</span> {detailReq.additionalDetails || 'Not provided'}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EBEBEB] space-y-1">
                  <p className="font-extrabold uppercase tracking-wider text-[#E5091B]">E. Customer Contact Information</p>
                  <p><span className="font-semibold">Name:</span> {customer?.name || 'Not provided'}</p>
                  <p><span className="font-semibold">Mobile:</span> {detailReq.contact || customer?.mobile || 'Not provided'}</p>
                  <p><span className="font-semibold">Email:</span> {customer?.email || 'Not provided'}</p>
                </div>

                <div className="flex justify-end pt-2 border-t border-[#EBEBEB]">
                  <button
                    onClick={() => setDetailReq(null)}
                    className="px-5 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
