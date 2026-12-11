import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image, ImageBackground } from 'react-native';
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
  Headphones,
  MessageSquare,
  Shield,
  Gift,
  Star,
  Phone,
  Navigation,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { SERVICE_CENTERS } from '../data/mockData';

const SERVICES = [
  { id: 'towing', title: 'Towing\nService', icon: Truck },
  { id: 'fuel', title: 'Fuel\nDelivery', icon: Fuel },
  { id: 'puncture', title: 'Puncture\nAssistance', icon: Disc },
  { id: 'battery', title: 'Battery\nJump Start', icon: BatteryCharging },
  { id: 'repairs', title: 'Minor\nRepairs', icon: Wrench },
  { id: 'insurance', title: 'Insurance\nSupport', icon: ShieldCheck },
];

export default function DashboardScreen({ user, unreadCount, activeBooking, onNavigate }) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => onNavigate('Profile')} style={styles.iconBtn}>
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
        <TouchableOpacity style={styles.emergencyCard} onPress={() => onNavigate('TowingService')}>
          <View style={styles.emergencyLeft}>
            <View style={styles.sirenCircle}>
              <Siren size={24} color={COLORS.emergency} strokeWidth={1.75} />
            </View>
            <View>
              <Text style={styles.emergencyTitle}>Emergency Assistance</Text>
              <Text style={styles.emergencySub}>Get help in minutes</Text>
            </View>
          </View>
          <ArrowRight size={20} color={COLORS.emergency} strokeWidth={2} />
        </TouchableOpacity>

        {/* Our Services */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Our Services</Text>
          <TouchableOpacity onPress={() => onNavigate('TowingService')} style={styles.row}>
            <Text style={styles.viewAll}>View All</Text>
            <ArrowRight size={14} color={COLORS.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.servicesGrid}>
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <TouchableOpacity
                key={s.id}
                style={styles.serviceCard}
                onPress={() => onNavigate('TowingService')}
              >
                <View style={styles.serviceIconBox}>
                  <Icon size={24} color={COLORS.navy} strokeWidth={1.75} />
                </View>
                <Text style={styles.serviceLabel}>{s.title}</Text>
              </TouchableOpacity>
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
            <View style={styles.row}>
              <Truck size={22} color={COLORS.navy} strokeWidth={1.75} />
              <View style={{ marginLeft: 10 }}>
                <Text style={styles.bookingId}>#{activeBooking?.id || 'CCCP12345'}</Text>
                <Text style={styles.bookingEta}>{activeBooking?.eta || 'On the Way • ETA 12 min'}</Text>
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

        {/* Quick Access */}
        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickItem} onPress={() => onNavigate('HelpSupport')}>
            <Headphones size={20} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.quickText}>Help & Support</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickItem} onPress={() => onNavigate('OffersRewards')}>
            <Gift size={20} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.quickText}>Offers</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickItem} onPress={() => onNavigate('SafetyTips')}>
            <Shield size={20} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.quickText}>Safety Tips</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  scroll: { padding: 16, gap: 14, paddingBottom: 24 },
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
});
