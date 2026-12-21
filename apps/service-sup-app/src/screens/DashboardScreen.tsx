import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  CalendarCheck,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileBarChart2,
  Menu,
  Settings,
  Star,
} from 'lucide-react-native';
import { COLORS, SHADOW } from '../theme/tokens';

export interface BookingItem {
  id: string;
  customer: string;
  vehicle: string;
  garage: string;
  mode: string;
  status: string;
  sla: string;
  amount: number;
}

interface DashboardScreenProps {
  userName: string;
  bookings: BookingItem[];
  qcCount: number;
  sosCount: number;
  onNavigateTab: (tab: 'bookings' | 'qc' | 'services' | 'store') => void;
  onSelectBooking: (booking: BookingItem) => void;
  onOpenMenu?: () => void;
  onOpenNotifications?: () => void;
}

export default function DashboardScreen({
  userName,
  bookings,
  qcCount,
  onNavigateTab,
  onSelectBooking,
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

  const activeBookings = bookings.filter((b) => b.status !== 'completed').length;
  const pendingFollowUp = bookings.filter((b) => b.sla.toLowerCase().includes('delay') || b.status === 'pending').length;
  const completedToday = bookings.filter((b) => b.status === 'completed').length || 1;
  const priorityBookings = bookings.slice(0, 2);

  const kpis = [
    {
      label: 'Active\nBookings',
      value: String(activeBookings).padStart(2, '0'),
      color: '#0B4DB8',
      bg: '#E8F1FF',
      icon: Car,
      onPress: () => onNavigateTab('bookings'),
    },
    {
      label: 'Pending\nFollow-up',
      value: String(pendingFollowUp).padStart(2, '0'),
      color: '#0878F9',
      bg: '#EDF6FF',
      icon: CalendarCheck,
      onPress: () => onNavigateTab('bookings'),
    },
    {
      label: 'Completed\nToday',
      value: String(completedToday).padStart(2, '0'),
      color: COLORS.success,
      bg: '#E6F7F1',
      icon: CheckCircle2,
      onPress: () => onNavigateTab('qc'),
    },
    {
      label: 'Success\nRate',
      value: '95%',
      color: COLORS.warning,
      bg: '#FFF6E6',
      icon: Star,
      onPress: () => onNavigateTab('store'),
    },
  ];

  const quickActions = [
    { label: 'Bookings', icon: CalendarCheck, color: '#0B4DB8', bg: '#E8F1FF', tab: 'bookings' as const },
    { label: 'Vehicle\nCheck', icon: Car, color: '#6944D8', bg: '#F2EEFF', tab: 'qc' as const },
    { label: 'Reports', icon: FileBarChart2, color: COLORS.success, bg: '#E6F7F1', tab: 'store' as const },
    { label: 'Shift\nReport', icon: Settings, color: COLORS.warning, bg: '#FFF6E6', tab: 'store' as const },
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
            <Text style={styles.brandFic}>FIC</Text>
            <Text style={styles.headerSub}>Complete Car Care Project</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity onPress={onOpenNotifications} style={styles.iconBtn}>
            <Bell size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
            {qcCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{qcCount + 2}</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userName.slice(0, 2).toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Royal Blue Welcome Banner */}
      <View style={styles.blueBanner}>
        <View style={styles.bannerTop}>
          <View style={styles.bannerInfo}>
            <Text style={styles.bannerTitle}>Hello, {userName}</Text>
            <Text style={styles.bannerSub}>Here's your today's overview</Text>
            <View style={styles.dotsRow}>
              <View style={[styles.dot, styles.dotActive]} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          </View>
          <Image source={require('../assets/car_thumb.jpg')} style={styles.bannerCar} resizeMode="contain" />
        </View>
      </View>

      {/* 4-Column KPI Row */}
      <View style={styles.kpiRow}>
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
                <Icon size={16} color={item.color} strokeWidth={1.75} />
              </View>
              <Text style={styles.kpiValue}>{item.value}</Text>
              <Text style={styles.kpiLabel}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Quick Actions */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity onPress={() => onNavigateTab('bookings')}>
          <Text style={styles.viewAll}>View All →</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.quickRow}>
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          return (
            <TouchableOpacity
              key={qa.label}
              style={styles.quickCard}
              onPress={() => onNavigateTab(qa.tab)}
              activeOpacity={0.8}
            >
              <View style={[styles.quickIconWrap, { backgroundColor: qa.bg }]}>
                <Icon size={18} color={qa.color} strokeWidth={1.75} />
              </View>
              <Text style={styles.quickLabel}>{qa.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Priority Bookings */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Priority Bookings</Text>
        <TouchableOpacity onPress={() => onNavigateTab('bookings')}>
          <Text style={styles.viewAll}>View All →</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.priorityList}>
        {priorityBookings.map((b) => {
          const isDelayed = b.sla.toLowerCase().includes('delay');
          return (
            <TouchableOpacity
              key={b.id}
              style={styles.priorityCard}
              onPress={() => onSelectBooking(b)}
              activeOpacity={0.85}
            >
              <Image source={require('../assets/car_thumb.jpg')} style={styles.carThumb} resizeMode="contain" />
              <View style={styles.priorityInfo}>
                <Text style={styles.bookingId}>#{b.id}</Text>
                <Text style={styles.customerName} numberOfLines={1}>{b.vehicle.split('•').pop()?.trim() || b.customer}</Text>
                <View style={styles.timeRow}>
                  <Clock size={11} color={COLORS.textSecondary} strokeWidth={1.75} />
                  <Text style={styles.garageName}>Today, 10:00 AM</Text>
                </View>
              </View>
              <View style={[styles.slaPill, isDelayed ? styles.slaDelayed : styles.slaOk]}>
                <Text style={[styles.slaText, isDelayed ? styles.slaTextDelayed : styles.slaTextOk]}>
                  {isDelayed ? 'Pending' : 'On Track'}
                </Text>
              </View>
              <View style={styles.arrowCircle}>
                <ChevronRight size={15} color={COLORS.textPrimary} strokeWidth={2} />
              </View>
            </TouchableOpacity>
          );
        })}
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  iconBtn: { padding: 6, position: 'relative' },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerLogo: { width: 30, height: 30, borderRadius: 8 },
  brandFic: { fontSize: 16, fontWeight: '800', color: '#0B4DB8' },
  headerSub: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: COLORS.danger,
    borderRadius: 8,
    minWidth: 15,
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#0B4DB8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  blueBanner: {
    backgroundColor: '#0B4DB8',
    borderRadius: 20,
    padding: 16,
    ...SHADOW,
  },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bannerInfo: { flex: 1, paddingRight: 8 },
  bannerTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  bannerSub: { fontSize: 12, color: '#DCEBFF', marginTop: 4 },
  dotsRow: { flexDirection: 'row', gap: 5, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { width: 16, backgroundColor: '#FFFFFF' },
  bannerCar: { width: 115, height: 68, borderRadius: 12 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    ...SHADOW,
  },
  kpiIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  kpiValue: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600', textAlign: 'center', marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  viewAll: { fontSize: 12, fontWeight: '700', color: '#0B4DB8' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  quickIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  priorityList: { gap: 10 },
  priorityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    ...SHADOW,
  },
  carThumb: { width: 56, height: 40, borderRadius: 8, backgroundColor: COLORS.mutedBg },
  priorityInfo: { flex: 1 },
  bookingId: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  customerName: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary, marginTop: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  garageName: { fontSize: 10, color: COLORS.textSecondary },
  slaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  slaOk: { backgroundColor: '#E6F7F1' },
  slaDelayed: { backgroundColor: '#FFF5E6' },
  slaText: { fontSize: 10, fontWeight: '700' },
  slaTextOk: { color: COLORS.success },
  slaTextDelayed: { color: COLORS.warning },
  arrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.mutedBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
