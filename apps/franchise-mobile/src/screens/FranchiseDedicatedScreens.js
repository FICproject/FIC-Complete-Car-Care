import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Switch,
} from 'react-native';
import {
  ChevronLeft,
  AlertTriangle,
  Car,
  Users,
  Package,
  BarChart2,
  Bell,
  Settings,
  Search,
  CheckCircle2,
  Phone,
  MapPin,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

function ScreenHeader({ title, onBack }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 34 }} />
    </View>
  );
}

export function FranchiseEmergencyScreen({ bookings = [], onBack }) {
  const emergencyList = bookings.filter(
    (b) =>
      (b.service || '').toLowerCase().includes('towing') ||
      (b.service || '').toLowerCase().includes('battery') ||
      (b.service || '').toLowerCase().includes('puncture') ||
      (b.service || '').toLowerCase().includes('fuel')
  );
  const items = emergencyList.length > 0 ? emergencyList : bookings.slice(0, 2);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Emergency Bookings" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {items.map((b) => (
          <View key={b.id} style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#DC2626' }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={16} color="#DC2626" strokeWidth={2} />
                <Text style={styles.cardTitle}>#{b.id} • {b.service}</Text>
              </View>
              <Text style={styles.amount}>₹{b.amount}</Text>
            </View>
            <Text style={styles.subText}>{b.customer} • {b.vehicle}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MapPin size={14} color={COLORS.textSecondary} />
              <Text style={styles.subText}>{b.address || 'Indiranagar, Bengaluru'}</Text>
            </View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>
              Tech: {b.technician || 'Unassigned'} • {b.status}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseVehiclesScreen({ bookings = [], onBack }) {
  const [search, setSearch] = useState('');
  const filtered = bookings.filter(
    (b) =>
      !search.trim() ||
      (b.vehicle || '').toLowerCase().includes(search.toLowerCase()) ||
      (b.customer || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Vehicles" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search vehicle or owner..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        {filtered.map((b) => (
          <View key={b.id} style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                <Car size={18} color="#EA580C" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{b.vehicle}</Text>
                <Text style={styles.subText}>Owner: {b.customer} • Last Service: {b.service}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseCustomersScreen({ bookings = [], onBack }) {
  const [search, setSearch] = useState('');
  const filtered = bookings.filter(
    (b) => !search.trim() || (b.customer || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Customers" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search customer name..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        {filtered.map((b) => (
          <View key={b.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
                  <Users size={18} color="#2563EB" strokeWidth={2} />
                </View>
                <View>
                  <Text style={styles.cardTitle}>{b.customer}</Text>
                  <Text style={styles.subText}>{b.vehicle}</Text>
                </View>
              </View>
              <Phone size={18} color="#EA580C" />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseInventoryScreen({ onBack }) {
  const [items] = useState([
    { id: 'INV-1', name: 'Synthetic Engine Oil (5W-30)', stock: 18, unit: 'Liters', low: false },
    { id: 'INV-2', name: 'OEM Oil Filter', stock: 4, unit: 'Units', low: true },
    { id: 'INV-3', name: 'Brake Pad Set (Front)', stock: 9, unit: 'Sets', low: false },
    { id: 'INV-4', name: 'AC Refrigerant R134a', stock: 3, unit: 'Cylinders', low: true },
  ]);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Inventory" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {items.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={[styles.iconBox, { backgroundColor: item.low ? '#FEF2F2' : '#ECFDF5' }]}>
                  <Package size={18} color={item.low ? '#DC2626' : '#059669'} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.subText}>Stock: {item.stock} {item.unit}</Text>
                </View>
              </View>
              <View style={[styles.badge, { backgroundColor: item.low ? '#FEF2F2' : '#ECFDF5' }]}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: item.low ? '#DC2626' : '#059669' }}>
                  {item.low ? 'Low Stock' : 'In Stock'}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseReportsScreen({ bookings = [], onBack }) {
  const completed = bookings.filter((b) => b.status === 'Completed').length;
  return (
    <View style={styles.container}>
      <ScreenHeader title="Reports & Analytics" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
              <BarChart2 size={20} color="#EA580C" strokeWidth={2} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Monthly Performance</Text>
              <Text style={styles.subText}>Total Bookings: {bookings.length} • Completed: {completed}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.subText}>On-Time SLA</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#059669' }}>98%</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.subText}>Customer Satisfaction</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#EA580C' }}>4.9 / 5.0</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function FranchiseNotificationsScreen({ notifications = [], onMarkAllRead, onMarkRead, onBack }) {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Notifications" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {notifications.some((n) => !n.read) && (
          <TouchableOpacity onPress={onMarkAllRead} style={{ alignSelf: 'flex-end', marginBottom: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>Mark All as Read</Text>
          </TouchableOpacity>
        )}
        {notifications.map((n) => (
          <TouchableOpacity
            key={n.id}
            onPress={() => onMarkRead && onMarkRead(n.id)}
            style={[styles.card, !n.read && { borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                <Bell size={18} color="#EA580C" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{n.title}</Text>
                <Text style={styles.subText}>{n.desc}</Text>
                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{n.time}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

export function FranchiseSettingsScreen({ onBack }) {
  const [autoAssign, setAutoAssign] = useState(true);
  const [alerts, setAlerts] = useState(true);
  return (
    <View style={styles.container}>
      <ScreenHeader title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Auto-Assign Technicians</Text>
            <Switch value={autoAssign} onValueChange={setAutoAssign} trackColor={{ false: '#CBD5E1', true: '#FDBA74' }} thumbColor={autoAssign ? '#EA580C' : '#F8FAFC'} />
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Emergency Booking Alerts</Text>
            <Switch value={alerts} onValueChange={setAlerts} trackColor={{ false: '#CBD5E1', true: '#FDBA74' }} thumbColor={alerts ? '#EA580C' : '#F8FAFC'} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    height: 56,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  subText: { fontSize: 12, color: COLORS.textSecondary },
  amount: { fontSize: 14, fontWeight: '800', color: '#EA580C' },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 4 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 13, color: COLORS.textPrimary },
});
