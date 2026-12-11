import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Check, ShieldCheck, ArrowLeft, Camera, Lock } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/DashboardLayout';

const ROLE_DASHBOARDS = {
  admin: '/admin/dashboard',
  franchise_owner: '/franchise/dashboard',
  service_sup: '/service-sup/dashboard',
  insurance_sup: '/insurance-sup/dashboard',
  technician: '/technician/dashboard',
  customer: '/customer/dashboard',
};

export function UserProfile() {
  const navigate = useNavigate();
  const { user, franchise, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [payoutUpiId, setPayoutUpiId] = useState(user?.payoutUpiId || '');
  const [isOnDuty, setIsOnDuty] = useState(user?.isOnDuty ?? true);
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/me/profile', { name, email, avatarUrl, payoutUpiId, isOnDuty });
      await refreshProfile();
      setSavedMsg('Profile updated successfully.');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      setSavedMsg(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    if (newPassword !== confirmPassword) {
      setPwMsg('New passwords do not match.');
      return;
    }
    try {
      await api.put('/auth/me/password', { currentPassword, newPassword });
      setPwMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwMsg(err.message);
    }
  };

  const copyReferral = () => {
    navigator.clipboard.writeText(`${window.location.origin}/register?ref=${user?.referralCode || ''}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <DashboardLayout
      hideSidebar={true}
      title="My Profile & Account Settings"
      actionButton={
        <button
          onClick={() => navigate(ROLE_DASHBOARDS[user?.role] || '/')}
          className="px-4 py-2 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-xs font-semibold inline-flex items-center gap-2 transition"
        >
          <ArrowLeft size={15} strokeWidth={1.75} />
          <span>Back to Dashboard</span>
        </button>
      }
    >
      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-200">
            <div className="relative">
              {avatarUrl ? (
                <img src={avatarUrl} alt={user?.name} className="w-16 h-16 rounded-full object-cover border-2 border-[#D97706]" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#0F294A] text-white flex items-center justify-center font-bold text-xl">
                  {user?.name?.charAt(0)}
                </div>
              )}
              <label
                className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#D97706] text-white cursor-pointer hover:bg-amber-600 shadow"
                title="Upload Profile Photo"
              >
                <Camera size={13} strokeWidth={1.75} />
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
            <div>
              <div className="font-bold text-slate-900">{user?.name}</div>
              <div className="text-xs font-semibold text-[#D97706] uppercase">{user?.role?.replace('_', ' ')}</div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile</label>
              <input value={user?.phone || ''} disabled className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>

          {user?.role === 'technician' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reward Payout UPI ID</label>
                <input value={payoutUpiId} onChange={(e) => setPayoutUpiId(e.target.value)} placeholder="name@okicici" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={isOnDuty} onChange={(e) => setIsOnDuty(e.target.checked)} />
                <span>Currently On-Duty for Assignments</span>
              </label>
            </>
          )}

          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#0F294A] hover:bg-[#1E3A5F] text-white text-sm font-semibold">
            Save Changes
          </button>
          {savedMsg && <p className="text-xs font-medium text-emerald-700">{savedMsg}</p>}
        </form>

        <div className="space-y-6">
          {/* Change Password Card */}
          <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Lock size={16} strokeWidth={1.75} className="text-[#0F294A]" />
              <span>Change Password</span>
            </div>
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="password"
                placeholder="New Password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="password"
                placeholder="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold">
              Update Password
            </button>
            {pwMsg && <p className="text-xs font-medium text-emerald-700">{pwMsg}</p>}
          </form>

          {/* Referral Code Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck size={18} strokeWidth={1.75} className="text-[#D97706]" />
              <span>Personal Referral Code</span>
            </div>
            <p className="text-xs text-slate-600">Share this code with car owners for service bookings or motor insurance referrals.</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-lg bg-slate-100 font-mono text-sm font-bold text-[#0F294A]">
                {user?.referralCode || 'FIC-USER'}
              </code>
              <button
                type="button"
                onClick={copyReferral}
                className="px-3 py-2 rounded-lg bg-[#D97706] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {copied ? <Check size={14} strokeWidth={1.75} /> : <Copy size={14} strokeWidth={1.75} />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {franchise && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-2">
              <div className="font-bold text-sm text-slate-900">Assigned Franchise Details</div>
              <div className="text-sm text-slate-700">{franchise.garageName} ({franchise.franchiseCode || 'Pending Code'})</div>
              <div className="text-xs text-slate-500">Approved Pincodes: {(franchise.approvedPincodes || []).join(', ') || 'Pending Admin Mapping'}</div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
