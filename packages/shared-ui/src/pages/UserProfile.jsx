import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Lock,
  Edit3,
  Save,
  X,
  Camera,
  Eye,
  EyeOff,
  Check,
  Copy,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Building2,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/DashboardLayout';

const ROLE_LABELS = {
  admin: 'Main Admin',
  franchise_owner: 'Franchise Owner',
  service_sup: 'Service Supervisor',
  insurance_sup: 'Insurance Supervisor',
  technician: 'Technician',
  customer: 'Customer',
};

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard',
  franchise_owner: '/franchise/dashboard',
  service_sup: '/service-sup/dashboard',
  insurance_sup: '/insurance-sup/dashboard',
  technician: '/technician/dashboard',
  customer: '/customer/dashboard',
};

function evaluatePasswordStrength(pw = '') {
  const checks = {
    minLength: pw.length >= 8,
    hasLetter: /[A-Za-z]/.test(pw),
    hasNumber: /\d/.test(pw),
    hasBonus: /[^A-Za-z0-9]/.test(pw) || (/[A-Z]/.test(pw) && /[a-z]/.test(pw)),
  };
  const score = Object.values(checks).filter(Boolean).length;
  if (!pw) return { score: 0, label: '', tone: 'bg-slate-200 dark:bg-slate-700', textTone: 'text-slate-400', checks };
  if (score <= 1) return { score: 1, label: 'Weak', tone: 'bg-rose-500', textTone: 'text-rose-600 dark:text-rose-400', checks };
  if (score === 2) return { score: 2, label: 'Fair', tone: 'bg-amber-500', textTone: 'text-amber-600 dark:text-amber-400', checks };
  if (score === 3) return { score: 3, label: 'Good', tone: 'bg-sky-500', textTone: 'text-sky-600 dark:text-sky-400', checks };
  return { score: 4, label: 'Strong', tone: 'bg-emerald-500', textTone: 'text-emerald-600 dark:text-emerald-400', checks };
}

function buildInitialForm(u) {
  return {
    name: u?.name || '',
    email: u?.email || '',
    phone: u?.phone || '',
    altPhone: u?.altPhone || '',
    designation: u?.designation || '',
    assignedZone: u?.assignedZone || '',
    workShift: u?.workShift || '',
    dob: u?.dob || '',
    gender: u?.gender || '',
    address: u?.address || '',
    city: u?.city || '',
    state: u?.state || '',
    pincode: u?.pincode || '',
    payoutUpiId: u?.payoutUpiId || '',
    isOnDuty: u?.isOnDuty ?? true,
    avatarUrl: u?.avatarUrl || '',
  };
}

export function UserProfilePanel({
  externalUser = null,
  externalFranchise = null,
  onSaveProfile = null,
  onChangePassword = null,
  extraSection = null,
}) {
  const auth = useAuth?.() || {};
  const rawUser = externalUser || auth.user || {};
  const franchise = externalFranchise !== null ? externalFranchise : auth.franchise || null;
  const user = {
    ...rawUser,
    altPhone: rawUser.altPhone || rawUser.alternatePhone || rawUser.alternateMobile || franchise?.alternateMobile || franchise?.alternatePhone || '',
    dob: rawUser.dob || rawUser.dateOfBirth || franchise?.dateOfBirth || franchise?.dob || '',
    gender: rawUser.gender || franchise?.gender || '',
    address: rawUser.address || rawUser.streetAddress || franchise?.address || franchise?.streetAddress || '',
    city: rawUser.city || franchise?.city || '',
    state: rawUser.state || franchise?.state || '',
    pincode: rawUser.pincode || rawUser.pinCode || franchise?.pincode || franchise?.pinCode || '',
  };
  const refreshProfile = auth.refreshProfile;

  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'security'
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => buildInitialForm(user));
  const [saving, setSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null); // { type: 'success' | 'error', text }

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwNotice, setPwNotice] = useState(null);

  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setForm(buildInitialForm(user));
    }
  }, [
    user?._id,
    user?.name,
    user?.email,
    user?.phone,
    user?.altPhone,
    user?.designation,
    user?.assignedZone,
    user?.workShift,
    user?.dob,
    user?.gender,
    user?.address,
    user?.city,
    user?.state,
    user?.pincode,
    user?.payoutUpiId,
    user?.isOnDuty,
    user?.avatarUrl,
    isEditing,
  ]);

  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  const initials = (form.name || user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  const roleLabel = ROLE_LABELS[user?.role] || 'Workspace User';
  const isStaff = ['admin', 'service_sup', 'insurance_sup', 'technician', 'franchise_owner'].includes(user?.role);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setProfileNotice({ type: 'error', text: 'Please select a PNG, JPG, or WebP image file.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileNotice({ type: 'error', text: 'Profile photo must be smaller than 2 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setForm((prev) => ({ ...prev, avatarUrl: dataUrl }));
      if (!isEditing) {
        try {
          if (onSaveProfile) {
            await onSaveProfile({ avatarUrl: dataUrl });
          } else {
            await api.put('/auth/me/profile', { avatarUrl: dataUrl });
            if (refreshProfile) await refreshProfile();
          }
          setProfileNotice({ type: 'success', text: 'Profile photo updated.' });
          setTimeout(() => setProfileNotice(null), 3500);
        } catch (err) {
          setProfileNotice({ type: 'error', text: err.message || 'Could not update profile photo.' });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileNotice(null);

    if (form.name.trim().length < 2) {
      setProfileNotice({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setProfileNotice({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (form.phone.trim() && form.phone.replace(/\D/g, '').length < 10) {
      setProfileNotice({ type: 'error', text: 'Mobile number must be 10 digits.' });
      return;
    }
    if (form.pincode.trim() && form.pincode.replace(/\D/g, '').length !== 6) {
      setProfileNotice({ type: 'error', text: 'PIN code must be 6 digits.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.replace(/\D/g, '').slice(-10),
        altPhone: form.altPhone.trim() ? form.altPhone.replace(/\D/g, '').slice(-10) : '',
        designation: form.designation.trim(),
        assignedZone: form.assignedZone.trim(),
        workShift: form.workShift.trim(),
        dob: form.dob,
        gender: form.gender,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.replace(/\D/g, '').slice(0, 6),
        payoutUpiId: form.payoutUpiId.trim(),
        isOnDuty: Boolean(form.isOnDuty),
        avatarUrl: form.avatarUrl,
      };

      if (onSaveProfile) {
        await onSaveProfile(payload);
      } else {
        await api.put('/auth/me/profile', payload);
        if (refreshProfile) await refreshProfile();
      }
      setIsEditing(false);
      setProfileNotice({ type: 'success', text: 'Your profile details have been saved.' });
      setTimeout(() => setProfileNotice(null), 4000);
    } catch (err) {
      setProfileNotice({ type: 'error', text: err.message || 'Unable to save profile changes.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setForm(buildInitialForm(user));
    setIsEditing(false);
    setProfileNotice(null);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwNotice(null);

    if (!currentPassword) {
      setPwNotice({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPwNotice({
        type: 'error',
        text: 'New password must be at least 8 characters and contain both letters and numbers.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwNotice({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    if (newPassword === currentPassword) {
      setPwNotice({ type: 'error', text: 'New password must be different from your current password.' });
      return;
    }

    setPwSaving(true);
    try {
      if (onChangePassword) {
        await onChangePassword({ currentPassword, newPassword });
      } else {
        await api.put('/auth/me/password', { currentPassword, newPassword });
        if (refreshProfile) await refreshProfile();
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwNotice({
        type: 'success',
        text: 'Password updated successfully. Use your new password the next time you sign in.',
      });
    } catch (err) {
      setPwNotice({ type: 'error', text: err.message || 'Could not update password.' });
    } finally {
      setPwSaving(false);
    }
  };

  const handleCopyReferral = () => {
    const code = user?.referralCode || '';
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const inputCls =
    'w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-colors';
  const labelCls = 'block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1.5';
  const valueCls = 'text-base font-semibold text-slate-900 dark:text-slate-100 break-words';

  return (
    <div className="space-y-5 w-full">
      {/* Top Identity Header */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt={form.name || 'User avatar'}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#5B52F0] text-white font-display font-bold text-2xl flex items-center justify-center">
                {initials}
              </div>
            )}
            <label
              title="Change profile photo"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-[#5B52F0] text-white flex items-center justify-center cursor-pointer border-2 border-white dark:border-slate-900 transition-colors"
            >
              <Camera size={14} strokeWidth={1.75} />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="min-w-0">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
              {user?.name || 'Workspace Member'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-500 dark:text-slate-400 mt-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">{roleLabel}</span>
              {user?.employeeCode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{user.employeeCode}</span>
                </>
              )}
              {user?.assignedZone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{user.assignedZone}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">Active</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 truncate">
              {user?.email || 'No email on file'}
              {user?.phone ? ` · ${user.phone}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {activeTab === 'details' && !isEditing && (
            <button
              type="button"
              onClick={() => {
                setProfileNotice(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Edit3 size={16} strokeWidth={1.75} />
              <span>Edit Profile</span>
            </button>
          )}
          {activeTab === 'details' && isEditing && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <X size={16} strokeWidth={1.75} />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                form="user-profile-edit-form"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Save size={16} strokeWidth={1.75} />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Two-Column Settings Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation Column */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 flex lg:flex-col gap-1 transition-colors">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`flex-1 lg:flex-none flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'details'
                ? 'bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <User size={17} strokeWidth={1.75} />
            <span>Profile Details</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setActiveTab('security');
            }}
            className={`flex-1 lg:flex-none flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'security'
                ? 'bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
          >
            <Lock size={17} strokeWidth={1.75} />
            <span>Password &amp; Security</span>
          </button>
        </aside>

        {/* Right Active Panel */}
        <div className="lg:col-span-9 xl:col-span-10 space-y-5">
          {activeTab === 'details' && (
            <form
              id="user-profile-edit-form"
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 transition-colors"
            >
              {profileNotice && (
                <div className="px-6 pt-5">
                  <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium ${
                      profileNotice.type === 'error'
                        ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {profileNotice.type === 'error' ? (
                      <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
                    ) : (
                      <CheckCircle2 size={16} strokeWidth={1.75} className="shrink-0" />
                    )}
                    <span>{profileNotice.text}</span>
                  </div>
                </div>
              )}

              {/* Section 1: Personal & Contact Information */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Personal Information</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Keep your contact information and location up to date.
                    </p>
                  </div>
                  {isEditing && (
                    <span className="text-sm font-semibold text-[#5B52F0] dark:text-indigo-400">
                      Editing
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                  <div>
                    <label className={labelCls}>Full Name</label>
                    {isEditing ? (
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className={inputCls}
                      />
                    ) : (
                      <p className={valueCls}>{user?.name || 'Not set'}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Email Address</label>
                    {isEditing ? (
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className={inputCls}
                      />
                    ) : (
                      <p className={valueCls}>{user?.email || 'Not set'}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Mobile Number</label>
                    {isEditing ? (
                      <input
                        type="tel"
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        placeholder="10-digit mobile number"
                        className={`${inputCls} font-mono tabular-nums`}
                      />
                    ) : (
                      <p className={`${valueCls} font-mono tabular-nums`}>{user?.phone || 'Not set'}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Alternate Contact</label>
                    {isEditing ? (
                      <input
                        type="tel"
                        maxLength={10}
                        value={form.altPhone}
                        onChange={(e) => setForm({ ...form, altPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        placeholder="Optional 10-digit number"
                        className={`${inputCls} font-mono tabular-nums`}
                      />
                    ) : (
                      <p className={`${valueCls} font-mono tabular-nums`}>{user?.altPhone || 'Not provided'}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Date of Birth</label>
                    {isEditing ? (
                      <input
                        type="date"
                        value={form.dob}
                        onChange={(e) => setForm({ ...form, dob: e.target.value })}
                        className={inputCls}
                      />
                    ) : (
                      <p className={`${valueCls} tabular-nums`}>{user?.dob || 'Not provided'}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Gender</label>
                    {isEditing ? (
                      <select
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        className={inputCls}
                      >
                        <option value="">Select gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    ) : (
                      <p className={valueCls}>{user?.gender || 'Not provided'}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className={labelCls}>Street Address</label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="House / office address"
                        className={inputCls}
                      />
                    ) : (
                      <p className={valueCls}>{user?.address || 'Not provided'}</p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>City &amp; State</label>
                    {isEditing ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          placeholder="City"
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={form.state}
                          onChange={(e) => setForm({ ...form, state: e.target.value })}
                          placeholder="State"
                          className={inputCls}
                        />
                      </div>
                    ) : (
                      <p className={valueCls}>
                        {[user?.city, user?.state].filter(Boolean).join(', ') || 'Not provided'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>PIN Code</label>
                    {isEditing ? (
                      <input
                        type="text"
                        maxLength={6}
                        value={form.pincode}
                        onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                        placeholder="6-digit PIN"
                        className={`${inputCls} font-mono tabular-nums`}
                      />
                    ) : (
                      <p className={`${valueCls} font-mono tabular-nums`}>{user?.pincode || 'Not provided'}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Role & Workspace Assignment */}
              {isStaff && (
                <div className="p-5 sm:p-6 space-y-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Role &amp; Assignment</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Operational role scope and regional desk assignment.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                    <div>
                      <label className={labelCls}>Portal Role</label>
                      <p className={valueCls}>{roleLabel}</p>
                    </div>

                    <div>
                      <label className={labelCls}>Employee / Partner Code</label>
                      <p className={`${valueCls} font-mono tabular-nums`}>
                        {user?.employeeCode || String(user?._id || '').slice(-8).toUpperCase() || '—'}
                      </p>
                    </div>

                    <div>
                      <label className={labelCls}>Designation</label>
                      {isEditing ? (
                        <input
                          type="text"
                          value={form.designation}
                          onChange={(e) => setForm({ ...form, designation: e.target.value })}
                          placeholder="Job title or designation"
                          className={inputCls}
                        />
                      ) : (
                        <p className={valueCls}>{user?.designation || roleLabel}</p>
                      )}
                    </div>

                    <div>
                      <label className={labelCls}>Assigned Zone / Hub</label>
                      {isEditing ? (
                        <input
                          type="text"
                          value={form.assignedZone}
                          onChange={(e) => setForm({ ...form, assignedZone: e.target.value })}
                          placeholder="Operating zone"
                          className={inputCls}
                        />
                      ) : (
                        <p className={valueCls}>{user?.assignedZone || franchise?.city || 'Headquarters'}</p>
                      )}
                    </div>

                    <div>
                      <label className={labelCls}>Work Shift</label>
                      {isEditing ? (
                        <input
                          type="text"
                          value={form.workShift}
                          onChange={(e) => setForm({ ...form, workShift: e.target.value })}
                          placeholder="e.g. General (9 AM – 6 PM)"
                          className={inputCls}
                        />
                      ) : (
                        <p className={valueCls}>{user?.workShift || 'General (9 AM – 6 PM)'}</p>
                      )}
                    </div>

                    <div>
                      <label className={labelCls}>Member Since</label>
                      <p className={`${valueCls} tabular-nums`}>
                        {user?.joiningDate ||
                          (user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Verified Member')}
                      </p>
                    </div>

                    {user?.role === 'technician' && (
                      <>
                        <div>
                          <label className={labelCls}>Reward Payout UPI ID</label>
                          {isEditing ? (
                            <input
                              type="text"
                              value={form.payoutUpiId}
                              onChange={(e) => setForm({ ...form, payoutUpiId: e.target.value })}
                              placeholder="name@okicici"
                              className={`${inputCls} font-mono`}
                            />
                          ) : (
                            <p className={`${valueCls} font-mono`}>{user?.payoutUpiId || 'Not configured'}</p>
                          )}
                        </div>
                        <div className="flex items-center pt-5">
                          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={!isEditing}
                              checked={form.isOnDuty}
                              onChange={(e) => setForm({ ...form, isOnDuty: e.target.checked })}
                              className="h-4 w-4 rounded border-slate-300 text-[#5B52F0] focus:ring-[#5B52F0]"
                            />
                            <span>On-Duty for Service Assignments</span>
                          </label>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Optional Franchise & Referral Footer Row */}
              {(franchise || user?.referralCode) && (
                <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {franchise && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
                        <Building2 size={15} strokeWidth={1.75} />
                        <span>Linked Franchise Hub</span>
                      </div>
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        {franchise.garageName || franchise.name}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {franchise.franchiseCode || 'Verified Partner'}
                        {franchise.approvedPincodes?.length
                          ? ` · Pincodes: ${franchise.approvedPincodes.join(', ')}`
                          : ''}
                      </p>
                    </div>
                  )}

                  {user?.referralCode && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
                        <ShieldCheck size={15} strokeWidth={1.75} />
                        <span>Personal Referral Code</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                          {user.referralCode}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyReferral}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          {copiedRef ? <Check size={14} strokeWidth={1.75} className="text-emerald-600" /> : <Copy size={14} strokeWidth={1.75} />}
                          <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Bottom Sticky Save Bar when editing */}
              {isEditing && (
                <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/50 rounded-b-2xl flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelEdit}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Save size={15} strokeWidth={1.75} />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {activeTab === 'security' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 transition-colors">
              {/* Change Password Section */}
              <form onSubmit={handlePasswordSubmit} className="p-5 sm:p-6 space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Change Password</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Update your password regularly to keep your account protected. Use at least 8 characters with letters and numbers.
                  </p>
                </div>

                {pwNotice && (
                  <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium ${
                      pwNotice.type === 'error'
                        ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {pwNotice.type === 'error' ? (
                      <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
                    ) : (
                      <CheckCircle2 size={16} strokeWidth={1.75} className="shrink-0" />
                    )}
                    <span>{pwNotice.text}</span>
                  </div>
                )}

                <div className="max-w-xl space-y-4">
                  {/* Current Password */}
                  <div>
                    <label className={labelCls}>Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPw ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter your current password"
                        className={`${inputCls} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw((v) => !v)}
                        aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showCurrentPw ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className={labelCls}>New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPw ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 8 characters with letters & numbers"
                        className={`${inputCls} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw((v) => !v)}
                        aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showNewPw ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
                      </button>
                    </div>

                    {/* Real-Time Strength Meter */}
                    {newPassword && (
                      <div className="mt-2.5 space-y-2">
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4].map((seg) => (
                            <span
                              key={seg}
                              className={`h-1.5 flex-1 rounded-full transition-colors ${
                                strength.score >= seg ? strength.tone : 'bg-slate-200 dark:bg-slate-800'
                              }`}
                            />
                          ))}
                          <span className={`ml-2 text-[11px] font-semibold ${strength.textTone}`}>
                            {strength.label}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                          {[
                            { ok: strength.checks.minLength, text: 'At least 8 characters' },
                            { ok: strength.checks.hasLetter, text: 'Contains a letter' },
                            { ok: strength.checks.hasNumber, text: 'Contains a number' },
                            { ok: strength.checks.hasBonus, text: 'Upper/lower or symbol' },
                          ].map((rule) => (
                            <div
                              key={rule.text}
                              className={`flex items-center gap-1.5 ${
                                rule.ok
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              <Check size={13} strokeWidth={2} />
                              <span>{rule.text}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className={labelCls}>Confirm New Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPw ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                        className={`${inputCls} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw((v) => !v)}
                        aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showConfirmPw ? <EyeOff size={17} strokeWidth={1.75} /> : <Eye size={17} strokeWidth={1.75} />}
                      </button>
                    </div>
                    {confirmPassword && confirmPassword !== newPassword && (
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-1">
                        Passwords do not match.
                      </p>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={pwSaving}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Lock size={15} strokeWidth={1.75} />
                      <span>{pwSaving ? 'Updating Password...' : 'Update Password'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Account Security Overview */}
              <div className="p-5 sm:p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Account Sign-In Summary</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-sm">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Primary Sign-In Email</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block break-all">
                      {user?.email || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Sign-In Mobile</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block tabular-nums">
                      {user?.phone || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Account Status</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 block capitalize">
                      {user?.accountStatus || (user?.isActive === false ? 'Suspended' : 'Active')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Password Last Updated</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block tabular-nums">
                      {user?.passwordUpdatedAt
                        ? new Date(user.passwordUpdatedAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })
                        : 'Standard account password'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {extraSection}
        </div>
      </div>
    </div>
  );
}

export function UserProfile() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <DashboardLayout
      hideSidebar={true}
      title="My Profile"
      subtitle="View and edit your personal details or update your account password."
      actionButton={
        <button
          type="button"
          onClick={() => navigate(ROLE_DASHBOARDS[user?.role] || '/')}
          className="px-4 py-2.5 rounded-xl bg-[#5B52F0] hover:bg-[#4F46E5] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft size={15} strokeWidth={1.75} />
          <span>Back to Dashboard</span>
        </button>
      }
    >
      <UserProfilePanel />
    </DashboardLayout>
  );
}
