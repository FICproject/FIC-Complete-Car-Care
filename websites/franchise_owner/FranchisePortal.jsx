import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Wrench,
  ShoppingBag,
  Receipt,
  CalendarCheck,
  Building2,
  Users,
  IndianRupee,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { useAuth } from '@cccp/shared-ui';
import { DashboardLayout } from '@cccp/shared-ui';
import { StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'Dashboard', path: '/franchise/dashboard', icon: LayoutDashboard },
  { label: 'My Technicians', path: '/franchise/technicians', icon: Wrench },
  { label: 'Procurement Store', path: '/franchise/store', icon: ShoppingBag },
  { label: 'Royalty & Settlements', path: '/franchise/settlements', icon: Receipt },
];

export function FranchisePortal() {
  const { franchise } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [techs, setTechs] = useState([]);
  const [products, setProducts] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [selectedTech, setSelectedTech] = useState({});
  const [newTech, setNewTech] = useState({ name: '', phone: '', email: '' });
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const [b, t, p, s] = await Promise.all([
        api.get('/bookings'),
        api.get('/admin/staff'),
        api.get('/store/products'),
        api.get('/admin/settlements'),
      ]);
      setBookings(b.data?.bookings || []);
      setTechs(t.data || []);
      setProducts(p.data || []);
      setSettlements(s.data || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssign = async (bookingId) => {
    const techId = selectedTech[bookingId] || techs[0]?._id;
    if (!techId) return;
    await api.patch(`/bookings/${bookingId}/assign`, { technicianId: techId });
    setMsg('Technician assigned to booking.');
    loadData();
  };

  const handleDeliver = async (bookingId) => {
    await api.patch(`/bookings/${bookingId}/deliver`, {});
    setMsg('Vehicle marked as Handed Over / Delivered.');
    loadData();
  };

  const handleAddTech = async (e) => {
    e.preventDefault();
    await api.post('/admin/staff', { ...newTech, role: 'technician' });
    setNewTech({ name: '', phone: '', email: '' });
    setMsg('Local technician recruited.');
    loadData();
  };

  const handleOrderProduct = async (prod) => {
    await api.post('/store/orders', {
      items: [{ productId: prod._id, name: prod.name, sku: prod.sku, qty: 1, unitPrice: prod.b2bPrice }],
      paymentRef: `UTR-${Date.now().toString().slice(-6)}`,
    });
    setMsg(`Procurement order placed for ${prod.name}.`);
    loadData();
  };

  const incoming = bookings.filter((b) => b.status === 'booked');
  const active = bookings.filter((b) => ['assigned', 'in_progress', 'qc_pending', 'rework_required', 'completed'].includes(b.status));
  const netPayable = settlements.reduce((sum, s) => sum + (s.royaltyBreakdown?.franchisePayable || 0), 0);

  return (
    <DashboardLayout
      navItems={NAV}
      title={`${franchise?.garageName || 'Franchise Portal'} (${franchise?.franchiseCode || 'Verified'})`}
    >
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex justify-between text-xs font-semibold text-slate-500"><span>TOTAL BOOKINGS</span><CalendarCheck size={18} strokeWidth={1.75} className="text-[#0F294A]" /></div>
          <div className="text-2xl font-extrabold mt-2">{bookings.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex justify-between text-xs font-semibold text-slate-500"><span>WORK BAYS</span><Building2 size={18} strokeWidth={1.75} className="text-[#D97706]" /></div>
          <div className="text-2xl font-extrabold mt-2">{franchise?.bayCount || 4} Bays</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex justify-between text-xs font-semibold text-slate-500"><span>ON-DUTY TECHS</span><Users size={18} strokeWidth={1.75} className="text-emerald-600" /></div>
          <div className="text-2xl font-extrabold mt-2">{techs.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex justify-between text-xs font-semibold text-slate-500"><span>NET PAYABLE</span><IndianRupee size={18} strokeWidth={1.75} className="text-[#0F294A]" /></div>
          <div className="text-2xl font-extrabold mt-2">₹{netPayable}</div>
          <div className="text-[11px] text-amber-700 font-semibold mt-1">Dispatched after 2–3 day hold</div>
        </div>
      </div>

      {/* Split-Screen Assignment Board */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-base text-slate-900 mb-3">Incoming Customer-Selected Bookings ({incoming.length})</h2>
          {incoming.length === 0 ? (
            <p className="text-sm text-slate-500">No unassigned bookings.</p>
          ) : (
            <div className="space-y-3">
              {incoming.map((b) => (
                <div key={b._id} className="p-3.5 rounded-lg border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">{b.bookingCode} • {b.vehicleSnapshot?.registrationNumber}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="text-xs text-slate-600">{b.servicePackage?.serviceName} • {b.serviceMode.replace('_', ' ')} • ₹{b.price}</div>
                  <div className="flex items-center gap-2 pt-1">
                    <select
                      value={selectedTech[b._id] || techs[0]?._id || ''}
                      onChange={(e) => setSelectedTech({ ...selectedTech, [b._id]: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                    >
                      {techs.map((t) => (
                        <option key={t._id} value={t._id}>{t.name}</option>
                      ))}
                    </select>
                    <button onClick={() => handleAssign(b._id)} className="px-3 py-1.5 rounded bg-[#0F294A] text-white text-xs font-semibold">
                      Assign Tech
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-base text-slate-900 mb-3">Live Workshop & Field Tracker ({active.length})</h2>
          <div className="space-y-3">
            {active.map((b) => (
              <div key={b._id} className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">{b.bookingCode} • {b.vehicleSnapshot?.registrationNumber}</div>
                  <div className="text-xs text-slate-600">Tech: {b.assignedTechId?.name || 'Assigned'} • {b.servicePackage?.serviceName}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.status} />
                  {b.status === 'completed' && (
                    <button onClick={() => handleDeliver(b._id)} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                      Handover
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recruit Local Tech & Procurement Store */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddTech} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-base text-slate-900">Recruit Local Technician</h2>
          <div className="grid sm:grid-cols-3 gap-2">
            <input placeholder="Full Name" value={newTech.name} onChange={(e) => setNewTech({ ...newTech, name: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
            <input placeholder="Mobile" value={newTech.phone} onChange={(e) => setNewTech({ ...newTech, phone: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
            <input placeholder="Email" type="email" value={newTech.email} onChange={(e) => setNewTech({ ...newTech, email: e.target.value })} required className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0F294A] text-white text-xs font-semibold">Add Technician</button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-base text-slate-900 mb-3">Centralized Procurement Store</h2>
          <div className="space-y-2">
            {products.slice(0, 6).map((p) => (
              <div key={p._id} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 text-xs">
                <div>
                  <div className="font-bold text-[#0F294A]">{p.name}</div>
                  <div className="text-slate-500">
                    {p.brand} • {p.category} • <strong>₹{p.b2bPrice}</strong> <span className="line-through text-slate-400">₹{p.mrp}</span> •{' '}
                    <span className={p.stockQty === 0 ? 'text-red-600 font-bold' : 'text-emerald-700 font-semibold'}>
                      {p.stockQty === 0 ? 'Out of Stock' : `${p.stockQty} in stock`}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleOrderProduct(p)}
                  disabled={p.stockQty === 0}
                  className="px-3 py-1.5 rounded bg-[#D97706] disabled:opacity-40 text-white font-semibold shrink-0"
                >
                  Order 1
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
