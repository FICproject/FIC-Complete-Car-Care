import React, { useEffect, useMemo, useState } from 'react';
import { api } from '@cccp/shared-ui';
import {
  CheckCircle2,
  Download,
  Plus,
  Search,
  Wrench,
  X,
  Building2,
} from 'lucide-react';

const SERVICE_CATEGORIES = [
  'Periodic & Mechanical',
  'Wash & Express Care',
  'AC, Electrical & Diagnostics',
  'Wheels & Tyres',
  'Detailing & Body Protection',
];

const INITIAL_FRANCHISES = [];
const INITIAL_SERVICES = [];

export function ServicesListingView() {
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [selectedFranchiseId, setSelectedFranchiseId] = useState('matrix');
  const [tierFilter, setTierFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSrv, setNewSrv] = useState({
    code: 'SRV-PM-199',
    name: '',
    category: 'Periodic & Mechanical',
    deliveryMode: 'garage',
    standardPrice: 1499,
    estimatedDurationMins: 60,
    warrantyDays: 30,
    description: '',
    isBasicGarageService: true,
    franchiseIds: ['fr-01'],
  });

  const selectedFranchise = INITIAL_FRANCHISES.find((f) => f.id === selectedFranchiseId);

  const filteredServices = useMemo(() => {
    const q = search.toLowerCase();
    return services.filter((s) => {
      if (tierFilter === 'basic' && !s.isBasicGarageService) return false;
      if (tierFilter === 'specialized' && s.isBasicGarageService) return false;
      if (modeFilter !== 'all' && s.deliveryMode !== modeFilter && s.deliveryMode !== 'both') return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (selectedFranchiseId !== 'matrix' && activeOnly && !s.franchiseIds.includes(selectedFranchiseId)) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [services, tierFilter, modeFilter, categoryFilter, selectedFranchiseId, activeOnly, search]);

  const totalBasic = services.filter((s) => s.isBasicGarageService).length;
  const totalSpecialized = services.length - totalBasic;

  const toggleServiceForFranchise = (serviceId, franchiseId) => {
    setServices((prev) =>
      prev.map((s) => {
        if (s.id !== serviceId) return s;
        const exists = s.franchiseIds.includes(franchiseId);
        return {
          ...s,
          franchiseIds: exists ? s.franchiseIds.filter((id) => id !== franchiseId) : [...s.franchiseIds, franchiseId],
        };
      })
    );
  };

  const enableAllMissingBasic = (franchiseId) => {
    setServices((prev) =>
      prev.map((s) =>
        s.isBasicGarageService && !s.franchiseIds.includes(franchiseId)
          ? { ...s, franchiseIds: [...s.franchiseIds, franchiseId] }
          : s
      )
    );
  };

  const handleExportCsv = () => {
    const headers = ['S.No', 'Code', 'Service Name', 'Category', 'Tier', 'Mode', 'Price (INR)', 'SLA (mins)', ...INITIAL_FRANCHISES.map((f) => f.name)];
    const rows = filteredServices.map((s, idx) => [
      idx + 1,
      s.code,
      `"${s.name}"`,
      `"${s.category}"`,
      s.isBasicGarageService ? 'Basic Garage' : 'Specialized',
      s.deliveryMode,
      s.standardPrice,
      s.estimatedDurationMins,
      ...INITIAL_FRANCHISES.map((f) => (s.franchiseIds.includes(f.id) ? 'Active' : 'Not Offered')),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fic-cccp-services-catalog.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateService = (e) => {
    e.preventDefault();
    setServices((prev) => [
      {
        ...newSrv,
        id: `srv-${Date.now()}`,
      },
      ...prev,
    ]);
    setShowAddModal(false);
    setNewSrv({
      code: `SRV-PM-${Math.floor(200 + Math.random() * 99)}`,
      name: '',
      category: 'Periodic & Mechanical',
      deliveryMode: 'garage',
      standardPrice: 1499,
      estimatedDurationMins: 60,
      warrantyDays: 30,
      description: '',
      isBasicGarageService: true,
      franchiseIds: ['fr-01'],
    });
  };

  return (
    <div className="space-y-5">
      {/* 1. Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Master Services</div>
          <div className="text-2xl font-bold text-[#0F294A] mt-1">{services.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Core Basic Garage</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{totalBasic}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Specialized Detailing</div>
          <div className="text-2xl font-bold text-[#D97706] mt-1">{totalSpecialized}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {selectedFranchise ? `${selectedFranchise.name} Coverage` : 'Avg Cluster Coverage'}
          </div>
          <div className="text-2xl font-bold text-[#0F294A] mt-1">
            {selectedFranchise
              ? `${services.filter((s) => s.franchiseIds.includes(selectedFranchise.id)).length}/${services.length}`
              : `${Math.round(
                  (INITIAL_FRANCHISES.reduce(
                    (sum, f) => sum + services.filter((s) => s.franchiseIds.includes(f.id)).length,
                    0
                  ) /
                    (INITIAL_FRANCHISES.length * services.length)) *
                    100
                )}%`}
          </div>
        </div>
      </div>

      {/* 2. Unified Franchise & Services Section */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
        {/* Franchise Selector Strip */}
        <div className="space-y-2.5 pb-4 border-b border-slate-200">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Select Franchise Hub</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setSelectedFranchiseId('matrix')}
              className={`text-left p-3 rounded-xl border transition flex flex-col justify-between gap-1 ${
                selectedFranchiseId === 'matrix'
                  ? 'bg-[#0b2545] text-white border-[#0b2545]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-xs">
                  <Building2 size={14} strokeWidth={1.75} />
                  All Franchises Matrix
                </span>
                <span className="text-[10px] opacity-80">{INITIAL_FRANCHISES.length} hubs</span>
              </div>
              <div className={`text-[11px] ${selectedFranchiseId === 'matrix' ? 'text-slate-300' : 'text-slate-500'}`}>
                Compare &amp; toggle across all hubs
              </div>
            </button>

            {INITIAL_FRANCHISES.map((f) => {
              const offered = services.filter((s) => s.franchiseIds.includes(f.id)).length;
              const basicOffered = services.filter((s) => s.isBasicGarageService && s.franchiseIds.includes(f.id)).length;
              const missingBasic = totalBasic - basicOffered;
              const active = selectedFranchiseId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFranchiseId(f.id)}
                  className={`text-left p-3 rounded-xl border transition space-y-1 ${
                    active
                      ? 'bg-[#0b2545] text-white border-[#0b2545]'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs truncate">{f.name}</span>
                    <span className={`text-[11px] font-bold ${active ? 'text-amber-300' : 'text-[#0F294A]'}`}>
                      {offered}/{services.length}
                    </span>
                  </div>
                  <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {f.city} • {f.bays} Bays • {f.vans} Vans
                  </div>
                  <div className={`text-[10px] font-semibold ${missingBasic === 0 ? (active ? 'text-emerald-300' : 'text-emerald-700') : (active ? 'text-amber-300' : 'text-amber-700')}`}>
                    {missingBasic === 0 ? `${basicOffered}/${totalBasic} basic active` : `${missingBasic} basic missing`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Services Table & Controls */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: 'All Services' },
                { key: 'basic', label: 'Basic Garage' },
                { key: 'specialized', label: 'Specialized' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTierFilter(t.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    tierFilter === t.key ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download size={14} strokeWidth={1.75} />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} strokeWidth={1.75} />
                Add Custom Service
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} strokeWidth={1.75} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search service name, code (SRV-PM-101), or category..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            >
              <option value="all">All Categories</option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            >
              <option value="all">All Modes</option>
              <option value="garage">Garage</option>
              <option value="doorstep">Doorstep</option>
            </select>
            {selectedFranchise && (
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
                Active only
              </label>
            )}
          </div>

          {selectedFranchise && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="font-bold text-slate-900">{selectedFranchise.name}</span> • Manager: {selectedFranchise.manager} • SLA Target: {selectedFranchise.slaTarget}
              </div>
              {services.some((s) => s.isBasicGarageService && !s.franchiseIds.includes(selectedFranchise.id)) && (
                <button
                  type="button"
                  onClick={() => enableAllMissingBasic(selectedFranchise.id)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  Enable All Missing Basic Services
                </button>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="p-3 w-12">S.No</th>
                  <th className="p-3">Code &amp; Service</th>
                  <th className="p-3">Category &amp; Mode</th>
                  <th className="p-3">SLA / Rate</th>
                  {selectedFranchiseId === 'matrix' ? (
                    INITIAL_FRANCHISES.map((f) => (
                      <th key={f.id} className="p-3 text-center">{f.name}</th>
                    ))
                  ) : (
                    <th className="p-3 text-right">Status</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredServices.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-mono font-extrabold text-black tabular-nums">{idx + 1}.</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-[#0F294A]">{s.code}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${s.isBasicGarageService ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {s.isBasicGarageService ? 'Basic' : 'Specialized'}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 mt-0.5">{s.name}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-1">{s.description}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-slate-700 font-medium">{s.category}</div>
                      <div className="text-[11px] text-slate-400 capitalize">{s.deliveryMode}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">₹{s.standardPrice.toLocaleString('en-IN')}</div>
                      <div className="text-[11px] text-slate-500">{s.estimatedDurationMins}m • {s.warrantyDays > 0 ? `${s.warrantyDays}d` : 'Std QC'}</div>
                    </td>
                    {selectedFranchiseId === 'matrix' ? (
                      INITIAL_FRANCHISES.map((f) => {
                        const enabled = s.franchiseIds.includes(f.id);
                        return (
                          <td key={f.id} className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => toggleServiceForFranchise(s.id, f.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                enabled
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-700'
                              }`}
                            >
                              {enabled ? 'Active' : 'Off'}
                            </button>
                          </td>
                        );
                      })
                    ) : (
                      <td className="p-3 text-right">
                        {(() => {
                          const enabled = s.franchiseIds.includes(selectedFranchiseId);
                          return (
                            <button
                              type="button"
                              onClick={() => toggleServiceForFranchise(s.id, selectedFranchiseId)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition ${
                                enabled
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {enabled && <CheckCircle2 size={12} strokeWidth={1.75} />}
                              {enabled ? 'Provided' : 'Enable'}
                            </button>
                          );
                        })()}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Custom Service Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreateService} className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-5 py-3 bg-gradient-to-r from-[#0b2545] to-[#163a6b] text-white flex items-center justify-between">
              <h3 className="font-bold text-base inline-flex items-center gap-2">
                <Wrench size={16} strokeWidth={1.75} />
                Add Custom Garage Service
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 rounded hover:bg-white/10">
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <input required placeholder="Service Code (SRV-PM-199)" value={newSrv.code} onChange={(e) => setNewSrv({ ...newSrv, code: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300" />
                <select value={newSrv.category} onChange={(e) => setNewSrv({ ...newSrv, category: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300">
                  {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <input required placeholder="Service Name *" value={newSrv.name} onChange={(e) => setNewSrv({ ...newSrv, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
              <textarea required rows={2} placeholder="Scope of work & included checks *" value={newSrv.description} onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Price (₹)</label>
                  <input type="number" required value={newSrv.standardPrice} onChange={(e) => setNewSrv({ ...newSrv, standardPrice: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">SLA (mins)</label>
                  <input type="number" required value={newSrv.estimatedDurationMins} onChange={(e) => setNewSrv({ ...newSrv, estimatedDurationMins: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Mode</label>
                  <select value={newSrv.deliveryMode} onChange={(e) => setNewSrv({ ...newSrv, deliveryMode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300">
                    <option value="garage">Garage</option>
                    <option value="doorstep">Doorstep</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={newSrv.isBasicGarageService} onChange={(e) => setNewSrv({ ...newSrv, isBasicGarageService: e.target.checked })} />
                Core Basic Garage Service
              </label>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163a6b] text-white font-semibold">
                Save Service to Catalog
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
