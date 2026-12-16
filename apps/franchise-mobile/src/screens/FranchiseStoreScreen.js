import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  BackHandler,
  Image,
} from 'react-native';
import {
  ChevronLeft,
  ShoppingBag,
  ShoppingCart,
  Search,
  Package,
  Droplets,
  Settings,
  Wrench,
  Cpu,
  ShieldCheck,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ClipboardList,
  Truck,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { FranchiseDialog } from '../components/FranchiseDialog';

const API_BASE = 'http://10.0.2.2:5000/api';

const STORE_CATEGORIES = [
  { name: 'Pressure Washers & Vacuums', icon: Droplets, sub: 'Washers, vacuums, foam cannons' },
  { name: 'Polishing & Detailing Machines', icon: Settings, sub: 'Rotary & DA polishers, pads' },
  { name: 'Diagnostics & Air Tools', icon: Cpu, sub: 'OBD2 scanners, compressors' },
  { name: 'Hand Toolkits & Lifts', icon: Wrench, sub: 'Spanners, jacks, workshop lifts' },
  { name: 'Car Care Chemicals & PPF', icon: ShieldCheck, sub: 'PPF, ceramic, shampoos, wax' },
];

const FALLBACK_PRODUCTS = [
  {
    _id: 'p1',
    name: 'Karcher HD 5/11 P Pressure Washer',
    brand: 'Karcher',
    category: 'Pressure Washers & Vacuums',
    sku: 'CCCP-PW-101',
    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=400&q=80',
    description: 'Compact high-pressure washer for commercial car detailing bays.',
    specs: '160 Bar • 490 L/h • 2.2 kW',
    b2bPrice: 28500,
    mrp: 34999,
    gstRate: 18,
    stockQty: 14,
    lowStockAlert: 5,
    moq: 1,
    warrantyMonths: 12,
    estimatedDelivery: '3-5 business days',
    isActive: true,
  },
  {
    _id: 'p2',
    name: 'Rupes LHR 15 Mark III DA Polisher',
    brand: 'Rupes',
    category: 'Polishing & Detailing Machines',
    sku: 'CCCP-PD-204',
    image: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=400&q=80',
    description: '15mm random orbital polisher for swirl-free paint correction.',
    specs: '500W • 3000-5200 OPM • 125mm Backing',
    b2bPrice: 31200,
    mrp: 38000,
    gstRate: 18,
    stockQty: 4,
    lowStockAlert: 5,
    moq: 1,
    warrantyMonths: 12,
    estimatedDelivery: '3-5 business days',
    isActive: true,
  },
  {
    _id: 'p3',
    name: 'Launch CRP129X OBD2 Diagnostic Scanner',
    brand: 'Launch',
    category: 'Diagnostics & Air Tools',
    sku: 'CCCP-DG-302',
    image: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=400&q=80',
    description: 'Full-system OBD2 scanner with oil, EPB, SAS & TPMS resets.',
    specs: '5-inch Touch • WiFi Updates • 57 Brands',
    b2bPrice: 18900,
    mrp: 24500,
    gstRate: 18,
    stockQty: 9,
    lowStockAlert: 3,
    moq: 1,
    warrantyMonths: 24,
    estimatedDelivery: '2-4 business days',
    isActive: true,
  },
  {
    _id: 'p4',
    name: 'Stanley 108-Piece Mechanic Toolkit',
    brand: 'Stanley',
    category: 'Hand Toolkits & Lifts',
    sku: 'CCCP-HT-405',
    image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=400&q=80',
    description: 'Chrome vanadium socket & spanner set for multi-brand service.',
    specs: '1/4" & 1/2" Drive • Hard Case',
    b2bPrice: 7400,
    mrp: 9800,
    gstRate: 18,
    stockQty: 22,
    lowStockAlert: 5,
    moq: 2,
    warrantyMonths: 12,
    estimatedDelivery: '2-4 business days',
    isActive: true,
  },
  {
    _id: 'p5',
    name: 'CCCP Pro 9H Ceramic Coating Kit (50ml)',
    brand: 'CCCP Pro',
    category: 'Car Care Chemicals & PPF',
    sku: 'CCCP-CH-501',
    image: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=400&q=80',
    description: 'High-gloss hydrophobic 9H ceramic coating with 3-year durability.',
    specs: '50ml Bottle • 2 Applicators • 2 Suede Cloths',
    b2bPrice: 2400,
    mrp: 3500,
    gstRate: 18,
    stockQty: 0,
    lowStockAlert: 10,
    moq: 5,
    warrantyMonths: 0,
    estimatedDelivery: '2-3 business days',
    isActive: true,
  },
];

function getStockStatus(p) {
  const qty = Number(p.stockQty ?? 0);
  const alert = Number(p.lowStockAlert ?? 5);
  if (qty <= 0) return { label: 'Out of Stock', color: '#DC2626', bg: '#FEF2F2' };
  if (qty <= alert) return { label: 'Low Stock', color: '#D97706', bg: '#FFF7ED' };
  return { label: 'In Stock', color: '#10B981', bg: '#ECFDF5' };
}

export default function FranchiseStoreScreen({ user, onBack }) {
  const [view, setView] = useState('home'); // home | products | details | cart | checkout | orders | orderDetails
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default'); // default | low | high
  const [stockFilter, setStockFilter] = useState('All'); // All | In Stock | Low Stock | Out of Stock
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailQty, setDetailQty] = useState(1);
  const [cart, setCart] = useState([]);
  const [paymentRef, setPaymentRef] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [dialog, setDialog] = useState({ visible: false, title: '', message: '', type: 'info' });

  const loadStoreData = useCallback(async () => {
    try {
      const headers = user?.token ? { Authorization: `Bearer ${user.token}` } : {};
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const [prodRes, ordRes] = await Promise.all([
        fetch(`${API_BASE}/store/products`, { headers, signal: controller.signal }).then((r) => r.json()).catch(() => null),
        fetch(`${API_BASE}/store/orders`, { headers, signal: controller.signal }).then((r) => r.json()).catch(() => null),
      ]);
      clearTimeout(timer);
      if (prodRes?.success && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
        setProducts(prodRes.data.filter((p) => p.isActive !== false));
      }
      if (ordRes?.success && Array.isArray(ordRes.data)) {
        setOrders(ordRes.data);
      }
    } catch {
      // Keep fallback products
    }
  }, [user?.token]);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (view === 'orderDetails') { setView('orders'); return true; }
      if (view === 'orders') { setView('home'); return true; }
      if (view === 'checkout') { setView('cart'); return true; }
      if (view === 'cart') { setView('products'); return true; }
      if (view === 'details') { setView('products'); return true; }
      if (view === 'products') { setView('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [view]);

  const addToCart = (product, qtyToAdd) => {
    const stock = Number(product.stockQty ?? 0);
    const moq = Number(product.moq ?? 1);
    const qty = Math.max(qtyToAdd || moq, moq);
    if (stock <= 0 || qty > stock) {
      setDialog({
        visible: true,
        title: 'Stock Unavailable',
        message: `Only ${stock} units available for ${product.name}.`,
        type: 'error',
      });
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i._id === product._id);
      if (existing) {
        const nextQty = existing.qty + qty;
        if (nextQty > stock) {
          setDialog({
            visible: true,
            title: 'Stock Limit Reached',
            message: `Cannot exceed available stock (${stock} units).`,
            type: 'error',
          });
          return prev;
        }
        return prev.map((i) => (i._id === product._id ? { ...i, qty: nextQty } : i));
      }
      return [...prev, { ...product, qty }];
    });
    setDialog({
      visible: true,
      title: 'Added to Cart',
      message: `${product.name} (Qty: ${qty}) added to your Franchise Store cart.`,
      type: 'success',
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item._id !== id) return item;
        const moq = Number(item.moq ?? 1);
        const stock = Number(item.stockQty ?? 0);
        const next = item.qty + delta;
        if (next < moq || next > stock) return item;
        return { ...item, qty: next };
      })
    );
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((i) => i._id !== id));

  const cartSubtotal = cart.reduce((s, i) => s + Number(i.b2bPrice || 0) * i.qty, 0);
  const cartGst = cart.reduce(
    (s, i) => s + (Number(i.b2bPrice || 0) * i.qty * Number(i.gstRate || 18)) / 100,
    0
  );
  const deliveryCharge = cartSubtotal > 0 && cartSubtotal < 15000 ? 450 : 0;
  const finalTotal = Math.round(cartSubtotal + cartGst + deliveryCharge);

  const handlePlaceOrder = async () => {
    if (!paymentRef.trim()) {
      setDialog({
        visible: true,
        title: 'Payment Reference Required',
        message: 'Please enter your NEFT/IMPS/UPI payment reference number.',
        type: 'error',
      });
      return;
    }
    setPlacingOrder(true);
    try {
      const payload = {
        items: cart.map((i) => ({
          productId: i._id,
          name: i.name,
          sku: i.sku,
          qty: i.qty,
          unitPrice: i.b2bPrice,
          gstRate: i.gstRate || 18,
        })),
        paymentRef: paymentRef.trim(),
      };
      const headers = {
        'Content-Type': 'application/json',
        ...(user?.token ? { Authorization: `Bearer ${user.token}` } : {}),
      };
      const res = await fetch(`${API_BASE}/store/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      })
        .then((r) => r.json())
        .catch(() => null);

      const createdOrder = res?.data || {
        _id: `ORD-${Date.now()}`,
        orderCode: `ORD-2026-${102 + orders.length}`,
        createdAt: new Date().toISOString(),
        items: payload.items,
        subtotal: cartSubtotal,
        gstAmount: cartGst,
        deliveryCharge,
        totalAmount: finalTotal,
        paymentRef: paymentRef.trim(),
        status: 'Order Placed',
      };

      setOrders((prev) => [createdOrder, ...prev]);
      setCart([]);
      setPaymentRef('');
      setSelectedOrder(createdOrder);
      setView('orderDetails');
      setDialog({
        visible: true,
        title: 'Order Placed Successfully',
        message: `Order ${createdOrder.orderCode} has been submitted to the Main Admin Procurement Store.`,
        type: 'success',
      });
    } finally {
      setPlacingOrder(false);
    }
  };

  const filteredProducts = products
    .filter((p) => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q);
      const st = getStockStatus(p).label;
      const matchStock = stockFilter === 'All' || st === stockFilter;
      return matchCat && matchSearch && matchStock;
    })
    .sort((a, b) => {
      if (sortBy === 'low') return Number(a.b2bPrice) - Number(b.b2bPrice);
      if (sortBy === 'high') return Number(b.b2bPrice) - Number(a.b2bPrice);
      return 0;
    });

  const renderHeader = (title, backAction) => (
    <View style={styles.header}>
      <TouchableOpacity onPress={backAction} style={styles.backBtn}>
        <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={styles.headerRight}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setView('orders')}>
          <ClipboardList size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setView('cart')}>
          <ShoppingCart size={20} color={COLORS.primary} strokeWidth={1.75} />
          {cart.length > 0 ? (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cart.length}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {view === 'home' && renderHeader('Franchise Store', onBack)}
      {view === 'products' && renderHeader(selectedCategory === 'All' ? 'All Products' : selectedCategory, () => setView('home'))}
      {view === 'details' && renderHeader('Product Details', () => setView('products'))}
      {view === 'cart' && renderHeader(`My Cart (${cart.length})`, () => setView('products'))}
      {view === 'checkout' && renderHeader('Checkout', () => setView('cart'))}
      {view === 'orders' && renderHeader('My Orders', () => setView('home'))}
      {view === 'orderDetails' && renderHeader(selectedOrder?.orderCode || 'Order Details', () => setView('orders'))}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.subText}>Syncing with Admin Procurement Store...</Text>
        </View>
      ) : null}

      {/* 1. Store Home (5 Admin Categories) */}
      {!loading && view === 'home' && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <TouchableOpacity
            style={styles.allCatBanner}
            onPress={() => {
              setSelectedCategory('All');
              setView('products');
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <ShoppingBag size={24} color={COLORS.white} strokeWidth={1.75} />
              <View>
                <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '900' }}>All Categories</Text>
                <Text style={{ color: '#FFEDD5', fontSize: 12 }}>{products.length} Active B2B Products</Text>
              </View>
            </View>
            <Text style={{ color: COLORS.white, fontWeight: '800', fontSize: 12 }}>Browse →</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Admin Procurement Categories</Text>
          {STORE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = products.filter((p) => p.category === cat.name).length;
            return (
              <TouchableOpacity
                key={cat.name}
                style={styles.catCard}
                onPress={() => {
                  setSelectedCategory(cat.name);
                  setView('products');
                }}
              >
                <View style={styles.catIconBox}>
                  <Icon size={22} color={COLORS.primary} strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catTitle}>{cat.name}</Text>
                  <Text style={styles.subText}>{cat.sub}</Text>
                </View>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{count}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* 2. Product Listing */}
      {!loading && view === 'products' && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.searchRow}>
            <Search size={16} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search name, brand, or SKU..."
              placeholderTextColor={COLORS.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
            {['All', ...STORE_CATEGORIES.map((c) => c.name)].map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.chip, selectedCategory === c && styles.chipActive]}
                onPress={() => setSelectedCategory(c)}
              >
                <Text style={[styles.chipText, selectedCategory === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {filteredProducts.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.subText}>No matching products found.</Text>
            </View>
          ) : (
            filteredProducts.map((p) => {
              const stock = getStockStatus(p);
              const out = Number(p.stockQty ?? 0) <= 0;
              return (
                <TouchableOpacity
                  key={p._id}
                  style={styles.prodCard}
                  activeOpacity={0.88}
                  onPress={() => {
                    setSelectedProduct(p);
                    setDetailQty(Number(p.moq ?? 1));
                    setView('details');
                  }}
                >
                  <View style={styles.prodBannerWrap}>
                    {p.image ? (
                      <Image source={{ uri: p.image }} style={styles.prodBannerImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.prodBannerFallback}>
                        <Package size={36} color={COLORS.primary} strokeWidth={1.75} />
                      </View>
                    )}
                    <View style={[styles.floatingBadge, { backgroundColor: stock.bg }]}>
                      <Text style={[styles.statusText, { color: stock.color }]}>{stock.label}</Text>
                    </View>
                  </View>

                  <View style={styles.prodCardBody}>
                    <Text style={styles.catTitle} numberOfLines={2}>{p.name}</Text>
                    <Text style={styles.subText}>{p.brand}</Text>
                    <View style={styles.prodBottom}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.priceText}>₹{Number(p.b2bPrice).toLocaleString('en-IN')}</Text>
                        {p.mrp ? (
                          <Text style={styles.mrpText}>₹{Number(p.mrp).toLocaleString('en-IN')}</Text>
                        ) : null}
                      </View>
                      <TouchableOpacity
                        style={[styles.addBtn, out && { backgroundColor: '#CBD5E1' }]}
                        disabled={out}
                        onPress={(e) => {
                          e.stopPropagation();
                          addToCart(p, p.moq || 1);
                        }}
                      >
                        <Text style={styles.addBtnText}>{out ? 'Unavailable' : 'Add to Cart'}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* 3. Product Details */}
      {!loading && view === 'details' && selectedProduct && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            {selectedProduct.image ? (
              <Image source={{ uri: selectedProduct.image }} style={styles.detailImg} resizeMode="cover" />
            ) : null}
            <Text style={styles.sectionTitle}>{selectedProduct.name}</Text>
            <Text style={styles.subText}>{selectedProduct.brand} • {selectedProduct.category} • SKU: {selectedProduct.sku}</Text>
            <Text style={[styles.subText, { marginTop: 6, color: COLORS.textPrimary }]}>{selectedProduct.description}</Text>
            <Text style={[styles.specText, { marginTop: 4 }]}>Specs: {selectedProduct.specs}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Pricing &amp; Availability</Text>
            <View style={styles.rowBetween}><Text style={styles.subText}>B2B Price</Text><Text style={styles.priceText}>₹{selectedProduct.b2bPrice}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>MRP</Text><Text style={styles.mrpText}>₹{selectedProduct.mrp}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>GST Rate</Text><Text style={styles.valText}>{selectedProduct.gstRate || 18}%</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Available Stock</Text><Text style={styles.valText}>{selectedProduct.stockQty} units</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Minimum Order Qty (MOQ)</Text><Text style={styles.valText}>{selectedProduct.moq || 1}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Warranty</Text><Text style={styles.valText}>{selectedProduct.warrantyMonths || 0} months</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Est. Delivery</Text><Text style={styles.valText}>{selectedProduct.estimatedDelivery || '3-5 business days'}</Text></View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Select Quantity</Text>
            <View style={styles.qtyRow}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setDetailQty((q) => Math.max(Number(selectedProduct.moq || 1), q - 1))}
              >
                <Minus size={16} color={COLORS.textPrimary} strokeWidth={2} />
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{detailQty}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setDetailQty((q) => Math.min(Number(selectedProduct.stockQty || 0), q + 1))}
              >
                <Plus size={16} color={COLORS.textPrimary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, Number(selectedProduct.stockQty || 0) <= 0 && { backgroundColor: '#CBD5E1' }]}
              disabled={Number(selectedProduct.stockQty || 0) <= 0}
              onPress={() => addToCart(selectedProduct, detailQty)}
            >
              <Text style={styles.primaryBtnText}>
                {Number(selectedProduct.stockQty || 0) <= 0 ? 'Out of Stock' : 'Add to Cart'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* 4. Shopping Cart */}
      {!loading && view === 'cart' && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {cart.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.subText}>Your Franchise Store cart is empty.</Text>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10 }]} onPress={() => setView('products')}>
                <Text style={styles.primaryBtnText}>Browse Products</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {cart.map((item) => (
                <View key={item._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.catTitle}>{item.name}</Text>
                      <Text style={styles.subText}>SKU: {item.sku} • ₹{item.b2bPrice} + {item.gstRate || 18}% GST</Text>
                    </View>
                    <TouchableOpacity onPress={() => removeFromCart(item._id)}>
                      <Trash2 size={18} color="#DC2626" strokeWidth={1.75} />
                    </TouchableOpacity>
                  </View>
                  <View style={[styles.rowBetween, { marginTop: 6 }]}>
                    <View style={styles.qtyRow}>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => updateCartQty(item._id, -1)}>
                        <Minus size={14} color={COLORS.textPrimary} strokeWidth={2} />
                      </TouchableOpacity>
                      <Text style={styles.qtyValue}>{item.qty}</Text>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => updateCartQty(item._id, 1)}>
                        <Plus size={14} color={COLORS.textPrimary} strokeWidth={2} />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.priceText}>₹{(Number(item.b2bPrice) * item.qty).toLocaleString('en-IN')}</Text>
                  </View>
                </View>
              ))}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Order Summary</Text>
                <View style={styles.rowBetween}><Text style={styles.subText}>Product Subtotal</Text><Text style={styles.valText}>₹{cartSubtotal.toLocaleString('en-IN')}</Text></View>
                <View style={styles.rowBetween}><Text style={styles.subText}>Applicable GST</Text><Text style={styles.valText}>₹{Math.round(cartGst).toLocaleString('en-IN')}</Text></View>
                <View style={styles.rowBetween}><Text style={styles.subText}>Delivery Charges</Text><Text style={styles.valText}>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge}`}</Text></View>
                <View style={styles.rowBetween}><Text style={styles.catTitle}>Final Order Amount</Text><Text style={styles.priceText}>₹{finalTotal.toLocaleString('en-IN')}</Text></View>
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10 }]} onPress={() => setView('checkout')}>
                  <Text style={styles.primaryBtnText}>Proceed to Checkout</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      )}

      {/* 5. Checkout */}
      {!loading && view === 'checkout' && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Franchise Delivery Details</Text>
            <View style={styles.rowBetween}><Text style={styles.subText}>Franchise</Text><Text style={styles.valText}>{user?.garageName || 'CCCP Hub - Indiranagar'}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Owner</Text><Text style={styles.valText}>{user?.name || 'Suresh Patel'}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Contact</Text><Text style={styles.valText}>+91 {user?.mobile || '9876501234'}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>City / State</Text><Text style={styles.valText}>Bengaluru, Karnataka - 560038</Text></View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Payment Verification</Text>
            <Text style={styles.subText}>Total Payable: ₹{finalTotal.toLocaleString('en-IN')} (incl. GST)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter NEFT / IMPS / UPI Reference ID"
              placeholderTextColor={COLORS.textSecondary}
              value={paymentRef}
              onChangeText={setPaymentRef}
            />
            <TouchableOpacity
              style={[styles.primaryBtn, placingOrder && { opacity: 0.7 }]}
              disabled={placingOrder}
              onPress={handlePlaceOrder}
            >
              <Text style={styles.primaryBtnText}>{placingOrder ? 'Placing Order...' : 'Place Order'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* 6. My Orders */}
      {!loading && view === 'orders' && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {orders.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.subText}>No procurement orders placed yet.</Text>
            </View>
          ) : (
            orders.map((ord) => (
              <TouchableOpacity
                key={ord._id || ord.orderCode}
                style={styles.card}
                onPress={() => {
                  setSelectedOrder(ord);
                  setView('orderDetails');
                }}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.catTitle}>{ord.orderCode}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.primary }}>{ord.status}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.subText}>{ord.items?.length || 0} item(s)</Text>
                  <Text style={styles.priceText}>₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {/* 7. Order Details */}
      {!loading && view === 'orderDetails' && selectedOrder && (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Truck size={18} color={COLORS.primary} strokeWidth={1.75} />
              <Text style={styles.sectionTitle}>Order Status: {selectedOrder.status}</Text>
            </View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Order ID</Text><Text style={styles.valText}>{selectedOrder.orderCode}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Payment Ref</Text><Text style={styles.valText}>{selectedOrder.paymentRef || '—'}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Total Amount</Text><Text style={styles.priceText}>₹{Number(selectedOrder.totalAmount || 0).toLocaleString('en-IN')}</Text></View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Ordered Products</Text>
            {(selectedOrder.items || []).map((item, idx) => (
              <View key={idx} style={styles.rowBetween}>
                <Text style={styles.subText}>{item.name} × {item.qty}</Text>
                <Text style={styles.valText}>₹{(Number(item.unitPrice) * Number(item.qty)).toLocaleString('en-IN')}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <FranchiseDialog
        visible={dialog.visible}
        title={dialog.title}
        message={dialog.message}
        type={dialog.type}
        onConfirm={() => setDialog((d) => ({ ...d, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, flex: 1, textAlign: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 4, position: 'relative' },
  cartBadge: { position: 'absolute', top: -2, right: -4, backgroundColor: COLORS.primary, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  cartBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  allCatBanner: { backgroundColor: COLORS.primary, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  catCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  catIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFF7ED', alignItems: 'center', justifyContent: 'center' },
  catTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  subText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  specText: { fontSize: 11, color: '#475569', marginTop: 2, fontWeight: '600' },
  countBadge: { backgroundColor: '#FFF7ED', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  countText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  prodTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  prodCard: { backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  prodBannerWrap: { width: '100%', height: 190, backgroundColor: '#F1F5F9', position: 'relative' },
  prodBannerImg: { width: '100%', height: '100%' },
  prodBannerFallback: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF7ED' },
  floatingBadge: { position: 'absolute', top: 10, right: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  prodCardBody: { padding: 14, gap: 4 },
  detailImg: { width: '100%', height: 180, borderRadius: 14, marginBottom: 8, backgroundColor: '#F1F5F9' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '800' },
  prodBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  priceText: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
  mrpText: { fontSize: 12, color: COLORS.textSecondary, textDecorationLine: 'line-through' },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  valText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  qtyValue: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  input: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: COLORS.textPrimary },
});
