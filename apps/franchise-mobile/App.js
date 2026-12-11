import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';
import {
  LayoutDashboard,
  CalendarCheck,
  AlertTriangle,
  Users,
  Menu,
  Building2,
  Bell,
  LogOut,
} from 'lucide-react-native';

export default function App() {
  const [isAuth, setIsAuth] = useState(false);
  const [email, setEmail] = useState('owner@cccp.in');
  const [password, setPassword] = useState('franchise123');
  const [tab, setTab] = useState('dashboard'); // 'dashboard' | 'bookings' | 'emergency' | 'operations' | 'more'

  const [bookings, setBookings] = useState([
    { id: 'BK-2026-9067', customer: 'Aarav Sharma', vehicle: 'Hyundai Creta', status: 'Pending' },
    { id: 'BK-2026-8841', customer: 'Priya Nair', vehicle: 'Maruti Swift', status: 'In Progress' },
  ]);
  const [emergency] = useState([
    { id: 'EMG-2026-401', customer: 'Aarav Sharma', service: 'Towing Service', status: 'New' },
  ]);

  if (!isAuth) {
    return (
      <SafeAreaView style={styles.authContainer}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.authCard}>
          <View style={styles.logoBox}>
            <Building2 size={28} color="#FFFFFF" strokeWidth={1.75} />
          </View>
          <Text style={styles.authTitle}>CCCP Franchise</Text>
          <Text style={styles.authSub}>Indiranagar Hub Operations</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" />
          <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
          <TouchableOpacity style={styles.primaryBtn} onPress={() => setIsAuth(true)}>
            <Text style={styles.primaryBtnText}>Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>CCCP Franchise</Text>
        <TouchableOpacity onPress={() => setTab('emergency')} style={styles.sosBadge}>
          <AlertTriangle size={14} color="#DC2626" strokeWidth={1.75} />
          <Text style={styles.sosBadgeText}>SOS ({emergency.length})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 24 }}>
        {tab === 'dashboard' && (
          <View style={styles.section}>
            <View style={styles.heroCard}>
              <Text style={styles.heroTitle}>Franchise Dashboard</Text>
              <Text style={styles.heroSub}>Indiranagar Hub • Hub Online</Text>
            </View>
            <View style={styles.kpiGrid}>
              {[
                { label: 'Total Bookings', value: String(bookings.length) },
                { label: 'Pending', value: String(bookings.filter((b) => b.status === 'Pending').length) },
                { label: 'Emergency', value: String(emergency.length) },
                { label: 'Technicians', value: '2/4' },
              ].map((k) => (
                <View key={k.label} style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>{k.label}</Text>
                  <Text style={styles.kpiVal}>{k.value}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {tab === 'bookings' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Service Bookings</Text>
            {bookings.map((b) => (
              <View key={b.id} style={styles.card}>
                <Text style={styles.cardTitle}>{b.customer} • {b.vehicle}</Text>
                <Text style={styles.cardSub}>{b.id} • {b.status}</Text>
                {b.status === 'Pending' && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, { marginTop: 10 }]}
                    onPress={() =>
                      setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'Confirmed' } : x)))
                    }
                  >
                    <Text style={styles.primaryBtnText}>Accept Booking</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'emergency' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Emergency Bookings</Text>
            {emergency.map((e) => (
              <View key={e.id} style={styles.card}>
                <Text style={styles.cardTitle}>{e.service} ({e.id})</Text>
                <Text style={styles.cardSub}>{e.customer} • {e.status}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'operations' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Technicians & Inventory</Text>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Ramesh Kumar (TECH-101)</Text>
              <Text style={styles.cardSub}>Available • Completed Jobs: 142</Text>
            </View>
          </View>
        )}

        {tab === 'more' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Account & Finance</Text>
            <TouchableOpacity style={styles.logoutBtn} onPress={() => setIsAuth(false)}>
              <LogOut size={16} color="#DC2626" strokeWidth={1.75} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {[
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
          { id: 'emergency', label: 'Emergency', icon: AlertTriangle },
          { id: 'operations', label: 'Ops', icon: Users },
          { id: 'more', label: 'More', icon: Menu },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <TouchableOpacity key={t.id} style={styles.navItem} onPress={() => setTab(t.id)}>
              <Icon size={20} color={active ? '#2563EB' : '#94A3B8'} strokeWidth={1.75} />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  authContainer: { flex: 1, backgroundColor: '#F8FAFC', justifyContent: 'center', padding: 20 },
  authCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#E2E8F0' },
  logoBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  authTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
  authSub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginBottom: 20 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 14, marginBottom: 12 },
  primaryBtn: { backgroundColor: '#2563EB', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  header: { height: 56, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  sosBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FEF2F2', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  sosBadgeText: { color: '#DC2626', fontSize: 12, fontWeight: '700' },
  content: { flex: 1 },
  section: { padding: 16, gap: 12 },
  heroCard: { backgroundColor: '#1E293B', borderRadius: 16, padding: 18 },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: '#CBD5E1', marginTop: 4 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  kpiCard: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  kpiLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  kpiVal: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  sectionHeading: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#64748B', marginTop: 4 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: 13 },
  logoutText: { color: '#DC2626', fontWeight: '700', fontSize: 14 },
  bottomNav: { height: 60, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  navItem: { alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  navLabelActive: { color: '#2563EB', fontWeight: '700' },
});
