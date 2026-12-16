import React, { useState } from 'react';
import { Package, FileText, IndianRupee, Star, Bell, HelpCircle, User, Settings, CheckCircle2 } from 'lucide-react';
import { useTech } from '../store/techStore';

export function TechPartsPage() {
  const { state, requestSparePart } = useTech();
  const [search, setSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState(state.jobs[0]?.id || '');

  const filtered = state.sparePartsCatalog.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Spare Parts & Materials</h1>
        <select
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border bg-white text-xs font-semibold"
        >
          {state.jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.id} — {j.vehicle}</option>
          ))}
        </select>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search spare parts..."
        className="w-full sm:w-80 px-4 py-2.5 rounded-xl border bg-white text-sm"
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold text-orange-600">{p.category}</span>
              <h2 className="font-bold text-[#0B1F3A] mt-1">{p.name}</h2>
              <p className="text-xs text-slate-500 mt-1">Stock: {p.stock} • ₹{p.unitPrice}</p>
            </div>
            <button
              onClick={() => requestSparePart(selectedJobId, p, 1)}
              className="mt-4 w-full py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold"
            >
              Add to {selectedJobId}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-[#0B1F3A] mb-3 flex items-center gap-2">
          <Package className="w-4 h-4 text-orange-500" /> Parts Requests History
        </h2>
        <div className="space-y-2 text-xs">
          {state.partsRequests.map((pr) => (
            <div key={pr.id} className="p-3 rounded-xl bg-slate-50 flex justify-between">
              <span><strong>{pr.id}</strong> • {pr.partName} (x{pr.qty}) for {pr.jobId}</span>
              <span className="font-semibold text-emerald-700">{pr.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TechReportsPage() {
  const { state } = useTech();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Service Reports</h1>
      {state.reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <FileText className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-bold text-[#0B1F3A]">No service reports found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            Completed job reports and inspection summaries will appear here once submitted.
          </p>
        </div>
      ) : (
      <div className="grid md:grid-cols-2 gap-4">
        {state.reports.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs font-bold text-orange-600">{r.id} • {r.jobId}</span>
              <span className="text-xs text-slate-500">{r.completionDate}</span>
            </div>
            <h2 className="font-bold text-[#0B1F3A]">{r.customerName}</h2>
            <p className="text-xs text-slate-600"><strong>Findings:</strong> {r.findings}</p>
            <p className="text-xs text-slate-600"><strong>Work Performed:</strong> {r.workPerformed}</p>
            <p className="text-xs font-bold text-[#0B1F3A] pt-2">
              Parts: ₹{r.partsCost} • Labour: ₹{r.labourCharges}
            </p>
            <button
              onClick={() => window.print()}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" /> Print / Download Report
            </button>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}

export function TechEarningsPage() {
  const { state, submitInsuranceReferral, refreshLiveData, loadingLive } = useTech();
  const wallet = state.referralWallet || { totalEarned: 0, pendingAmount: 0, paidAmount: 0, leads: [], ledger: [] };
  const completed = state.payments.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.netPayable, 0);
  const pending = state.payments.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.netPayable, 0);

  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    vehicleReg: '',
    vehicleMakeModel: '',
    policyType: 'comprehensive',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const handleRefer = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.customerPhone.trim()) return;
    setSubmitting(true);
    setMsg('');
    try {
      const lead = await submitInsuranceReferral(form);
      setForm({ customerName: '', customerPhone: '', vehicleReg: '', vehicleMakeModel: '', policyType: 'comprehensive', notes: '' });
      setMsg(
        `Referral submitted to Insurance Supervisor! Locked reward: ₹${Number(lead?.lockedRewardAmount || 0).toLocaleString('en-IN')}.`
      );
    } catch (err) {
      setMsg(err?.message || 'Unable to submit referral.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Earnings & Referral Wallet</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track workshop job earnings and live insurance referral rewards credited automatically upon policy issuance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshLiveData()}
          disabled={loadingLive}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B1F3A] w-fit"
        >
          Refresh Ledger
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-emerald-600 mb-2" strokeWidth={1.75} />
          <p className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">₹{wallet.totalEarned.toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-500">Referral Rewards Earned</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-amber-500 mb-2" strokeWidth={1.75} />
          <p className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">₹{wallet.pendingAmount.toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-500">Referral Payouts Pending</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-[#109B76] mb-2" strokeWidth={1.75} />
          <p className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">₹{completed.toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-500">Completed Payouts</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-blue-600 mb-2" strokeWidth={1.75} />
          <p className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">₹{(completed + pending).toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-500">Total Tracked Payouts</p>
        </div>
      </div>

      {/* Submit New Insurance Referral */}
      <form onSubmit={handleRefer} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-bold text-sm text-[#0B1F3A]">Refer a Customer for Car Insurance</h2>
            <p className="text-xs text-slate-500">Leads route directly to the Insurance Supervisor; your reward is locked at submission.</p>
          </div>
        </div>
        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {msg}
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <input
            required
            value={form.customerName}
            onChange={(e) => setForm({ ...form, customerName: e.target.value })}
            placeholder="Customer Full Name *"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <input
            required
            value={form.customerPhone}
            onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
            placeholder="Customer Mobile *"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <input
            value={form.vehicleReg}
            onChange={(e) => setForm({ ...form, vehicleReg: e.target.value.toUpperCase() })}
            placeholder="Vehicle Reg No (e.g. KA03MN4821)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <input
            value={form.vehicleMakeModel}
            onChange={(e) => setForm({ ...form, vehicleMakeModel: e.target.value })}
            placeholder="Vehicle Make & Model (e.g. Hyundai Creta)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <select
            value={form.policyType}
            onChange={(e) => setForm({ ...form, policyType: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
          >
            <option value="comprehensive">Comprehensive Plan</option>
            <option value="zero_dep">Zero Depreciation</option>
            <option value="third_party">Third-Party Liability</option>
            <option value="renewal">Policy Renewal</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="py-2.5 px-4 rounded-xl bg-[#109B76] hover:bg-[#0d8565] disabled:opacity-60 text-white font-semibold"
          >
            {submitting ? 'Submitting...' : 'Submit Referral Lead'}
          </button>
        </div>
      </form>

      {/* Referral Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-sm text-[#0B1F3A]">My Insurance Referrals ({wallet.leads.length})</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b text-slate-500 uppercase">
            <tr>
              <th className="p-3.5">Lead ID</th>
              <th className="p-3.5">Customer & Vehicle</th>
              <th className="p-3.5">Policy Type</th>
              <th className="p-3.5">Locked Reward</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {wallet.leads.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-500">No insurance referrals submitted yet.</td>
              </tr>
            ) : (
              wallet.leads.map((l) => (
                <tr key={l._id || l.leadCode}>
                  <td className="p-3.5 font-mono font-bold text-[#0B1F3A]">{l.leadCode || l._id}</td>
                  <td className="p-3.5">
                    <p className="font-semibold text-[#0B1F3A]">{l.customerName}</p>
                    <p className="text-slate-500">{l.vehicleMakeModel} {l.vehicleReg ? `(${l.vehicleReg})` : ''}</p>
                  </td>
                  <td className="p-3.5 capitalize">{(l.policyType || 'comprehensive').replace(/_/g, ' ')}</td>
                  <td className="p-3.5 font-bold text-emerald-700 tabular-nums">
                    ₹{Number(l.lockedRewardAmount || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#0B1F3A] font-semibold uppercase text-[10px]">
                      {(l.status || 'new').replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Payout Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h2 className="font-bold text-sm text-[#0B1F3A]">Payout & Reward Ledger</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b text-slate-500 uppercase">
            <tr>
              <th className="p-3.5 w-14">S.No</th>
              <th className="p-3.5">Reference</th>
              <th className="p-3.5">Source</th>
              <th className="p-3.5">Net Payable</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.payments.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-500">No payouts recorded yet.</td>
              </tr>
            ) : (
              state.payments.map((p, idx) => (
                <tr key={p.id}>
                  <td className="p-3.5 font-mono font-extrabold text-black tabular-nums">{idx + 1}.</td>
                  <td className="p-3.5 font-mono font-bold text-[#0B1F3A]">{p.jobId}</td>
                  <td className="p-3.5 text-slate-600">{p.method}</td>
                  <td className="p-3.5 font-bold text-[#0B1F3A] tabular-nums">₹{Number(p.netPayable || 0).toLocaleString('en-IN')}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-md font-semibold ${p.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TechReviewsPage() {
  const { state } = useTech();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Ratings & Reviews</h1>
      <div className="space-y-3">
        {state.reviews.map((r) => (
          <div key={r.id} className="bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex justify-between text-xs mb-1">
              <span className="font-bold text-[#0B1F3A]">{r.customerName} • {r.jobId}</span>
              <span className="text-slate-400">{r.date}</span>
            </div>
            <div className="flex gap-1 my-1">
              {[...Array(r.rating)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-sm text-slate-600">"{r.comment}"</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TechNotificationsPage() {
  const { state, updateState } = useTech();
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Notifications</h1>
        <button
          onClick={() => updateState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }))}
          className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold"
        >
          Mark All Read
        </button>
      </div>
      <div className="space-y-3">
        {state.notifications.map((n) => (
          <div key={n.id} className={`p-4 rounded-2xl border ${n.read ? 'bg-white border-slate-200' : 'bg-orange-50 border-orange-200'}`}>
            <p className="font-bold text-sm text-[#0B1F3A]">{n.title}</p>
            <p className="text-xs text-slate-600 mt-1">{n.message}</p>
            <p className="text-[10px] text-slate-400 mt-1">{n.time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TechSupportPage() {
  const { state, updateState } = useTech();
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [desc, setDesc] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim()) return;
    updateState((prev) => ({
      ...prev,
      tickets: [
        {
          id: `TKT-${Date.now().toString().slice(-3)}`,
          category: 'General',
          subject: subject.trim(),
          description: desc.trim(),
          status: 'Open',
          date: 'Today',
        },
        ...prev.tickets,
      ],
    }));
    setSubject('');
    setDesc('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#0F172A] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#109B76]" strokeWidth={1.75} /> Help & Support
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">View your support ticket history or raise a new request.</p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="px-4 py-2.5 rounded-xl bg-[#109B76] hover:bg-[#0d8565] text-white text-xs font-semibold w-fit transition-colors"
          >
            + Raise Support Request
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-[#0F172A]">New Support Request</h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
          </div>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ticket Subject"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#109B76]"
          />
          <textarea
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Describe your issue..."
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#109B76]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#182529] text-white text-xs font-semibold hover:opacity-90"
            >
              Submit Request
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="font-bold text-sm text-[#0F172A]">Ticket History</h2>
        {state.tickets.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
            No support tickets raised yet.
          </div>
        ) : (
          state.tickets.map((t) => (
            <div key={t.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#0F172A]">{t.id} — {t.subject}</p>
                <p className="text-slate-600 mt-0.5">{t.description}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold w-fit ${
                  t.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}
              >
                {t.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function TechProfilePage() {
  const { state } = useTech();
  const t = state.technician;
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-3xl">
      <div className="flex items-center gap-4 pb-4 border-b">
        <div className="w-14 h-14 rounded-2xl bg-[#0B1F3A] text-orange-400 text-xl font-bold flex items-center justify-center">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1F3A]">{t.name}</h1>
          <p className="text-xs text-slate-500">{t.id} • {t.verificationStatus}</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 text-sm">
        <p><strong>Email:</strong> {t.email}</p>
        <p><strong>Mobile:</strong> {t.mobile}</p>
        <p><strong>Category:</strong> {t.category}</p>
        <p><strong>Experience:</strong> {t.experience}</p>
        <p><strong>City:</strong> {t.city}, {t.state}</p>
        <p><strong>Bank:</strong> {t.documents.bankDetails}</p>
      </div>
    </div>
  );
}

export function TechSettingsPage() {
  const { state, updateState } = useTech();
  const [saved, setSaved] = useState(false);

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

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 max-w-2xl shadow-sm">
      <h1 className="text-xl font-extrabold text-[#0F172A] flex items-center gap-2 border-b border-slate-100 pb-3">
        <Settings className="w-5 h-5 text-[#109B76]" strokeWidth={1.75} /> Preferences & Privacy
      </h1>
      {saved && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Settings saved.
        </div>
      )}
      <div className="space-y-4 text-xs">
        {[
          { key: 'emailAlerts', label: 'Email Notifications' },
          { key: 'smsAlerts', label: 'SMS Job Alerts' },
          { key: 'pushAlerts', label: 'Push Notifications' },
          { key: 'shareLocation', label: 'Share Live Location During Active Jobs' },
        ].map((item) => {
          const enabled = !!state.technician.preferences?.[item.key];
          return (
            <div key={item.key} className="flex items-center justify-between py-1">
              <span className="font-medium text-slate-700">{item.label}</span>
              <button
                type="button"
                onClick={() => togglePref(item.key)}
                className={`w-10 h-5 rounded-full transition-colors p-0.5 ${enabled ? 'bg-[#109B76]' : 'bg-slate-300'}`}
              >
                <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          );
        })}
      </div>
      <button onClick={() => setSaved(true)} className="px-4 py-2 rounded-xl bg-[#182529] text-white text-xs font-semibold hover:opacity-90">
        Save Preferences
      </button>
    </div>
  );
}
