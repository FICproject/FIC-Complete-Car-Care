import { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Download,
  Layers,
  Plus,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import {
  SERVICE_CATEGORIES,
  ServiceCategory,
  ServiceDeliveryMode,
} from '../types/portal';
import { exportToCsv, formatINR } from '../utils/format';

type TierFilter = 'all' | 'basic' | 'specialized';
type DeliveryFilter = 'all' | 'garage' | 'doorstep';

function formatDuration(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const hrs = mins / 60;
  return Number.isInteger(hrs) ? `${hrs}h` : `${hrs.toFixed(1)}h`;
}

function formatDeliveryMode(mode: ServiceDeliveryMode): string {
  if (mode === 'both') return 'Garage & Doorstep';
  if (mode === 'doorstep') return 'Doorstep Only';
  return 'Garage Only';
}

export function ServicesListingView() {
  const {
    franchises,
    services,
    selectedServiceFranchiseId,
    setSelectedServiceFranchiseId,
    toggleFranchiseService,
    enableAllBasicServicesForFranchise,
    addGarageService,
  } = usePortal();

  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilter>('all');
  const [onlyOffered, setOnlyOffered] = useState(false);
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add service modal state
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCategory, setNewCategory] = useState<ServiceCategory>(SERVICE_CATEGORIES[0]);
  const [newIsBasic, setNewIsBasic] = useState(true);
  const [newMode, setNewMode] = useState<ServiceDeliveryMode>('garage');
  const [newPrice, setNewPrice] = useState(1499);
  const [newDuration, setNewDuration] = useState(60);
  const [newWarranty, setNewWarranty] = useState(30);
  const [newDescription, setNewDescription] = useState('');
  const [newFranchiseIds, setNewFranchiseIds] = useState<string[]>(() =>
    franchises.map((f) => f.id)
  );

  const isMatrixMode = selectedServiceFranchiseId === 'all';
  const selectedFranchise = franchises.find((f) => f.id === selectedServiceFranchiseId) ?? null;

  const basicServicesTotal = useMemo(
    () => services.filter((s) => s.isBasicGarageService).length,
    [services]
  );
  const specializedServicesTotal = services.length - basicServicesTotal;

  const selectedFranchiseStats = useMemo(() => {
    if (!selectedFranchise) return null;
    const offered = services.filter((s) => s.franchiseIds.includes(selectedFranchise.id));
    const offeredBasic = offered.filter((s) => s.isBasicGarageService).length;
    return {
      offeredCount: offered.length,
      offeredBasic,
      missingBasic: basicServicesTotal - offeredBasic,
    };
  }, [selectedFranchise, services, basicServicesTotal]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (tierFilter === 'basic' && !s.isBasicGarageService) return false;
      if (tierFilter === 'specialized' && s.isBasicGarageService) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (deliveryFilter === 'garage' && s.deliveryMode === 'doorstep') return false;
      if (deliveryFilter === 'doorstep' && s.deliveryMode === 'garage') return false;
      if (!isMatrixMode && selectedFranchise && onlyOffered && !s.franchiseIds.includes(selectedFranchise.id)) {
        return false;
      }
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.code.toLowerCase().includes(q) &&
        !s.category.toLowerCase().includes(q) &&
        !s.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    services,
    tierFilter,
    categoryFilter,
    deliveryFilter,
    isMatrixMode,
    selectedFranchise,
    onlyOffered,
    search,
  ]);

  const handleOpenAddModal = () => {
    setNewCode(`SRV-CS-${Math.floor(600 + Math.random() * 390)}`);
    setNewName('');
    setNewCategory(SERVICE_CATEGORIES[0]);
    setNewIsBasic(true);
    setNewMode('garage');
    setNewPrice(1499);
    setNewDuration(60);
    setNewWarranty(30);
    setNewDescription('');
    setNewFranchiseIds(
      selectedFranchise ? [selectedFranchise.id] : franchises.map((f) => f.id)
    );
    setAddModalOpen(true);
  };

  const handleCreateService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addGarageService({
      code: newCode.trim() || `SRV-${Date.now().toString().slice(-4)}`,
      name: newName.trim(),
      category: newCategory,
      description: newDescription.trim() || 'Standard automotive workshop service package.',
      isBasicGarageService: newIsBasic,
      deliveryMode: newMode,
      standardPrice: Number(newPrice) || 0,
      estimatedDurationMins: Number(newDuration) || 45,
      warrantyDays: Number(newWarranty) || 0,
      franchiseIds: newFranchiseIds,
    });
    setAddModalOpen(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      selectedFranchise
        ? `fic-services-${selectedFranchise.name.toLowerCase().replace(/\s+/g, '-')}.csv`
        : 'fic-franchise-services-matrix.csv',
      [
        'Service Code',
        'Service Name',
        'Category',
        'Tier',
        'Delivery Mode',
        'Standard Price INR',
        'Est. Duration (mins)',
        ...franchises.map((f) => f.name),
      ],
      filteredServices.map((s) => [
        s.code,
        s.name,
        s.category,
        s.isBasicGarageService ? 'Basic Garage' : 'Specialized',
        formatDeliveryMode(s.deliveryMode),
        s.standardPrice,
        s.estimatedDurationMins,
        ...franchises.map((f) => (s.franchiseIds.includes(f.id) ? 'Active' : 'Not Offered')),
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Franchise Services Listing
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect and manage standard garage maintenance and specialized care services offered across each franchise hub.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Export Catalog
          </button>
          <button
            onClick={handleOpenAddModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 text-xs font-semibold text-white hover:bg-[#0F294A] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Add Service
          </button>
        </div>
      </div>

      {/* 4 Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Master Services</div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {services.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across {SERVICE_CATEGORIES.length} workshop categories</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Core Basic Garage Services</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#0B2545] tabular-nums">
            {basicServicesTotal}
          </div>
          <div className="mt-1 text-xs text-slate-500">Oil, brakes, AC, wash, battery &amp; tyres</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Specialized Detailing &amp; Body</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#D97706] tabular-nums">
            {specializedServicesTotal}
          </div>
          <div className="mt-1 text-xs text-slate-500">Ceramic 9H, PPF, paint correction &amp; anti-rust</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            {selectedFranchise ? `${selectedFranchise.name} Active` : 'Cluster Avg Coverage'}
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {selectedFranchise && selectedFranchiseStats
              ? `${selectedFranchiseStats.offeredCount}/${services.length}`
              : `${Math.round(
                  (franchises.reduce(
                    (sum, f) =>
                      sum + services.filter((s) => s.franchiseIds.includes(f.id)).length,
                    0
                  ) /
                    Math.max(franchises.length * services.length, 1)) *
                    100
                )}%`}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {selectedFranchise && selectedFranchiseStats
              ? `${selectedFranchiseStats.offeredBasic}/${basicServicesTotal} core basic services active`
              : `Across all ${franchises.length} Bengaluru franchises`}
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout: Franchise Selector Sidebar + Services Table/Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Franchise Directory Rail (3 Cols) */}
        <aside className="lg:col-span-3 rounded-xl border border-slate-200 bg-white overflow-hidden self-start">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-500">
            Select Franchise Hub
          </div>
          <div className="divide-y divide-slate-100">
            {/* Compare All Franchises Matrix option */}
            <button
              onClick={() => setSelectedServiceFranchiseId('all')}
              className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                isMatrixMode ? 'bg-slate-100/90' : 'bg-white hover:bg-slate-50'
              }`}
            >
              <Layers
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  isMatrixMode ? 'text-[#D97706]' : 'text-slate-400'
                }`}
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900">All Franchises Matrix</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Compare coverage across all {franchises.length} hubs
                </div>
              </div>
            </button>

            {franchises.map((f) => {
              const activeCount = services.filter((s) => s.franchiseIds.includes(f.id)).length;
              const basicCount = services.filter(
                (s) => s.isBasicGarageService && s.franchiseIds.includes(f.id)
              ).length;
              const isSelected = selectedServiceFranchiseId === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setSelectedServiceFranchiseId(f.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected ? 'bg-slate-100/90' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <Building2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isSelected ? 'text-[#0B2545]' : 'text-slate-400'
                    }`}
                    strokeWidth={1.75}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{f.name}</span>
                      <span className="font-mono text-[11px] font-semibold text-[#0B2545] tabular-nums shrink-0">
                        {activeCount}/{services.length}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 truncate">{f.cityZone}</div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                      <span
                        className={
                          basicCount === basicServicesTotal
                            ? 'text-emerald-700 font-medium'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {basicCount}/{basicServicesTotal} basic
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {f.totalBays} bays · {f.doorstepVansTotal} vans
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Services Panel (9 Cols) */}
        <section className="lg:col-span-9 space-y-4">
          {/* Selected Franchise Context Banner (if single franchise chosen) */}
          {selectedFranchise && selectedFranchiseStats && (
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-display text-base font-bold text-slate-900">
                    {selectedFranchise.name}
                  </span>
                  <span>·</span>
                  <span>{selectedFranchise.cityZone}</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Manager: <strong className="text-slate-800">{selectedFranchise.managerName}</strong>
                  <span className="mx-2 text-slate-300">·</span>
                  Offering{' '}
                  <strong className="font-mono text-[#0B2545] tabular-nums">
                    {selectedFranchiseStats.offeredCount}
                  </strong>{' '}
                  of {services.length} services
                  <span className="mx-2 text-slate-300">·</span>
                  SLA Target:{' '}
                  <strong className="font-mono tabular-nums">
                    {selectedFranchise.targetTurnaroundHrs.toFixed(1)}h
                  </strong>
                </div>
              </div>

              {selectedFranchiseStats.missingBasic > 0 ? (
                <button
                  onClick={() => enableAllBasicServicesForFranchise(selectedFranchise.id)}
                  className="inline-flex h-8 items-center gap-1.5 self-start rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap sm:self-auto"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Enable All {selectedFranchiseStats.missingBasic} Missing Basic Services
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  100% Basic Garage Coverage Active
                </span>
              )}
            </div>
          )}

          {/* Filter Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              {/* Tier Segmented Tabs */}
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
                {(
                  [
                    ['all', `All Services (${services.length})`],
                    ['basic', `Basic Garage (${basicServicesTotal})`],
                    ['specialized', `Specialized (${specializedServicesTotal})`],
                  ] as [TierFilter, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setTierFilter(val)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      tierFilter === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Delivery Mode Toggle */}
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start xl:self-auto">
                {(
                  [
                    ['all', 'All Modes'],
                    ['garage', 'Garage'],
                    ['doorstep', 'Doorstep'],
                  ] as [DeliveryFilter, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setDeliveryFilter(val)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      deliveryFilter === val
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search + Category Select + Offered Toggle */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search oil change, brake pad, AC refill, wheel alignment, ceramic…"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ServiceCategory)}
                aria-label="Filter by service category"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#0B2545] focus:outline-none"
              >
                <option value="all">All Categories</option>
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {!isMatrixMode && (
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={onlyOffered}
                    onChange={(e) => setOnlyOffered(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0B2545]"
                  />
                  Active only
                </label>
              )}
            </div>
          </div>

          {/* Services Listing Table (Single Franchise vs All Franchises Matrix) */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              {isMatrixMode ? (
                /* ALL FRANCHISES COMPARISON MATRIX */
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 pl-5 pr-3">Service &amp; Classification</th>
                      <th className="px-3 py-3 text-right whitespace-nowrap">Std. Price</th>
                      {franchises.map((f) => (
                        <th key={f.id} className="px-3 py-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => setSelectedServiceFranchiseId(f.id)}
                            className="hover:text-[#0B2545] hover:underline"
                          >
                            {f.name}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredServices.length === 0 ? (
                      <tr>
                        <td
                          colSpan={2 + franchises.length}
                          className="px-6 py-12 text-center text-sm text-slate-500"
                        >
                          No garage services match the active filters.
                        </td>
                      </tr>
                    ) : (
                      filteredServices.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 pl-5 pr-3 align-top">
                            <div className="font-semibold text-slate-900">{s.name}</div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                              <span className="font-mono text-[#0B2545]">{s.code}</span>
                              <span>·</span>
                              <span
                                className={
                                  s.isBasicGarageService
                                    ? 'font-medium text-slate-700'
                                    : 'font-medium text-[#D97706]'
                                }
                              >
                                {s.isBasicGarageService ? 'Basic Garage' : 'Specialized'}
                              </span>
                              <span>·</span>
                              <span>{s.category}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 align-top text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatINR(s.standardPrice)}
                            <div className="mt-0.5 text-[11px] font-normal text-slate-400">
                              {formatDuration(s.estimatedDurationMins)}
                            </div>
                          </td>
                          {franchises.map((f) => {
                            const offered = s.franchiseIds.includes(f.id);
                            return (
                              <td key={f.id} className="px-3 py-3.5 align-middle text-center">
                                <button
                                  onClick={() => toggleFranchiseService(s.id, f.id)}
                                  title={
                                    offered
                                      ? `Disable ${s.name} at ${f.name}`
                                      : `Enable ${s.name} at ${f.name}`
                                  }
                                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                                    offered
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      : 'border-slate-200 bg-white text-slate-300 hover:border-slate-300 hover:text-slate-500'
                                  }`}
                                >
                                  {offered ? (
                                    <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                                  ) : (
                                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                /* SINGLE FRANCHISE DETAILED SERVICES LISTING */
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 pl-5 pr-3">Service Details</th>
                      <th className="px-3 py-3 whitespace-nowrap">Mode</th>
                      <th className="px-3 py-3 text-right whitespace-nowrap">Est. SLA</th>
                      <th className="px-3 py-3 text-right whitespace-nowrap">Std. Rate</th>
                      <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        Franchise Availability
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredServices.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-500">
                          No services match the active filters for {selectedFranchise?.name}.
                        </td>
                      </tr>
                    ) : (
                      filteredServices.map((s) => {
                        const isOffered = selectedFranchise
                          ? s.franchiseIds.includes(selectedFranchise.id)
                          : false;

                        return (
                          <tr
                            key={s.id}
                            className={`transition-colors hover:bg-slate-50/80 ${
                              !isOffered ? 'bg-slate-50/35' : ''
                            }`}
                          >
                            <td className="py-3.5 pl-5 pr-3 align-top max-w-md">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                                <span className="font-mono font-semibold text-[#0B2545]">
                                  {s.code}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    s.isBasicGarageService
                                      ? 'font-semibold text-slate-700'
                                      : 'font-semibold text-[#D97706]'
                                  }
                                >
                                  {s.isBasicGarageService ? 'Basic Garage' : 'Specialized'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{s.category}</span>
                              </div>
                              <div className="mt-1 font-display text-sm font-bold text-slate-900">
                                {s.name}
                              </div>
                              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                                {s.description}
                              </p>
                            </td>

                            <td className="px-3 py-3.5 align-top whitespace-nowrap text-slate-700">
                              <div className="font-medium">{formatDeliveryMode(s.deliveryMode)}</div>
                              <div className="mt-0.5 text-[11px] text-slate-400">
                                {s.warrantyDays > 0
                                  ? s.warrantyDays >= 365
                                    ? `${Math.round(s.warrantyDays / 365)} yr warranty`
                                    : `${s.warrantyDays}d warranty`
                                  : 'Standard QC'}
                              </div>
                            </td>

                            <td className="px-3 py-3.5 align-top text-right font-mono text-slate-800 tabular-nums whitespace-nowrap">
                              {formatDuration(s.estimatedDurationMins)}
                            </td>

                            <td className="px-3 py-3.5 align-top text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatINR(s.standardPrice)}
                            </td>

                            <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                              {selectedFranchise && (
                                <button
                                  onClick={() =>
                                    toggleFranchiseService(s.id, selectedFranchise.id)
                                  }
                                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                                    isOffered
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                                  }`}
                                >
                                  {isOffered ? (
                                    <>
                                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                                      Provided
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                                      Enable
                                    </>
                                  )}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Add Custom Garage Service Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Add Garage Service to Master Catalog
                </h3>
              </div>
              <button
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleCreateService} className="max-h-[82vh] overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Service Code</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Service Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Throttle Body Cleaning & Idle Reset"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ServiceCategory)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Delivery Mode</label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value as ServiceDeliveryMode)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="garage">Garage Only</option>
                    <option value="doorstep">Doorstep Only</option>
                    <option value="both">Garage &amp; Doorstep</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Std. Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Est. Time (mins)</label>
                  <input
                    type="number"
                    min={15}
                    required
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Warranty (days)</label>
                  <input
                    type="number"
                    min={0}
                    value={newWarranty}
                    onChange={(e) => setNewWarranty(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Service Scope Description
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe inspections, consumables included, and checklist deliverables…"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newIsBasic}
                  onChange={(e) => setNewIsBasic(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0B2545]"
                />
                Classify as a Core Basic Garage Service (recommended for all franchise hubs)
              </label>

              <div>
                <div className="text-xs font-semibold text-slate-700">
                  Assign to Franchises ({newFranchiseIds.length} selected)
                </div>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {franchises.map((f) => {
                    const checked = newFranchiseIds.includes(f.id);
                    return (
                      <label
                        key={f.id}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 cursor-pointer hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewFranchiseIds((prev) =>
                              checked ? prev.filter((id) => id !== f.id) : [...prev, f.id]
                            )
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0B2545]"
                        />
                        <span className="font-medium text-slate-900">{f.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F294A]"
                >
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
