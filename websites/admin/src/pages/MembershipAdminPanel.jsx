import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard, Plus, Edit3, CheckCircle2, XCircle, RefreshCw, X } from 'lucide-react';

function getToken() {
  const rawKeys = [
    sessionStorage.getItem('cccp_admin_session_v2'),
    localStorage.getItem('cccp_admin_session_v2'),
    localStorage.getItem('cccp_admin_token'),
    localStorage.getItem('cccp_token'),
    localStorage.getItem('token'),
  ];
  for (const val of rawKeys) {
    if (!val) continue;
    if (val.startsWith('{')) {
      try {
        const parsed = JSON.parse(val);
        if (parsed?.token) return parsed.token;
        if (parsed?.accessToken) return parsed.accessToken;
      } catch {
        continue;
      }
    } else {
      return val;
    }
  }
  return '';
}

export function MembershipAdminPanel({ role = 'admin' }) {
  const [plans, setPlans] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('plans');
  const [editingPlan, setEditingPlan] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    duration: '1',
    durationUnit: 'months',
    exteriorWash: '3',
    interiorCleaning: '0',
    priorityBooking: false,
    isActive: true,
    termsAndConditions: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const token = getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [pRes, bRes, mRes, rRes] = await Promise.all([
        fetch('/api/v1/admin/membership-plans', { headers }),
        fetch('/api/v1/supervisor/membership-bookings', { headers }),
        fetch('/api/v1/admin/memberships', { headers }),
        fetch('/api/v1/admin/membership-redemptions', { headers }),
      ]);
      const pJson = await pRes.json().catch(() => null);
      const bJson = await bRes.json().catch(() => null);
      const mJson = await mRes.json().catch(() => null);
      const rJson = await rRes.json().catch(() => null);
      if (pRes.ok && pJson?.success) setPlans(Array.isArray(pJson.data) ? pJson.data : []);
      if (bRes.ok && bJson?.success) setBookings(Array.isArray(bJson.data) ? bJson.data : []);
      if (mRes.ok && mJson?.success) setMemberships(Array.isArray(mJson.data) ? mJson.data : []);
      if (rRes.ok && rJson?.success) setRedemptions(Array.isArray(rJson.data) ? rJson.data : []);
    } catch {
      setErr('Unable to load membership data.');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdd = () => {
    setEditingPlan(null);
    setForm({
      name: '',
      description: '',
      price: '',
      duration: '1',
      durationUnit: 'months',
      exteriorWash: '3',
      interiorCleaning: '0',
      priorityBooking: false,
      isActive: true,
      termsAndConditions: 'Valid at all participating CCCP hubs for the registered vehicle.',
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingPlan(p);
    setForm({
      name: p.name || '',
      description: p.description || '',
      price: String(p.price ?? ''),
      duration: String(p.duration ?? 1),
      durationUnit: p.durationUnit || 'months',
      exteriorWash: String(p.serviceCredits?.exteriorWash ?? 0),
      interiorCleaning: String(p.serviceCredits?.interiorCleaning ?? 0),
      priorityBooking: Boolean(p.priorityBooking),
      isActive: Boolean(p.isActive),
      termsAndConditions: p.termsAndConditions || '',
    });
    setModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const token = getToken();
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        duration: Number(form.duration),
        durationUnit: form.durationUnit,
        serviceCredits: {
          exteriorWash: Number(form.exteriorWash) || 0,
          interiorCleaning: Number(form.interiorCleaning) || 0,
        },
        priorityBooking: Boolean(form.priorityBooking),
        isActive: Boolean(form.isActive),
        termsAndConditions: form.termsAndConditions,
      };
      const url = editingPlan
        ? `/api/v1/admin/membership-plans/${editingPlan._id}`
        : '/api/v1/admin/membership-plans';
      const res = await fetch(url, {
        method: editingPlan ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErr(json?.message || 'Failed to save plan');
        return;
      }
      setModalOpen(false);
      setMsg(editingPlan ? 'Membership plan updated.' : 'Membership plan created.');
      await loadAll();
    } catch {
      setErr('Network error while saving plan.');
    } finally {
      setSaving(false);
    }
  };

  const togglePlanStatus = async (p) => {
    const token = getToken();
    await fetch(`/api/v1/admin/membership-plans/${p._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    await loadAll();
  };

  const approveBooking = async (b) => {
    const token = getToken();
    const res = await fetch(`/api/v1/membership-bookings/${b._id}/approve`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      setMsg(`Approved ${b.bookingId} and deducted 1 credit.`);
      await loadAll();
    } else {
      setErr(json?.message || 'Failed to approve booking.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Plan
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{err}</div>}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Plans</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{plans.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Active Memberships</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{memberships.filter((m) => m.status === 'Active').length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Membership Bookings</p>
          <p className="text-2xl font-extrabold text-indigo-600 mt-1">{bookings.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Redemptions</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{redemptions.length}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'plans', label: `Plans (${plans.length})` },
          { id: 'memberships', label: `Customer Memberships (${memberships.length})` },
          {
            id: 'pending_renewal',
            label: `Pending Renewal (${memberships.filter((m) => {
              if (!m.expiryDate && !m.endDate) return false;
              const exp = new Date(m.expiryDate || m.endDate).getTime();
              return Number.isFinite(exp) && exp <= Date.now() + 6 * 24 * 60 * 60 * 1000;
            }).length})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
              tab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-slate-500">Loading...</p>
      ) : tab === 'plans' ? (
        plans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <CreditCard className="w-8 h-8 text-indigo-500 mx-auto" />
            <h3 className="text-sm font-semibold text-[#0F172A]">No membership plans found</h3>
            <p className="text-xs text-slate-500">Click &apos;+ Add Plan&apos; to create your first membership plan.</p>
          </div>
        ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                    {p.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{p.duration} {p.durationUnit}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0F172A]">₹{Number(p.price).toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-600">
                Exterior Washes: <strong>{p.serviceCredits?.exteriorWash ?? 0}</strong> • Interior Cleaning: <strong>{p.serviceCredits?.interiorCleaning ?? 0}</strong>
              </p>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => togglePlanStatus(p)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {p.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
        )
      ) : tab === 'pending_renewal' ? (
        (() => {
          const renewalList = memberships.filter((m) => {
            if (!m.expiryDate && !m.endDate) return false;
            const exp = new Date(m.expiryDate || m.endDate).getTime();
            return Number.isFinite(exp) && exp <= Date.now() + 6 * 24 * 60 * 60 * 1000;
          });
          return renewalList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">No Pending Renewals</p>
              <p className="text-xs text-slate-500">All customer memberships that are expired or expiring within 6 days will appear here.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                  <tr>
                    <th className="p-3 text-left">Customer</th>
                    <th className="p-3 text-left">Plan</th>
                    <th className="p-3 text-left">Expiry Date</th>
                    <th className="p-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {renewalList.map((m) => {
                    const exp = new Date(m.expiryDate || m.endDate);
                    const isExpired = exp.getTime() < Date.now();
                    return (
                      <tr key={m._id || m.id} className="border-t border-slate-100">
                        <td className="p-3 font-semibold text-slate-800">{m.customerId?.name || m.customerName || 'Customer'}</td>
                        <td className="p-3 text-slate-600">{m.planId?.name || m.planName || 'Membership'}</td>
                        <td className="p-3 text-slate-600">{exp.toLocaleDateString('en-IN')}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${isExpired ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                            {isExpired ? 'Expired' : 'Expiring Soon'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()
      ) : tab === 'bookings' ? (
        <div className="space-y-2">
          {bookings.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-white rounded-2xl border">No membership bookings yet.</p>
          ) : tab === 'redemptions' ? (
        <div className="space-y-2">
          {redemptions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-white rounded-2xl border">No redemptions recorded yet.</p>
          ) : (
            redemptions.map((r) => (
              <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{r.redemptionId} • {r.membershipId?.membershipId || ''}</p>
                  <p className="text-slate-500">
                    {r.customerId?.name || 'Customer'} • {r.creditCategory} (-{r.creditsDeducted} credit) • {r.franchiseId?.workshopName || ''}
                  </p>
                </div>
                <span className="text-slate-500">{r.approvedAt ? new Date(r.approvedAt).toLocaleDateString() : ''}</span>
              </div>
            ))
          )}
        </div>
      ) : (
            bookings.map((b) => (
              <div key={b._id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{b.bookingId} • {b.serviceName}</p>
                  <p className="text-slate-500">
                    {b.customerId?.name || 'Customer'} • {b.membershipId?.membershipId || ''} • Status: <strong>{b.bookingStatus}</strong>
                  </p>
                </div>
                {b.bookingStatus === 'Pending Supervisor Approval' && (
                  <button
                    type="button"
                    onClick={() => approveBooking(b)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Completion
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : tab === 'redemptions' ? (
        <div className="space-y-2">
          {redemptions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-white rounded-2xl border">No redemptions recorded yet.</p>
          ) : (
            redemptions.map((r) => (
              <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#0F172A]">{r.redemptionId} • {r.membershipId?.membershipId || ''}</p>
                  <p className="text-slate-500">
                    {r.customerId?.name || 'Customer'} • {r.creditCategory} (-{r.creditsDeducted} credit) • {r.franchiseId?.workshopName || ''}
                  </p>
                </div>
                <span className="text-slate-500">{r.approvedAt ? new Date(r.approvedAt).toLocaleDateString() : ''}</span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {memberships.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">No Customer Memberships Found</p>
              <p className="text-xs text-slate-500">Customers who activate a Car Wash Membership will appear here with their plan, remaining credits, and status.</p>
            </div>
          ) : (
            memberships.map((m) => (
              <div key={m._id} className="bg-white rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50/40 to-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm">
                <div>
                  <p className="font-bold text-[#0F172A]">{m.membershipId} • {m.planSnapshot?.name || m.planName || 'Membership'}</p>
                  <p className="text-slate-500 mt-0.5">
                    {m.customerId?.name || m.customerName || 'Customer'} ({m.customerId?.phone || m.customerId?.mobile || ''}) • Remaining: {m.remainingCredits?.exteriorWash ?? 0} Ext / {m.remainingCredits?.interiorCleaning ?? 0} Int
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-400/25 border border-amber-400 text-amber-900 font-bold">{m.status || 'Active'}</span>
              </div>
            ))
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSavePlan} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-[#0F172A]">{editingPlan ? 'Edit Membership Plan' : 'Add Membership Plan'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="font-semibold block mb-1">Plan Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Price (₹) *</label>
                <input required type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Duration (Months) *</label>
                <input required type="number" min="1" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Exterior Wash Credits</label>
                <input type="number" min="0" value={form.exteriorWash} onChange={(e) => setForm({ ...form, exteriorWash: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Interior Cleaning Credits</label>
                <input type="number" min="0" value={form.interiorCleaning} onChange={(e) => setForm({ ...form, interiorCleaning: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div className="col-span-2">
                <label className="font-semibold block mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
