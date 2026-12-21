import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, CheckCircle2, ArrowLeft, ArrowRight, UserPlus, Eye, EyeOff } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

const SPECIALIZATIONS = [
  'General Car Mechanic',
  'Engine Specialist',
  'Electrical Technician',
  'AC Technician',
  'Denting and Painting',
  'Tyre and Wheel Specialist',
  'Battery Specialist',
  'Vehicle Diagnostics',
  'Washing and Detailing',
  'Multi-Specialist Technician',
];

export default function TechnicianRegistrationModal({ onClose, onSuccess }) {
  const { data, addTechnician } = useFranchise();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setErrors((prev) => ({ ...prev, address: 'Geolocation is not supported by your browser.' }));
      return;
    }
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`
          );
          const json = await res.json();
          const addr = json?.address || {};
          const cityVal = (addr.city || addr.town || addr.village || '').replace(/[^a-zA-Z\s]/g, '');
          const districtVal = (addr.state_district || addr.county || cityVal).replace(/[^a-zA-Z\s]/g, '');
          const stateVal = (addr.state || '').replace(/[^a-zA-Z\s]/g, '');
          const pinVal = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
          const fullAddr = json?.display_name || `${addr.road || ''} ${addr.suburb || ''}`.trim();
          setForm((prev) => ({
            ...prev,
            address: fullAddr || prev.address,
            city: cityVal || prev.city,
            district: districtVal || prev.district,
            state: stateVal || prev.state,
            pincode: pinVal || prev.pincode,
          }));
          setErrors((prev) => ({
            ...prev,
            address: '',
            city: '',
            district: '',
            state: '',
            pincode: '',
          }));
        } catch {
          setErrors((prev) => ({ ...prev, address: 'Unable to fetch address from location.' }));
        } finally {
          setDetectingLocation(false);
        }
      },
      () => {
        setDetectingLocation(false);
        setErrors((prev) => ({ ...prev, address: 'Location permission denied or unavailable.' }));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    id: `TECH-${Math.floor(200 + Math.random() * 799)}`,
    fullName: '',
    photo: '',
    dob: '',
    gender: 'Male',
    mobile: '',
    altMobile: '',
    email: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    employeeId: '',
    jobRole: 'Senior Technician',
    specializations: ['General Car Mechanic'],
    experience: '',
    prevWorkplace: '',
    joiningDate: new Date().toISOString().split('T')[0],
    employmentType: 'Full-Time',
    workShift: 'Morning',
    salary: '',
    serviceCentre: data.centres[0]?.name || 'CCCP Hub — Indiranagar',
    skills: '',
    certifications: '',
    training: '',
    licenseNo: '',
    aadhaarDoc: '',
    panDoc: '',
    addressDoc: '',
    dlDoc: '',
    certDoc: '',
    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: '',
    loginEmail: '',
    tempPassword: '',
    confirmPassword: '',
    accountStatus: 'Active',
  });

  const handleFile = (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setErrors((prev) => ({ ...prev, [field]: 'Only JPG, JPEG, PNG, or PDF files are allowed.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [field]: 'File size must be under 5MB.' }));
      return;
    }
    setForm((prev) => ({ ...prev, [field]: file.name }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleSpec = (spec) => {
    setForm((prev) => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter((s) => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  const validateStep = (s) => {
    const errs = {};
    if (s === 1) {
      if (!form.fullName.trim()) errs.fullName = 'Full Name is required.';
      if (!form.dob) errs.dob = 'Date of Birth is required.';
      if (!/^[6-9]\d{9}$/.test(form.mobile.replace(/\D/g, '').slice(-10))) {
        errs.mobile = 'Enter a valid 10-digit mobile number.';
      } else if (data.technicians.some((t) => t.mobile.replace(/\D/g, '').endsWith(form.mobile.replace(/\D/g, '').slice(-10)))) {
        errs.mobile = 'A technician with this mobile number already exists.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        errs.email = 'Enter a valid email address.';
      } else if (data.technicians.some((t) => t.email.toLowerCase() === form.email.trim().toLowerCase())) {
        errs.email = 'A technician with this email already exists.';
      }
      if (form.address.trim().length < 5) errs.address = 'Current address is required (minimum 5 characters).';
      if (!form.city.trim() || !/^[a-zA-Z\s]+$/.test(form.city.trim())) errs.city = 'City is required (letters and spaces only).';
      if (!form.district.trim() || !/^[a-zA-Z\s]+$/.test(form.district.trim())) errs.district = 'District is required (letters and spaces only).';
      if (!form.state.trim() || !/^[a-zA-Z\s]+$/.test(form.state.trim())) errs.state = 'State is required (letters and spaces only).';
      if (!/^[1-9]\d{5}$/.test(form.pincode.trim())) errs.pincode = 'Enter a valid 6-digit PIN code.';
      if (!/^[a-zA-Z\s]{2,}$/.test(form.fullName.trim())) {
        errs.fullName = 'Full name must contain only letters and spaces.';
      }
      const today = new Date();
      const maxDobDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      const dobDate = form.dob ? new Date(`${form.dob}T00:00:00`) : null;
      if (!form.dob || !dobDate || Number.isNaN(dobDate.getTime()) || dobDate > maxDobDate) {
        errs.dob = 'Technician must be at least 18 years old.';
      }
      if (form.altMobile.trim()) {
        if (!/^[6-9]\d{9}$/.test(form.altMobile.trim())) {
          errs.altMobile = 'Enter a valid 10-digit alternative mobile number.';
        } else if (form.altMobile.trim() === form.mobile.trim()) {
          errs.altMobile = 'Alternative mobile cannot be the same as primary mobile.';
        }
      }
    }
    if (s === 2) {
      if (!form.jobRole.trim()) errs.jobRole = 'Job Role is required.';
      if (form.specializations.length === 0) errs.specializations = 'Select at least one specialization.';
      if (!form.experience.trim()) errs.experience = 'Years of Experience is required.';
      if (!form.joiningDate) errs.joiningDate = 'Joining Date is required.';
      if (!form.serviceCentre) errs.serviceCentre = 'Assigned Service Centre is required.';
    }
    if (s === 4) {
      if (!form.emergencyName.trim()) {
        errs.emergencyName = 'Emergency Contact Person is required.';
      } else if (/[^A-Za-z\s]/.test(form.emergencyName)) {
        errs.emergencyName = 'Name must contain only letters and spaces.';
      }
      if (!form.emergencyRelation.trim()) {
        errs.emergencyRelation = 'Relationship is required.';
      } else if (/[^A-Za-z\s]/.test(form.emergencyRelation)) {
        errs.emergencyRelation = 'Relationship must contain only letters and spaces.';
      }
      if (!/^[6-9]\d{9}$/.test(form.emergencyPhone.replace(/\D/g, ''))) {
        errs.emergencyPhone = 'Enter a valid 10-digit emergency number.';
      }
      const loginMail = (form.loginEmail || form.email || '').trim();
      if (!loginMail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginMail)) {
        errs.loginEmail = 'Enter a valid email address.';
      }
      if (!form.tempPassword || form.tempPassword.length < 8) {
        errs.tempPassword = 'Password must be at least 8 characters.';
      }
      if (!form.confirmPassword || form.tempPassword !== form.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match.';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const checkAvailability = async (mobileVal, emailVal) => {
    try {
      const token = sessionStorage.getItem('cccp_franchise_session_v2') || '';
      const params = new URLSearchParams();
      if (mobileVal) params.set('mobile', mobileVal);
      if (emailVal) params.set('email', emailVal);
      const res = await fetch(`/api/v1/admin/check-user-availability?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json().catch(() => null);
      return json?.data || { mobileExists: false, emailExists: false };
    } catch {
      return { mobileExists: false, emailExists: false };
    }
  };

  const handleNext = async () => {
    if (!validateStep(step)) return;
    if (step === 1) {
      const { mobileExists, emailExists } = await checkAvailability(form.mobile.trim(), form.email.trim());
      if (mobileExists || emailExists) {
        setErrors((prev) => ({
          ...prev,
          ...(mobileExists ? { mobile: 'A user with this mobile number already exists.' } : {}),
          ...(emailExists ? { email: 'A user with this email address already exists.' } : {}),
        }));
        return;
      }
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.submit;
      return next;
    });
    try {
      await addTechnician({
        id: form.id,
        name: form.fullName.trim(),
        mobile: form.mobile.trim(),
        email: (form.loginEmail || form.email).trim(),
        password: form.tempPassword || 'Password@123',
        specialization: form.specializations.join(', '),
        experience: `${form.experience} yrs`,
        availability: 'Available',
        serviceCentre: form.serviceCentre,
        joiningDate: form.joiningDate,
        verificationStatus: form.aadhaarDoc || form.panDoc ? 'Documents Uploaded' : 'Pending',
        franchiseId: data.profile.franchiseId,
        status: form.accountStatus,
      });
      if (onSuccess) onSuccess(form.fullName.trim());
      onClose();
    } catch (err) {
      setErrors((prev) => ({ ...prev, submit: err?.message || 'Unable to register technician right now.' }));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[#0F172A] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-600" strokeWidth={1.75} />
              Register New Technician
            </h2>
            <p className="text-xs text-slate-500">Step {step} of 5 • Franchise: {data.profile.franchiseId}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 pt-4 flex flex-wrap gap-2">
          {['1. Personal', '2. Professional', '3. Skills & Docs', '4. Emergency & Login', '5. Review'].map((lbl, idx) => (
            <span
              key={lbl}
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                step === idx + 1 ? 'bg-indigo-600 text-white' : step > idx + 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {lbl}
            </span>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {step === 1 && (() => {
            const d = new Date();
            const maxDob = `${d.getFullYear() - 18}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Full Name *</label>
                <input
                  placeholder="Enter technician's full name"
                  value={form.fullName}
                  onChange={(e) => {
                    const cleaned = e.target.value
                      .replace(/[^a-zA-Z\s]/g, '')
                      .replace(/\b\w/g, (ch) => ch.toUpperCase());
                    setForm({ ...form, fullName: cleaned });
                    setErrors((prev) => ({
                      ...prev,
                      fullName: cleaned.trim().length >= 2 ? '' : 'Full name must contain only letters and spaces.',
                    }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.fullName ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.fullName && <p className="text-red-600 mt-1">{errors.fullName}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Date of Birth *</label>
                <input
                  type="date"
                  max={maxDob}
                  value={form.dob}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, dob: val });
                    setErrors((prev) => ({
                      ...prev,
                      dob: !val || val > maxDob ? 'Technician must be at least 18 years old.' : '',
                    }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.dob ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.dob && <p className="text-red-600 mt-1">{errors.dob}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={form.mobile}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setForm({ ...form, mobile: digits });
                    setErrors((prev) => ({
                      ...prev,
                      mobile: digits.length === 10 && /^[6-9]\d{9}$/.test(digits) ? '' : 'Enter a valid 10-digit mobile number.',
                    }));
                  }}
                  onBlur={async () => {
                    if (/^[6-9]\d{9}$/.test(form.mobile.trim())) {
                      const { mobileExists } = await checkAvailability(form.mobile.trim(), '');
                      if (mobileExists) {
                        setErrors((prev) => ({ ...prev, mobile: 'A user with this mobile number already exists.' }));
                      }
                    }
                  }}
                  placeholder="10-digit mobile"
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.mobile ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.mobile && <p className="text-red-600 mt-1">{errors.mobile}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Alternative Mobile</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={form.altMobile}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setForm({ ...form, altMobile: digits });
                    let msg = '';
                    if (digits && !/^[6-9]\d{9}$/.test(digits)) msg = 'Enter a valid 10-digit alternative mobile number.';
                    else if (digits && digits === form.mobile) msg = 'Alternative mobile cannot be the same as primary mobile.';
                    setErrors((prev) => ({ ...prev, altMobile: msg }));
                  }}
                  placeholder="10-digit mobile (optional)"
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.altMobile ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.altMobile && <p className="text-red-600 mt-1">{errors.altMobile}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="technician@example.com"
                  value={form.email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, email: val, loginEmail: val });
                    setErrors((prev) => ({
                      ...prev,
                      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()) ? '' : 'Please enter a valid email address.',
                    }));
                  }}
                  onBlur={async () => {
                    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
                      const { emailExists } = await checkAvailability('', form.email.trim());
                      if (emailExists) {
                        setErrors((prev) => ({ ...prev, email: 'A user with this email address already exists.' }));
                      }
                    }
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.email ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.email && <p className="text-red-600 mt-1">{errors.email}</p>}
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="font-medium text-slate-700">Current Address *</label>
                  <button
                    type="button"
                    disabled={detectingLocation}
                    onClick={handleDetectLocation}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-[11px] font-semibold border border-blue-200 transition disabled:opacity-50 cursor-pointer"
                  >
                    {detectingLocation ? 'Detecting...' : 'Detect Live Location'}
                  </button>
                </div>
                <input
                  value={form.address}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, address: val });
                    setErrors((prev) => ({
                      ...prev,
                      address: val.trim().length >= 5 ? '' : 'Current address is required (minimum 5 characters).',
                    }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.address ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.address && <p className="text-red-600 mt-1">{errors.address}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">City *</label>
                <input
                  placeholder="Enter city (e.g., Bengaluru)"
                  value={form.city}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                    setForm({ ...form, city: cleaned });
                    setErrors((prev) => ({ ...prev, city: cleaned.trim() ? '' : 'City is required.' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.city ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.city && <p className="text-red-600 mt-1">{errors.city}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">District *</label>
                <input
                  placeholder="Enter district"
                  value={form.district}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                    setForm({ ...form, district: cleaned });
                    setErrors((prev) => ({ ...prev, district: cleaned.trim() ? '' : 'District is required.' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.district ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.district && <p className="text-red-600 mt-1">{errors.district}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">State *</label>
                <input
                  placeholder="Enter state (e.g., Karnataka)"
                  value={form.state}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                    setForm({ ...form, state: cleaned });
                    setErrors((prev) => ({ ...prev, state: cleaned.trim() ? '' : 'State is required.' }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.state ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.state && <p className="text-red-600 mt-1">{errors.state}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">PIN Code *</label>
                <input
                  type="tel"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setForm({ ...form, pincode: digits });
                    setErrors((prev) => ({
                      ...prev,
                      pincode: /^[1-9]\d{5}$/.test(digits) ? '' : 'Enter a valid 6-digit PIN code.',
                    }));
                  }}
                  placeholder="6-digit PIN"
                  className={`w-full px-3 py-2 border rounded-xl text-sm ${errors.pincode ? 'border-red-500' : 'border-slate-200'}`}
                />
                {errors.pincode && <p className="text-red-600 mt-1">{errors.pincode}</p>}
              </div>
            </div>
            );
          })()}

          {step === 2 && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Technician ID</label>
                  <input disabled value={form.id} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50 font-mono" />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Job Role *</label>
                  <input value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                  {errors.jobRole && <p className="text-red-600 mt-1">{errors.jobRole}</p>}
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Years of Experience *</label>
                  <input type="number" min="0" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                  {errors.experience && <p className="text-red-600 mt-1">{errors.experience}</p>}
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Joining Date *</label>
                  <input type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Employment Type</label>
                  <select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                    <option>Full-Time</option><option>Part-Time</option><option>Contract</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Assigned Service Centre *</label>
                  <select value={form.serviceCentre} onChange={(e) => setForm({ ...form, serviceCentre: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white">
                    {data.centres.map((c) => <option key={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-2">Specializations *</label>
                <div className="flex flex-wrap gap-2">
                  {SPECIALIZATIONS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => toggleSpec(sp)}
                      className={`px-3 py-1.5 rounded-xl border font-semibold ${
                        form.specializations.includes(sp) ? 'bg-indigo-600 text-white border-orange-500' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
                {errors.specializations && <p className="text-red-600 mt-1">{errors.specializations}</p>}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Technical Skills" className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                <input value={form.certifications} onChange={(e) => setForm({ ...form, certifications: e.target.value })} placeholder="Certifications" className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'aadhaarDoc', label: 'Aadhaar Card' },
                  { key: 'panDoc', label: 'PAN Card' },
                  { key: 'addressDoc', label: 'Address Proof' },
                  { key: 'dlDoc', label: 'Driving License (Optional)' },
                  { key: 'certDoc', label: 'Technical Certificates' },
                ].map((d) => (
                  <label key={d.key} className="flex items-center gap-2 p-3 border border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-orange-500">
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span className="truncate">{form[d.key] ? `${d.label}: ${form[d.key]}` : `Upload ${d.label} (PDF/JPG/PNG)`}</span>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleFile(d.key, e)} />
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Emergency Contact Person *</label>
                <input
                  value={form.emergencyName}
                  onChange={(e) => setForm({ ...form, emergencyName: e.target.value.replace(/[^A-Za-z\s]/g, '') })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
                {errors.emergencyName && <p className="text-red-600 mt-1">{errors.emergencyName}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Relationship *</label>
                <input
                  value={form.emergencyRelation}
                  onChange={(e) => setForm({ ...form, emergencyRelation: e.target.value.replace(/[^A-Za-z\s]/g, '') })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
                {errors.emergencyRelation && <p className="text-red-600 mt-1">{errors.emergencyRelation}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Emergency Contact Number *</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={form.emergencyPhone}
                  onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
                {errors.emergencyPhone && <p className="text-red-600 mt-1">{errors.emergencyPhone}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Login Username / Email</label>
                <input value={form.loginEmail || form.email} onChange={(e) => setForm({ ...form, loginEmail: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.loginEmail && <p className="text-red-600 mt-1">{errors.loginEmail}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Temporary Password *</label>
                <div className="relative">
                  <input
                    type={form._showTempPass ? 'text' : 'password'}
                    value={form.tempPassword}
                    onChange={(e) => setForm({ ...form, tempPassword: e.target.value })}
                    className="w-full px-3 py-2 pr-9 border border-slate-200 rounded-xl text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, _showTempPass: !form._showTempPass })}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {form._showTempPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.tempPassword && <p className="text-red-600 mt-1">{errors.tempPassword}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Confirm Password *</label>
                <div className="relative">
                  <input
                    type={form._showConfirmPass ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 pr-9 border border-slate-200 rounded-xl text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, _showConfirmPass: !form._showConfirmPass })}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {form._showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-red-600 mt-1">{errors.confirmPassword}</p>}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
              {errors.submit && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {errors.submit}
                </div>
              )}
              <p className="font-medium text-sm text-[#0F172A] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} /> Review Technician Details
              </p>
              <p><strong>ID:</strong> {form.id} • <strong>Name:</strong> {form.fullName}</p>
              <p><strong>Mobile:</strong> {form.mobile} • <strong>Email:</strong> {form.email}</p>
              <p><strong>Role:</strong> {form.jobRole} • <strong>Experience:</strong> {form.experience} yrs</p>
              <p><strong>Specializations:</strong> {form.specializations.join(', ')}</p>
              <p><strong>Service Centre:</strong> {form.serviceCentre}</p>
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Previous
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 px-5 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-medium"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Register Technician'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
