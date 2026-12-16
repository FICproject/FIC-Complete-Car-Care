import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  CalendarCheck,
  Users,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Download,
  Printer,
  Search,
  Wrench,
  Package,
  Star,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';

const DATE_RANGES = ['Today', 'This Week', 'This Month', 'Last Month', 'This Year', 'Custom Date Range'];

export default function BusinessAnalyticsPage() {
  const { data } = useFranchise();
  const [dateRange, setDateRange] = useState('This Month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [techSearch, setTechSearch] = useState('');
  const [techSortBy, setTechSortBy] = useState('revenue');

  const bookings = useMemo(() => {
    return (data.bookings || []).filter((b) => {
      if (categoryFilter !== 'All' && b.serviceCategory !== categoryFilter) return false;
      if (dateRange === 'Custom Date Range' && customStart && customEnd && b.date) {
        return b.date >= customStart && b.date <= customEnd;
      }
      return true;
    });
  }, [data.bookings, categoryFilter, dateRange, customStart, customEnd]);

  const categories = useMemo(() => {
    const set = new Set((data.bookings || []).map((b) => b.serviceCategory).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [data.bookings]);

  const totalRevenue = useMemo(
    () => bookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + (b.amount || 0), 0),
    [bookings]
  );

  const totalExpenses = useMemo(
    () => (data.expenses || []).reduce((s, e) => s + (e.amount || 0), 0),
    [data.expenses]
  );

  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0.0';
  const completedBookings = bookings.filter((b) => b.status === 'Completed').length;
  const totalCustomers = (data.customers || []).length;

  // Revenue by Service Category
  const revenueByCategory = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      if (b.status === 'Cancelled') return;
      const cat = b.serviceCategory || 'Other';
      map[cat] = (map[cat] || 0) + (b.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [bookings]);

  // Booking Status Distribution
  const statusCounts = useMemo(() => {
    const counts = { Pending: 0, Confirmed: 0, Assigned: 0, 'In Progress': 0, Completed: 0, Cancelled: 0 };
    bookings.forEach((b) => {
      counts[b.status] = (counts[b.status] || 0) + 1;
    });
    return Object.entries(counts);
  }, [bookings]);

  // Payment Method Distribution
  const paymentMethods = useMemo(() => {
    const map = { UPI: 0, Card: 0, Cash: 0, Online: 0 };
    (data.payments || []).forEach((p) => {
      const m = p.method || 'UPI';
      map[m] = (map[m] || 0) + (p.amount || 0);
    });
    return Object.entries(map);
  }, [data.payments]);

  // Technician Performance Table
  const techRows = useMemo(() => {
    return (data.technicians || [])
      .filter((t) => !techSearch.trim() || t.name.toLowerCase().includes(techSearch.toLowerCase()))
      .map((t) => {
        const techBookings = bookings.filter((b) => b.technicianId === t.id);
        const completed = techBookings.filter((b) => b.status === 'Completed').length;
        const pending = techBookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status)).length;
        const rev = techBookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + (b.amount || 0), 0);
        const rate = techBookings.length > 0 ? Math.round((completed / techBookings.length) * 100) : 0;
        return {
          ...t,
          assigned: techBookings.length,
          completed,
          pending,
          rating: t.rating || 4.8,
          rate,
          revenue: rev,
        };
      })
      .sort((a, b) => (techSortBy === 'revenue' ? b.revenue - a.revenue : b.completed - a.completed));
  }, [data.technicians, bookings, techSearch, techSortBy]);

  // Inventory Summary
  const inventoryStats = useMemo(() => {
    const items = data.inventory || [];
    const lowStock = items.filter((i) => i.stock > 0 && i.stock <= (i.minStock || 5)).length;
    const outOfStock = items.filter((i) => i.stock === 0).length;
    const totalValue = items.reduce((s, i) => s + (i.stock || 0) * (i.unitPrice || 0), 0);
    return { total: items.length, lowStock, outOfStock, totalValue };
  }, [data.inventory]);

  // Ratings Summary
  const reviews = data.reviews || [];
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + (r.rating || 5), 0) / reviews.length).toFixed(1)
    : '4.8';

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Date Range', dateRange],
      ['Total Revenue', totalRevenue],
      ['Total Bookings', bookings.length],
      ['Completed Services', completedBookings],
      ['Total Customers', totalCustomers],
      ['Total Expenses', totalExpenses],
      ['Net Profit', netProfit],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `franchise-analytics-${dateRange.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = [
    { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, growth: '+12.4%', up: true, icon: IndianRupee, to: '/franchise/finance', color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Bookings', value: bookings.length, growth: '+8.2%', up: true, icon: CalendarCheck, to: '/franchise/bookings-jobs', color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Customers', value: totalCustomers, growth: '+5.1%', up: true, icon: Users, to: '/franchise/customers', color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Completed Services', value: completedBookings, growth: '+10.0%', up: true, icon: CheckCircle2, to: '/franchise/bookings-jobs', color: 'bg-teal-50 text-teal-600' },
    { label: 'Total Expenses', value: `₹${totalExpenses.toLocaleString('en-IN')}`, growth: '-3.2%', up: false, icon: TrendingDown, to: '/franchise/finance', color: 'bg-amber-50 text-amber-600' },
    { label: 'Net Profit', value: `₹${netProfit.toLocaleString('en-IN')}`, growth: `${profitMargin}% margin`, up: netProfit >= 0, icon: TrendingUp, to: '/franchise/finance', color: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Business Analytics</h1>
          <p className="text-sm text-[#64748B] mt-0.5">Track your franchise performance and business growth.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#1E293B]"
          >
            {DATE_RANGES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#1E293B]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E293B]"
          >
            <Printer className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
        </div>
      </div>

      {dateRange === 'Custom Date Range' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-[#1E293B]">Custom Range:</span>
          <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200" />
          <span className="text-slate-400">to</span>
          <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200" />
        </div>
      )}

      {/* 2. 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link
              key={k.label}
              to={k.to}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-[#2563EB] hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${k.color}`}>
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${k.up ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {k.up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  {k.growth}
                </span>
              </div>
              <div>
                <p className="text-xl font-bold text-[#1E293B]">{k.value}</p>
                <p className="text-xs text-[#64748B] mt-0.5">{k.label}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* 3. Revenue & Booking Analytics */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-[#1E293B]">Revenue by Service Category</h2>
          {revenueByCategory.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No revenue records for the selected filter.</p>
          ) : (
            <div className="space-y-3">
              {revenueByCategory.map(([cat, amt]) => {
                const pct = totalRevenue > 0 ? Math.round((amt / totalRevenue) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium text-[#1E293B]">
                      <span>{cat}</span>
                      <span>₹{amt.toLocaleString('en-IN')} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2">Payment Method Distribution</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {paymentMethods.map(([method, amt]) => (
                <div key={method} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[#64748B]">{method}</p>
                  <p className="font-bold text-[#1E293B] mt-0.5">₹{amt.toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-[#1E293B]">Booking Status Distribution</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {statusCounts.map(([status, count]) => (
              <div key={status} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[#64748B]">{status}</p>
                <p className="text-lg font-bold text-[#1E293B] mt-0.5">{count}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Technician Performance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#1E293B] flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#2563EB]" /> Technician Performance Analytics
          </h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={techSearch}
                onChange={(e) => setTechSearch(e.target.value)}
                placeholder="Search technician..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              />
            </div>
            <select
              value={techSortBy}
              onChange={(e) => setTechSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
            >
              <option value="revenue">Sort by Revenue</option>
              <option value="completed">Sort by Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B]">
                <th className="py-2.5 px-3 font-semibold w-14">S.No.</th>
                <th className="py-2.5 px-3 font-semibold">Technician Name</th>
                <th className="py-2.5 px-3 font-semibold">Assigned</th>
                <th className="py-2.5 px-3 font-semibold">Completed</th>
                <th className="py-2.5 px-3 font-semibold">Pending</th>
                <th className="py-2.5 px-3 font-semibold">Rating</th>
                <th className="py-2.5 px-3 font-semibold">Completion Rate</th>
                <th className="py-2.5 px-3 font-semibold">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {techRows.map((t, idx) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-extrabold text-black tabular-nums">{idx + 1}.</td>
                  <td className="py-2.5 px-3 font-semibold text-[#1E293B]">{t.name}</td>
                  <td className="py-2.5 px-3">{t.assigned}</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-semibold">{t.completed}</td>
                  <td className="py-2.5 px-3">{t.pending}</td>
                  <td className="py-2.5 px-3">{t.rating} ★</td>
                  <td className="py-2.5 px-3">{t.rate}%</td>
                  <td className="py-2.5 px-3 font-semibold text-[#1E293B]">₹{t.revenue.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Inventory & Ratings Summary */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-[#1E293B] flex items-center gap-2">
            <Package className="w-4 h-4 text-[#2563EB]" /> Inventory Analytics
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50"><p className="text-[#64748B]">Total Spare Parts</p><p className="text-lg font-bold text-[#1E293B]">{inventoryStats.total}</p></div>
            <div className="p-3 rounded-xl bg-amber-50"><p className="text-amber-700">Low Stock Items</p><p className="text-lg font-bold text-amber-800">{inventoryStats.lowStock}</p></div>
            <div className="p-3 rounded-xl bg-rose-50"><p className="text-rose-700">Out of Stock</p><p className="text-lg font-bold text-rose-800">{inventoryStats.outOfStock}</p></div>
            <div className="p-3 rounded-xl bg-blue-50"><p className="text-blue-700">Inventory Value</p><p className="text-lg font-bold text-blue-900">₹{inventoryStats.totalValue.toLocaleString('en-IN')}</p></div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-[#1E293B] flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500" /> Ratings & Reviews Analytics
          </h2>
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-center">
              <p className="text-2xl font-bold text-[#1E293B]">{avgRating}</p>
              <p className="text-[11px] text-[#64748B]">{reviews.length} Reviews</p>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {[5, 4, 3, 2, 1].map((star) => {
                const cnt = reviews.filter((r) => Math.round(r.rating || 5) === star).length;
                const pct = reviews.length ? Math.round((cnt / reviews.length) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="w-6 text-[#64748B]">{star}★</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-6 text-right text-[#64748B]">{cnt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
