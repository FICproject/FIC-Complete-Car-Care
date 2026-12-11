import React, { useState } from 'react';
import { Users, Package, Car, Calendar, Plus, X } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

export default function OperationsScreen() {
  const { data, addTechnician } = useFranchise();
  const { technicians = [], inventory = [], vehicles = [], customers = [] } = data;
  const [tab, setTab] = useState('technicians'); // 'technicians' | 'inventory' | 'vehicles' | 'customers'
  const [showAddTech, setShowAddTech] = useState(false);
  const [techName, setTechName] = useState('');
  const [techPhone, setTechPhone] = useState('');
  const [techSkill, setTechSkill] = useState('General Service');

  const handleAddTech = (e) => {
    e.preventDefault();
    if (!techName.trim() || !techPhone.trim()) return;
    if (addTechnician) {
      addTechnician({ name: techName.trim(), phone: techPhone.trim(), specialty: techSkill, availability: 'Available' });
    }
    setTechName('');
    setTechPhone('');
    setShowAddTech(false);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { id: 'technicians', label: `Technicians (${technicians.length})`, icon: Users },
          { id: 'inventory', label: `Inventory (${inventory.length})`, icon: Package },
          { id: 'vehicles', label: `Vehicles (${vehicles.length})`, icon: Car },
          { id: 'customers', label: `Customers (${customers.length})`, icon: Calendar },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
              tab === t.id ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-neutral-700 border-neutral-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'technicians' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowAddTech(true)}
            className="w-full py-2.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} /> Register Technician
          </button>
          {technicians.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-neutral-900">{t.name}</p>
                <p className="text-xs text-neutral-500">{t.specialty || 'Technician'} • {t.phone}</p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800">
                {t.availability || 'Available'}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-2.5">
          {inventory.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-neutral-900">{p.name}</p>
                <p className="text-xs text-neutral-500">SKU: {p.sku || p.id} • ₹{p.price}</p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${p.qty <= p.minQty ? 'bg-red-50 text-red-600' : 'bg-neutral-100 text-neutral-800'}`}>
                Qty: {p.qty}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'vehicles' && (
        <div className="space-y-2.5">
          {vehicles.map((v) => (
            <div key={v.id} className="bg-white rounded-2xl border border-neutral-200 p-4">
              <p className="text-sm font-bold text-neutral-900">{v.brand} {v.model} ({v.regNumber})</p>
              <p className="text-xs text-neutral-500">{v.fuelType} • {v.ownerName}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'customers' && (
        <div className="space-y-2.5">
          {customers.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-neutral-200 p-4">
              <p className="text-sm font-bold text-neutral-900">{c.name}</p>
              <p className="text-xs text-neutral-500">{c.phone} • {c.email}</p>
            </div>
          ))}
        </div>
      )}

      {showAddTech && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <form onSubmit={handleAddTech} className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-900">Register Technician</h3>
              <button type="button" onClick={() => setShowAddTech(false)} className="p-1.5 rounded-lg bg-neutral-100">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <input type="text" placeholder="Full Name *" value={techName} onChange={(e) => setTechName(e.target.value)} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
            <input type="tel" placeholder="Mobile Number *" value={techPhone} onChange={(e) => setTechPhone(e.target.value)} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
            <input type="text" placeholder="Specialty" value={techSkill} onChange={(e) => setTechSkill(e.target.value)} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
            <button type="submit" className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold">Save Technician</button>
          </form>
        </div>
      )}
    </div>
  );
}
