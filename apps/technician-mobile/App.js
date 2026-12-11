import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { Home, Wrench, Calendar, User, LogOut } from 'lucide-react-native';

export default function App() {
  const [isAuth, setIsAuth] = useState(false);
  const [email, setEmail] = useState('tech@cccp.in');
  const [password, setPassword] = useState('tech123');
  const [tab, setTab] = useState('home'); // 'home' | 'jobs' | 'schedule' | 'account'
  const [online, setOnline] = useState(true);
  const [jobs, setJobs] = useState([
    { id: 'JOB-5011', customer: 'Rohan Kulkarni', vehicle: 'Tata Nexon', service: 'Brake Service', status: 'In Progress' },
    { id: 'JOB-5002', customer: 'Aarav Sharma', vehicle: 'Hyundai Creta', service: 'General Service', status: 'Completed' },
  ]);

  if (!isAuth) {
    return (
      <SafeAreaView style={styles.authContainer}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.authCard}>
          <View style={styles.logoBox}>
            <Wrench size={28} color="#FFFFFF" strokeWidth={1.75} />
          </View>
          <Text style={styles.authTitle}>CCCP Technician</Text>
          <Text style={styles.authSub}>Field Service & Operations</Text>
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
        <Text style={styles.headerTitle}>CCCP Technician</Text>
        <TouchableOpacity
          onPress={() => setOnline((o) => !o)}
          style={[styles.statusPill, { backgroundColor: online ? '#10B981' : '#64748B' }]}
        >
          <Text style={styles.statusPillText}>{online ? 'Online' : 'Offline'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 24 }}>
        {tab === 'home' && (
          <View style={styles.section}>
            <View style={styles.heroCard}>
              <Text style={styles.heroTitle}>Welcome, Rajesh Kumar</Text>
              <Text style={styles.heroSub}>TECH-2041 • Bengaluru</Text>
            </View>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Active Jobs</Text>
                <Text style={styles.kpiVal}>{jobs.filter((j) => j.status !== 'Completed').length}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Total Earnings</Text>
                <Text style={styles.kpiVal}>₹1,830</Text>
              </View>
            </View>
          </View>
        )}

        {tab === 'jobs' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>My Jobs ({jobs.length})</Text>
            {jobs.map((j) => (
              <View key={j.id} style={styles.card}>
                <Text style={styles.cardTitle}>{j.id} • {j.vehicle}</Text>
                <Text style={styles.cardSub}>{j.customer} • {j.service} • {j.status}</Text>
                {j.status !== 'Completed' && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, { marginTop: 10 }]}
                    onPress={() =>
                      setJobs((prev) => prev.map((x) => (x.id === j.id ? { ...x, status: 'Completed' } : x)))
                    }
                  >
                    <Text style={styles.primaryBtnText}>Mark Completed</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'schedule' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Today&apos;s Schedule</Text>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>08:30 AM – 07:30 PM</Text>
              <Text style={styles.cardSub}>Indiranagar Hub • Regular Shift</Text>
            </View>
          </View>
        )}

        {tab === 'account' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Technician Profile</Text>
            <TouchableOpacity style={styles.logoutBtn} onPress={() => setIsAuth(false)}>
              <LogOut size={16} color="#DC2626" strokeWidth={1.75} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'jobs', label: 'Jobs', icon: Wrench },
          { id: 'schedule', label: 'Schedule', icon: Calendar },
          { id: 'account', label: 'Account', icon: User },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <TouchableOpacity key={t.id} style={styles.navItem} onPress={() => setTab(t.id)}>
              <Icon size={20} color={active ? '#0F766E' : '#94A3B8'} strokeWidth={1.75} />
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
  logoBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#0F766E', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  authTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
  authSub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginBottom: 20 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, fontSize: 14, marginBottom: 12 },
  primaryBtn: { backgroundColor: '#0F766E', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  header: { height: 56, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  statusPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 },
  statusPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  content: { flex: 1 },
  section: { padding: 16, gap: 12 },
  heroCard: { backgroundColor: '#0F766E', borderRadius: 16, padding: 18 },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: '#CCFBF1', marginTop: 4 },
  kpiGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  kpiCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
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
  navLabelActive: { color: '#0F766E', fontWeight: '700' },
});
