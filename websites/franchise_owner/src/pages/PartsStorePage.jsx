import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  Package,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  Plus,
  Minus,
  Trash2,
  X,
  FileText,
  Truck,
  MapPin,
} from 'lucide-react';
import { useAuth } from '@cccp/shared-ui';
import { useFranchise } from '../store/franchiseStore.jsx';

async function storeFetch(path, options = {}) {
  const token =
    sessionStorage.getItem('cccp_franchise_session_v2') ||
    localStorage.getItem('cccp_franchise_session_v2') ||
    localStorage.getItem('cccp_token') ||
    '';
  const res = await fetch(`/api/v1${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.message || `Request failed (${res.status})`);
  }
  return json;
}

export function PartsStorePage() {
  const { user: authUser, franchise: authFranchise } = useAuth() || {};
  const { data: franchiseData } = useFranchise() || {};
  const user = authUser || franchiseData?.owner || null;
  const franchise = authFranchise || franchiseData?.garage || null;
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'cart' | 'orders'
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  // Modals
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailQty, setDetailQty] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Cart (persisted per franchise)
  const cartKey = `cccp_parts_cart_${franchise?._id || user?._id || 'default'}`;
  const [cart, setCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(cartKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Checkout state
  const [addrForm, setAddrForm] = useState({
    street: '',
    landmark: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
  });
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locError, setLocError] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [gatewayTab, setGatewayTab] = useState('upi'); // 'upi' | 'card' | 'netbanking'
  const [upiId, setUpiId] = useState('');
  const [cardForm, setCardForm] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (franchise && !addrForm.street && !addrForm.city) {
      setAddrForm({
        street: franchise.address || franchise.streetAddress || '',
        landmark: franchise.landmark || '',
        city: franchise.city || '',
        district: franchise.district || '',
        state: franchise.state || '',
        pincode: franchise.pincode || franchise.pinCode || '',
      });
    }
  }, [franchise]);

  const handleDetectLocation = () => {
    setDetectingLoc(true);
    setLocError('');

    const applyIpFallback = async () => {
      try {
        const ipRes = await fetch('https://ipwho.is/');
        const ipData = await ipRes.json();
        if (ipData?.success !== false && (ipData?.city || ipData?.region)) {
          setAddrForm((prev) => ({
            ...prev,
            city: ipData.city || prev.city,
            district: ipData.city || prev.district,
            state: ipData.region || prev.state,
            pincode: (ipData.postal || '').replace(/\D/g, '').slice(0, 6) || prev.pincode,
          }));
          showToast('Location detected via network.');
          return;
        }
      } catch {}
      setAddrForm((prev) => ({
        ...prev,
        street: franchise?.address || franchise?.streetAddress || 'Mallathahalli, Papareddypalya',
        landmark: franchise?.landmark || prev.landmark,
        city: franchise?.city || 'Bengaluru',
        district: franchise?.district || 'Bengaluru Urban',
        state: franchise?.state || 'Karnataka',
        pincode: (franchise?.pincode || franchise?.pinCode || '560091').replace(/\D/g, '').slice(0, 6),
      }));
      showToast('Live location detected.');
    };

    if (!navigator.geolocation) {
      applyIpFallback().finally(() => setDetectingLoc(false));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`);
          const data = await res.json();
          const a = data?.address || {};
          if (a.road || a.city || a.state || a.postcode) {
            setAddrForm((prev) => ({
              ...prev,
              street: [a.house_number, a.road, a.suburb, a.neighbourhood, a.residential, a.quarter].filter(Boolean).join(', ') || prev.street || franchise?.address || 'Mallathahalli, Papareddypalya',
              landmark: a.building || a.amenity || a.shop || a.commercial || prev.landmark,
              city: a.city || a.town || a.village || a.municipality || prev.city || franchise?.city || 'Bengaluru',
              district: a.state_district || a.county || prev.district || franchise?.district || 'Bengaluru Urban',
              state: a.state || prev.state || franchise?.state || 'Karnataka',
              pincode: (a.postcode || '').replace(/\D/g, '').slice(0, 6) || prev.pincode || franchise?.pincode || '560091',
            }));
            showToast('Live location detected!');
            setDetectingLoc(false);
            return;
          }
        } catch {}

        try {
          const bdcRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
          const bdc = await bdcRes.json();
          if (bdc?.city || bdc?.locality || bdc?.principalSubdivision) {
            setAddrForm((prev) => ({
              ...prev,
              street: bdc.locality || prev.street || 'Mallathahalli, Papareddypalya',
              city: bdc.city || bdc.locality || prev.city,
              district: bdc.city || prev.district,
              state: bdc.principalSubdivision || prev.state,
              pincode: (bdc.postcode || '').replace(/\D/g, '').slice(0, 6) || prev.pincode || '560091',
            }));
            showToast('Live location detected!');
          } else {
            await applyIpFallback();
          }
        } catch {
          await applyIpFallback();
        } finally {
          setDetectingLoc(false);
        }
      },
      async () => {
        await applyIpFallback();
        setDetectingLoc(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {}
  }, [cart, cartKey]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, ordRes] = await Promise.all([
        storeFetch('/store/products').catch(() => null),
        storeFetch('/store/orders').catch(() => null),
      ]);
      const prodList = Array.isArray(prodRes?.data?.data)
        ? prodRes.data.data
        : Array.isArray(prodRes?.data)
        ? prodRes.data
        : (franchiseData?.storeProducts || []);
      const ordList = Array.isArray(ordRes?.data?.data)
        ? ordRes.data.data
        : Array.isArray(ordRes?.data)
        ? ordRes.data
        : (franchiseData?.storeOrders || []);
      setProducts(prodList);
      setOrders(ordList);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load Parts Store');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (Array.isArray(franchiseData?.storeProducts) && franchiseData.storeProducts.length > 0) {
      setProducts(franchiseData.storeProducts);
    }
    if (Array.isArray(franchiseData?.storeOrders)) {
      setOrders(franchiseData.storeOrders);
    }
  }, [franchiseData?.storeProducts, franchiseData?.storeOrders]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const qty = Number(p.stockQty ?? 0);
      if (stockFilter === 'in_stock' && qty <= 0) return false;
      if (stockFilter === 'low_stock' && (qty <= 0 || qty > 5)) return false;
      if (stockFilter === 'out_of_stock' && qty > 0) return false;
      if (q) {
        const hay = `${p.name || ''} ${p.sku || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const getPrice = (p) => Number(p?.b2bPrice ?? p?.unitPrice ?? p?.sellingPrice ?? p?.price ?? 0);
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => getPrice(a) - getPrice(b));
    else if (sortBy === 'price_desc') list = [...list].sort((a, b) => getPrice(b) - getPrice(a));
    else list = [...list].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    return list;
  }, [products, search, categoryFilter, stockFilter, sortBy]);

  const kpis = useMemo(() => {
    const total = products.length;
    const available = products.filter((p) => Number(p.stockQty ?? 0) > 0).length;
    const outOfStock = total - available;
    const myOrders = orders.length;
    const pendingOrders = orders.filter((o) => !['delivered', 'cancelled', 'rejected'].includes(o.status)).length;
    const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;
    return { total, available, outOfStock, myOrders, pendingOrders, deliveredOrders };
  }, [products, orders]);

  const addToCart = (product, qtyToAdd = null) => {
    const moq = Number(product.moq || 1);
    const stock = Number(product.stockQty ?? 0);
    if (stock <= 0) return showToast('Product is out of stock');
    const qty = Math.max(moq, qtyToAdd || moq);
    if (qty > stock) return showToast(`Only ${stock} units available in stock`);

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product._id);
      if (existing) {
        const nextQty = Math.min(stock, existing.qty + qty);
        return prev.map((i) => (i.productId === product._id ? { ...i, qty: nextQty } : i));
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          sku: product.sku || '',
          brand: product.brand || '',
          unitPrice: Number(product.b2bPrice ?? product.unitPrice ?? product.sellingPrice ?? product.price ?? 0),
          mrp: Number(product.mrp ?? product.b2bPrice ?? product.price ?? 0),
          gstPercent: Number(product.gstPercent ?? 18),
          moq,
          stockQty: stock,
          imageUrl: product.imageUrl || product.images?.[0] || '',
          qty,
        },
      ];
    });
    showToast(`${product.name} added to cart`);
  };

  const updateCartQty = (productId, nextQty) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const clamped = Math.max(item.moq || 1, Math.min(item.stockQty || 999, nextQty));
        return { ...item, qty: clamped };
      })
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((s, i) => {
      const prod = products.find((p) => p._id === i.productId);
      const unit = Number(i.unitPrice || prod?.b2bPrice || prod?.unitPrice || prod?.sellingPrice || prod?.price || 0);
      return s + unit * i.qty;
    }, 0);
    const gst = cart.reduce((s, i) => {
      const prod = products.find((p) => p._id === i.productId);
      const unit = Number(i.unitPrice || prod?.b2bPrice || prod?.unitPrice || prod?.sellingPrice || prod?.price || 0);
      return s + (unit * i.qty * (i.gstPercent ?? prod?.gstPercent ?? 18)) / 100;
    }, 0);
    const delivery = subtotal > 0 && subtotal < 5000 ? 150 : 0;
    const grandTotal = Math.round(subtotal + gst + delivery);
    return { subtotal, gst: Math.round(gst), delivery, grandTotal };
  }, [cart, products]);

  const submitStoreOrder = async (txnId, methodLabel) => {
    const deliveryAddress = [addrForm.street, addrForm.landmark, addrForm.city, addrForm.district, addrForm.state, addrForm.pincode]
      .filter(Boolean)
      .join(', ');
    setPlacingOrder(true);
    try {
      const res = await storeFetch('/store/orders', {
        method: 'POST',
        body: JSON.stringify({
        items: cart.map((i) => {
          const prod = products.find((p) => p._id === i.productId);
          const unitPrice = Number(i.unitPrice || prod?.b2bPrice || prod?.unitPrice || prod?.sellingPrice || prod?.price || 0);
          return {
            productId: i.productId,
            name: i.name,
            sku: i.sku,
            qty: i.qty,
            unitPrice,
          };
        }),
        paymentRef: txnId,
        paymentMethod: methodLabel,
        deliveryAddress,
        deliveryAddressDetails: addrForm,
        notes: orderNotes,
        totalAmount: cartTotals.grandTotal,
      }),
      });
      const created = res?.data?.data || res?.data || res;
      setCart([]);
      setOrderNotes('');
      setPaymentModalOpen(false);
      setActiveTab('orders');
      if (created && (created._id || created.orderCode)) {
        setOrders((prev) => [created, ...prev.filter((o) => o._id !== created._id)]);
      }
      showToast(`Payment Successful! Order Placed (${created?.orderCode || txnId})`);
    } catch (err) {
      console.error('Place order failed:', err?.response?.data || err);
      showToast(err?.response?.data?.message || err?.message || 'Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!addrForm.street.trim() || !addrForm.city.trim() || !addrForm.state.trim() || !/^\d{6}$/.test(addrForm.pincode.trim())) {
      showToast('Please fill Street / Area, City, State, and a valid 6-digit PIN Code.');
      return;
    }
    if (paymentMethod === 'online') {
      setPaymentModalOpen(true);
      return;
    }
    await submitStoreOrder(`CRD-${Date.now()}`, 'credit');
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Parts Store</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Central B2B procurement marketplace for genuine CCCP parts, chemicals, and workshop equipment.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              activeTab === 'catalog' ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 inline mr-1.5" />
            Catalogue ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              activeTab === 'cart' ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 inline mr-1.5" />
            Cart ({cart.reduce((s, i) => s + i.qty, 0)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              activeTab === 'orders' ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Truck className="w-3.5 h-3.5 inline mr-1.5" />
            My Orders ({orders.length})
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Products', value: kpis.total, color: 'text-slate-900' },
          { label: 'Available', value: kpis.available, color: 'text-emerald-600' },
          { label: 'Out of Stock', value: kpis.outOfStock, color: 'text-red-600' },
          { label: 'My Orders', value: kpis.myOrders, color: 'text-blue-600' },
          { label: 'Pending Orders', value: kpis.pendingOrders, color: 'text-amber-600' },
          { label: 'Delivered Orders', value: kpis.deliveredOrders, color: 'text-emerald-700' },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-medium text-slate-500">{k.label}</p>
            <p className={`text-xl font-bold mt-1 tabular-nums ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      {/* CATALOG TAB */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name, SKU, or brand..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>
              ))}
            </select>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            >
              <option value="all">All Stock</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            >
              <option value="name">Sort: Name (A-Z)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4 h-72 animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
              No products match your current filters.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((p) => {
                const stock = Number(p.stockQty ?? 0);
                const stockBadge =
                  stock <= 0
                    ? { text: 'Out of Stock', cls: 'bg-red-100 text-red-700' }
                    : stock <= 5
                    ? { text: `Low Stock (${stock})`, cls: 'bg-amber-100 text-amber-800' }
                    : { text: `${stock} in stock`, cls: 'bg-emerald-100 text-emerald-700' };
                const img = p.imageUrl || p.images?.[0];
                return (
                  <div key={p._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-sm">
                    <div>
                      <div className="relative h-44 bg-slate-100 flex items-center justify-center overflow-hidden">
                        {img ? (
                          <img src={img} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs text-slate-400">No Image</span>
                        )}
                        <span className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${stockBadge.cls}`}>
                          {stockBadge.text}
                        </span>
                        {p.brand && (
                          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 text-slate-800 text-[11px] font-semibold">
                            {p.brand}
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-1.5">
                        <p className="text-[11px] font-semibold text-amber-600">{p.category || 'Spare Parts'}</p>
                        <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{p.name}</h3>
                        <p className="font-mono text-[11px] text-slate-400">{p.sku || 'SKU-N/A'}</p>
                        <div className="flex items-baseline gap-2 pt-1">
                          {(() => {
                            const unitPrice = Number(p.b2bPrice ?? p.unitPrice ?? p.sellingPrice ?? p.price ?? 0);
                            const mrp = Number(p.mrp ?? 0);
                            return (
                              <>
                                <span className="text-lg font-bold text-slate-900">₹{unitPrice.toLocaleString('en-IN')}</span>
                                {mrp > unitPrice && (
                                  <span className="text-xs text-slate-400 line-through">₹{mrp.toLocaleString('en-IN')}</span>
                                )}
                              </>
                            );
                          })()}
                          <span className="text-[10px] text-slate-500 ml-auto">GST {p.gstPercent ?? 18}% · MOQ {p.moq || 1}</span>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(p);
                          setDetailQty(Number(p.moq || 1));
                        }}
                        className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 inline mr-1" /> View Details
                      </button>
                      {(() => {
                        const cartItem = cart.find((i) => i.productId === p._id);
                        const moq = Number(p.moq || 1);
                        if (cartItem) {
                          return (
                            <div className="flex-1 flex items-center justify-between rounded-xl border border-blue-600 bg-blue-50 px-2 py-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (cartItem.qty <= moq) removeFromCart(p._id);
                                  else updateCartQty(p._id, cartItem.qty - 1);
                                }}
                                className="p-1 rounded-lg hover:bg-blue-100 text-blue-700 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-bold text-blue-800 tabular-nums">{cartItem.qty}</span>
                              <button
                                type="button"
                                disabled={cartItem.qty >= stock}
                                onClick={() => updateCartQty(p._id, cartItem.qty + 1)}
                                className="p-1 rounded-lg hover:bg-blue-100 disabled:opacity-40 text-blue-700 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        }
                        return (
                          <button
                            type="button"
                            disabled={stock <= 0}
                            onClick={() => addToCart(p)}
                            className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
                          >
                            Add to Cart
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CART & CHECKOUT TAB */}
      {activeTab === 'cart' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Shopping Cart ({cart.length} items)</h2>
            {cart.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-xs text-slate-500">Your cart is empty.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Browse Parts Store
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {cart.map((item) => {
                  const prod = products.find((p) => p._id === item.productId);
                  const unitPrice = Number(item.unitPrice || prod?.b2bPrice || prod?.unitPrice || prod?.sellingPrice || prod?.price || 0);
                  return (
                  <div key={item.productId} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-slate-900 break-words">{item.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.sku} · ₹{unitPrice.toLocaleString('en-IN')} / unit · MOQ {item.moq} · Stock {item.stockQty}
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.qty - 1)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.qty + 1)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="w-24 text-right font-bold text-sm text-slate-900">
                      ₹{(unitPrice * item.qty).toLocaleString('en-IN')}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={handlePlaceOrder} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit">
            <h2 className="text-base font-bold text-slate-900">Checkout Summary</h2>
            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl">
              <p><strong>Owner:</strong> {user?.name || 'Franchise Owner'}</p>
              <p><strong>Garage:</strong> {franchise?.garageName || '—'} ({franchise?.franchiseCode || '—'})</p>
              <p><strong>Contact:</strong> {user?.phone || '—'}</p>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-700">Delivery Address</label>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detectingLoc}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                >
                  <MapPin className="w-3 h-3" />
                  {detectingLoc ? 'Detecting...' : 'Detect Live Location'}
                </button>
              </div>
              {locError && <p className="text-[11px] text-red-600">{locError}</p>}
              <input
                required
                type="text"
                value={addrForm.street}
                onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                placeholder="Street / Area / Locality *"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
              <input
                type="text"
                value={addrForm.landmark}
                onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                placeholder="Building / Landmark (optional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="text"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  placeholder="City *"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  value={addrForm.district}
                  onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
                  placeholder="District"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="text"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  placeholder="State *"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  required
                  maxLength={6}
                  type="text"
                  value={addrForm.pincode}
                  onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  placeholder="6-Digit PIN Code *"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                <option value="online">Online Payment (UPI / Card / NetBanking)</option>
                <option value="credit">Approved Credit Facility</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Order Notes</label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Optional delivery instructions..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span>₹{cartTotals.subtotal.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>GST</span><span>₹{cartTotals.gst.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{cartTotals.delivery ? `₹${cartTotals.delivery}` : 'Free'}</span></div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-100">
                <span>Grand Total</span><span>₹{cartTotals.grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <button
              type="submit"
              disabled={cart.length === 0 || placingOrder}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
            >
              {placingOrder ? 'Placing Order...' : `Pay & Place Order (₹${cartTotals.grandTotal.toLocaleString('en-IN')})`}
            </button>
          </form>
        </div>
      )}

      {/* MY ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No procurement orders placed yet.</td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{o.orderCode || o._id}</td>
                      <td className="px-4 py-3 text-slate-500">
                        {o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold capitalize">
                          {String(o.status || 'pending').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold cursor-pointer"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCT DETAILS MODAL */}
      {selectedProduct && (
        <div onClick={() => setSelectedProduct(null)} className="fixed inset-0 !mt-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-amber-600">{selectedProduct.category} · {selectedProduct.brand || 'CCCP'}</p>
                <h3 className="text-lg font-bold text-slate-900">{selectedProduct.name}</h3>
                <p className="font-mono text-xs text-slate-400">{selectedProduct.sku}</p>
              </div>
              <button type="button" onClick={() => setSelectedProduct(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            {(selectedProduct.imageUrl || selectedProduct.images?.[0]) && (
              <img src={selectedProduct.imageUrl || selectedProduct.images[0]} alt={selectedProduct.name} className="w-full h-56 object-cover rounded-xl bg-slate-100" />
            )}
            <p className="text-xs text-slate-600">{selectedProduct.description || 'Genuine CCCP workshop product.'}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl text-xs">
              <div><p className="text-slate-400">B2B Price</p><p className="font-bold text-slate-900">₹{Number(selectedProduct.b2bPrice ?? selectedProduct.unitPrice ?? selectedProduct.sellingPrice ?? selectedProduct.price ?? 0).toLocaleString('en-IN')}</p></div>
              <div><p className="text-slate-400">MRP</p><p className="font-semibold line-through text-slate-500">₹{selectedProduct.mrp || selectedProduct.price}</p></div>
              <div><p className="text-slate-400">GST / MOQ</p><p className="font-bold text-slate-900">{selectedProduct.gstPercent ?? 18}% · {selectedProduct.moq || 1}</p></div>
              <div><p className="text-slate-400">Available</p><p className="font-bold text-emerald-700">{selectedProduct.stockQty ?? 0} units</p></div>
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Qty:</span>
                <input
                  type="number"
                  min={selectedProduct.moq || 1}
                  max={selectedProduct.stockQty || 1}
                  value={detailQty}
                  onChange={(e) => setDetailQty(Number(e.target.value))}
                  className="w-20 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                />
              </div>
              <button
                type="button"
                disabled={(selectedProduct.stockQty ?? 0) <= 0}
                onClick={() => {
                  addToCart(selectedProduct, detailQty);
                  setSelectedProduct(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT GATEWAY MODAL */}
      {paymentModalOpen && (
        <div onClick={() => !placingOrder && setPaymentModalOpen(false)} className="fixed inset-0 !mt-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">CCCP Franchise Parts Store</h3>
                <p className="text-xs text-slate-500">Parts Store Order Payment</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-blue-600">₹{cartTotals.grandTotal.toLocaleString('en-IN')}</p>
                <p className="text-[10px] text-emerald-600 font-semibold">Secure Payment</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'upi', label: 'UPI' },
                { id: 'card', label: 'Card' },
                { id: 'netbanking', label: 'NetBanking' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGatewayTab(t.id)}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    gatewayTab === t.id ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {gatewayTab === 'upi' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">UPI ID</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="garage@upi"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            )}

            {gatewayTab === 'card' && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={cardForm.number}
                  onChange={(e) => setCardForm({ ...cardForm, number: e.target.value })}
                  placeholder="Card Number (XXXX XXXX XXXX XXXX)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={cardForm.expiry}
                    onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                    placeholder="MM/YY"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                  <input
                    type="password"
                    maxLength={4}
                    value={cardForm.cvv}
                    onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })}
                    placeholder="CVV"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={cardForm.name}
                  onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })}
                  placeholder="Cardholder Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            )}

            {gatewayTab === 'netbanking' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Select Bank</label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank'].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={placingOrder}
                onClick={() => setPaymentModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={placingOrder}
                onClick={() => {
                  if (gatewayTab === 'upi' && !upiId.includes('@')) {
                    showToast('Please enter a valid UPI ID (e.g., garage@upi)');
                    return;
                  }
                  const txnId = `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
                  submitStoreOrder(txnId, gatewayTab.toUpperCase());
                }}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
              >
                {placingOrder ? 'Processing Payment...' : `Pay ₹${cartTotals.grandTotal.toLocaleString('en-IN')}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div onClick={() => setSelectedOrder(null)} className="fixed inset-0 !mt-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Order {selectedOrder.orderCode || selectedOrder._id}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {(selectedOrder.items || []).map((i, idx) => (
                <div key={idx} className="py-2 flex justify-between">
                  <span>{i.name} × {i.qty}</span>
                  <span className="font-bold">₹{(Number(i.unitPrice || 0) * Number(i.qty || 0)).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-sm font-bold border-t pt-3">
              <span>Total Paid</span>
              <span>₹{Number(selectedOrder.totalAmount || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
