import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Briefcase,
  Wrench,
  FileText,
  Settings,
  ShieldCheck,
  Edit3,
  Save,
  X,
  Upload,
  Eye,
  EyeOff,
  Download,
  Lock,
  Bell,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Camera,
  Star,
  Clock,
  MapPin,
} from 'lucide-react';
import { useTech } from '../store/techStore';

export default function TechProfilePage() {
  const { state, updateState, logout, updateTechProfile, changePassword, toggleAvailability } = useTech();
  const navigate = useNavigate();
  const { technician, jobs, reviews = [] } = state;

  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [availability, setAvailability] = useState(technician.available ? 'Available' : 'Offline');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docs, setDocs] = useState(technician.profileDocs || []);

  const [form, setForm] = useState({
    name: technician.name || '',
    dob: technician.dob || '',
    gender: technician.gender || '',
    mobile: technician.mobile || '',
    email: technician.email || '',
    altMobile: technician.altMobile || '',
    address: technician.address || '',
    city: technician.city || '',
    district: technician.district || '',
    state: technician.state || '',
    pincode: technician.pincode || '',
  });

  React.useEffect(() => {
    setAvailability(technician.available ? 'Available' : 'Offline');
    if (!isEditing) {
      setForm({
        name: technician.name || '',
        dob: technician.dob || '',
        gender: technician.gender || '',
        mobile: technician.mobile || '',
        email: technician.email || '',
        altMobile: technician.altMobile || '',
        address: technician.address || '',
        city: technician.city || '',
        district: technician.district || '',
        state: technician.state || '',
        pincode: technician.pincode || '',
      });
    }
  }, [technician, isEditing]);

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [passwordMsg, setPasswordMsg] = useState(null);

  const completedCount = jobs.filter((j) => j.status === 'Completed').length;
  const inProgressCount = jobs.filter((j) => j.status === 'In Progress').length;
  const pendingCount = jobs.filter((j) => !['Completed', 'Closed', 'Cancelled'].includes(j.status)).length;
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + (r.rating || 5), 0) / reviews.length).toFixed(1)
    : '4.8';

  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.mobile.trim() || !form.email.trim()) {
      setFeedback({ type: 'error', text: 'Full name, mobile number, and email address are required.' });
      return;
    }
    try {
      await updateTechProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.mobile,
        altPhone: form.altMobile,
        dob: form.dob,
        gender: form.gender,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
      });
      setIsEditing(false);
      setFeedback({ type: 'success', text: 'Profile information saved successfully.' });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to save profile changes.' });
    }
  };

  const handleCancelEdit = () => {
    setForm({
      name: technician.name || '',
      dob: technician.dob || '',
      gender: technician.gender || '',
      mobile: technician.mobile || '',
      email: technician.email || '',
      altMobile: technician.altMobile || '',
      address: technician.address || '',
      city: technician.city || '',
      district: technician.district || '',
      state: technician.state || '',
      pincode: technician.pincode || '',
    });
    setIsEditing(false);
    setFeedback(null);
  };

  const handleAvailabilityChange = async (val) => {
    setAvailability(val);
    try {
      await toggleAvailability(val === 'Available');
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to update availability.' });
    }
  };

  const handleDocUpload = (docId, file) => {
    if (!file) return;
    const updated = docs.map((d) =>
      d.id === docId
        ? { ...d, fileName: file.name, status: 'Pending', uploadedAt: new Date().toISOString().slice(0, 10) }
        : d
    );
    setDocs(updated);
    updateState((prev) => ({
      ...prev,
      technician: { ...prev.technician, profileDocs: updated },
    }));
    setFeedback({ type: 'success', text: `${file.name} uploaded and marked for verification.` });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (!passwordForm.current || !passwordForm.next || !passwordForm.confirm) {
      setPasswordMsg({ type: 'error', text: 'All password fields are required.' });
      return;
    }
    if (passwordForm.next.length < 8 || !/[A-Za-z]/.test(passwordForm.next) || !/\d/.test(passwordForm.next)) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 8 characters with letters and numbers.' });
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwSaving(true);
    try {
      await changePassword({
        currentPassword: passwordForm.current,
        newPassword: passwordForm.next,
      });
      setPasswordForm({ current: '', next: '', confirm: '' });
      setPasswordMsg({ type: 'success', text: 'Password updated successfully. Use your new password on next sign-in.' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message || 'Could not update password.' });
    } finally {
      setPwSaving(false);
    }
  };

  const togglePref = (key) => {
    updateState((prev) => ({
      ...prev,
      technician: {
        ...prev.technician,
        preferences: {
          ...prev.technician.preferences,
          [key]: !prev.technician.preferences?.[key],
        },
      },
    }));
  };

  const initials = (technician.name || 'RK')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);

  return (
    <div className="space-y-5 w-full">
      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {feedback.text}
        </div>
      )}

      {/* 1. Profile Overview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-[#109B76] text-white flex items-center justify-center text-2xl font-extrabold shadow-sm">
              {initials}
            </div>
            <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#182529] text-white flex items-center justify-center border-2 border-white">
              <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-[#0F172A]">{technician.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F2] text-[#109B76] text-xs font-semibold">
                Active
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                {technician.verificationStatus}
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              {[technician.id, technician.designation || 'Technician'].filter(Boolean).join(' • ')}
            </p>
            <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1">
              <MapPin className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} />
              {[technician.franchiseName || technician.assignedZone, technician.city].filter(Boolean).join(', ') || 'Assigned Workshop'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={availability}
            onChange={(e) => handleAvailabilityChange(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#109B76]"
          >
            <option value="Available">Available</option>
            <option value="Offline">Offline</option>
          </select>

          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#109B76] hover:bg-[#0d8565] text-white text-sm font-semibold transition-colors"
            >
              <Edit3 className="w-4 h-4" strokeWidth={1.75} /> Edit Profile
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-semibold"
              >
                <X className="w-4 h-4" strokeWidth={1.75} /> Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#109B76] hover:bg-[#0d8565] text-white text-sm font-semibold"
              >
                <Save className="w-4 h-4" strokeWidth={1.75} /> Save Changes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Personal Information */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-bold text-[#0F172A] flex items-center gap-2 text-base">
            <User className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} /> Personal Information
          </h2>
          {isEditing && <span className="text-xs font-semibold text-[#109B76]">Editing Mode</span>}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
          {[
            { key: 'name', label: 'Full Name *', type: 'text' },
            { key: 'dob', label: 'Date of Birth', type: 'date' },
            { key: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'] },
            { key: 'mobile', label: 'Mobile Number *', type: 'text' },
            { key: 'email', label: 'Email Address *', type: 'email' },
            { key: 'altMobile', label: 'Alternative Contact Number', type: 'text' },
            { key: 'address', label: 'Residential Address *', type: 'text', span: 'sm:col-span-2 lg:col-span-3' },
            { key: 'city', label: 'City *', type: 'text' },
            { key: 'district', label: 'District', type: 'text' },
            { key: 'state', label: 'State *', type: 'text' },
            { key: 'pincode', label: 'PIN Code *', type: 'text' },
          ].map((field) => (
            <div key={field.key} className={field.span || ''}>
              <label className="block text-slate-500 font-medium mb-1">{field.label}</label>
              {isEditing ? (
                field.type === 'select' ? (
                  <select
                    value={form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-[#0F172A] font-medium focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                  >
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type}
                    value={form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-[#0F172A] font-medium focus:outline-none focus:ring-2 focus:ring-[#109B76]"
                  />
                )
              ) : (
                <p className="font-semibold text-[#0F172A] py-1.5">{form[field.key] || 'Not provided'}</p>
              )}
            </div>
          ))}
        </div>
      </form>

      {/* 3. Professional Information & 4. Work Information */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-[#0F172A] flex items-center gap-2 text-sm border-b border-slate-100 pb-3">
            <Briefcase className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} /> Professional Information
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Technician ID</span><p className="font-semibold text-[#0F172A]">{technician.id || '—'}</p></div>
            <div><span className="text-slate-500">Job Designation</span><p className="font-semibold text-[#0F172A]">{technician.designation || 'Technician'}</p></div>
            <div><span className="text-slate-500">Specialization</span><p className="font-semibold text-[#0F172A]">{technician.specialization || '—'}</p></div>
            <div><span className="text-slate-500">Years of Experience</span><p className="font-semibold text-[#0F172A]">{technician.experience || '—'}</p></div>
            <div><span className="text-slate-500">Date of Joining</span><p className="font-semibold text-[#0F172A]">{technician.joiningDate || '—'}</p></div>
            <div><span className="text-slate-500">Employment Type</span><p className="font-semibold text-[#0F172A]">{technician.employmentType || '—'}</p></div>
            <div><span className="text-slate-500">Reporting Manager</span><p className="font-semibold text-[#0F172A]">{technician.reportingManager || 'Franchise Owner'}</p></div>
            <div><span className="text-slate-500">Assigned Franchise</span><p className="font-semibold text-[#0F172A]">{technician.franchiseName || technician.assignedZone || '—'}</p></div>
            <div className="col-span-2">
              <span className="text-slate-500">Technical Skills</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {(technician.skills || []).length > 0 ? (
                  technician.skills.map((skill) => (
                    <span key={skill} className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">{skill}</span>
                  ))
                ) : (
                  <span className="text-slate-400">No skills listed yet</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-[#0F172A] flex items-center gap-2 text-sm border-b border-slate-100 pb-3">
            <Wrench className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} /> Work Information
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">Assigned Service Centre</span><p className="font-semibold text-[#0F172A]">{technician.franchiseName || technician.assignedZone || '—'}</p></div>
            <div><span className="text-slate-500">Current Work Status</span><p className="font-semibold text-[#109B76]">{availability}</p></div>
            <div><span className="text-slate-500">Total Jobs Completed</span><p className="font-semibold text-[#0F172A]">{completedCount}</p></div>
            <div><span className="text-slate-500">Pending Jobs</span><p className="font-semibold text-[#0F172A]">{pendingCount}</p></div>
            <div><span className="text-slate-500">Jobs In Progress</span><p className="font-semibold text-[#0F172A]">{inProgressCount}</p></div>
            <div><span className="text-slate-500">Customer Rating</span><p className="font-semibold text-[#0F172A] flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> {reviews.length ? `${avgRating} / 5.0` : 'No reviews yet'}</p></div>
            <div><span className="text-slate-500">Working Hours</span><p className="font-semibold text-[#0F172A]">{technician.workingHours || '—'}</p></div>
            <div><span className="text-slate-500">Payout UPI ID</span><p className="font-semibold text-[#0F172A]">{technician.payoutUpiId || '—'}</p></div>
          </div>
        </div>
      </div>

      {/* 5. Documents & Certifications */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-bold text-[#0F172A] flex items-center gap-2 text-sm border-b border-slate-100 pb-3">
          <FileText className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} /> Documents & Certifications
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {docs.length === 0 ? (
            <p className="sm:col-span-2 lg:col-span-3 text-xs text-slate-500 py-4 text-center">
              No verification documents uploaded yet. Contact your franchise owner for document verification.
            </p>
          ) : (
          docs.map((doc) => (
            <div key={doc.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-xs text-[#0F172A]">{doc.label}</p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      doc.status === 'Verified'
                        ? 'bg-emerald-50 text-emerald-700'
                        : doc.status === 'Rejected'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 truncate">{doc.fileName}</p>
                <p className="text-[10px] text-slate-400">Updated: {doc.uploadedAt}</p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Eye className="w-3 h-3" strokeWidth={1.75} /> Preview
                </button>
                <a
                  href={`data:text/plain;charset=utf-8,${encodeURIComponent(`Document: ${doc.label}\nFile: ${doc.fileName}\nStatus: ${doc.status}`)}`}
                  download={doc.fileName}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" strokeWidth={1.75} /> Download
                </a>
                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#182529] text-white text-[11px] font-semibold cursor-pointer hover:opacity-90 ml-auto">
                  <Upload className="w-3 h-3" strokeWidth={1.75} /> Upload
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => handleDocUpload(doc.id, e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          ))
          )}
        </div>
      </div>

      {/* 6. Account Settings */}
      <form onSubmit={handlePasswordUpdate} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-bold text-[#0F172A] flex items-center gap-2 text-sm">
            <Lock className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} /> Change Password
          </h2>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} /> Logout
          </button>
        </div>
        {passwordMsg && (
          <div className={`px-3 py-2 rounded-xl text-xs font-semibold ${passwordMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            {passwordMsg.text}
          </div>
        )}
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 font-medium mb-1">Current Password</label>
            <div className="relative">
              <input
                type={showPw.current ? 'text' : 'password'}
                value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                placeholder="Current password"
                className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#109B76]"
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => ({ ...p, current: !p.current }))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle current password visibility"
              >
                {showPw.current ? <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">New Password</label>
            <div className="relative">
              <input
                type={showPw.next ? 'text' : 'password'}
                value={passwordForm.next}
                onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                placeholder="Min 8 chars, letters & numbers"
                className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#109B76]"
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => ({ ...p, next: !p.next }))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle new password visibility"
              >
                {showPw.next ? <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">Confirm New Password</label>
            <div className="relative">
              <input
                type={showPw.confirm ? 'text' : 'password'}
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#109B76]"
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => ({ ...p, confirm: !p.confirm }))}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle confirm password visibility"
              >
                {showPw.confirm ? <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />}
              </button>
            </div>
          </div>
        </div>
        <button type="submit" disabled={pwSaving} className="px-4 py-2 rounded-xl bg-[#182529] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60">
          {pwSaving ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-[#0F172A]">{previewDoc.label}</h3>
              <button onClick={() => setPreviewDoc(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <FileText className="w-10 h-10 text-[#109B76] mx-auto" strokeWidth={1.5} />
              <p className="text-xs font-bold text-[#0F172A]">{previewDoc.fileName}</p>
              <p className="text-[11px] text-slate-500">Verification Status: {previewDoc.status}</p>
              <p className="text-[11px] text-slate-400">Uploaded on {previewDoc.uploadedAt}</p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 rounded-xl bg-[#182529] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
