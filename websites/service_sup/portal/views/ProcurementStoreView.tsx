import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Minus,
  Plus,
  Search,
  Truck,
} from 'lucide-react';
import { EquipmentVisual } from '../components/common/EquipmentVisual';
import { usePortal } from '../context/PortalContext';
import { STORE_CATEGORIES, StoreCategory } from '../types/portal';
import { exportToCsv, formatINR } from '../utils/format';

type StoreSubTab = 'catalog' | 'orders';

export function ProcurementStoreView() {
  const {
    products,
    orders,
    setEditingProduct,
    setViewingProduct,
    adjustProductStock,
    verifyAndDispatchOrder,
  } = usePortal();

  const [subTab, setSubTab] = useState<StoreSubTab>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<'all' | StoreCategory>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [courierInputs, setCourierInputs] = useState<Record<string, string>>({});

  const lowStockCount = products.filter((p) => p.stockQty <= p.reorderLevel).length;
  const pendingOrdersCount = orders.filter((o) => o.paymentStatus === 'pending_verification').length;
  const procurementRevenue = orders
    .filter((o) => o.paymentStatus === 'verified')
    .reduce((s, o) => s + o.totalAmount, 0);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (lowStockOnly && p.stockQty > p.reorderLevel) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, categoryFilter, lowStockOnly, search]);

  const handleExportOrders = () => {
    exportToCsv(
      'fic-cccp-procurement-orders.csv',
      ['Order #', 'Franchise', 'Placed By', 'UTR Reference', 'Subtotal INR', 'GST INR', 'Total INR', 'Payment', 'Fulfillment'],
      orders.map((o) => [
        o.orderNumber,
        o.franchiseName,
        o.placedBy,
        o.utrReference,
        o.subtotal,
        o.gstAmount,
        o.totalAmount,
        o.paymentStatus,
        o.fulfillmentStatus,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            B2B Procurement Store
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage equipment &amp; chemical inventory, monitor low-stock thresholds, and verify/dispatch franchise UTR orders.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              onClick={() => setSubTab('catalog')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === 'catalog' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Product Catalog ({products.length})
            </button>
            <button
              onClick={() => setSubTab('orders')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === 'orders' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Franchise Orders ({pendingOrdersCount} pending)
            </button>
          </div>

          {subTab === 'catalog' ? (
            <button
              onClick={() => setEditingProduct('new')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 text-xs font-semibold text-white hover:bg-[#0F294A] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              Add Product
            </button>
          ) : (
            <button
              onClick={handleExportOrders}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Export Orders
            </button>
          )}
        </div>
      </div>

      {/* 4 Store KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Active Products</div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {products.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across 5 equipment categories</div>
        </div>

        <button
          onClick={() => {
            setSubTab('catalog');
            setLowStockOnly((v) => !v);
          }}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="text-xs font-medium text-slate-500">Low Stock Alerts (≤ 5)</div>
          <div
            className={`mt-2 font-mono text-3xl font-bold tabular-nums ${
              lowStockCount > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {lowStockCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {lowStockOnly ? 'Showing low-stock filter (click to clear)' : 'Click to filter low-stock SKUs'}
          </div>
        </button>

        <button
          onClick={() => setSubTab('orders')}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="text-xs font-medium text-slate-500">Pending Order Verifications</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#D97706] tabular-nums">
            {pendingOrdersCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">UTR verification &amp; dispatch needed</div>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Verified Procurement Revenue</div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {formatINR(procurementRevenue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Incl. 18% B2B GST</div>
        </div>
      </div>

      {/* SUB-TAB 1: PRODUCT CATALOG & STOCK */}
      {subTab === 'catalog' && (
        <div className="space-y-4">
          {/* Category Filter Bar + Search + Grid/List Toggle */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === 'all'
                    ? 'bg-[#0B2545] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                All Categories
              </button>
              {STORE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#0B2545] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={1.75} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product name, SKU, brand, or category…"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0B2545]"
                  />
                  Low stock only
                </label>

                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`rounded-md p-1.5 transition-colors ${
                      viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    className={`rounded-md p-1.5 transition-colors ${
                      viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <List className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Grid View */}
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((p, index) => {
                const isLow = p.stockQty <= p.reorderLevel;
                return (
                  <article
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
                  >
                    <button
                      onClick={() => setViewingProduct(p)}
                      className="text-left focus:outline-none"
                    >
                      <EquipmentVisual product={p} className="h-44 w-full" />
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      {/* Unboxed Metadata Line with Serial # */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-700">
                          <span className="font-mono font-extrabold text-black tabular-nums">{index + 1}.</span> {p.sku}
                        </span>
                        <span className="truncate ml-2">{p.brand}</span>
                      </div>

                      <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                        {p.name}
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-500 truncate">{p.category}</p>

                      <div className="mt-auto pt-4">
                        <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
                          <div>
                            <div className="font-mono text-base font-bold text-[#0B2545] tabular-nums">
                              {formatINR(p.unitPrice)}
                            </div>
                            <div className="text-[10px] text-slate-400">+{p.gstPct}% GST / {p.unit}</div>
                          </div>

                          {/* Inline Stock Adjuster */}
                          <div className="flex flex-col items-end">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => adjustProductStock(p.id, -1)}
                                aria-label={`Decrease stock for ${p.name}`}
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                <Minus className="h-3 w-3" strokeWidth={2} />
                              </button>
                              <span
                                className={`min-w-[28px] text-center font-mono text-xs font-bold tabular-nums ${
                                  isLow ? 'text-red-700' : 'text-slate-900'
                                }`}
                              >
                                {p.stockQty}
                              </span>
                              <button
                                onClick={() => adjustProductStock(p.id, 1)}
                                aria-label={`Increase stock for ${p.name}`}
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                <Plus className="h-3 w-3" strokeWidth={2} />
                              </button>
                            </div>
                            <span
                              className={`mt-0.5 text-[10px] font-medium ${
                                isLow ? 'text-red-700' : 'text-slate-400'
                              }`}
                            >
                              {isLow ? 'Low stock' : 'In stock'}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            onClick={() => setViewingProduct(p)}
                            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Details
                          </button>
                          <button
                            onClick={() => setEditingProduct(p)}
                            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B2545] text-xs font-semibold text-white hover:bg-[#0F294A]"
                          >
                            <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* List View with S.No column */
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 pl-5 pr-2 w-12">S.No</th>
                      <th className="px-3 py-3">SKU &amp; Product</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3 text-right">Unit Price</th>
                      <th className="px-3 py-3 text-center">Stock Control</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredProducts.map((p, index) => {
                      const isLow = p.stockQty <= p.reorderLevel;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 pl-5 pr-2 font-mono text-slate-500 tabular-nums">
                            {index + 1}
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="font-semibold text-slate-900">{p.name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              <span className="font-mono text-[#0B2545]">{p.sku}</span> · {p.brand}
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-slate-600">{p.category}</td>
                          <td className="px-3 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {formatINR(p.unitPrice)}
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => adjustProductStock(p.id, -1)}
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                <Minus className="h-3 w-3" strokeWidth={2} />
                              </button>
                              <span
                                className={`min-w-[32px] text-center font-mono font-bold tabular-nums ${
                                  isLow ? 'text-red-700' : 'text-slate-900'
                                }`}
                              >
                                {p.stockQty}
                              </span>
                              <button
                                onClick={() => adjustProductStock(p.id, 1)}
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                <Plus className="h-3 w-3" strokeWidth={2} />
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => setViewingProduct(p)}
                                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                              >
                                View
                              </button>
                              <button
                                onClick={() => setEditingProduct(p)}
                                className="rounded-md bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F294A]"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: FRANCHISE B2B ORDERS & UTR VERIFICATION */}
      {subTab === 'orders' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Franchise Procurement Orders ({orders.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Cross-check NEFT/RTGS UTR references before verifying payment and triggering warehouse dispatch.
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {orders.map((o) => {
              const isPending = o.paymentStatus === 'pending_verification';
              return (
                <div key={o.id} className="p-5 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#0B2545]">{o.orderNumber}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-semibold text-slate-900">{o.franchiseName}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">
                          Placed by {o.placedBy} ({o.placedAt})
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                        <span className="text-slate-500">
                          UTR Ref:{' '}
                          <strong className="font-mono text-slate-900">{o.utrReference}</strong>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`font-semibold ${
                            isPending ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {isPending ? 'Payment Pending Verification' : 'Payment Verified'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="capitalize font-medium text-slate-700">
                          Fulfillment: {o.fulfillmentStatus.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatINR(o.totalAmount)}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                        Base {formatINR(o.subtotal)} + GST {formatINR(o.gstAmount)}
                      </div>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 divide-y divide-slate-200/70">
                    {o.items.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between px-4 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono text-slate-500 mr-2">{item.sku}</span>
                          <span className="font-medium text-slate-900">{item.name}</span>
                        </div>
                        <div className="font-mono text-slate-700 tabular-nums">
                          {item.qty} × {formatINR(item.unitPrice)} ={' '}
                          <strong>{formatINR(item.qty * item.unitPrice)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Dispatch Action or Verified Reference */}
                  {isPending ? (
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                      <input
                        type="text"
                        value={courierInputs[o.id] ?? ''}
                        onChange={(e) =>
                          setCourierInputs((prev) => ({ ...prev, [o.id]: e.target.value }))
                        }
                        placeholder="Optional AWB / Courier Tracking Ref (e.g. BLUEDART-883920)"
                        className="h-9 w-full sm:w-80 rounded-lg border border-slate-200 px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B2545] focus:outline-none"
                      />
                      <button
                        onClick={() => verifyAndDispatchOrder(o.id, courierInputs[o.id] ?? '')}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#0F294A] whitespace-nowrap"
                      >
                        <Truck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Verify &amp; Dispatch
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-emerald-800">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                        Dispatched {o.dispatchedAt} · Courier Ref:{' '}
                        <strong className="font-mono">{o.courierRef}</strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
