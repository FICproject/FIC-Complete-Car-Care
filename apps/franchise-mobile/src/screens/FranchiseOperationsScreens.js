import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, TextInput, Alert } from 'react-native';
import { Search, Users, Wallet, CheckCircle2, Phone } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export function FranchiseBookingsScreen({ bookings = [], onAcceptBooking, onRejectBooking, onAssignTech }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = bookings.filter((b) => {
    const matchTab =
      filter === 'All' ||
      b.status === filter ||
      (filter === 'Pending' && b.status === 'Confirmed') ||
      (filter === 'In Progress' && (b.status === 'Assigned' || b.status === 'QC Pending'));
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      (b.id || '').toLowerCase().includes(q) ||
      (b.service || '').toLowerCase().includes(q) ||
      (b.customer || '').toLowerCase().includes(q) ||
      (b.vehicle || '').toLowerCase().includes(q);
    return matchTab && matchQ;
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Center Bookings</Text>
      </View>

      <View style={styles.filterBox}>
        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search booking ID, service, customer..."
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {['All', 'Pending', 'In Progress', 'Completed'].map((tab) => {
            const active = filter === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setFilter(tab)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {filtered.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardSub}>No bookings found for this filter.</Text>
          </View>
        ) : (
          filtered.map((b) => {
            const targetId = b.backendId || b.id;
            const isPendingDecision =
              ['booked', 'pending', 'awaiting_payment'].includes(b.rawStatus) || b.status === 'Pending';
            const canAssign =
              !b.technician &&
              !['cancelled', 'completed', 'delivered', 'qc_approved'].includes(b.rawStatus);
            return (
              <View key={targetId} style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>#{b.id} • {b.service}</Text>
                    <Text style={styles.cardSub}>{b.customer} • {b.vehicle}</Text>
                    <Text style={styles.cardSub}>
                      {b.status}{b.scheduledDate ? ` • ${b.scheduledDate}` : ''}{b.timeSlot ? ` • ${b.timeSlot}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.amount}>₹{b.amount}</Text>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={styles.cardSub}>Tech: {b.technician || 'Unassigned'}</Text>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    {isPendingDecision && onAcceptBooking ? (
                      <TouchableOpacity
                        style={[styles.assignBtn, { backgroundColor: COLORS.success }]}
                        onPress={() => onAcceptBooking(targetId, b.id)}
                      >
                        <Text style={styles.assignBtnText}>Accept</Text>
                      </TouchableOpacity>
                    ) : null}
                    {isPendingDecision && onRejectBooking ? (
                      <TouchableOpacity
                        style={[styles.assignBtn, { backgroundColor: COLORS.emergency }]}
                        onPress={() => onRejectBooking(targetId, b.id)}
                      >
                        <Text style={styles.assignBtnText}>Reject</Text>
                      </TouchableOpacity>
                    ) : null}
                    {canAssign && onAssignTech ? (
                      <TouchableOpacity style={styles.assignBtn} onPress={() => onAssignTech(targetId, b.id)}>
                        <Text style={styles.assignBtnText}>Assign Tech</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

export function FranchiseTechniciansScreen({ technicians = [], onToggleTech }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Technicians ({technicians.length})</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {technicians.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardSub}>No technicians assigned to this franchise center yet.</Text>
          </View>
        ) : (
          technicians.map((t) => (
            <View key={t.id} style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={styles.techAvatar}>
                  <Users size={20} color={COLORS.primary} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{t.name}</Text>
                  <Text style={styles.cardSub}>{t.skills} • Rating {t.rating}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.statusPill, { backgroundColor: t.available ? '#ECFDF5' : '#FEF2F2' }]}
                  onPress={() => onToggleTech && onToggleTech(t.id, !t.available)}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: t.available ? COLORS.success : COLORS.emergency }}>
                    {t.available ? 'Online' : 'Offline'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

export function FranchiseRevenueScreen({ dashboardKpis = null, bookings = [], settlements = [] }) {
  const computedRevenue =
    dashboardKpis?.revenue !== undefined
      ? Number(dashboardKpis.revenue || 0)
      : bookings
          .filter((b) => ['completed', 'delivered', 'qc_approved'].includes(b.rawStatus) || b.status === 'Completed')
          .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

  const txns =
    settlements.length > 0
      ? settlements.map((s) => ({
          id: s.settlementCode || s.referenceId || s._id,
          service: s.description || s.type || 'Franchise Settlement',
          date: s.createdAt
            ? new Date(s.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
            : 'Recent',
          amount: Number(s.netAmount ?? s.amount ?? 0).toLocaleString('en-IN'),
          status: s.status || 'Settled',
        }))
      : bookings
          .filter((b) => ['completed', 'delivered', 'qc_approved'].includes(b.rawStatus) || b.status === 'Completed')
          .map((b) => ({
            id: b.id,
            service: b.service,
            date: b.scheduledDate || 'Completed',
            amount: Number(b.totalAmount || 0).toLocaleString('en-IN'),
            status: b.paymentStatus || 'Settled',
          }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Revenue &amp; Analytics</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.revBanner}>
          <Wallet size={28} color={COLORS.white} strokeWidth={1.9} />
          <View>
            <Text style={{ color: '#FED7AA', fontSize: 12, fontWeight: '700' }}>Monthly Center Revenue</Text>
            <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: '900' }}>
              ₹{computedRevenue.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent Settlements</Text>
        {txns.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardSub}>No settled transactions recorded yet.</Text>
          </View>
        ) : (
          txns.map((t) => (
            <View key={t.id} style={[styles.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{t.service}</Text>
                <Text style={styles.cardSub}>#{t.id} • {t.date}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 15, fontWeight: '900', color: COLORS.success }}>+₹{t.amount}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <CheckCircle2 size={12} color={COLORS.success} strokeWidth={2} />
                  <Text style={{ fontSize: 11, color: COLORS.success, fontWeight: '700' }}>{t.status}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  filterBox: { backgroundColor: COLORS.white, padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  tabChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: COLORS.background },
  tabChipActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.white },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  cardSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '900', color: COLORS.primary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 8 },
  assignBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  assignBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  techAvatar: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFF7ED', alignItems: 'center', justifyContent: 'center' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  revBanner: { backgroundColor: COLORS.accent, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
});
