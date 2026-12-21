import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  Car,
  Check,
  FileCheck2,
  FileText,
  Menu,
  Phone,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react-native';
import { COLORS, SHADOW } from '../theme/tokens';

export interface LeadItem {
  id: string;
  customer: string;
  phone: string;
  reg: string;
  car: string;
  stage: string;
  policyType: string;
  quote: number;
}

interface DashboardScreenProps {
  userName: string;
  leads: LeadItem[];
  onNavigateTab: (tab: 'vault' | 'renewals' | 'claims' | 'advisor') => void;
  onSelectLead: (lead: LeadItem) => void;
  onOpenMenu?: () => void;
  onOpenNotifications?: () => void;
}

export default function DashboardScreen({
  userName,
  leads,
  onNavigateTab,
  onSelectLead,
  onOpenMenu,
  onOpenNotifications,
}: DashboardScreenProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const totalLeads = leads.length;
  const newDetails = leads.filter((l) => l.stage === 'Filling in App').length;
  const quotesSent = leads.filter((l) => l.stage === 'Call for OTP').length;
  const waitingPdf = leads.filter((l) => l.stage !== 'Policy Issued').length;
  const priorityLead = leads[0];

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const kpis = [
    {
      label: 'Total Leads',
      value: String(totalLeads).padStart(2, '0'),
      color: COLORS.primary,
      bg: COLORS.lightBg,
      icon: Users,
      onPress: () => onNavigateTab('vault'),
    },
    {
      label: 'New Details',
      value: String(newDetails).padStart(2, '0'),
      color: '#0878F9',
      bg: '#EAF3FF',
      icon: Car,
      onPress: () => onNavigateTab('vault'),
    },
    {
      label: 'Quotes Sent',
      value: String(quotesSent).padStart(2, '0'),
      color: COLORS.success,
      bg: '#E8F7F1',
      icon: FileText,
      onPress: () => onNavigateTab('renewals'),
    },
    {
      label: 'Paid · Upload PDF',
      value: String(waitingPdf).padStart(2, '0'),
      color: COLORS.warning,
      bg: '#FFF5E6',
      icon: FileCheck2,
      onPress: () => onNavigateTab('vault'),
    },
  ];

  const steps = [
    { label: 'Details', state: 'done' as const },
    { label: 'Quote', state: 'done' as const },
    { label: 'Payment', state: 'done' as const },
    { label: 'Upload PDF', state: 'current' as const },
    { label: 'Complete', state: 'pending' as const },
  ];

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {/* Top White Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onOpenMenu} style={styles.iconBtn}>
          <Menu size={22} color={COLORS.textPrimary} strokeWidth={1.75} />
        </TouchableOpacity>

        <View style={styles.headerBrand}>
          <Image source={require('../assets/fic_logo.jpg')} style={styles.headerLogo} />
          <View>
            <View style={styles.brandRow}>
              <Text style={styles.brandFic}>FIC </Text>
              <Text style={styles.brandCccp}>CCCP</Text>
            </View>
            <Text style={styles.headerSub}>Insurance Operations</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity onPress={onOpenNotifications} style={styles.iconBtn}>
            <Bell size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
            {waitingPdf > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{waitingPdf}</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userName.slice(0, 2).toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Welcome Banner */}
      <View style={styles.welcomeBanner}>
        <View style={styles.bannerInfo}>
          <Text style={styles.greeting}>Good Morning,</Text>
          <Text style={styles.roleTitle}>Insurance Supervisor</Text>
          <Text style={styles.dateText}>{dateStr} • {timeStr}</Text>
          <View style={styles.onlinePill}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Desk Online</Text>
          </View>
        </View>
        <View style={styles.bannerVisual}>
          <Image source={require('../assets/insurance_hero.jpg')} style={styles.bannerImg} resizeMode="contain" />
        </View>
      </View>

      {/* 4 KPI Cards */}
      <View style={styles.kpiGrid}>
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <TouchableOpacity
              key={item.label}
              style={styles.kpiCard}
              onPress={item.onPress}
              activeOpacity={0.85}
            >
              <View style={[styles.kpiIconWrap, { backgroundColor: item.bg }]}>
                <Icon size={18} color={item.color} strokeWidth={1.75} />
              </View>
              <Text style={styles.kpiValue}>{item.value}</Text>
              <Text style={styles.kpiLabel} numberOfLines={1}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Priority Leads */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Priority Leads</Text>
        <TouchableOpacity onPress={() => onNavigateTab('vault')}>
          <Text style={styles.viewAll}>View All →</Text>
        </TouchableOpacity>
      </View>
      {priorityLead && (
        <View style={styles.leadCard}>
          <Image source={require('../assets/car_thumb.jpg')} style={styles.carThumb} resizeMode="contain" />
          <View style={styles.leadInfo}>
            <Text style={styles.leadName}>{priorityLead.customer}</Text>
            <Text style={styles.leadCar} numberOfLines={1}>{priorityLead.car}</Text>
            <Text style={styles.leadReg}>{priorityLead.reg}</Text>
            <View style={styles.leadActions}>
              <View style={styles.priorityPill}>
                <Text style={styles.priorityText}>High Priority</Text>
              </View>
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => Linking.openURL(`tel:${priorityLead.phone}`).catch(() => {})}
              >
                <Phone size={12} color="#FFFFFF" strokeWidth={2} />
                <Text style={styles.callText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.viewBtn}
                onPress={() => onSelectLead(priorityLead)}
              >
                <Text style={styles.viewText}>View</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Policy Progress */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Policy Progress</Text>
        <TouchableOpacity onPress={() => onNavigateTab('vault')}>
          <Text style={styles.viewAll}>View All →</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.progressCard}>
        <View style={styles.progressRow}>
          {steps.map((step, idx) => (
            <React.Fragment key={step.label}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    step.state === 'done' && styles.stepDone,
                    step.state === 'current' && styles.stepCurrent,
                    step.state === 'pending' && styles.stepPending,
                  ]}
                >
                  {step.state === 'done' ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                  ) : step.state === 'current' ? (
                    <Upload size={14} color="#FFFFFF" strokeWidth={2} />
                  ) : (
                    <ShieldCheck size={14} color={COLORS.textSecondary} strokeWidth={1.75} />
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    step.state === 'current' && styles.stepLabelCurrent,
                  ]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
              </View>
              {idx < steps.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    step.state === 'done' && styles.stepLineDone,
                  ]}
                />
              )}
            </React.Fragment>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  iconBtn: { padding: 6, position: 'relative' },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerLogo: { width: 32, height: 32, borderRadius: 8 },
  brandRow: { flexDirection: 'row', alignItems: 'baseline' },
  brandFic: { fontSize: 16, fontWeight: '800', color: '#0878F9' },
  brandCccp: { fontSize: 16, fontWeight: '800', color: COLORS.gold },
  headerSub: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: COLORS.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.lightBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bannerInfo: { flex: 1 },
  greeting: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  roleTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  dateText: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#E8F7F1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.success },
  onlineText: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  bannerVisual: { marginLeft: 8 },
  bannerImg: { width: 112, height: 74, borderRadius: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'flex-start',
    ...SHADOW,
  },
  kpiIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  kpiValue: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600', marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  viewAll: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  leadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOW,
  },
  carThumb: { width: 70, height: 52, borderRadius: 10, backgroundColor: COLORS.mutedBg },
  leadInfo: { flex: 1 },
  leadName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  leadCar: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  leadReg: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600', marginTop: 1 },
  leadActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  priorityPill: {
    backgroundColor: '#FDECEE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  priorityText: { fontSize: 10, fontWeight: '700', color: COLORS.danger },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  callText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  viewBtn: {
    backgroundColor: COLORS.mutedBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  viewText: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },
  progressCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepItem: { alignItems: 'center', width: 54 },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepDone: { backgroundColor: COLORS.success },
  stepCurrent: { backgroundColor: COLORS.primary },
  stepPending: { backgroundColor: COLORS.mutedBg, borderWidth: 1, borderColor: COLORS.border },
  stepLabel: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600', textAlign: 'center' },
  stepLabelCurrent: { color: COLORS.primary, fontWeight: '800' },
  stepLine: { flex: 1, height: 2, backgroundColor: COLORS.border, marginBottom: 16 },
  stepLineDone: { backgroundColor: COLORS.success },
});
