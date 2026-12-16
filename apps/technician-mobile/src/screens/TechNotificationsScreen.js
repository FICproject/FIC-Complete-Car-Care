import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { ChevronLeft, Bell } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export default function TechNotificationsScreen({
  notifications = [],
  onMarkAllRead,
  onMarkRead,
  onSelectNotification,
  onBack,
}) {
  const [filter, setFilter] = useState('All');
  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = notifications.filter((n) => {
    if (filter === 'Unread') return !n.read;
    if (filter === 'Read') return n.read;
    return true;
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            Total: <Text style={styles.bold}>{notifications.length}</Text> • Unread:{' '}
            <Text style={[styles.bold, { color: COLORS.primary }]}>{unreadCount}</Text>
          </Text>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={onMarkAllRead}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primary }}>Mark All as Read</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterRow}>
          {['All', 'Unread', 'Read'].map((f) => {
            const active = filter === f;
            return (
              <TouchableOpacity
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Bell size={32} color={COLORS.primary} strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>No Notifications</Text>
          </View>
        ) : (
          filtered.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => {
                onMarkRead && onMarkRead(n.id);
                onSelectNotification && onSelectNotification(n);
              }}
              style={[styles.card, !n.read && { borderColor: COLORS.primary, backgroundColor: '#FFF5F5' }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.iconBox, { backgroundColor: n.read ? '#F1F5F9' : '#FEE2E2' }]}>
                  <Bell size={18} color={n.read ? COLORS.textSecondary : COLORS.primary} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{n.title}</Text>
                  <Text style={styles.subText}>{n.desc}</Text>
                  <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{n.time}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    height: 56,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 10, paddingBottom: 100 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryText: { fontSize: 13, color: COLORS.textSecondary },
  bold: { fontWeight: '800', color: COLORS.textPrimary },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  pillTextActive: { color: COLORS.white },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  subText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
});
