import React, { useState, useEffect } from 'react';
import {
  Wrench,
  ShieldPlus,
  Wallet,
  Camera,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { DashboardLayout } from '@cccp/shared-ui';
import { StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'My Jobs', path: '/technician/dashboard', icon: Wrench },
  { label: 'Refer Insurance', path: '/technician/refer', icon: ShieldPlus },
  { label: 'Referral Earnings', path: '/technician/earnings', icon: Wallet },
];

export function TechnicianPortal() {
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [refRate, setRefRate] = useState(300);
  const [refForm, setRefForm] = useState({ customerName: '', customerPhone: '', vehicleRegNo: '', inquiryType: 'Renewal' });
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const [b, e, cfg] = await Promise.all([
        api.get('/bookings'),
        api.get('/technician/referral-earnings'),
        api.get('/admin/settings/referral-config'),
      ]);
      setBookings(b.data?.bookings || []);
      setEarnings(e.data || []);
      if (cfg.data?.fixedAmount) setRefRate(cfg.data.fixedAmount);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartJob = async (id) => {
    await api.patch(`/bookings/${id}/start`, {});
    setMsg('Job started with Before photo.');
    loadData();
  };

  const handleSubmitQc = async (id) => {
    await api.patch(`/bookings/${id}/submit-qc`, {});
    setMsg('After photo & 5-point checklist submitted for QC.');
    loadData();
  };

  const handleReferInsurance = async (e) => {
    e.preventDefault();
    await api.post('/insurance/leads', refForm);
    setRefForm({ customerName: '', customerPhone: '', vehicleRegNo: '', inquiryType: 'Renewal' });
    setMsg(`Insurance referral submitted. Eligible reward: ₹${refRate} upon policy issuance.`);
    loadData();
  };

  const totalEarned = earnings.reduce((s, e) => s + (e.rewardAmount || 0), 0);

  return (
    <DashboardLayout navItems={NAV} title="Technician Floor Portal">
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}

      <div className="max-w-xl mx-auto space-y-6">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">ASSIGNED</div>
            <div className="text-xl font-extrabold text-[#0F294A]">{bookings.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">ACTIVE</div>
            <div className="text-xl font-extrabold text-[#D97706]">{bookings.filter((b) => b.status === 'in_progress').length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">REF. EARNED</div>
            <div className="text-xl font-extrabold text-emerald-700">₹{totalEarned}</div>
          </div>
        </div>

        {/* Job Cards */}
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#D97706]">{b.serviceMode.replace('_', ' ')} • {b.servicePincode}</span>
                <StatusBadge status={b.status} />
              </div>
              <div>
                <div className="text-lg font-extrabold text-slate-900">{b.vehicleSnapshot?.registrationNumber}</div>
                <div className="text-sm text-slate-600">{b.vehicleSnapshot?.make} {b.vehicleSnapshot?.model} • {b.servicePackage?.serviceName}</div>
              </div>

              {b.status === 'rework_required' && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertTriangle size={16} strokeWidth={1.75} className="shrink-0 mt-0.5" />
                  <span><strong>Rework Note:</strong> {b.serviceSupRemarks}</span>
                </div>
              )}

              {b.status === 'assigned' && (
                <button
                  onClick={() => handleStartJob(b._id)}
                  className="w-full min-h-[48px] rounded-xl bg-[#D97706] text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Camera size={18} strokeWidth={1.75} />
                  <span>START JOB — CAPTURE BEFORE PHOTO</span>
                </button>
              )}

              {(b.status === 'in_progress' || b.status === 'rework_required') && (
                <button
                  onClick={() => handleSubmitQc(b._id)}
                  className="w-full min-h-[48px] rounded-xl bg-[#0F294A] text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={18} strokeWidth={1.75} />
                  <span>SUBMIT QC — CAPTURE AFTER PHOTO</span>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Refer Car Insurance */}
        <form onSubmit={handleReferInsurance} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <ShieldPlus size={18} strokeWidth={1.75} className="text-[#D97706]" />
              <span>Refer Car for Insurance</span>
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
              Reward: ₹{refRate} / Policy
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input placeholder="Owner Name" value={refForm.customerName} onChange={(e) => setRefForm({ ...refForm, customerName: e.target.value })} required className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm" />
            <input placeholder="Mobile No." value={refForm.customerPhone} onChange={(e) => setRefForm({ ...refForm, customerPhone: e.target.value })} required className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm" />
            <input placeholder="Car Reg No." value={refForm.vehicleRegNo} onChange={(e) => setRefForm({ ...refForm, vehicleRegNo: e.target.value })} required className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm uppercase" />
            <select value={refForm.inquiryType} onChange={(e) => setRefForm({ ...refForm, inquiryType: e.target.value })} className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm">
              <option value="Renewal">Renewal</option>
              <option value="Expired">Expired</option>
              <option value="New Car">New Car</option>
            </select>
          </div>
          <button type="submit" className="w-full min-h-[48px] rounded-xl bg-[#0F294A] text-white font-bold text-sm">
            Submit Insurance Referral
          </button>
        </form>

        {/* Referral Earnings */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <h2 className="font-bold text-base text-slate-900">My Referral Earnings</h2>
          {earnings.length === 0 ? (
            <p className="text-xs text-slate-500">No converted policy payouts yet.</p>
          ) : (
            earnings.map((e) => (
              <div key={e._id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{e.rewardCode}</span> • {e.leadId?.vehicleRegNo}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-700">₹{e.rewardAmount}</span>
                  <StatusBadge status={e.payoutStatus} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
