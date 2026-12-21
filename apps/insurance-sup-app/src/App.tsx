import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
import {
  Calculator,
  Car,
  ClipboardList,
  Clock,
  FileBarChart2,
  FileCheck2,
  Handshake,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react-native';

type TabId =
  | 'dashboard'
  | 'leads'
  | 'vault'
  | 'renewals'
  | 'claims'
  | 'referrals'
  | 'cross_leads'
  | 'partners'
  | 'advisor'
  | 'reports';

const ALL_TABS: { id: TabId; label: string; icon: typeof Home; section: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'OVERVIEW' },
  { id: 'leads', label: 'Insurance Leads', icon: ClipboardList, section: 'POLICIES' },
  { id: 'vault', label: 'Issued Policies', icon: FileCheck2, section: 'POLICIES' },
  { id: 'renewals', label: 'Renewals', icon: Clock, section: 'POLICIES' },
  { id: 'claims', label: 'Claims', icon: ShieldAlert, section: 'OPERATIONS' },
  { id: 'referrals', label: 'Staff Referrals', icon: Users, section: 'OPERATIONS' },
  { id: 'cross_leads', label: 'Garage Leads', icon: Car, section: 'OPERATIONS' },
  { id: 'partners', label: 'Partners', icon: Handshake, section: 'OPERATIONS' },
  { id: 'advisor', label: 'Price Calculator', icon: Calculator, section: 'TOOLS & REPORTS' },
  { id: 'reports', label: 'Daily Reports', icon: FileBarChart2, section: 'TOOLS & REPORTS' },
];

const BOTTOM_TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'vault', label: 'Vault', icon: FileCheck2 },
  { id: 'claims', label: 'Claims', icon: ShieldAlert },
  { id: 'referrals', label: 'Referrals', icon: Users },
  { id: 'advisor', label: 'IDV Tool', icon: Calculator },
];

const INITIAL_LEADS = [
  { id: 'INS-490', customer: 'Karthik Subramanian', phone: '9845123409', reg: 'KA-03-MN-4410', car: 'Hyundai Creta SX 1.5 IVT', fuel: 'Petrol', year: 2023, policyType: 'Renewal', ncb: 25, expiry: '14 Dec 2026', stage: 'Call for OTP', app: 'ACKO', plan: 'Zero-Dep', quote: 16480, idv: 1185000, source: 'Technician Referral', tech: 'Rajesh Kumar', garage: 'AutoCare Hub', reward: 500, otpCalls: 1 },
  { id: 'INS-491', customer: 'Meera Deshmukh', phone: '9900245811', reg: 'KA-05-JK-8821', car: 'Honda City VX CVT', fuel: 'Petrol', year: 2020, policyType: 'Expired', ncb: 0, expiry: '20 Aug 2026', stage: 'Filling in App', app: 'ICICI Lombard', plan: 'Comprehensive', quote: 13920, idv: 790000, source: 'Website Quote Form', tech: '', garage: '', reward: 0, otpCalls: 2 },
  { id: 'INS-492', customer: 'Vikramjit Singh', phone: '9611420987', reg: 'KA-04-NH-1904', car: 'Mahindra XUV700 AX7', fuel: 'Diesel', year: 2024, policyType: 'Renewal', ncb: 20, expiry: '10 Dec 2026', stage: 'Call for OTP', app: 'Bajaj Allianz', plan: 'Zero-Dep', quote: 24900, idv: 1840000, source: 'Service-to-Insurance', tech: 'Manjunath R', garage: 'Apex Garage', reward: 400, otpCalls: 0 },
  { id: 'INS-493', customer: 'Ananya Rao', phone: '9845778234', reg: 'KA-02-MG-5518', car: 'Kia Seltos HTX 1.5', fuel: 'Petrol', year: 2023, policyType: 'Renewal', ncb: 25, expiry: '02 Nov 2027', stage: 'Policy Issued', app: 'ACKO', plan: 'Zero-Dep', quote: 15840, idv: 1120000, source: 'Technician Referral', tech: 'Rajesh Kumar', garage: 'AutoCare Hub', reward: 500, otpCalls: 1, policyNo: 'ACKO-9928174' },
];

const INITIAL_CLAIMS = [
  { id: 'CLM-201', customer: 'Suresh Iyer', reg: 'KA-01-AB-9921', type: 'Cashless', garage: 'AutoCare Hub', insurer: 'ICICI Lombard', status: 'Surveyor Assigned', docs: ['RC Copy', 'Driving Licence', 'Garage Estimate'] },
  { id: 'CLM-202', customer: 'Divya Menon', reg: 'KA-05-CD-3312', type: 'Reimbursement', garage: 'Apex MotoSpa', insurer: 'HDFC ERGO', status: 'Docs Pending', docs: ['RC Copy', 'Repair Invoice'] },
];

const SERVICE_CROSS_LEADS = [
  { id: 'BK-1042', customer: 'Arjun Mehta', phone: '9880112233', reg: 'KA-01-MG-4410', car: 'Hyundai Creta', garage: 'AutoCare Hub', expiry: 'Expired 12d ago' },
  { id: 'BK-1044', customer: 'Rohan Malhotra', phone: '9741088312', reg: 'KA-03-AB-1234', car: 'Tata Nexon XZ+', garage: 'Apex MotoSpa', expiry: 'Expires in 9d' },
];

const PARTNERS = [
  { name: 'ACKO', sla: 'Instant Digital', commission: '12% - 15%', network: '240+ FIC Garages', bestFor: 'Zero-Dep & Express Renewals' },
  { name: 'ICICI Lombard', sla: '15-20 mins', commission: '14% - 16%', network: '400+ Garages', bestFor: 'Comprehensive & RTI Cover' },
  { name: 'HDFC ERGO', sla: '20-30 mins', commission: '13% - 15%', network: '380+ Garages', bestFor: 'Engine Protect & NCB Retention' },
  { name: 'Bajaj Allianz', sla: '15-25 mins', commission: '12% - 14%', network: '350+ Garages', bestFor: '24x7 RSA & Cashless Claims' },
];

export default function App() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [authUser, setAuthUser] = useState<{ name: string; email: string; role: string; demo?: boolean } | null>(null);
  const [tab, setTab] = useState<TabId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [claims, setClaims] = useState(INITIAL_CLAIMS);
  const [selectedLead, setSelectedLead] = useState<typeof INITIAL_LEADS[0] | null>(null);
  const [drawerTab, setDrawerTab] = useState<'lookup' | 'otp' | 'issue'>('lookup');
  const [exShowroom, setExShowroom] = useState('1200000');
  const [ncbPct, setNcbPct] = useState(20);
  const [reportNote, setReportNote] = useState('');
  const [reports, setReports] = useState<{ id: string; date: string; issued: number; calls: number; note: string }[]>([]);

  const filteredLeads = useMemo(() => {
    const q = search.toLowerCase();
    return leads.filter((l) => {
      const matchStage = stageFilter === 'All' || l.stage === stageFilter;
      const matchQ = !q || l.customer.toLowerCase().includes(q) || l.reg.toLowerCase().includes(q) || l.car.toLowerCase().includes(q);
      return matchStage && matchQ;
    });
  }, [leads, stageFilter, search]);

  const issuedLeads = leads.filter((l) => l.stage === 'Policy Issued');
  const renewalLeads = leads.filter((l) => l.policyType === 'Renewal' || l.policyType === 'Expired');
  const referralLeads = leads.filter((l) => l.reward > 0);

  const calcIdv = Math.round(Number(exShowroom || 0) * 0.8);
  const estComp = Math.round(calcIdv * 0.021 * (1 - ncbPct / 100) + 3416);
  const estZeroDep = Math.round(estComp * 1.18);

  if (!authUser) {
    return <LoginScreen onLoginSuccess={(u) => setAuthUser(u)} />;
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: COLORS.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      {/* Header (shown on non-dashboard tabs; DashboardScreen has its own reference header) */}
      {tab !== 'dashboard' && (
        <View style={styles.header}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity onPress={() => setDrawerOpen(true)} style={{ padding: 4 }}>
                <Menu size={22} color={COLORS.textPrimary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View>
                <Text style={styles.brandTag}>FIC INSURANCE • SUPERVISOR</Text>
                <Text style={styles.headerTitle}>{ALL_TABS.find((t) => t.id === tab)?.label}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => setAuthUser(null)} style={styles.rolePill}>
              <Text style={styles.rolePillText}>Sign Out</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search reg no, customer, car..."
            placeholderTextColor={COLORS.textSecondary}
            style={styles.searchInput}
          />

          {/* Horizontal All-Tabs Strip */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topTabStrip} contentContainerStyle={{ gap: 8 }}>
            {ALL_TABS.map((t) => {
              const active = tab === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setTab(t.id)}
                  style={[styles.topTabChip, active && styles.topTabChipActive]}
                >
                  <Text style={[styles.topTabText, active && styles.topTabTextActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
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
            leads={leads}
            onNavigateTab={(next) => setTab(next)}
            onSelectLead={(lead) => {
              const full = leads.find((l) => l.id === lead.id);
              if (full) setSelectedLead(full);
            }}
            onOpenMenu={() => setDrawerOpen(true)}
            onOpenNotifications={() => setTab('renewals')}
          />
        )}
        {false && tab === 'dashboard' && (
          <>
            {/* KPI Grid */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>OTP CALLS</Text>
                <Text style={[styles.kpiValue, { color: '#D97706' }]}>{leads.filter((l) => l.stage === 'Call for OTP').length}</Text>
              </View>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>FILLING IN APP</Text>
                <Text style={styles.kpiValue}>{leads.filter((l) => l.stage === 'Filling in App').length}</Text>
              </View>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>ISSUED</Text>
                <Text style={[styles.kpiValue, { color: '#059669' }]}>{issuedLeads.length}</Text>
              </View>
              <View style={[styles.kpiCard, isTablet && { minWidth: '22%' }]}>
                <Text style={styles.kpiLabel}>TECH REFERRALS</Text>
                <Text style={styles.kpiValue}>{referralLeads.length}</Text>
              </View>
            </View>

            {/* Stage Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {['All', 'Call for OTP', 'Filling in App', 'Policy Issued'].map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStageFilter(st)}
                  style={[styles.filterChip, stageFilter === st && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, stageFilter === st && { color: '#fff' }]}>{st}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Leads List / Tablet Grid */}
            <View style={isTablet ? styles.tabletGrid : styles.stack}>
              {filteredLeads.map((l, idx) => (
                <TouchableOpacity
                  key={l.id}
                  onPress={() => {
                    setSelectedLead(l);
                    setDrawerTab('lookup');
                  }}
                  style={[styles.card, isTablet && styles.tabletCard]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.codeText}>#{idx + 1} • {l.reg}</Text>
                    <Text style={[styles.badge, l.stage === 'Policy Issued' ? styles.badgeGreen : styles.badgeAmber]}>{l.stage}</Text>
                  </View>
                  <Text style={styles.boldText}>{l.customer}</Text>
                  <Text style={styles.itemSub}>{l.car} ({l.year}) • {l.app} {l.plan}</Text>
                  <View style={[styles.rowBetween, { marginTop: 6 }]}>
                    <Text style={styles.priceText}>Quote: ₹{l.quote.toLocaleString('en-IN')}</Text>
                    <Text style={styles.linkText}>Open Workspace →</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {tab === 'leads' && (
          <View style={styles.stack}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {['All', 'Filling in App', 'Call for OTP', 'Policy Issued'].map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStageFilter(st)}
                  style={[styles.filterChip, stageFilter === st && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, stageFilter === st && { color: '#FFFFFF' }]}>{st}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {filteredLeads.map((l) => (
              <TouchableOpacity
                key={l.id}
                style={styles.card}
                onPress={() => {
                  setSelectedLead(l);
                  setDrawerTab('lookup');
                }}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>{l.id} • {l.reg}</Text>
                  <Text style={[styles.badge, l.stage === 'Policy Issued' ? styles.badgeGreen : styles.badgeAmber]}>{l.stage}</Text>
                </View>
                <Text style={styles.boldText}>{l.customer}</Text>
                <Text style={styles.itemSub}>{l.car} • {l.app} • {l.plan}</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.priceText}>Quote: ₹{l.quote.toLocaleString('en-IN')}</Text>
                  <Text style={styles.linkText}>Open Workspace →</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tab === 'vault' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {issuedLeads.map((l, idx) => (
              <View key={l.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {l.policyNo || l.id}</Text>
                  <Text style={[styles.badge, styles.badgeGreen]}>Issued</Text>
                </View>
                <Text style={styles.boldText}>{l.customer} • {l.reg}</Text>
                <Text style={styles.itemSub}>{l.car} • {l.app} ({l.plan})</Text>
                <Text style={styles.itemSub}>Premium: ₹{l.quote.toLocaleString('en-IN')} • Next Expiry: {l.expiry}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'renewals' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {renewalLeads.map((l, idx) => (
              <View key={l.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {l.reg}</Text>
                  <Text style={[styles.badge, l.policyType === 'Expired' ? styles.badgeRed : styles.badgeAmber]}>{l.policyType}</Text>
                </View>
                <Text style={styles.boldText}>{l.customer} ({l.phone})</Text>
                <Text style={styles.itemSub}>{l.car} • Exp: {l.expiry} • NCB: {l.ncb}%</Text>
                <TouchableOpacity
                  style={styles.navyBtn}
                  onPress={() => {
                    setSelectedLead(l);
                    setDrawerTab('otp');
                  }}
                >
                  <Text style={styles.btnText}>Start Renewal / OTP Call</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === 'claims' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {claims.map((c, idx) => (
              <View key={c.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {c.id} • {c.reg}</Text>
                  <Text style={[styles.badge, styles.badgeAmber]}>{c.type}</Text>
                </View>
                <Text style={styles.boldText}>{c.customer}</Text>
                <Text style={styles.itemSub}>{c.garage} • {c.insurer} • {c.status}</Text>
                <Text style={styles.itemSub}>Docs: {c.docs.join(', ')}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'referrals' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {referralLeads.map((l, idx) => (
              <View key={l.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {l.tech}</Text>
                  <Text style={[styles.boldText, { color: '#059669' }]}>₹{l.reward}</Text>
                </View>
                <Text style={styles.boldText}>{l.customer} ({l.reg})</Text>
                <Text style={styles.itemSub}>{l.garage} • Stage: {l.stage}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'cross_leads' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {SERVICE_CROSS_LEADS.map((b, idx) => (
              <View key={b.id} style={[styles.card, isTablet && styles.tabletCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.codeText}>#{idx + 1} • {b.id}</Text>
                  <Text style={[styles.badge, styles.badgeRed]}>{b.expiry}</Text>
                </View>
                <Text style={styles.boldText}>{b.customer} ({b.phone})</Text>
                <Text style={styles.itemSub}>{b.reg} • {b.car} • {b.garage}</Text>
                <TouchableOpacity
                  style={styles.amberBtn}
                  onPress={() => Alert.alert('Converted', `${b.customer} added to Insurance Leads & OTP Queue.`)}
                >
                  <Text style={styles.btnText}>Convert to Insurance Lead</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === 'partners' && (
          <View style={isTablet ? styles.tabletGrid : styles.stack}>
            {PARTNERS.map((p, idx) => (
              <View key={p.name} style={[styles.card, isTablet && styles.tabletCard]}>
                <Text style={styles.codeText}>#{idx + 1} • ACTIVE PARTNER</Text>
                <Text style={styles.boldText}>{p.name}</Text>
                <Text style={styles.itemSub}>SLA: {p.sla} • Commission: {p.commission}</Text>
                <Text style={styles.itemSub}>Network: {p.network} • {p.bestFor}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'advisor' && (
          <View style={styles.card}>
            <Text style={styles.boldText}>IRDAI IDV &amp; Premium Calculator</Text>
            <Text style={styles.itemSub}>Ex-Showroom Price (₹)</Text>
            <TextInput value={exShowroom} onChangeText={setExShowroom} keyboardType="numeric" style={styles.inputBox} />
            <View style={styles.rowBetween}>
              {[0, 20, 25, 35, 50].map((n) => (
                <TouchableOpacity key={n} onPress={() => setNcbPct(n)} style={[styles.filterChip, ncbPct === n && styles.filterChipActive]}>
                  <Text style={[styles.filterChipText, ncbPct === n && { color: '#fff' }]}>NCB {n}%</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.kpiGrid, { marginTop: 10 }]}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>ADJUSTED IDV</Text>
                <Text style={styles.kpiValue}>₹{calcIdv.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>COMPREHENSIVE</Text>
                <Text style={[styles.kpiValue, { color: '#059669' }]}>₹{estComp.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>ZERO-DEP</Text>
                <Text style={[styles.kpiValue, { color: '#D97706' }]}>₹{estZeroDep.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </View>
        )}

        {tab === 'reports' && (
          <View style={styles.stack}>
            <View style={styles.card}>
              <Text style={styles.boldText}>Daily Summary &amp; Admin Report</Text>
              <Text style={styles.itemSub}>
                Leads: {leads.length} • Issued: {issuedLeads.length} • OTP Calls: {leads.reduce((s, l) => s + l.otpCalls, 0)}
              </Text>
              <TextInput
                value={reportNote}
                onChangeText={setReportNote}
                placeholder="Executive summary for Main Admin..."
                multiline
                style={[styles.inputBox, { minHeight: 70 }]}
              />
              <TouchableOpacity
                style={styles.navyBtn}
                onPress={() => {
                  setReports((prev) => [
                    { id: `REP-${prev.length + 1}`, date: new Date().toLocaleDateString(), issued: issuedLeads.length, calls: leads.reduce((s, l) => s + l.otpCalls, 0), note: reportNote || 'EOD Summary Submitted' },
                    ...prev,
                  ]);
                  setReportNote('');
                  Alert.alert('Submitted', 'Daily report sent to Main Admin.');
                }}
              >
                <Text style={styles.btnText}>Submit Report to Admin</Text>
              </TouchableOpacity>
            </View>
            {reports.map((r, idx) => (
              <View key={r.id} style={styles.card}>
                <Text style={styles.codeText}>#{idx + 1} • {r.id} • {r.date}</Text>
                <Text style={styles.itemSub}>Issued: {r.issued} • OTP Calls: {r.calls} • {r.note}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Sidebar Drawer Modal */}
      <Modal visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setDrawerOpen(false)}>
        <View style={styles.drawerOverlay}>
          <View style={styles.drawerPanel}>
            <View>
              {/* Branded Lavender Drawer Header */}
              <View style={styles.drawerHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Image source={require('./assets/fic_logo.jpg')} style={styles.drawerLogo} />
                  <View>
                    <Text style={styles.drawerBrand}>FIC Insurance</Text>
                    <Text style={styles.drawerSub}>{authUser.name} • Supervisor</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setDrawerOpen(false)} style={styles.drawerCloseBtn}>
                  <X size={18} color={COLORS.textPrimary} strokeWidth={1.75} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8 }}>
              {ALL_TABS.map((t, idx) => {
                const Icon = t.icon;
                const active = tab === t.id;
                const showSection = idx === 0 || ALL_TABS[idx - 1].section !== t.section;
                return (
                  <View key={t.id}>
                    {showSection && <Text style={styles.drawerSection}>{t.section}</Text>}
                    <TouchableOpacity
                      style={[styles.drawerItem, active && styles.drawerItemActive]}
                      onPress={() => {
                        setTab(t.id);
                        setDrawerOpen(false);
                      }}
                      activeOpacity={0.75}
                    >
                      <Icon
                        size={18}
                        color={active ? COLORS.primary : COLORS.textSecondary}
                        strokeWidth={1.75}
                      />
                      <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>{t.label}</Text>
                    </TouchableOpacity>
                  </View>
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
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setDrawerOpen(false)} />
        </View>
      </Modal>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {BOTTOM_TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <TouchableOpacity key={item.id} onPress={() => setTab(item.id)} style={styles.tabItem}>
              <Icon size={20} color={active ? COLORS.primary : COLORS.textSecondary} strokeWidth={1.75} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Centered Lead Workspace Modal */}
      <Modal visible={!!selectedLead} transparent animationType="fade" onRequestClose={() => setSelectedLead(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.brandTag}>{selectedLead?.reg} • {selectedLead?.stage}</Text>
                <Text style={styles.modalTitle}>{selectedLead?.customer}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedLead(null)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalTabs}>
              {[
                { id: 'lookup', label: '1. Lookup' },
                { id: 'otp', label: '2. OTP Call' },
                { id: 'issue', label: '3. Issue' },
              ].map((mt) => (
                <TouchableOpacity
                  key={mt.id}
                  onPress={() => setDrawerTab(mt.id as any)}
                  style={[styles.modalTabBtn, drawerTab === mt.id && styles.modalTabBtnActive]}
                >
                  <Text style={[styles.modalTabText, drawerTab === mt.id && { color: '#0b2545' }]}>{mt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBody}>
              {drawerTab === 'lookup' && (
                <>
                  <Text style={styles.itemSub}>Vehicle: {selectedLead?.car} ({selectedLead?.year})</Text>
                  <Text style={styles.itemSub}>Partner App: {selectedLead?.app} • Plan: {selectedLead?.plan}</Text>
                  <Text style={styles.itemSub}>IDV: ₹{selectedLead?.idv.toLocaleString('en-IN')}</Text>
                  <TouchableOpacity
                    style={styles.navyBtn}
                    onPress={() => {
                      setLeads((prev) => prev.map((x) => (x.id === selectedLead?.id ? { ...x, stage: 'Filling in App' } : x)));
                      setDrawerTab('otp');
                    }}
                  >
                    <Text style={styles.btnText}>Save &amp; Move to OTP Call →</Text>
                  </TouchableOpacity>
                </>
              )}

              {drawerTab === 'otp' && (
                <>
                  <Text style={styles.boldText}>Customer Mobile: {selectedLead?.phone}</Text>
                  <Text style={styles.itemSub}>OTP Calls Logged: {selectedLead?.otpCalls}</Text>
                  <TouchableOpacity
                    style={styles.amberBtn}
                    onPress={() => {
                      setLeads((prev) => prev.map((x) => (x.id === selectedLead?.id ? { ...x, otpCalls: x.otpCalls + 1, stage: 'Call for OTP' } : x)));
                      setDrawerTab('issue');
                    }}
                  >
                    <Text style={styles.btnText}>Log OTP Call &amp; Proceed →</Text>
                  </TouchableOpacity>
                </>
              )}

              {drawerTab === 'issue' && (
                <>
                  <Text style={styles.boldText}>Issue Policy &amp; Archive in Vault</Text>
                  <Text style={styles.itemSub}>Quoted Premium: ₹{selectedLead?.quote.toLocaleString('en-IN')}</Text>
                  <TouchableOpacity
                    style={styles.greenBtn}
                    onPress={() => {
                      setLeads((prev) => prev.map((x) => (x.id === selectedLead?.id ? { ...x, stage: 'Policy Issued' } : x)));
                      setSelectedLead(null);
                      Alert.alert('Policy Issued', 'Archived in Issued Policy Vault.');
                    }}
                  >
                    <Text style={styles.btnText}>Mark Policy Issued</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F9FE' },
  header: { backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#E1E9F5' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandTag: { color: '#6944D8', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  headerTitle: { color: '#101C40', fontSize: 18, fontWeight: '800', marginTop: 2 },
  rolePill: { backgroundColor: '#FDECEE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  rolePillText: { color: '#E84C5B', fontSize: 11, fontWeight: '700' },
  searchInput: { marginTop: 10, backgroundColor: '#F1F4FA', color: '#101C40', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 12, borderWidth: 1, borderColor: '#E1E9F5' },
  topTabStrip: { marginTop: 10 },
  topTabChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#F1F4FA' },
  topTabChipActive: { backgroundColor: '#6944D8' },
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
  priceText: { fontSize: 13, fontWeight: '700', color: '#059669' },
  linkText: { fontSize: 11, fontWeight: '700', color: '#D97706' },
  badge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  badgeAmber: { backgroundColor: '#fffbeb', color: '#b45309' },
  badgeGreen: { backgroundColor: '#ecfdf5', color: '#047857' },
  badgeRed: { backgroundColor: '#fef2f2', color: '#b91c1c' },
  navyBtn: { marginTop: 6, backgroundColor: '#0F294A', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  amberBtn: { marginTop: 6, backgroundColor: '#D97706', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  greenBtn: { marginTop: 6, backgroundColor: '#059669', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  inputBox: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: '#0f172a', backgroundColor: '#fff' },
  tabBar: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E1E9F5', paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: 'center', gap: 3 },
  tabText: { fontSize: 10, fontWeight: '600', color: '#65738F' },
  tabTextActive: { color: '#6944D8', fontWeight: '700' },
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(16,28,64,0.35)', flexDirection: 'row' },
  drawerPanel: { width: '78%', maxWidth: 310, backgroundColor: '#FFFFFF', height: '100%', padding: 16, justifyContent: 'space-between' },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F3F0FF', padding: 12, borderRadius: 16, marginBottom: 6, borderWidth: 1, borderColor: '#E1E9F5' },
  drawerLogo: { width: 36, height: 36, borderRadius: 10 },
  drawerBrand: { fontSize: 15, fontWeight: '800', color: '#6944D8' },
  drawerSub: { fontSize: 11, color: '#65738F', fontWeight: '500' },
  drawerCloseBtn: { padding: 6, borderRadius: 10, backgroundColor: '#FFFFFF' },
  drawerSection: { fontSize: 10, fontWeight: '700', color: '#94A3B8', letterSpacing: 1, marginTop: 12, marginBottom: 4, marginLeft: 12 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 12, marginBottom: 2 },
  drawerItemActive: { backgroundColor: '#F3F0FF' },
  drawerItemText: { fontSize: 14, fontWeight: '600', color: '#101C40' },
  drawerItemTextActive: { color: '#6944D8', fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#FDECEE', marginTop: 8, borderWidth: 1, borderColor: '#F9C6CB' },
  logoutText: { fontSize: 14, fontWeight: '700', color: '#E84C5B' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', maxWidth: 520, width: '100%', alignSelf: 'center' },
  modalHeader: { backgroundColor: '#0b2545', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 2 },
  closeText: { color: '#fff', fontSize: 18, fontWeight: '700', paddingHorizontal: 6 },
  modalTabs: { flexDirection: 'row', backgroundColor: '#f1f5f9', padding: 4 },
  modalTabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  modalTabBtnActive: { backgroundColor: '#fff' },
  modalTabText: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  modalBody: { padding: 16, gap: 10 },
});
