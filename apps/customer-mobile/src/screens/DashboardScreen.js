import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  ImageBackground,
  Modal,
  Animated,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  Menu,
  Bell,
  User,
  Car,
  Siren,
  ArrowRight,
  Truck,
  Fuel,
  Disc,
  BatteryCharging,
  Wrench,
  ShieldCheck,
  MapPin,
  ChevronRight,
  Star,
  Calendar,
  CalendarClock,
  X,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { SERVICE_CENTERS } from '../data/mockData';

const EMERGENCY_SERVICES = [
  { id: 'towing', title: 'Towing\nService', icon: Truck, color: '#F97316', bg: '#FFF7ED' },
  { id: 'fuel', title: 'Fuel\nDelivery', icon: Fuel, color: '#0EA5E9', bg: '#F0F9FF' },
  { id: 'puncture', title: 'Puncture\nAssistance', icon: Disc, color: '#8B5CF6', bg: '#F5F3FF' },
  { id: 'battery', title: 'Battery\nJump Start', icon: BatteryCharging, color: '#10B981', bg: '#ECFDF5' },
  { id: 'repairs', title: 'Minor\nRepairs', icon: Wrench, color: '#F59E0B', bg: '#FFFBEB' },
  { id: 'insurance', title: 'Insurance\nSupport', icon: ShieldCheck, color: '#EF4444', bg: '#FEF2F2' },
];

export default function DashboardScreen({
  user,
  unreadCount,
  activeBooking,
  bookings = [],
  vehicles = [],
  insuranceCount = 1,
  openEmergencyTick = 0,
  onNavigate,
  onOpenMenu,
}) {
  const [emergencyVisible, setEmergencyVisible] = useState(false);
  const sheetAnim = useRef(new Animated.Value(360)).current;
  const kpiAnim = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.stagger(
      80,
      kpiAnim.map((val) =>
        Animated.timing(val, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        })
      )
    ).start();
  }, [kpiAnim]);

  useEffect(() => {
    if (openEmergencyTick > 0) {
      openEmergency();
    }
  }, [openEmergencyTick]);

  const openEmergency = () => {
    setEmergencyVisible(true);
    sheetAnim.setValue(360);
    Animated.timing(sheetAnim, {
      toValue: 0,
      duration: 240,
      useNativeDriver: true,
    }).start();
  };

  const closeEmergency = () => {
    Animated.timing(sheetAnim, {
      toValue: 360,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setEmergencyVisible(false));
  };

  const totalBookingsCount = bookings.length;
  const activeBookingsCount = bookings.filter((b) => b.status === 'Active').length;
  const vehiclesCount = vehicles.length;
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onOpenMenu} style={styles.iconBtn}>
          <Menu size={22} color={COLORS.textPrimary} strokeWidth={1.75} />
        </TouchableOpacity>
        <View style={styles.brandRow}>
          <Image source={{ uri: 'cccp_logo' }} style={{ width: 30, height: 30, resizeMode: 'contain' }} />
          <View>
            <Text style={styles.brandName}>CCCP</Text>
            <Text style={styles.brandSub}>Care • Connect • Assist</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => onNavigate('Notifications')} style={styles.iconBtn}>
            <Bell size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onNavigate('Profile')} style={styles.avatarBtn}>
            <User size={18} color={COLORS.navy} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Greeting Card */}
        <ImageBackground
          source={{ uri: 'dashboard_hero' }}
          style={styles.greetingCard}
          imageStyle={styles.greetingBgImage}
          resizeMode="cover"
        >
          <View style={styles.greetingTextWrap}>
            <Text style={styles.greetingTitle}>Hello, {user?.name || 'Customer'}</Text>
            <Text style={styles.greetingSub}>Drive Safe, We&apos;re Here to Help!</Text>
          </View>
        </ImageBackground>

        {/* Emergency Assistance Card */}
        <TouchableOpacity style={styles.emergencyCard} onPress={() => onNavigate('EmergencyAssistance')}>
          <View style={styles.emergencyLeft}>
            <View style={styles.sirenCircle}>
              <Siren size={24} color={COLORS.emergency} strokeWidth={1.75} />
            </View>
            <View>
              <Text style={styles.emergencyTitle}>Emergency Assistance</Text>
              <Text style={styles.emergencySub}>Tap for 6 instant roadside services</Text>
            </View>
          </View>
          <ArrowRight size={20} color={COLORS.emergency} strokeWidth={2} />
        </TouchableOpacity>

        {/* Customer KPI Summary (2 x 2 Grid) */}
        <View style={styles.kpiGrid}>
          {[
            {
              key: 'total',
              label: 'Total Bookings',
              sub: 'All-time',
              value: String(totalBookingsCount),
              icon: Calendar,
              color: '#FFFFFF',
              bg: '#4F46E5',
              onPress: () => onNavigate('Bookings'),
            },
            {
              key: 'active',
              label: 'Active Booking',
              sub: 'In progress',
              value: String(activeBookingsCount),
              icon: CalendarClock,
              color: '#FFFFFF',
              bg: '#F59E0B',
              onPress: () => onNavigate('Bookings'),
            },
            {
              key: 'vehicle',
              label: 'Active Vehicles',
              sub: 'Registered',
              value: String(vehiclesCount),
              icon: Car,
              color: '#FFFFFF',
              bg: '#059669',
              onPress: () => onNavigate('MyVehicle'),
            },
            {
              key: 'insurance',
              label: 'Insurance',
              sub: 'Active',
              value: String(insuranceCount),
              icon: ShieldCheck,
              color: '#FFFFFF',
              bg: '#7C3AED',
              onPress: () => onNavigate('Insurance'),
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            const translateY = kpiAnim[idx].interpolate({
              inputRange: [0, 1],
              outputRange: [12, 0],
            });
            return (
              <Animated.View
                key={item.key}
                style={[styles.kpiCardWrap, { opacity: kpiAnim[idx], transform: [{ translateY }] }]}
              >
                <TouchableOpacity
                  style={[
                    styles.kpiCard,
                    {
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderWidth: 1,
                      elevation: 2,
                      shadowColor: '#000',
                      shadowOpacity: 0.04,
                      shadowRadius: 6,
                      shadowOffset: { width: 0, height: 2 },
                    },
                  ]}
                  activeOpacity={0.85}
                  onPress={item.onPress}
                >
                  <View style={[styles.kpiIconBox, { backgroundColor: item.bg }]}>
                    <Icon size={18} color={item.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    {item.isStatus ? (
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillText} numberOfLines={1}>{item.value}</Text>
                      </View>
                    ) : (
                      <Text style={styles.kpiValue}>{item.value}</Text>
                    )}
                    <Text style={styles.kpiLabel} numberOfLines={1}>{item.label}</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>

        {/* Active Booking */}
        <View style={styles.activeCard}>
          <View style={styles.activeTop}>
            <Text style={styles.activeHeading}>Active Booking</Text>
            <MapPin size={16} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <View style={styles.activeBottom}>
            <View style={[styles.row, { flex: 1, marginRight: 10 }]}>
              <Truck size={22} color={COLORS.navy} strokeWidth={1.75} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.bookingId} numberOfLines={1}>
                  {activeBooking?.service || activeBooking?.serviceName || 'Towing Service'}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.trackBtn} onPress={() => onNavigate('LiveTracking')}>
              <Text style={styles.trackBtnText}>Track Live</Text>
              <ChevronRight size={14} color={COLORS.white} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Nearby Service Centers */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Service Centers</Text>
          <TouchableOpacity onPress={() => onNavigate('ServiceCenters')} style={styles.row}>
            <Text style={styles.viewAll}>View All</Text>
            <ArrowRight size={14} color={COLORS.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {SERVICE_CENTERS.slice(0, 4).map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => onNavigate('ServiceCenters')}
              style={styles.centerCard}
            >
              <View style={styles.centerTop}>
                <Text style={styles.centerName} numberOfLines={1}>{c.name}</Text>
                <Text style={styles.centerOpen}>Open</Text>
              </View>
              <Text style={styles.centerAddr} numberOfLines={1}>
                {c.address || `${c.area}, ${c.city}`}
              </Text>
              <View style={styles.centerMeta}>
                <View style={styles.row}>
                  <Star size={12} color={COLORS.primary} strokeWidth={2} />
                  <Text style={styles.centerRating}>{c.rating || '4.8'}</Text>
                </View>
                <Text style={styles.centerDist}>{c.distance || '2.4 km'}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

      </ScrollView>

      {/* Emergency Assistance Slide-up Bottom Sheet */}
      <Modal visible={emergencyVisible} transparent animationType="none" onRequestClose={closeEmergency}>
        <View style={styles.sheetOverlay}>
          <TouchableWithoutFeedback onPress={closeEmergency}>
            <View style={styles.sheetBackdrop} />
          </TouchableWithoutFeedback>
          <Animated.View style={[styles.sheetContainer, { transform: [{ translateY: sheetAnim }] }]}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Emergency Assistance</Text>
                <Text style={styles.sheetSub}>Select a roadside service for immediate help</Text>
              </View>
              <TouchableOpacity onPress={closeEmergency} style={styles.sheetCloseBtn}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.servicesGrid}>
              {EMERGENCY_SERVICES.map((srv) => {
                const Icon = srv.icon;
                return (
                  <TouchableOpacity
                    key={srv.id}
                    style={styles.serviceCard}
                    onPress={() => {
                      closeEmergency();
                      onNavigate(srv.id === 'towing' ? 'TowingService' : 'ServiceRequest');
                    }}
                  >
                    <View style={[styles.serviceIconBox, { backgroundColor: srv.bg }]}>
                      <Icon size={24} color={srv.color} strokeWidth={1.9} />
                    </View>
                    <Text style={styles.serviceLabel}>{srv.title}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 58, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { padding: 6, position: 'relative' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandName: { fontSize: 16, fontWeight: '900', color: COLORS.navy, lineHeight: 18 },
  brandSub: { fontSize: 8, fontWeight: '700', color: COLORS.navy },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { position: 'absolute', top: 2, right: 2, backgroundColor: COLORS.emergency, borderRadius: 8, minWidth: 15, height: 15, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: COLORS.white, fontSize: 9, fontWeight: '800' },
  avatarBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF0DC', borderWidth: 1, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, gap: 14, paddingBottom: 100 },
  greetingCard: { borderRadius: 20, height: 112, paddingHorizontal: 18, justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  greetingBgImage: { borderRadius: 20 },
  greetingTextWrap: { maxWidth: '62%' },
  greetingTitle: { fontSize: 19, fontWeight: '800', color: COLORS.textPrimary },
  greetingSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  emergencyCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#FAD4D4', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  emergencyLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sirenCircle: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  emergencyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.emergency },
  emergencySub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  viewAll: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  serviceCard: { width: '31%', backgroundColor: COLORS.white, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  serviceIconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFF4E5', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  serviceLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center', lineHeight: 15 },
  activeCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 10 },
  activeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  activeHeading: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  activeBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bookingId: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  bookingEta: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  trackBtn: { backgroundColor: COLORS.primary, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  trackBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  quickItem: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 12, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.border },
  quickText: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  centerCard: { width: 220, backgroundColor: COLORS.white, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: COLORS.border, gap: 6 },
  centerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  centerName: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  centerOpen: { fontSize: 10, fontWeight: '800', color: COLORS.success, backgroundColor: '#E7F6EE', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  centerAddr: { fontSize: 11, color: COLORS.textSecondary },
  centerMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  centerRating: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },
  centerDist: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  kpiCardWrap: { width: '48.2%' },
  kpiCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    height: 92,
    borderWidth: 1,
    borderColor: '#F3E8D8',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  kpiIconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 18, fontWeight: '900', color: COLORS.textPrimary, lineHeight: 20 },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  kpiSub: { fontSize: 10, color: '#9CA3AF', marginTop: 1 },
  statusPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 4,
  },
  statusPillText: { fontSize: 11, fontWeight: '800', color: '#D97706' },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(27, 45, 79, 0.45)' },
  sheetContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: COLORS.textPrimary },
  sheetSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  sheetCloseBtn: { padding: 6, backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border },
});
