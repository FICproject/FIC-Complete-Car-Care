import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import {
  ChevronLeft,
  Search,
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  X,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import CustomAlertModal from '../components/CustomAlertModal';

const FILTERS = ['All', 'Successful', 'Pending', 'Failed'];

export default function PaymentHistoryScreen({ bookings = [], onBack }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const transactions = bookings.map((b, idx) => {
    const isPaid = b.paymentStatus === 'Fully Paid';
    const isCancelled = (b.status || '').toLowerCase() === 'cancelled';
    const status = isCancelled ? 'Failed' : isPaid ? 'Successful' : 'Pending';
    return {
      id: b.balanceTxnId || b.advanceTxnId || `TXN-${b.id || idx}`,
      bookingId: b.id,
      serviceName: b.service || b.serviceName || 'Car Service',
      date: b.date || '',
      time: b.time || '',
      method: b.balanceMethod || b.paymentMethod || 'UPI',
      amount: Number(b.totalAmount ?? 0),
      advancePaid: Number(b.advancePaid ?? 0),
      remainingAmount: isPaid ? 0 : Number(b.remainingAmount ?? 0),
      status,
    };
  });

  const totalPayments = transactions.length;
  const successCount = transactions.filter((t) => t.status === 'Successful').length;
  const pendingCount = transactions.filter((t) => t.status === 'Pending').length;

  const filtered = transactions.filter((t) => {
    const matchesFilter = filter === 'All' || t.status === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(t.bookingId).toLowerCase().includes(q) ||
      t.serviceName.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  if (selectedTxn) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedTxn(null)} style={styles.backBtn}>
            <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Transaction Details</Text>
          <View style={{ width: 34 }} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.detailCard}>
            <Text style={styles.detailAmount}>₹{selectedTxn.amount}</Text>
            <Text style={styles.detailService}>{selectedTxn.serviceName}</Text>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Transaction ID</Text>
              <Text style={styles.detailVal}>{selectedTxn.id}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Booking ID</Text>
              <Text style={styles.detailVal}>#{selectedTxn.bookingId}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date &amp; Time</Text>
              <Text style={styles.detailVal}>{selectedTxn.date} • {selectedTxn.time}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment Method</Text>
              <Text style={styles.detailVal}>{selectedTxn.method}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={[styles.detailVal, { color: selectedTxn.status === 'Successful' ? COLORS.success : selectedTxn.status === 'Failed' ? COLORS.emergency : '#F97316' }]}>
                {selectedTxn.status}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Advance Paid</Text>
              <Text style={styles.detailVal}>₹{selectedTxn.advancePaid}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Remaining Balance</Text>
              <Text style={styles.detailVal}>₹{selectedTxn.remainingAmount}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.downloadBtn}
            onPress={() => setAlertState({ visible: true, title: 'Receipt Downloaded', message: `Receipt for ${selectedTxn.id} saved.` })}
          >
            <Download size={18} color={COLORS.white} strokeWidth={2} />
            <Text style={styles.downloadBtnText}>Download Receipt</Text>
          </TouchableOpacity>
        </ScrollView>

        <CustomAlertModal
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          onClose={() => setAlertState({ visible: false, title: '', message: '' })}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment History</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <View style={[styles.summaryIconBox, { backgroundColor: '#EFF6FF' }]}>
              <CreditCard size={18} color="#2563EB" strokeWidth={2} />
            </View>
            <View>
              <Text style={styles.summaryVal}>{totalPayments}</Text>
              <Text style={styles.summaryLbl}>Total</Text>
            </View>
          </View>
          <View style={styles.summaryCard}>
            <View style={[styles.summaryIconBox, { backgroundColor: '#ECFDF5' }]}>
              <CheckCircle2 size={18} color={COLORS.success} strokeWidth={2} />
            </View>
            <View>
              <Text style={styles.summaryVal}>{successCount}</Text>
              <Text style={styles.summaryLbl}>Success</Text>
            </View>
          </View>
          <View style={styles.summaryCard}>
            <View style={[styles.summaryIconBox, { backgroundColor: '#FFF7ED' }]}>
              <Clock size={18} color="#F97316" strokeWidth={2} />
            </View>
            <View>
              <Text style={styles.summaryVal}>{pendingCount}</Text>
              <Text style={styles.summaryLbl}>Pending</Text>
            </View>
          </View>
        </View>

        <View style={styles.searchRow}>
          <Search size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Booking ID or Service..."
            placeholderTextColor={COLORS.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={16} color={COLORS.textSecondary} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {FILTERS.map((f) => {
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
        </ScrollView>

        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <CreditCard size={36} color="#F97316" strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>No Transactions Found</Text>
            <Text style={styles.emptySub}>Your payment history will appear here.</Text>
          </View>
        ) : (
          filtered.map((t) => {
            const statusColor =
              t.status === 'Successful' ? COLORS.success : t.status === 'Failed' ? COLORS.emergency : '#F97316';
            const statusBg =
              t.status === 'Successful' ? '#ECFDF5' : t.status === 'Failed' ? '#FEF2F2' : '#FFF7ED';
            return (
              <TouchableOpacity key={t.id} style={styles.txnCard} onPress={() => setSelectedTxn(t)}>
                <View style={styles.rowBetweenTop}>
                  <Text style={styles.txnService}>{t.serviceName}</Text>
                  <Text style={styles.txnAmount}>₹{t.amount}</Text>
                </View>
                <View style={[styles.rowBetween, { marginTop: 6 }]}>
                  <Text style={[styles.txnMeta, { flex: 1, paddingRight: 8 }]}>#{t.bookingId} • {t.date} • {t.method}</Text>
                  <View style={[styles.badge, { backgroundColor: statusBg, flexShrink: 0 }]}>
                    <Text style={[styles.badgeText, { color: statusColor }]}>{t.status}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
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
  scroll: { padding: 16, paddingBottom: 100 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryVal: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  summaryLbl: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 13, color: COLORS.textPrimary },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  pillText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  pillTextActive: { color: COLORS.white },
  txnCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowBetweenTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  txnService: { flex: 1, paddingRight: 12, fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  txnAmount: { flexShrink: 0, fontSize: 15, fontWeight: '800', color: COLORS.success },
  txnMeta: { fontSize: 12, color: COLORS.textSecondary },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 12, color: COLORS.textSecondary },
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  detailAmount: { fontSize: 26, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  detailService: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary, textAlign: 'center' },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 4 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 12, color: COLORS.textSecondary },
  detailVal: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  downloadBtn: {
    backgroundColor: '#F97316',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
