import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, CheckCircle2, ArrowLeft, ArrowRight, UserPlus } from 'lucide-react';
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
      if (!form.address.trim()) errs.address = 'Current Address is required.';
      if (!form.city.trim()) errs.city = 'City is required.';
      if (!form.district.trim()) errs.district = 'District is required.';
      if (!form.state.trim()) errs.state = 'State is required.';
      if (!/^\d{6}$/.test(form.pincode.trim())) errs.pincode = 'Enter a valid 6-digit PIN code.';
    }
    if (s === 2) {
      if (!form.jobRole.trim()) errs.jobRole = 'Job Role is required.';
      if (form.specializations.length === 0) errs.specializations = 'Select at least one specialization.';
      if (!form.experience.trim()) errs.experience = 'Years of Experience is required.';
      if (!form.joiningDate) errs.joiningDate = 'Joining Date is required.';
      if (!form.serviceCentre) errs.serviceCentre = 'Assigned Service Centre is required.';
    }
    if (s === 4) {
      if (!form.emergencyName.trim()) errs.emergencyName = 'Emergency Contact Person is required.';
      if (!form.emergencyRelation.trim()) errs.emergencyRelation = 'Relationship is required.';
      if (!/^[6-9]\d{9}$/.test(form.emergencyPhone.replace(/\D/g, '').slice(-10))) {
        errs.emergencyPhone = 'Enter a valid 10-digit emergency number.';
      }
      if (form.tempPassword && form.tempPassword !== form.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match.';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(5, s + 1));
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
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Full Name *</label>
                <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.fullName && <p className="text-red-600 mt-1">{errors.fullName}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Date of Birth *</label>
                <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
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
                <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="10-digit mobile" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.mobile && <p className="text-red-600 mt-1">{errors.mobile}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Alternative Mobile</label>
                <input value={form.altMobile} onChange={(e) => setForm({ ...form, altMobile: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Email Address *</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value, loginEmail: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.email && <p className="text-red-600 mt-1">{errors.email}</p>}
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-medium text-slate-700 block mb-1">Current Address *</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.address && <p className="text-red-600 mt-1">{errors.address}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">City *</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.city && <p className="text-red-600 mt-1">{errors.city}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">District *</label>
                <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.district && <p className="text-red-600 mt-1">{errors.district}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">State *</label>
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.state && <p className="text-red-600 mt-1">{errors.state}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">PIN Code *</label>
                <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="6-digit PIN" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.pincode && <p className="text-red-600 mt-1">{errors.pincode}</p>}
              </div>
            </div>
          )}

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
                <input value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.emergencyName && <p className="text-red-600 mt-1">{errors.emergencyName}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Relationship *</label>
                <input value={form.emergencyRelation} onChange={(e) => setForm({ ...form, emergencyRelation: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.emergencyRelation && <p className="text-red-600 mt-1">{errors.emergencyRelation}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Emergency Contact Number *</label>
                <input value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                {errors.emergencyPhone && <p className="text-red-600 mt-1">{errors.emergencyPhone}</p>}
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Login Username / Email</label>
                <input value={form.loginEmail || form.email} onChange={(e) => setForm({ ...form, loginEmail: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Temporary Password</label>
                <input type="password" value={form.tempPassword} onChange={(e) => setForm({ ...form, tempPassword: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-medium text-slate-700 block mb-1">Confirm Password</label>
                <input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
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
