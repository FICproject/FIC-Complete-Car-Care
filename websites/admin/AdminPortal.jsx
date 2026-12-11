import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  MapPin,
  SlidersHorizontal,
  IndianRupee,
  Wallet,
  Users,
  ShoppingBag,
  Building2,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { DashboardLayout } from '@cccp/shared-ui';
import { StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Franchises & Pincodes', path: '/admin/franchises', icon: MapPin },
  { label: 'Referral Rewards', path: '/admin/referrals', icon: Wallet },
  { label: 'Settlements & Store', path: '/admin/settlements', icon: IndianRupee },
];

export function AdminPortal() {
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('escalations');
  const [escalations, setEscalations] = useState([]);
  const [franchises, setFranchises] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [refConfig, setRefConfig] = useState({ isEnabled: true, rewardMode: 'fixed', fixedAmount: 300 });
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    try {
      const [s, e, f, st, o, p, rc] = await Promise.all([
        api.get('/admin/dashboard-stats'),
        api.get('/reports'),
        api.get('/admin/franchises'),
        api.get('/admin/settlements'),
        api.get('/store/orders'),
        api.get('/admin/referral-payouts'),
        api.get('/admin/settings/referral-config'),
      ]);
      setStats(s.data);
      setEscalations(e.data || []);
      setFranchises(f.data || []);
      setSettlements(st.data || []);
      setOrders(o.data || []);
      setPayouts(p.data || []);
      if (rc.data) setRefConfig(rc.data);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleResolveEscalation = async (id) => {
    await api.patch(`/reports/${id}`, { status: 'resolved', adminDirective: 'Reviewed and actioned by Main Admin.' });
    setMsg('Escalation resolved.');
    loadAll();
  };

  const handleApproveFranchise = async (f) => {
    await api.patch(`/admin/franchises/${f._id}/kyc`, {
      kycStatus: 'verified',
      approvedPincodes: [f.pincode],
      royaltyRule: { type: 'percentage', value: 15 },
    });
    setMsg(`${f.garageName} verified and mapped to pincode ${f.pincode}.`);
    loadAll();
  };

  const handleReleaseSettlement = async (id) => {
    await api.patch(`/admin/settlements/${id}`, { settlementStatus: 'settled' });
    setMsg('Franchise settlement released.');
    loadAll();
  };

  const handleAdvanceOrder = async (id, status) => {
    await api.patch(`/store/orders/${id}`, { status });
    setMsg(`Order updated to ${status}.`);
    loadAll();
  };

  const handleSaveRefConfig = async (e) => {
    e.preventDefault();
    await api.put('/admin/settings/referral-config', refConfig);
    setMsg('Technician referral reward rate updated.');
    loadAll();
  };

  const handlePayReferral = async (id) => {
    await api.patch(`/admin/referral-payouts/${id}/pay`, {});
    setMsg('Technician referral reward marked as Paid.');
    loadAll();
  };

  return (
    <DashboardLayout navItems={NAV} title="Main Admin Command Center">
      {msg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {msg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>ACTIVE FRANCHISES</span>
            <Building2 size={18} strokeWidth={1.75} className="text-[#0F294A]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{stats?.activeFranchises ?? '—'}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>COMPLETED SERVICES</span>
            <CheckCircle2 size={18} strokeWidth={1.75} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{stats?.completedServices ?? '—'}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>POLICIES ISSUED</span>
            <ShieldCheck size={18} strokeWidth={1.75} className="text-[#D97706]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{stats?.policiesIssued ?? '—'}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>REVENUE & ROYALTY</span>
            <IndianRupee size={18} strokeWidth={1.75} className="text-[#0F294A]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            ₹{stats?.grossRevenue ?? 0} <span className="text-xs font-semibold text-emerald-700">(₹{stats?.totalRoyalty ?? 0} Roy.)</span>
          </div>
        </div>
      </div>

      {/* Action-Required Inbox Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 px-4 pt-3 gap-2">
          {[
            { id: 'escalations', label: `Escalations (${escalations.filter((e) => e.status === 'open').length})` },
            { id: 'kyc', label: `Franchise KYC & MOU (${franchises.filter((f) => f.kycStatus === 'pending').length})` },
            { id: 'settlements', label: `Settlements & Orders (${settlements.length})` },
            { id: 'referrals', label: `Tech Referral Payouts (${payouts.filter((p) => p.payoutStatus === 'approved_pending_payout').length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition ${
                tab === t.id ? 'bg-white border-[#0F294A] text-[#0F294A]' : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'escalations' && (
            <div className="space-y-3">
              {escalations.map((esc) => (
                <div key={esc._id} className="p-4 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={15} strokeWidth={1.75} className="text-red-600" />
                      <span className="font-bold text-sm">{esc.reportCode} • {esc.targetLabel}</span>
                      <StatusBadge status={esc.status === 'open' ? 'escalated' : 'completed'} labelOverride={esc.status} />
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{esc.issueCategory}: {esc.description}</p>
                  </div>
                  {esc.status === 'open' && (
                    <button
                      onClick={() => handleResolveEscalation(esc._id)}
                      className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'kyc' && (
            <div className="space-y-3">
              {franchises.map((f) => (
                <div key={f._id} className="p-4 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{f.garageName}</span>
                      <StatusBadge status={f.kycStatus} />
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {f.city} • Pincode: {f.pincode} • GSTIN: {f.gstin || 'N/A'} • Bays: {f.bayCount}
                    </div>
                  </div>
                  {f.kycStatus === 'pending' && (
                    <button
                      onClick={() => handleApproveFranchise(f)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Approve & Map Pincode
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'settlements' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-bold text-sm text-slate-900 mb-3">Franchise Royalty & Settlement Queue</h3>
                <div className="space-y-2">
                  {settlements.map((s) => (
                    <div key={s._id} className="p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-bold">{s.bookingId?.bookingCode}</span> • {s.franchiseId?.garageName} • Gross: ₹{s.royaltyBreakdown?.grossAmount} • Royalty: ₹{s.royaltyBreakdown?.companyRoyalty} • <strong>Payable: ₹{s.royaltyBreakdown?.franchisePayable}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={s.settlementStatus} />
                        {s.settlementStatus === 'ready_for_payout' && (
                          <button onClick={() => handleReleaseSettlement(s._id)} className="px-3 py-1.5 rounded bg-[#0F294A] text-white text-xs font-semibold">
                            Release Payout
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-sm text-slate-900 mb-3">Procurement Store Orders</h3>
                <div className="space-y-2">
                  {orders.map((o) => (
                    <div key={o._id} className="p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-bold">{o.orderCode}</span> • {o.franchiseId?.garageName} • ₹{o.totalAmount} • Ref: {o.paymentRef}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} />
                        {o.status === 'pending_verification' && (
                          <button onClick={() => handleAdvanceOrder(o._id, 'dispatched')} className="px-3 py-1.5 rounded bg-[#D97706] text-white text-xs font-semibold">
                            Verify & Dispatch
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'referrals' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveRefConfig} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-end gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Active Technician Referral Reward (INR)</label>
                  <input
                    type="number"
                    value={refConfig.fixedAmount}
                    onChange={(e) => setRefConfig({ ...refConfig, fixedAmount: Number(e.target.value) })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-40"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold">
                  Update Referral Rate
                </button>
              </form>

              <div className="space-y-2">
                {payouts.map((p) => (
                  <div key={p._id} className="p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-bold">{p.rewardCode}</span> • Tech: {p.technicianId?.name} ({p.technicianId?.payoutUpiId || 'No UPI'}) • Policy: {p.leadId?.vehicleRegNo} • <strong>₹{p.rewardAmount}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={p.payoutStatus} />
                      {p.payoutStatus === 'approved_pending_payout' && (
                        <button onClick={() => handlePayReferral(p._id)} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                          Release Payout
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
