import React, { useState } from 'react';
import { Copy, Check, UserCircle, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/DashboardLayout';

export function UserProfile() {
  const { user, franchise, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [payoutUpiId, setPayoutUpiId] = useState(user?.payoutUpiId || '');
  const [isOnDuty, setIsOnDuty] = useState(user?.isOnDuty ?? true);
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/me/profile', { name, payoutUpiId, isOnDuty });
      await refreshProfile();
      setSavedMsg('Profile updated successfully.');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      setSavedMsg(err.message);
    }
  };

  const copyReferral = () => {
    navigator.clipboard.writeText(`${window.location.origin}/register?ref=${user?.referralCode || ''}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <DashboardLayout
      navItems={[{ label: 'My Profile', path: '/profile', icon: UserCircle }]}
      title="My Profile & Account Settings"
    >
      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-12 h-12 rounded-full bg-[#0F294A] text-white flex items-center justify-center font-bold text-lg">
              {user?.name?.charAt(0)}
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
              <input value={user?.email || ''} disabled className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500" />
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

          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#0F294A] text-white text-sm font-semibold">
            Save Changes
          </button>
          {savedMsg && <p className="text-xs font-medium text-emerald-700">{savedMsg}</p>}
        </form>

        <div className="space-y-6">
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
