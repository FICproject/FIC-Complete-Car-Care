import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  Search,
  ShoppingBag,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { formatINR, getBookingStatusMeta } from '../../utils/format';

interface SearchResult {
  id: string;
  category: 'Booking' | 'Technician' | 'Franchise' | 'Store Product' | 'Garage Service';
  title: string;
  subtitle: string;
  meta: string;
  action: () => void;
}

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    bookings,
    technicians,
    franchises,
    products,
    services,
    setActiveTab,
    openBookingInspector,
    setViewingProduct,
    setBookingFranchiseFilter,
    setSelectedServiceFranchiseId,
  } = usePortal();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    bookings.forEach((b) => {
      if (
        !q ||
        b.code.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.vehicleReg.toLowerCase().includes(q) ||
        b.vehicleModel.toLowerCase().includes(q) ||
        b.franchiseName.toLowerCase().includes(q)
      ) {
        list.push({
          id: `b-${b.id}`,
          category: 'Booking',
          title: `${b.code} · ${b.customerName} (${b.vehicleReg})`,
          subtitle: `${b.vehicleModel} · ${b.franchiseName} · Tech: ${b.technicianName}`,
          meta: `${getBookingStatusMeta(b.status).label} · ${formatINR(b.amount)}`,
          action: () => {
            openBookingInspector(b.id);
            setCommandOpen(false);
          },
        });
      }
    });

    franchises.forEach((f) => {
      if (!q || f.name.toLowerCase().includes(q) || f.cityZone.toLowerCase().includes(q)) {
        list.push({
          id: `f-${f.id}`,
          category: 'Franchise',
          title: f.name,
          subtitle: `${f.cityZone} · Mgr: ${f.managerName}`,
          meta: `SLA ${f.slaCompliancePct}%`,
          action: () => {
            setBookingFranchiseFilter(f.id);
            setActiveTab('bookings');
            setCommandOpen(false);
          },
        });
      }
    });

    technicians.forEach((t) => {
      if (
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.employeeCode.toLowerCase().includes(q) ||
        t.specialization.toLowerCase().includes(q)
      ) {
        list.push({
          id: `t-${t.id}`,
          category: 'Technician',
          title: `${t.name} (${t.employeeCode})`,
          subtitle: `${t.franchiseName} · ${t.specialization}`,
          meta: `QC Pass ${t.firstTimeQcPassPct}%`,
          action: () => {
            setActiveTab('scorecard');
            setCommandOpen(false);
          },
        });
      }
    });

    products.forEach((p) => {
      if (
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      ) {
        list.push({
          id: `p-${p.id}`,
          category: 'Store Product',
          title: `${p.sku} · ${p.name}`,
          subtitle: `${p.brand} · ${p.category}`,
          meta: `Stock: ${p.stockQty} · ${formatINR(p.unitPrice)}`,
          action: () => {
            setActiveTab('store');
            setViewingProduct(p);
            setCommandOpen(false);
          },
        });
      }
    });

    services.forEach((s) => {
      if (
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      ) {
        list.push({
          id: `s-${s.id}`,
          category: 'Garage Service',
          title: `${s.code} · ${s.name}`,
          subtitle: `${s.isBasicGarageService ? 'Basic Garage' : 'Specialized'} · ${s.category}`,
          meta: `${s.franchiseIds.length} hubs · ${formatINR(s.standardPrice)}`,
          action: () => {
            setSelectedServiceFranchiseId('all');
            setActiveTab('services');
            setCommandOpen(false);
          },
        });
      }
    });

    return list.slice(0, 12);
  }, [
    query,
    bookings,
    franchises,
    technicians,
    products,
    services,
    openBookingInspector,
    setCommandOpen,
    setActiveTab,
    setViewingProduct,
    setBookingFranchiseFilter,
    setSelectedServiceFranchiseId,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!commandOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      results[selectedIndex].action();
    }
  };

  const iconFor = (cat: SearchResult['category']) => {
    switch (cat) {
      case 'Booking':
        return <Clock className="h-4 w-4 text-[#0B2545]" strokeWidth={1.75} />;
      case 'Franchise':
        return <Building2 className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />;
      case 'Technician':
        return <UserCheck className="h-4 w-4 text-emerald-700" strokeWidth={1.75} />;
      case 'Store Product':
        return <ShoppingBag className="h-4 w-4 text-slate-600" strokeWidth={1.75} />;
      case 'Garage Service':
        return <Wrench className="h-4 w-4 text-[#0B2545]" strokeWidth={1.75} />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 pt-[10vh] px-4 backdrop-blur-[1px]"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-4 w-4 text-slate-400 shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search booking code (FIC-1037), plate (KA-03), customer, tech, or SKU…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={() => setCommandOpen(false)}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              No operational records match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                onClick={item.action}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${
                  idx === selectedIndex ? 'bg-slate-100/90' : 'bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">{iconFor(item.category)}</div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500 truncate">{item.subtitle}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs text-slate-600 tabular-nums">{item.meta}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
          <span>Use ↑ ↓ arrows to navigate · Enter to inspect</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
