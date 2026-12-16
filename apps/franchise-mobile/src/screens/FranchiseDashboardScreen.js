import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated, Image, ImageBackground, Modal, TouchableWithoutFeedback } from 'react-native';
import {
  Building2,
  Bell,
  Calendar,
  Clock,
  CheckCircle2,
  Wallet,
  Users,
  ArrowRight,
  Wrench,
  Menu,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export default function FranchiseDashboardScreen({
  user,
  bookings,
  technicians,
  notifications = [],
  onMarkAllRead,
  onMarkRead,
  onNavigate,
  onOpenMenu,
}) {
  const [notifOpen, setNotifOpen] = React.useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const kpiAnim = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.stagger(
      80,
      kpiAnim.map((v) => Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }))
    ).start();
  }, [kpiAnim]);

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const activeCount = bookings.filter((b) => b.status === 'In Progress').length;
  const onlineTechs = technicians.filter((t) => t.available).length;

  const kpis = [
    { key: 'rev', label: 'Total Revenue', value: '₹1,42,800', icon: Wallet, color: COLORS.primary, bg: '#FFF7ED', onPress: () => onNavigate('Revenue') },
    { key: 'book', label: 'Total Bookings', value: String(bookings.length), icon: Calendar, color: '#4F46E5', bg: '#EEF2FF', onPress: () => onNavigate('Bookings') },
    { key: 'pend', label: 'Pending / Active', value: `${pendingCount} / ${activeCount}`, icon: Clock, color: '#D97706', bg: '#FEF3C7', onPress: () => onNavigate('Bookings') },
    { key: 'tech', label: 'Online Techs', value: `${onlineTechs}/${technicians.length}`, icon: Users, color: COLORS.success, bg: '#ECFDF5', onPress: () => onNavigate('Technicians') },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <TouchableOpacity onPress={onOpenMenu} style={styles.iconBtn}>
            <Menu size={22} color={COLORS.textPrimary} strokeWidth={1.75} />
          </TouchableOpacity>
          <Image source={{ uri: 'franchise_app_logo' }} style={{ width: 34, height: 34, borderRadius: 10 }} />
          <View>
            <Text style={styles.brandTitle}>{user?.franchiseName || 'CCCP Hub'}</Text>
            <Text style={styles.brandSub}>{user?.city || 'Bengaluru'}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => setNotifOpen(true)} style={styles.iconBtn}>
          <Bell size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
          {unreadCount > 0 && (
            <View style={{ position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#EA580C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ImageBackground
          source={{ uri: 'franchise_dashboard_banner' }}
          resizeMode="cover"
          style={[styles.banner, { overflow: 'hidden', padding: 0 }]}
        >
          <View style={{ backgroundColor: 'rgba(7, 21, 46, 0.35)', padding: 18, gap: 14 }}>
            <Text style={styles.bannerTitle}>Welcome, {user?.name || 'Suresh Menon'}</Text>
            <Text style={styles.bannerSub}>Center Status: Open • 98% On-Time SLA</Text>
            <View style={styles.bannerActions}>
              <TouchableOpacity style={styles.bannerPrimaryBtn} onPress={() => onNavigate('Bookings')}>
                <Text style={styles.bannerPrimaryText}>Manage Bookings</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.bannerGlassBtn} onPress={() => onNavigate('Technicians')}>
                <Text style={styles.bannerGlassText}>Assign Techs</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ImageBackground>

        <View style={styles.kpiGrid}>
          {kpis.map((item, idx) => {
            const Icon = item.icon;
            const translateY = kpiAnim[idx].interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
            return (
              <Animated.View key={item.key} style={{ width: '48.2%', opacity: kpiAnim[idx], transform: [{ translateY }] }}>
                <TouchableOpacity style={styles.kpiCard} activeOpacity={0.85} onPress={item.onPress}>
                  <View style={[styles.kpiIconBox, { backgroundColor: item.bg }]}>
                    <Icon size={20} color={item.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kpiValue}>{item.value}</Text>
                    <Text style={styles.kpiLabel} numberOfLines={1}>{item.label}</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Center Bookings</Text>
          <TouchableOpacity onPress={() => onNavigate('Bookings')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.viewAll}>View All</Text>
            <ArrowRight size={14} color={COLORS.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {bookings.slice(0, 3).map((b) => (
          <View key={b.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>#{b.id} • {b.service}</Text>
                <Text style={styles.cardSub}>{b.customer} • {b.vehicle}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: b.status === 'Completed' ? '#ECFDF5' : b.status === 'In Progress' ? '#EFF6FF' : '#FFF7ED' }]}>
                <Text style={[styles.statusText, { color: b.status === 'Completed' ? COLORS.success : b.status === 'In Progress' ? '#2563EB' : COLORS.primary }]}>
                  {b.status}
                </Text>
              </View>
            </View>
            <View style={styles.cardBottom}>
              <Text style={styles.techText}>Tech: {b.technician || 'Unassigned'}</Text>
              <Text style={styles.amountText}>₹{b.amount}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={notifOpen} transparent animationType="fade" onRequestClose={() => setNotifOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setNotifOpen(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.35)', paddingTop: 62, paddingHorizontal: 14 }}>
            <TouchableWithoutFeedback>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, elevation: 10, gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary }}>Notifications ({unreadCount} unread)</Text>
                  {unreadCount > 0 && (
                    <TouchableOpacity onPress={() => onMarkAllRead && onMarkAllRead()}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>Mark All as Read</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {notifications.length === 0 ? (
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 14 }}>No notifications yet.</Text>
                ) : (
                  notifications.slice(0, 4).map((n) => (
                    <TouchableOpacity
                      key={n.id}
                      onPress={() => {
                        onMarkRead && onMarkRead(n.id);
                        setNotifOpen(false);
                        if (n.target) onNavigate(n.target);
                      }}
                      style={{
                        padding: 10,
                        borderRadius: 12,
                        backgroundColor: n.read ? '#F8FAFC' : '#FFF7ED',
                        borderWidth: 1,
                        borderColor: n.read ? '#E2E8F0' : '#FDBA74',
                        gap: 2,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary }}>{n.title}</Text>
                      <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{n.desc}</Text>
                      <Text style={{ fontSize: 10, color: '#94A3B8', marginTop: 2 }}>{n.time}</Text>
                    </TouchableOpacity>
                  ))
                )}
                <TouchableOpacity
                  onPress={() => {
                    setNotifOpen(false);
                    onNavigate('Notifications');
                  }}
                  style={{ backgroundColor: '#EA580C', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>View All</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 58, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontSize: 16, fontWeight: '900', color: COLORS.textPrimary, lineHeight: 18 },
  brandSub: { fontSize: 10, fontWeight: '700', color: COLORS.primary },
  iconBtn: { padding: 4 },
  scroll: { padding: 16, gap: 14, paddingBottom: 100 },
  banner: { backgroundColor: COLORS.accent, borderRadius: 20, padding: 18, gap: 10 },
  bannerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.white },
  bannerSub: { fontSize: 12, color: '#CBD5E1' },
  bannerActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  bannerPrimaryBtn: { flex: 1, backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  bannerPrimaryText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  bannerGlassBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  bannerGlassText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  kpiCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 12, height: 78, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 10 },
  kpiIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 17, fontWeight: '900', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginTop: 1 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  viewAll: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  cardSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '800' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 8 },
  techText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  amountText: { fontSize: 15, fontWeight: '900', color: COLORS.primary },
});
