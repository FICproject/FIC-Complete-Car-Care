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
    </div>
  );
}

export function TechEarningsPage() {
  const { state } = useTech();
  const completed = state.payments.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.netPayable, 0);
  const pending = state.payments.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.netPayable, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Earnings & Payment History</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-emerald-600 mb-2" />
          <p className="text-2xl font-extrabold text-[#0B1F3A]">₹{completed.toLocaleString()}</p>
          <p className="text-xs text-slate-500">Completed Payouts</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-orange-500 mb-2" />
          <p className="text-2xl font-extrabold text-[#0B1F3A]">₹{pending.toLocaleString()}</p>
          <p className="text-xs text-slate-500">Pending Payments</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <IndianRupee className="w-5 h-5 text-blue-600 mb-2" />
          <p className="text-2xl font-extrabold text-[#0B1F3A]">₹{(completed + pending).toLocaleString()}</p>
          <p className="text-xs text-slate-500">Total Earnings</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b text-slate-500 uppercase">
            <tr>
              <th className="p-4 w-16">S.No.</th>
              <th className="p-4">Payment ID</th>
              <th className="p-4">Job ID</th>
              <th className="p-4">Service Amt</th>
              <th className="p-4">Commission</th>
              <th className="p-4">Deductions</th>
              <th className="p-4">Net Payable</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {state.payments.map((p, idx) => (
              <tr key={p.id}>
                <td className="p-4 font-semibold text-slate-500">{idx + 1}</td>
                <td className="p-4 font-mono font-bold text-[#0B1F3A]">{p.id}</td>
                <td className="p-4">{p.jobId}</td>
                <td className="p-4">₹{p.serviceAmount}</td>
                <td className="p-4">₹{p.commission}</td>
                <td className="p-4">₹{p.deductions}</td>
                <td className="p-4 font-bold text-[#0B1F3A]">₹{p.netPayable}</td>
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${p.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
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
