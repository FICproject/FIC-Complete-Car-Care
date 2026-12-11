import React, { useState, useMemo } from 'react';
import { Car, Plus, Search, Edit2, Trash2, Star, Gauge, Fuel, X, Wrench } from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const VEHICLE_TYPES = ['Hatchback', 'Sedan', 'SUV', 'MUV', 'Luxury Car', 'Electric Vehicle', 'Other'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'LPG', 'Electric', 'Hybrid'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT'];
const USAGE_TYPES = ['Personal Use', 'Office Commute', 'Commercial Use', 'Taxi / Cab', 'Rental Vehicle', 'Long-Distance Travel', 'Occasional Use'];

const EMPTY_FORM = {
  regNumber: '',
  vehicleType: 'SUV',
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  fuelType: 'Petrol',
  transmission: 'Manual',
  odometer: '',
  usageType: 'Personal Use',
  avgMonthlyRunning: 750,
  usageFrequency: 'Daily',
  ownerName: '',
  policyExpiryDate: '',
};

export default function VehiclesScreen({ onBookService }) {
  const { vehicles, addVehicle, updateVehicle, deleteVehicle } = useCustomer();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [defaultId, setDefaultId] = useState(vehicles[0]?.id || '');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      const mSearch = !q || (v.regNumber || '').toLowerCase().includes(q) || (v.brand || '').toLowerCase().includes(q) || (v.model || '').toLowerCase().includes(q);
      const mType = typeFilter === 'All' || v.vehicleType === typeFilter;
      return mSearch && mType;
    });
  }, [vehicles, search, typeFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowForm(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({ ...EMPTY_FORM, ...v });
    setError('');
    setShowForm(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const norm = (form.regNumber || '').toUpperCase().replace(/[\s-]+/g, '');
    if (!/^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/.test(norm)) {
      setError('Enter a valid Indian registration number (e.g., KA03MN4821).');
      return;
    }
    const dup = vehicles.some((v) => v.id !== editingId && (v.regNumber || '').toUpperCase().replace(/[\s-]+/g, '') === norm);
    if (dup) {
      setError('This registration number is already registered.');
      return;
    }
    if (!form.brand.trim() || !form.model.trim() || !form.ownerName.trim()) {
      setError('Brand, Model, and Owner Name are required.');
      return;
    }
    const payload = { ...form, regNumber: form.regNumber.toUpperCase().trim(), odometer: Number(form.odometer || 0) };
    if (editingId) updateVehicle(editingId, payload);
    else addVehicle(payload);
    setShowForm(false);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">My Vehicles ({vehicles.length})</h2>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} /> Add Vehicle
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reg. no..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs"
        >
          <option value="All">All Types</option>
          {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((v) => {
          const isDef = (defaultId || vehicles[0]?.id) === v.id;
          return (
            <div key={v.id} className={`bg-white rounded-2xl border p-4 space-y-3 ${isDef ? 'border-neutral-900' : 'border-neutral-200'}`}>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-neutral-100 text-neutral-800">{v.regNumber}</span>
                  <h3 className="text-base font-bold text-neutral-900 mt-1">{v.brand} {v.model} ({v.year})</h3>
                </div>
                {isDef && <Star className="w-4 h-4 text-neutral-900 fill-neutral-900" strokeWidth={1.75} />}
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-neutral-600">
                <span className="flex items-center gap-1"><Fuel className="w-3.5 h-3.5" strokeWidth={1.75} /> {v.fuelType}</span>
                <span className="flex items-center gap-1"><Gauge className="w-3.5 h-3.5" strokeWidth={1.75} /> {Number(v.odometer || 0).toLocaleString('en-IN')} KM</span>
                <span>{v.usageType || 'Personal Use'}</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 gap-2">
                <button
                  type="button"
                  onClick={onBookService}
                  className="flex-1 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} /> Book Service
                </button>
                {!isDef && (
                  <button type="button" onClick={() => setDefaultId(v.id)} className="px-3 py-2 rounded-xl border border-neutral-200 text-xs font-semibold">
                    Set Default
                  </button>
                )}
                <button type="button" onClick={() => openEdit(v)} className="p-2 rounded-xl border border-neutral-200">
                  <Edit2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <button type="button" onClick={() => deleteVehicle(v.id)} className="p-2 rounded-xl border border-neutral-200 text-red-600">
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <form onSubmit={handleSave} className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-900">{editingId ? 'Edit Vehicle' : 'Add Vehicle'}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg bg-neutral-100">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <input type="text" placeholder="Registration Number * (e.g. KA03MN4821)" value={form.regNumber} onChange={(e) => setForm({ ...form, regNumber: e.target.value.toUpperCase() })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm uppercase" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Brand *" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
              <input type="text" placeholder="Model *" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white">
                {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white">
                {FUEL_TYPES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white">
                {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input type="number" min="0" placeholder="Odometer (KM) *" value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
            </div>
            <select value={form.usageType} onChange={(e) => setForm({ ...form, usageType: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white">
              {USAGE_TYPES.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <input type="text" placeholder="Registered Owner Name *" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm" />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button type="submit" className="w-full py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold">Save Vehicle</button>
          </form>
        </div>
      )}
    </div>
  );
}
