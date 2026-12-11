import React, { useMemo, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

type TabId =
  | 'dashboard'
  | 'bookings'
  | 'queries'
  | 'franchises'
  | 'services'
  | 'revenue'
  | 'qc'
  | 'scorecard'
  | 'store';

const ALL_TABS: { id: TabId; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'queries', label: 'Queries' },
  { id: 'franchises', label: 'Franchises' },
  { id: 'services', label: 'Services' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'qc', label: 'QC Queue' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'store', label: 'Store' },
];

const BOTTOM_TABS: TabId[] = ['dashboard', 'bookings', 'qc', 'services', 'store'];

const INITIAL_BOOKINGS = [
  { id: 'BK-1042', customer: 'Arjun Mehta', vehicle: 'KA-01-MG-4410 • Hyundai Creta', garage: 'AutoCare Hub', mode: 'Garage', status: 'qc_pending', sla: 'On Track', amount: 3899 },
  { id: 'BK-1043', customer: 'Priya Nair', vehicle: 'KA-05-JK-8821 • Honda City', garage: 'Apex Garage & Studio', mode: 'Doorstep', status: 'in_progress', sla: 'Delayed (15m)', amount: 2499 },
  { id: 'BK-1044', customer: 'Rohan Malhotra', vehicle: 'KA-03-AB-1234 • Tata Nexon', garage: 'Apex MotoSpa', mode: 'Garage', status: 'pending', sla: 'On Track', amount: 1850 },
];

const INITIAL_FRANCHISES = [
  { id: 'fr-01', name: 'AutoCare Hub', city: 'Bengaluru South', sla: '95%', bays: 6, vans: 2 },
  { id: 'fr-02', name: 'Apex Garage & Studio', city: 'Bengaluru Metro', sla: '92%', bays: 4, vans: 1 },
  { id: 'fr-03', name: 'Apex MotoSpa', city: 'Indiranagar', sla: '90%', bays: 5, vans: 2 },
];

const INITIAL_SERVICES = [
  { id: 'SRV-PM-101', name: 'Engine Oil & Oil Filter Replacement', tier: 'Basic', price: 2499, franchiseIds: ['fr-01', 'fr-02', 'fr-03'] },
  { id: 'SRV-PM-102', name: 'General Periodic Service (40-Pt)', tier: 'Basic', price: 3899, franchiseIds: ['fr-01', 'fr-02', 'fr-03'] },
  { id: 'SRV-PM-103', name: 'Brake Pad Replacement & Disc Check', tier: 'Basic', price: 1850, franchiseIds: ['fr-01', 'fr-02'] },
  { id: 'SRV-DT-503', name: '9H Ceramic Shield Coating', tier: 'Specialized', price: 14999, franchiseIds: ['fr-02'] },
];

const INITIAL_TECHS = [
  { id: 'T-01', name: 'Sunil Verma', garage: 'AutoCare Hub', completed: 42, rating: '4.8' },
  { id: 'T-02', name: 'Rajesh Kumar', garage: 'AutoCare Hub', completed: 38, rating: '4.9' },
];

export default function App() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [tab, setTab] = useState<TabId>('dashboard');
  const [search, setSearch] = useState('');
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [selectedFranchiseId, setSelectedFranchiseId] = useState('fr-01');
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [orders, setOrders] = useState([
    { id: 'ORD-2026-101', garage: 'AutoCare Hub', amount: 4800, status: 'pending_verification' },
  ]);

  const filteredBookings = useMemo(() => {
    const q = search.toLowerCase();
    return bookings.filter((b) => !q || b.customer.toLowerCase().includes(q) || b.id.toLowerCase().includes(q) || b.garage.toLowerCase().includes(q));
  }, [bookings, search]);

  const qcQueue = bookings.filter((b) => b.status === 'qc_pending');

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0b2545" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.brandTag}>FIC CCCP • SERVICE SUPERVISOR</Text>
            <Text style={styles.headerTitle}>{ALL_TABS.find((t) => t.id === tab)?.label}</Text>
          </View>
          <View style={styles.rolePill}>
            <Text style={styles.rolePillText}>Karthik N.</Text>
          </View>
        </View>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search booking, garage, service..."
          placeholderTextColor="#cbd5e1"
          style={styles.searchInput}
        />

        {/* Horizontal All-Tabs Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topTabStrip} contentContainerStyle={{ gap: 8 }}>
          {ALL_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <TouchableOpacity key={t.id} onPress={() => setTab(t.id)} style={[styles.topTabChip, active && styles.topTabChipActive]}>
                <Text style={[styles.topTabText, active && styles.topTabTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.bodyContent,
          isTablet && { maxWidth: 1080, alignSelf: 'center', width: '100%', paddingHorizontal: 24 },
        ]}
      >
        {tab === 'dashboard' && (
          <>
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>ACTIVE BOOKINGS</Text>
                <Text style={styles.kpiValue}>{bookings.length}</Text>
              </View>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>QC PENDING</Text>
                <Text style={[styles.kpiValue, { color: '#D97706' }]}>{qcQueue.length}</Text>
              </View>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>FRANCHISE HUBS</Text>
                <Text style={styles.kpiValue}>{INITIAL_FRANCHISES.length}</Text>
              </View>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>MASTER SERVICES</Text>
                <Text style={[styles.kpiValue, { color: '#059669' }]}>{services.length}</Text>
              </View>
            </View>

            <View style={isTablet ? styles.tabletGrid : styles.stack}>
              {filteredBookings.map((b, idx) => (
                <View key={b.id} style={[styles.card, isTablet && styles.tabletCard]}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.codeText}>#{idx + 1} • {b.id}</Text>
                    <Text style={[styles.badge, b.sla.includes('Delayed') ? styles.badgeRed : styles.badgeGreen]}>{b.sla}</Text>
                  </View>
                  <Text style={styles.boldText}>{b.customer}</Text>
                  <Text style={styles.itemSub}>{b.vehicle} • {b.garage}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {(tab === 'bookings' || tab === 'qc') && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {(tab === 'qc' ? qcQueue : filteredBookings).map((b, idx) => (
              <View key={b.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {b.id} • {b.mode}</Text>
                  <Text style={[styles.badge, b.sla.includes('Delayed') ? styles.badgeRed : styles.badgeGreen]}>{b.sla}</Text>
                </View>
                <Text style={styles.boldText}>{b.customer}</Text>
                <Text style={styles.itemSub}>{b.vehicle} • {b.garage}</Text>
                {b.status === 'qc_pending' && (
                  <TouchableOpacity
                    style={styles.greenBtn}
                    onPress={() => {
                      setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'completed' } : x)));
                      Alert.alert('QC Approved', `${b.id} marked ready for delivery.`);
                    }}
                  >
                    <Text style={styles.btnText}>Approve QC Photos</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'queries' && (
          <View style={styles.card}>
            <Text style={styles.boldText}>Customer Extra-Estimate Queries</Text>
            <Text style={styles.itemSub}>All customer estimate approvals and workshop queries are synced here.</Text>
          </View>
        )}

        {tab === 'franchises' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {INITIAL_FRANCHISES.map((f, idx) => (
              <View key={f.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {f.city}</Text>
                  <Text style={[styles.badge, styles.badgeGreen]}>SLA {f.sla}</Text>
                </View>
                <Text style={styles.boldText}>{f.name}</Text>
                <Text style={styles.itemSub}>{f.bays} Bays • {f.vans} Doorstep Vans</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'services' && (
          <View style={styles.stack}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {INITIAL_FRANCHISES.map((f) => (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setSelectedFranchiseId(f.id)}
                  style={[styles.filterChip, selectedFranchiseId === f.id && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, selectedFranchiseId === f.id && { color: '#fff' }]}>{f.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={isTablet ? styles.tabletGrid : styles.stack}>
              {services.map((s, idx) => {
                const active = s.franchiseIds.includes(selectedFranchiseId);
                return (
                  <View key={s.id} style={[styles.card, styles.rowBetween, isTablet && styles.tabletCard]}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.codeText}>#{idx + 1} • {s.id} • {s.tier}</Text>
                      <Text style={styles.boldText}>{s.name}</Text>
                      <Text style={styles.itemSub}>₹{s.price.toLocaleString('en-IN')}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.toggleBtn, active ? styles.toggleActive : styles.toggleInactive]}
                      onPress={() =>
                        setServices((prev) =>
                          prev.map((x) =>
                            x.id === s.id
                              ? { ...x, franchiseIds: active ? x.franchiseIds.filter((id) => id !== selectedFranchiseId) : [...x.franchiseIds, selectedFranchiseId] }
                              : x
                          )
                        )
                      }
                    >
                      <Text style={[styles.btnText, !active && { color: '#475569' }]}>{active ? 'Provided' : 'Enable'}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {tab === 'revenue' && (
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>COMPLETED REVENUE</Text>
              <Text style={[styles.kpiValue, { color: '#059669' }]}>₹8,248</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>COMPANY ROYALTY</Text>
              <Text style={[styles.kpiValue, { color: '#D97706' }]}>₹1,237</Text>
            </View>
          </View>
        )}

        {tab === 'scorecard' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {INITIAL_TECHS.map((t, idx) => (
              <View key={t.id} style={[styles.card, styles.rowBetween, isTablet && styles.tabletCard]}>
                <View>
                  <Text style={styles.codeText}>#{idx + 1} • {t.garage}</Text>
                  <Text style={styles.boldText}>{t.name}</Text>
                  <Text style={styles.itemSub}>Completed: {t.completed} • Rating: {t.rating}★</Text>
                </View>
                <TouchableOpacity style={styles.amberBtn} onPress={() => Alert.alert('Escalated', `${t.name} escalated to Main Admin.`)}>
                  <Text style={styles.btnText}>Escalate</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === 'store' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {orders.map((o, idx) => (
              <View key={o.id} style={[styles.card, styles.rowBetween, isTablet && styles.tabletCard]}>
                <View>
                  <Text style={styles.codeText}>#{idx + 1} • {o.id}</Text>
                  <Text style={styles.boldText}>{o.garage}</Text>
                  <Text style={styles.itemSub}>₹{o.amount.toLocaleString('en-IN')} • {o.status}</Text>
                </View>
                <TouchableOpacity
                  style={styles.amberBtn}
                  onPress={() => {
                    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: 'dispatched' } : x)));
                    Alert.alert('Dispatched', `Order ${o.id} verified & dispatched.`);
                  }}
                >
                  <Text style={styles.btnText}>{o.status === 'dispatched' ? 'Dispatched' : 'Dispatch'}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {BOTTOM_TABS.map((id) => {
          const item = ALL_TABS.find((t) => t.id === id)!;
          const active = tab === id;
          return (
            <TouchableOpacity key={id} onPress={() => setTab(id)} style={styles.tabItem}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#0b2545', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandTag: { color: '#fcd34d', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  headerTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginTop: 2 },
  rolePill: { backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  rolePillText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  searchInput: { marginTop: 10, backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 12 },
  topTabStrip: { marginTop: 10 },
  topTabChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)' },
  topTabChipActive: { backgroundColor: '#D97706' },
  topTabText: { color: '#cbd5e1', fontSize: 11, fontWeight: '600' },
  topTabTextActive: { color: '#ffffff', fontWeight: '700' },
  body: { flex: 1 },
  bodyContent: { padding: 16, paddingBottom: 80, gap: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: '#94a3b8' },
  kpiValue: { fontSize: 20, fontWeight: '700', color: '#0F294A', marginTop: 4 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  filterChipActive: { backgroundColor: '#0F294A', borderColor: '#0F294A' },
  filterChipText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  stack: { gap: 12 },
  tabletGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 6 },
  tabletCard: { width: '48.8%' },
  codeText: { fontSize: 11, fontWeight: '700', color: '#0F294A' },
  boldText: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  itemSub: { fontSize: 12, color: '#64748b' },
  badge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  badgeGreen: { backgroundColor: '#ecfdf5', color: '#047857' },
  badgeRed: { backgroundColor: '#fef2f2', color: '#b91c1c' },
  greenBtn: { marginTop: 6, backgroundColor: '#059669', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  amberBtn: { backgroundColor: '#D97706', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  btnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  toggleBtn: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  toggleActive: { backgroundColor: '#059669' },
  toggleInactive: { backgroundColor: '#f1f5f9' },
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingVertical: 10 },
  tabItem: { flex: 1, alignItems: 'center' },
  tabText: { fontSize: 11, fontWeight: '600', color: '#94a3b8' },
  tabTextActive: { color: '#D97706', fontWeight: '700' },
});
