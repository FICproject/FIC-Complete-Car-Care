import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Star, Bell, Building2, CheckCircle2, Eye, X, FileText, CreditCard } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';
import { UserProfilePanel } from '@cccp/shared-ui';

export function BillingPage() {
  const { data, addInvoice, updateInvoice } = useFranchise();
  const [bookingId, setBookingId] = useState(data.bookings[0]?.id || '');

  const handleGenerate = (e) => {
    e.preventDefault();
    const b = data.bookings.find((x) => x.id === bookingId);
    if (!b) return;
    const subtotal = b.amount || 2499;
    const gst = Math.round(subtotal * 0.18);
    addInvoice({ bookingId: b.id, customer: b.customerName, vehicle: b.regNumber, subtotal, gst, total: subtotal + gst, status: 'Pending', date: new Date().toISOString().split('T')[0], method: 'Pending' });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Billing & Invoices</h1>
      <form onSubmit={handleGenerate} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <select value={bookingId} onChange={(e) => setBookingId(e.target.value)} className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white">
          {data.bookings.map((b) => (
            <option key={b.id} value={b.id}>{b.id} — {b.customerName} (₹{b.amount})</option>
          ))}
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium">+ Generate Invoice</button>
      </form>
      {data.invoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <FileText className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Invoices Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            There are currently no invoices generated for this franchise. Generate an invoice from a booking above to get started.
          </p>
        </div>
      ) : (
      <div className="space-y-3">
        {data.invoices.map((inv) => (
          <div key={inv.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex justify-between items-center">
            <div>
              <p className="font-mono text-xs font-medium text-[#0F172A]">{inv.id} • {inv.bookingId}</p>
              <p className="font-medium text-sm">{inv.customer} ({inv.vehicle})</p>
              <p className="text-xs text-slate-500">Subtotal: ₹{inv.subtotal} + GST (18%): ₹{inv.gst} = <strong>₹{inv.total}</strong></p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${inv.status === 'Paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{inv.status}</span>
              {inv.status !== 'Paid' && (
                <button onClick={() => updateInvoice(inv.id, { status: 'Paid', method: 'UPI' })} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium">Mark Paid</button>
              )}
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}

export function PaymentsPage() {
  const { data } = useFranchise();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Payments & Transactions</h1>
      {data.invoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <CreditCard className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Payments Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            There are currently no payment transactions recorded for this franchise. Transactions will appear here once invoices are generated or paid.
          </p>
        </div>
      ) : (
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {data.invoices.map((inv) => (
          <div key={inv.id} className="p-4 flex justify-between items-center text-xs">
            <div>
              <p className="font-medium text-[#0F172A]">{inv.id} • {inv.customer}</p>
              <p className="text-slate-500">{inv.date} • Method: {inv.method}</p>
            </div>
            <span className="font-semibold text-sm text-[#0F172A]">₹{inv.total.toLocaleString('en-IN')} ({inv.status})</span>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}

export function FinancePage() {
  const { data } = useFranchise();
  const revenue = data.invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.total, 0);
  const expenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Revenue & Expenses</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Collected Revenue</p>
          <p className="text-2xl font-semibold text-emerald-600">₹{revenue.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Expenses</p>
          <p className="text-2xl font-semibold text-red-600">₹{expenses.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Net Balance</p>
          <p className="text-2xl font-semibold text-[#0F172A]">₹{(revenue - expenses).toLocaleString('en-IN')}</p>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
        <h2 className="font-medium text-sm text-[#0F172A]">Expense Breakdown</h2>
        {data.expenses.map((e) => (
          <div key={e.id} className="p-3 rounded-xl bg-slate-50 flex justify-between text-xs">
            <span>{e.title} ({e.category}) • {e.date}</span>
            <strong>₹{e.amount.toLocaleString('en-IN')}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TechnicianPaymentsPage() {
  const { data } = useFranchise();
  const [selectedTech, setSelectedTech] = useState(null);
  const [paidIds, setPaidIds] = useState({});

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Technician Payments</h1>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="p-3.5">S.No.</th>
                <th className="p-3.5">Technician</th>
                <th className="p-3.5">Payment</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data.technicians.map((t, idx) => {
                const total = t.completedJobs * 350;
                const isPaid = paidIds[t.id] ?? idx % 2 === 0;
                return (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-mono font-extrabold text-black tabular-nums">{idx + 1}.</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#0F172A]">
                        {t.name} <span className="text-slate-500 font-normal">({t.id})</span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Completed Jobs: {t.completedJobs}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#0F172A]">
                          ₹{total.toLocaleString('en-IN')}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          Base + Incentives
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {isPaid ? 'Paid' : 'Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTech({ ...t, total, isPaid })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A]"
                      >
                        <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTech && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {selectedTech.name} ({selectedTech.id})
                </h3>
                <p className="text-xs text-slate-500">
                  Total Completed Jobs: {selectedTech.completedJobs}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTech(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px] mb-2">
                Earnings Breakdown
              </p>
              <div className="flex justify-between">
                <span className="text-slate-600">Base Salary</span>
                <span className="font-semibold">₹{Math.round(selectedTech.total * 0.6).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Job Incentives & Bonuses</span>
                <span className="font-semibold">₹{Math.round(selectedTech.total * 0.4).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Deductions</span>
                <span className="font-semibold">₹0</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-[#0F172A]">
                <span>Total Net Payout</span>
                <span className="text-emerald-600">₹{selectedTech.total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Payment Status & History
              </p>
              <p className="text-slate-600">
                Status:{' '}
                <span className="font-semibold text-[#0F172A]">
                  {paidIds[selectedTech.id] ?? selectedTech.isPaid ? 'Paid' : 'Pending'}
                </span>{' '}
                • Mode: Bank Transfer / UPI • Ref: TXN-{selectedTech.id}-2026
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              {!(paidIds[selectedTech.id] ?? selectedTech.isPaid) && (
                <button
                  type="button"
                  onClick={() => {
                    setPaidIds((prev) => ({ ...prev, [selectedTech.id]: true }));
                    setSelectedTech((prev) => ({ ...prev, isPaid: true }));
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  Mark as Paid
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
              >
                <Download className="w-3.5 h-3.5" />
                Download Payslip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ServiceCentresPage() {
  const { data } = useFranchise();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Service Centre Management</h1>
      <div className="grid sm:grid-cols-2 gap-4">
        {data.centres.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1.5">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h3 className="font-medium text-sm text-[#0F172A]">{c.name}</h3>
            <p className="text-xs text-slate-500">{c.city} • {c.capacity} • {c.hours}</p>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">{c.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewsPage() {
  const { data, replyReview } = useFranchise();
  const [replyText, setReplyText] = useState({});
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Ratings & Reviews</h1>
      <div className="space-y-4">
        {data.reviews.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
            <div className="flex justify-between">
              <strong className="text-sm text-[#0F172A]">{r.customer} • {r.service}</strong>
              <span className="inline-flex items-center gap-1 font-medium text-amber-600"><Star className="w-3.5 h-3.5 fill-amber-500" /> {r.rating}/5</span>
            </div>
            <p className="text-slate-600">{r.comment}</p>
            {r.reply ? (
              <p className="p-2.5 rounded-xl bg-slate-50 text-slate-700"><strong>Reply:</strong> {r.reply}</p>
            ) : (
              <div className="flex gap-2 pt-1">
                <input value={replyText[r.id] || ''} onChange={(e) => setReplyText({ ...replyText, [r.id]: e.target.value })} placeholder="Write a response..." className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl" />
                <button onClick={() => replyReview(r.id, replyText[r.id] || 'Thank you!')} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-medium">Reply</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  const { data } = useFranchise();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Business Reports & Analytics</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Bookings</p>
          <p className="text-2xl font-semibold text-[#0F172A]">{data.bookings.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Active Technicians</p>
          <p className="text-2xl font-semibold text-[#0F172A]">{data.technicians.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Parts Tracked</p>
          <p className="text-2xl font-semibold text-[#0F172A]">{data.inventory.length}</p>
        </div>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const { data, markNotificationRead, markAllNotificationsRead } = useFranchise();
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Notifications</h1>
        <button onClick={markAllNotificationsRead} className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-medium">Mark All as Read</button>
      </div>
      {data.notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <Bell className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Notifications</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            You're all caught up! New alerts and updates for this franchise will appear here.
          </p>
        </div>
      ) : (
      <div className="space-y-3">
        {data.notifications.map((n) => (
          <div key={n.id} onClick={() => { markNotificationRead(n.id); navigate(n.to); }} className={`p-4 rounded-2xl border cursor-pointer ${n.read ? 'bg-white border-slate-200' : 'bg-indigo-50/40 border-orange-200'}`}>
            <p className="font-medium text-sm text-[#0F172A]">{n.title}</p>
            <p className="text-xs text-slate-600">{n.message} • {n.date}</p>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { authUser, data, updateProfile, changePassword } = useFranchise();
  const mergedUser = {
    ...(authUser || {}),
    name: authUser?.name || data.profile.ownerName,
    email: authUser?.email || data.profile.email,
    phone: authUser?.phone || data.profile.phone,
    role: 'franchise_owner',
    employeeCode: authUser?.employeeCode || data.profile.franchiseId,
    designation: authUser?.designation || 'Franchise Managing Partner',
    assignedZone: authUser?.assignedZone || data.profile.city || 'Workshop Hub',
    address: authUser?.address ?? data.profile.address,
    city: authUser?.city ?? data.profile.city,
    state: authUser?.state ?? data.profile.state,
    pincode: authUser?.pincode ?? data.profile.pincode,
  };
  const linkedFranchise = {
    garageName: data.profile.centreName || data.centres?.[0]?.name || 'Franchise Workshop',
    franchiseCode: data.profile.franchiseId,
    city: data.profile.city,
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A] dark:text-white">My Profile</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          View and update your franchise owner details or change your sign-in password.
        </p>
      </div>
      <UserProfilePanel
        externalUser={mergedUser}
        externalFranchise={linkedFranchise}
        onSaveProfile={updateProfile}
        onChangePassword={changePassword}
      />
    </div>
  );
}

export function SupportPage() {
  const { data, addTicket } = useFranchise();
  const [subject, setSubject] = useState('');
  const handleAdd = (e) => {
    e.preventDefault();
    if (!subject.trim()) return;
    addTicket({ subject: subject.trim(), priority: 'Medium' });
    setSubject('');
  };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Help & Support</h1>
      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-4 flex gap-3">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Describe your issue..." className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium">Create Ticket</button>
      </form>
      <div className="space-y-2">
        {data.tickets.map((t) => (
          <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between text-xs">
            <span><strong>{t.id}</strong> • {t.subject}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-medium">{t.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
