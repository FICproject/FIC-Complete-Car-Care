import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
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

import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import { COLORS } from './theme/tokens';
import { ArrowLeft, Calendar, CalendarCheck, CheckCircle2, ChevronRight, Clock, FileBarChart2, Home, LayoutGrid, LogOut, MapPin, Menu, Plus, Send, SlidersHorizontal, Star, X } from 'lucide-react-native';

type TabId =
  | 'dashboard'
  | 'bookings'
  | 'queries'
  | 'franchises'
  | 'services'
  | 'revenue'
  | 'qc'
  | 'scorecard'
  | 'store'
  | 'sos'
  | 'dsr';

const ALL_TABS: { id: TabId; label: string }[] = [
  { id: 'dashboard', label: 'Home' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'qc', label: 'QC' },
  { id: 'sos', label: 'SOS Desk' },
  { id: 'queries', label: 'Queries' },
  { id: 'franchises', label: 'Garages' },
  { id: 'services', label: 'Services' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'dsr', label: 'Reports' },
  { id: 'store', label: 'B2B Store' },
];

const BOTTOM_TABS: { id: TabId | 'fab'; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'fab', label: '', icon: Plus },
  { id: 'dsr', label: 'Reports', icon: FileBarChart2 },
  { id: 'franchises', label: 'More', icon: LayoutGrid },
];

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

  const [authUser, setAuthUser] = useState<{ name: string; email: string; role: string; offline?: boolean } | null>(null);
  const [tab, setTab] = useState<TabId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sosTickets, setSosTickets] = useState([
    { id: 'SOS-301', customer: 'Vikram Rao', vehicle: 'KA-01-XY-9012 • Hyundai i20', location: 'Koramangala 4th Block', issue: 'Battery Dead / Jumpstart', status: 'New' as 'New' | 'Accepted' | 'Completed' },
    { id: 'SOS-302', customer: 'Sneha Nair', vehicle: 'KA-05-MN-3341 • Maruti Swift', location: 'Indiranagar 100ft Rd', issue: 'Flat Tyre', status: 'Accepted' as 'New' | 'Accepted' | 'Completed' },
  ]);
  const [dsrSlot, setDsrSlot] = useState<'Morning' | 'Evening' | 'Full Day'>('Morning');
  const [dsrNotes, setDsrNotes] = useState('');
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

  if (!authUser) {
    return <LoginScreen onLoginSuccess={(u) => setAuthUser(u)} />;
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: COLORS.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      {/* Header (Deep Blue #0B4DB8 on non-dashboard tabs, matching Bookings List & Shift Report references) */}
      {tab !== 'dashboard' && (
        <View style={styles.blueHeader}>
          <View style={styles.rowBetween}>
            <TouchableOpacity onPress={() => setTab('dashboard')} style={{ padding: 4 }}>
              <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.blueHeaderTitle}>{tab === 'dsr' ? 'Shift Report' : tab === 'bookings' ? 'Bookings List' : ALL_TABS.find((t) => t.id === tab)?.label}</Text>
            <TouchableOpacity onPress={() => setDrawerOpen(true)} style={{ padding: 4 }}>
              {tab === 'dsr' ? (
                <Calendar size={20} color="#FFFFFF" strokeWidth={1.75} />
              ) : (
                <SlidersHorizontal size={20} color="#FFFFFF" strokeWidth={1.75} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Main Content */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.bodyContent,
          isTablet && { maxWidth: 1080, alignSelf: 'center', width: '100%', paddingHorizontal: 24 },
        ]}
      >
        {tab === 'dashboard' && (
          <DashboardScreen
            userName={authUser.name}
            bookings={bookings}
            qcCount={qcQueue.length}
            sosCount={sosTickets.filter((s) => s.status !== 'Completed').length}
            onNavigateTab={(next) => {
              if (next === 'services') setTab('sos');
              else if (next === 'store') setTab('dsr');
              else setTab(next);
            }}
            onSelectBooking={() => setTab('bookings')}
            onOpenMenu={() => setDrawerOpen(true)}
            onOpenNotifications={() => setTab('queries')}
          />
        )}
        {false && tab === 'dashboard' && (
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

        {tab === 'sos' && (
          <View style={styles.stack}>
            {sosTickets.map((t) => (
              <View key={t.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>{t.id} • {t.issue}</Text>
                  <Text style={[styles.badge, t.status === 'Completed' ? styles.badgeGreen : styles.badgeRed]}>{t.status}</Text>
                </View>
                <Text style={styles.boldText}>{t.customer}</Text>
                <Text style={styles.itemSub}>{t.vehicle} • {t.location}</Text>
                {t.status !== 'Completed' && (
                  <TouchableOpacity
                    style={styles.greenBtn}
                    onPress={() => {
                      const next = t.status === 'New' ? 'Accepted' : 'Completed';
                      setSosTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
                      Alert.alert('SOS Updated', `${t.id} moved to ${next}.`);
                    }}
                  >
                    <Text style={styles.btnText}>{t.status === 'New' ? 'Accept SOS Dispatch' : 'Mark Completed'}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'dsr' && (
          <View style={styles.stack}>
            {/* Today's Shift Card */}
            <View style={[styles.card, styles.rowBetween]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#E8F1FF', alignItems: 'center', justifyContent: 'center' }}>
                  <Calendar size={22} color="#0B4DB8" strokeWidth={1.75} />
                </View>
                <View>
                  <Text style={styles.boldText}>Today's Shift</Text>
                  <Text style={styles.itemSub}>Dec 18, 2026 • {dsrSlot}</Text>
                  <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>09:00 AM - 06:00 PM</Text>
                </View>
              </View>
              <Text style={[styles.badge, styles.badgeGreen]}>Active</Text>
            </View>

            {/* Daily Summary 4-Col */}
            <Text style={styles.boldText}>Daily Summary</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={[styles.kpiCard, { alignItems: 'center', padding: 10 }]}>
                <Text style={styles.kpiValue}>12</Text>
                <Text style={[styles.kpiLabel, { textAlign: 'center' }]}>Total Visits</Text>
              </View>
              <View style={[styles.kpiCard, { alignItems: 'center', padding: 10 }]}>
                <Text style={[styles.kpiValue, { color: COLORS.success }]}>10</Text>
                <Text style={[styles.kpiLabel, { textAlign: 'center' }]}>Completed</Text>
              </View>
              <View style={[styles.kpiCard, { alignItems: 'center', padding: 10 }]}>
                <Text style={[styles.kpiValue, { color: COLORS.warning }]}>2</Text>
                <Text style={[styles.kpiLabel, { textAlign: 'center' }]}>Pending</Text>
              </View>
              <View style={[styles.kpiCard, { alignItems: 'center', padding: 10 }]}>
                <Text style={[styles.kpiValue, { color: '#7C3AED' }]}>95%</Text>
                <Text style={[styles.kpiLabel, { textAlign: 'center' }]}>Efficiency</Text>
              </View>
            </View>

            {/* Report Details Card */}
            <Text style={styles.boldText}>Report Details</Text>
            <View style={styles.card}>
              <Text style={styles.boldText}>Service Operations</Text>
              <Text style={styles.itemSub}>12 visits • 10 completed</Text>
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text style={styles.boldText}>Customer Feedback</Text>
                <Text style={[styles.boldText, { color: '#D97706' }]}>4.8 / 5 ★</Text>
              </View>
              <TextInput
                value={dsrNotes}
                onChangeText={setDsrNotes}
                placeholder="All operations running smoothly."
                placeholderTextColor={COLORS.textSecondary}
                multiline
                style={[styles.searchInput, { height: 70, textAlignVertical: 'top', marginTop: 10 }]}
              />
            </View>

            <TouchableOpacity
              style={[styles.greenBtn, { backgroundColor: '#0B4DB8', flexDirection: 'row', justifyContent: 'center', gap: 8 }]}
              onPress={() => {
                Alert.alert('DSR Submitted', `${dsrSlot} shift report submitted to Main Admin.`);
                setDsrNotes('');
              }}
            >
              <Send size={16} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.btnText}>Submit Daily Report</Text>
            </TouchableOpacity>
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

      {/* Sidebar Drawer Modal */}
      <Modal visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setDrawerOpen(false)}>
        <View style={styles.drawerOverlay}>
          <View style={styles.drawerPanel}>
            <View style={[styles.rowBetween, { marginBottom: 14 }]}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.primary }}>FIC CCCP</Text>
                <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>{authUser.name} • Service Supervisor</Text>
              </View>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <X size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {ALL_TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[styles.drawerItem, active && styles.drawerItemActive]}
                    onPress={() => {
                      setTab(t.id);
                      setDrawerOpen(false);
                    }}
                  >
                    <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={() => {
                setDrawerOpen(false);
                setAuthUser(null);
              }}
            >
              <LogOut size={16} color={COLORS.danger} strokeWidth={1.75} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bottom Tab Bar with Center + FAB */}
      <View style={styles.tabBar}>
        {BOTTOM_TABS.map((item) => {
          const Icon = item.icon;
          if (item.id === 'fab') {
            return (
              <TouchableOpacity
                key="fab"
                onPress={() => setTab('sos')}
                style={styles.fabBtn}
                activeOpacity={0.85}
              >
                <Plus size={22} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            );
          }
          const active = tab === item.id;
          return (
            <TouchableOpacity key={item.id} onPress={() => setTab(item.id as TabId)} style={styles.tabItem}>
              <Icon size={20} color={active ? '#0B4DB8' : COLORS.textSecondary} strokeWidth={1.75} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F9FE' },
  header: { backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#E1E9F5' },
  blueHeader: { backgroundColor: '#0B4DB8', paddingHorizontal: 16, paddingVertical: 14 },
  blueHeaderTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandTag: { color: '#0878F9', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  headerTitle: { color: '#101C40', fontSize: 18, fontWeight: '800', marginTop: 2 },
  rolePill: { backgroundColor: '#FDECEE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  rolePillText: { color: '#E84C5B', fontSize: 11, fontWeight: '700' },
  searchInput: { marginTop: 10, backgroundColor: '#F1F4FA', color: '#101C40', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 12, borderWidth: 1, borderColor: '#E1E9F5' },
  topTabStrip: { marginTop: 10 },
  topTabChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#F1F4FA' },
  topTabChipActive: { backgroundColor: '#0878F9' },
  topTabText: { color: '#65738F', fontSize: 11, fontWeight: '600' },
  topTabTextActive: { color: '#FFFFFF', fontWeight: '700' },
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
  tabBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E1E9F5', paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: 'center', gap: 3 },
  tabText: { fontSize: 10, fontWeight: '600', color: '#65738F' },
  tabTextActive: { color: '#0B4DB8', fontWeight: '700' },
  fabBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0B4DB8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -12,
    elevation: 4,
  },
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(16,28,64,0.35)', flexDirection: 'row' },
  drawerPanel: { width: '74%', maxWidth: 300, backgroundColor: '#FFFFFF', height: '100%', padding: 18, justifyContent: 'space-between' },
  drawerItem: { paddingVertical: 11, paddingHorizontal: 12, borderRadius: 12, marginBottom: 4 },
  drawerItemActive: { backgroundColor: '#EDF6FF' },
  drawerItemText: { fontSize: 14, fontWeight: '600', color: '#101C40' },
  drawerItemTextActive: { color: '#0878F9', fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#FDECEE', marginTop: 12 },
  logoutText: { fontSize: 14, fontWeight: '700', color: '#E84C5B' },
});
