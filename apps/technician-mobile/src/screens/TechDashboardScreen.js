import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated, ImageBackground, Image, Modal, TouchableWithoutFeedback } from 'react-native';
import {
  Wrench,
  Bell,
  User,
  Wallet,
  Briefcase,
  Clock,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Star,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export default function TechDashboardScreen({
  user,
  available,
  onToggleAvailable,
  jobs = [],
  earnings = [],
  earningsSummary,
  notifications = [],
  onMarkAllRead,
  onMarkRead,
  onOpenJob,
  onNavigate,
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

  const activeCount = jobs.filter((j) => j.status === 'In Progress').length;
  const newCount = jobs.filter((j) => j.status === 'New' || j.status === 'Assigned' || j.status === 'Accepted').length;
  const completedCount = jobs.filter((j) => j.status === 'Completed').length;
  const totalEarned =
    earningsSummary && Number.isFinite(Number(earningsSummary.totalEarned))
      ? Number(earningsSummary.totalEarned)
      : earnings.reduce((sum, e) => sum + (Number(e.netEarning) || 0), 0);

  const kpis = [
    { key: 'earn', label: 'Total Earnings', value: `₹${totalEarned.toLocaleString('en-IN')}`, icon: Wallet, color: COLORS.accent, bg: '#FFF7ED', onPress: () => onNavigate('Earnings') },
    { key: 'active', label: 'Active Jobs', value: String(activeCount), icon: Briefcase, color: COLORS.primary, bg: '#F0FDFA', onPress: () => onNavigate('Jobs') },
    { key: 'new', label: 'New Requests', value: String(newCount), icon: Clock, color: '#4F46E5', bg: '#EEF2FF', onPress: () => onNavigate('Jobs') },
    { key: 'done', label: 'Completed', value: String(completedCount), icon: CheckCircle2, color: COLORS.success, bg: '#ECFDF5', onPress: () => onNavigate('Jobs') },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={{ uri: 'tech_app_logo' }} style={{ width: 34, height: 34, borderRadius: 10 }} />
          <View>
            <Text style={styles.brandTitle}>CCCP Tech</Text>
            <Text style={styles.brandSub}>Partner App</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.availPill, { backgroundColor: available ? '#ECFDF5' : '#FEF2F2' }]}
            onPress={onToggleAvailable}
          >
            <View style={[styles.dot, { backgroundColor: available ? COLORS.success : COLORS.emergency }]} />
            <Text style={[styles.availText, { color: available ? COLORS.success : COLORS.emergency }]}>
              {available ? 'Online' : 'Offline'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setNotifOpen(true)} style={styles.iconBtn}>
            <Bell size={20} color={COLORS.textPrimary} strokeWidth={1.75} />
            {unreadCount > 0 && (
              <View style={{ position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Welcome Banner */}
        <ImageBackground
          source={{ uri: 'tech_dashboard_banner' }}
          resizeMode="cover"
          style={[styles.banner, { overflow: 'hidden', padding: 0, backgroundColor: '#00112F' }]}
        >
          <View style={{ flex: 1, padding: 18, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.bannerTitle}>Hello, {user?.name || 'Technician'}</Text>
            </View>
            <View style={styles.bannerActions}>
              <TouchableOpacity style={styles.bannerPrimaryBtn} onPress={() => onNavigate('Jobs')}>
                <Text style={styles.bannerPrimaryText}>View My Jobs</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.bannerGlassBtn} onPress={() => onNavigate('Schedule')}>
                <Text style={styles.bannerGlassText}>Manage Schedule</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ImageBackground>

        {/* 2x2 KPI Grid */}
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
                    <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
                    <Text style={styles.kpiLabel} numberOfLines={1} adjustsFontSizeToFit>{item.label}</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>

        {/* Today's Priority Jobs */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active &amp; Today&apos;s Work</Text>
          <TouchableOpacity onPress={() => onNavigate('Jobs')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.viewAll}>All Jobs</Text>
            <ArrowRight size={14} color={COLORS.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {jobs.length === 0 ? (
          <View style={styles.jobCard}>
            <Text style={styles.jobCustomer}>No assigned jobs yet.</Text>
          </View>
        ) : null}
        {jobs.slice(0, 3).map((job) => (
          <View key={job.id} style={styles.jobCard}>
            <View style={styles.jobTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.jobId}>#{job.id} • {job.service}</Text>
                <Text style={styles.jobCustomer}>{job.customer} ({job.vehicle})</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: job.status === 'Completed' ? '#ECFDF5' : job.status === 'In Progress' ? '#FEF3C7' : '#DBEAFE' }]}>
                <Text style={[styles.statusText, { color: job.status === 'Completed' ? COLORS.success : job.status === 'In Progress' ? '#D97706' : COLORS.secondary }]}>
                  {job.status}
                </Text>
              </View>
            </View>
            <View style={styles.jobMeta}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 4, paddingRight: 12 }}>
                <MapPin size={13} color={COLORS.textSecondary} strokeWidth={1.75} style={{ marginTop: 2 }} />
                <Text style={styles.jobAddr}>{job.location}</Text>
              </View>
              <Text style={styles.jobPayout}>₹{job.payout}</Text>
            </View>
            <TouchableOpacity style={styles.openJobBtn} onPress={() => onOpenJob(job)}>
              <Text style={styles.openJobText}>Open Job</Text>
            </TouchableOpacity>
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
                      <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primary }}>Mark All as Read</Text>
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
                        backgroundColor: n.read ? '#F8FAFC' : '#FFF5F5',
                        borderWidth: 1,
                        borderColor: n.read ? COLORS.border : COLORS.primary,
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
                    setTimeout(() => onNavigate('Notifications'), 60);
                  }}
                  style={{ backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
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
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  availPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  availText: { fontSize: 12, fontWeight: '800' },
  iconBtn: { padding: 4 },
  scroll: { padding: 16, paddingTop: 20, gap: 14, paddingBottom: 100 },
  banner: { backgroundColor: COLORS.primary, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 22, height: 175, minHeight: 175, justifyContent: 'space-between', gap: 14 },
  bannerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.white },
  bannerSub: { fontSize: 12, color: '#CCFBF1', marginTop: 2 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  ratingText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  bannerActions: { flexDirection: 'row', gap: 10 },
  bannerPrimaryBtn: { flex: 1, backgroundColor: COLORS.accent, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  bannerPrimaryText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  bannerGlassBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 12, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  bannerGlassText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  kpiCard: { backgroundColor: COLORS.white, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 14, height: 102, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 10 },
  kpiIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 18, fontWeight: '900', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  viewAll: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  jobCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 10 },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  jobId: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  jobCustomer: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '800' },
  jobMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobAddr: { flex: 1, fontSize: 12, color: COLORS.textSecondary, lineHeight: 17 },
  jobPayout: { fontSize: 15, fontWeight: '900', color: COLORS.primary, flexShrink: 0 },
  openJobBtn: { backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  openJobText: { color: COLORS.primary, fontSize: 13, fontWeight: '800' },
});
