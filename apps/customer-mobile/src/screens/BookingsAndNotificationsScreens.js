import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { ChevronLeft, Truck, Fuel, Siren, CheckCircle2, Gift, ChevronRight } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export function MyBookingsScreen({ bookings, onBack, onTrack }) {
  const [tab, setTab] = useState('All');
  const filtered = bookings.filter((b) => tab === 'All' || b.status === tab);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <View style={{ width: 34 }} />
      </View>

      <View style={styles.tabsRow}>
        {['All', 'Active', 'Completed'].map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabPill, tab === t && styles.tabPillActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {filtered.map((b) => {
          const isOngoing = b.status === 'Active';
          return (
            <View key={b.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.bookingId}>#{b.id}</Text>
                <View style={[styles.statusBadge, isOngoing ? styles.statusOngoing : styles.statusDone]}>
                  <Text style={[styles.statusText, { color: isOngoing ? COLORS.primary : COLORS.success }]}>
                    {isOngoing ? 'On Going' : 'Completed'}
                  </Text>
                </View>
              </View>
              <Text style={styles.dateText}>{b.date} • {b.time}</Text>
              <View style={styles.serviceRow}>
                {isOngoing ? (
                  <Truck size={16} color={COLORS.primary} strokeWidth={1.75} />
                ) : (
                  <Fuel size={16} color={COLORS.primary} strokeWidth={1.75} />
                )}
                <Text style={styles.serviceName}>{b.service}</Text>
              </View>
              <View style={styles.cardFooter}>
                <TouchableOpacity
                  style={isOngoing ? styles.outlineOrangeBtn : styles.outlineBtn}
                  onPress={onTrack}
                >
                  <Text style={isOngoing ? styles.outlineOrangeText : styles.outlineText}>
                    {isOngoing ? 'Track Live >' : 'View Details'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function NotificationsScreen({ notifications, onBack, onMarkRead }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {notifications.map((n) => (
          <TouchableOpacity
            key={n.id}
            style={[styles.notifCard, !n.read && styles.notifUnread]}
            onPress={() => onMarkRead(n.id)}
          >
            <View style={styles.notifIcon}>
              {n.type === 'emergency' ? (
                <Siren size={18} color={COLORS.emergency} strokeWidth={1.75} />
              ) : n.type === 'offer' ? (
                <Gift size={18} color={COLORS.primary} strokeWidth={1.75} />
              ) : (
                <CheckCircle2 size={18} color={COLORS.success} strokeWidth={1.75} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.notifTitle}>{n.title}</Text>
              <Text style={styles.notifMsg}>{n.message}</Text>
              <Text style={styles.notifTime}>{n.time || 'Just now'}</Text>
            </View>
            <ChevronRight size={16} color={COLORS.textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  tabsRow: { flexDirection: 'row', padding: 14, gap: 10 },
  tabPill: { flex: 1, paddingVertical: 9, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  tabPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.white },
  scroll: { padding: 16, gap: 12 },
  card: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bookingId: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusOngoing: { backgroundColor: '#FFF0DC' },
  statusDone: { backgroundColor: '#E7F6EE' },
  statusText: { fontSize: 11, fontWeight: '800' },
  dateText: { fontSize: 12, color: COLORS.textSecondary },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  serviceName: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  cardFooter: { alignItems: 'flex-end', marginTop: 8 },
  outlineOrangeBtn: { borderWidth: 1, borderColor: COLORS.primary, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  outlineOrangeText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  outlineText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },
  notifCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  notifUnread: { borderColor: COLORS.primary, backgroundColor: '#FFFDF9' },
  notifIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  notifTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  notifMsg: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  notifTime: { fontSize: 10, color: COLORS.textSecondary, marginTop: 4 },
});
