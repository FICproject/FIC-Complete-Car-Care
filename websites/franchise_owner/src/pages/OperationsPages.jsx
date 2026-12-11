import React, { useState } from 'react';
import { Plus, Search, CheckCircle2, XCircle, Wrench, Car, Users, Package, Eye, X, Phone, Mail } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';
import TechnicianRegistrationModal from '../components/TechnicianRegistrationModal';

export function TechnicianManagementPage() {
  const { data, updateTechnician } = useFranchise();
  const [showRegister, setShowRegister] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Technician Management</h1>
        <button
          onClick={() => setShowRegister(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium w-fit"
        >
          <Plus className="w-4 h-4" /> Register New Technician
        </button>
      </div>

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          {successMsg}
        </div>
      )}

      {showRegister && (
        <TechnicianRegistrationModal
          onClose={() => setShowRegister(false)}
          onSuccess={(techName) => {
            setSuccessMsg(`Technician ${techName} registered and linked to ${data.profile.franchiseId}.`);
            setTimeout(() => setSuccessMsg(''), 4000);
          }}
        />
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        {data.technicians.map((t) => (
          <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex justify-between items-start gap-4">
            <div className="space-y-1">
              <span className="font-mono text-xs font-medium text-slate-500">{t.id}</span>
              <h3 className="font-medium text-[#0F172A]">{t.name}</h3>
              <p className="text-xs text-slate-500">{t.specialization} • {t.experience} • Rating: {t.rating}</p>
              <p className="text-xs font-semibold text-indigo-600">{t.availability} ({t.status})</p>
            </div>
            <button
              onClick={() => updateTechnician(t.id, { status: t.status === 'Active' ? 'Inactive' : 'Active' })}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              {t.status === 'Active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScheduleManagementPage() {
  const { data } = useFranchise();
  const [view, setView] = useState('Daily');
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Schedule Management</h1>
        <div className="flex gap-2">
          {['Daily', 'Weekly', 'Monthly'].map((v) => (
            <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-xl text-xs font-medium ${view === v ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <p className="text-xs font-medium uppercase text-slate-400">{view} Appointment Slots</p>
        {data.bookings.map((b) => (
          <div key={b.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span className="font-medium text-[#0F172A]">{b.date} • {b.time} — {b.customerName} ({b.regNumber})</span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-medium">{b.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VehicleManagementPage() {
  const { data } = useFranchise();
  const [q, setQ] = useState('');
  const list = data.bookings.filter((b) => !q || b.regNumber.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Vehicle Management</h1>
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by Registration Number..." className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1.5">
            <Car className="w-5 h-5 text-indigo-600" />
            <p className="font-mono text-xs font-medium text-[#0F172A]">{b.regNumber}</p>
            <h3 className="font-medium text-sm">{b.vehicleBrand} {b.vehicleModel} ({b.fuelType})</h3>
            <p className="text-xs text-slate-500">Owner: {b.customerName} • Last: {b.serviceCategory}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InventoryPage() {
  const { data, addPart, updatePart, updatePartsRequest, updateExternalPurchase } = useFranchise();
  const [partName, setPartName] = useState('');
  const [qty, setQty] = useState(10);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!partName.trim()) return;
    addPart({ name: partName.trim(), partNo: `PRT-${Date.now().toString().slice(-4)}`, brand: 'OEM', category: 'General', qty: Number(qty), minQty: 5, price: 950, supplier: 'Metro Spares' });
    setPartName('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Spare Parts & Inventory</h1>
      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <input value={partName} onChange={(e) => setPartName(e.target.value)} placeholder="Part Name *" className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="w-28 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium">+ Add Part</button>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {data.inventory.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm text-[#0F172A]">{p.name}</p>
              <p className="text-xs text-slate-500">{p.partNo} • ₹{p.price} • Stock: <span className={p.qty <= p.minQty ? 'text-red-600 font-medium' : ''}>{p.qty}</span></p>
            </div>
            <button onClick={() => updatePart(p.id, { qty: p.qty + 5 })} className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-medium">+5 Stock</button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-medium text-sm text-[#0F172A]">Technician Parts Requests</h2>
        {data.partsRequests.map((r) => (
          <div key={r.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span><strong>{r.id}</strong> • {r.partName} (x{r.qty}) by {r.technician} — <strong>{r.status}</strong></span>
            {r.status === 'Pending' && (
              <div className="flex gap-2">
                <button onClick={() => updatePartsRequest(r.id, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-medium">Approve</button>
                <button onClick={() => updatePartsRequest(r.id, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-medium">Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-medium text-sm text-[#0F172A]">Technician External Purchases</h2>
        {data.externalPurchases.map((e) => (
          <div key={e.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span><strong>{e.id}</strong> • {e.partName} (₹{e.amount}) at {e.shop} — <strong>{e.status}</strong></span>
            {e.status !== 'Reimbursed' && (
              <button onClick={() => updateExternalPurchase(e.id, 'Reimbursed')} className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-medium">Approve Reimbursement</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ServiceReportsPage() {
  const { data, updateJob } = useFranchise();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Service Reports</h1>
      <div className="space-y-3">
        {data.jobs.map((j) => (
          <div key={j.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm text-[#0F172A]">{j.id} • {j.vehicle}</p>
              <p className="text-xs text-slate-500">Report Status: <strong>{j.reportStatus}</strong></p>
            </div>
            {j.reportStatus === 'Submitted' && (
              <div className="flex gap-2">
                <button onClick={() => updateJob(j.id, { reportStatus: 'Approved', status: 'Closed' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button onClick={() => updateJob(j.id, { reportStatus: 'Corrections Requested' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-medium">
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomerManagementPage() {
  const { data } = useFranchise();
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Customer Management</h1>
      <div className="grid sm:grid-cols-2 gap-4">
        {data.bookings.map((b) => {
          const visits = data.bookings.filter((x) => x.customerName === b.customerName).length;
          return (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-[#0F172A]">{b.customerName}</h3>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {visits} {visits === 1 ? 'Visit' : 'Visits'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(b)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A]"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                  View
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  {b.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  {b.email}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-[#1E293B]">
                  <Car className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={1.75} />
                  {b.vehicleBrand} {b.vehicleModel} • {b.regNumber}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">{selectedCustomer.customerName}</h3>
                <p className="text-xs text-slate-500">{selectedCustomer.mobile} • {selectedCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Registered Vehicles
              </p>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-[#0F172A]">
                  {selectedCustomer.vehicleBrand} {selectedCustomer.vehicleModel}
                </span>
                <span className="font-mono text-slate-600">{selectedCustomer.regNumber}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Service & Booking History
              </p>
              <div className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#0F172A]">{selectedCustomer.serviceName || 'General Service'}</p>
                  <p className="text-slate-500">{selectedCustomer.date} • {selectedCustomer.id}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-semibold text-[#0F172A]">
                  {selectedCustomer.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
