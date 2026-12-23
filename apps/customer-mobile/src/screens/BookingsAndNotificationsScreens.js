import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, TextInput } from 'react-native';
import {
  ChevronLeft,
  Siren,
  CheckCircle2,
  Gift,
  ChevronRight,
  X,
  CreditCard,
  Search,
  Calendar,
  Clock,
  Wrench,
  AlertTriangle,
  Bell,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import CustomAlertModal from '../components/CustomAlertModal';

const BOOKING_FILTERS = ['All Bookings', 'Upcoming', 'Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'];

const TIMELINE_STEPS = [
  'Booking Placed',
  'Booking Confirmed',
  'Technician Assigned',
  'Vehicle Picked Up',
  'Service Started',
  'Service Completed',
];

export function MyBookingsScreen({ bookings = [], onBack, onTrack, onPayBalance, onCancelBooking, onBookAgain }) {
  const [filter, setFilter] = useState('All Bookings');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [payMethod, setPayMethod] = useState('UPI');
  const [paymentSuccessInfo, setPaymentSuccessInfo] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const normalizeStatus = (b) => {
    const raw = (b.bookingStatus || b.status || 'Active').toLowerCase();
    if (raw === 'cancelled') return 'Cancelled';
    if (raw === 'completed') return 'Completed';
    if (raw === 'pending') return 'Pending';
    if (raw === 'confirmed') return 'Confirmed';
    if (raw === 'in progress' || raw === 'active') return 'In Progress';
    return 'Upcoming';
  };

  const totalCount = bookings.length;
  const pendingCount = bookings.filter((b) => normalizeStatus(b) === 'Pending').length;
  const activeCount = bookings.filter((b) => ['Upcoming', 'Confirmed', 'In Progress'].includes(normalizeStatus(b))).length;
  const completedCount = bookings.filter((b) => normalizeStatus(b) === 'Completed').length;

  const filtered = bookings.filter((b) => {
    const st = normalizeStatus(b);
    const matchesFilter = filter === 'All Bookings' || st === filter || (filter === 'Upcoming' && ['Pending', 'Confirmed'].includes(st));
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesFilter;
    const idMatch = String(b.id || '').toLowerCase().includes(q);
    const svcMatch = String(b.service || b.serviceName || '').toLowerCase().includes(q);
    const regMatch = String(b.vehicle?.regNumber || '').toLowerCase().includes(q);
    return matchesFilter && (idMatch || svcMatch || regMatch);
  });

  const getTimelineIndex = (st) => {
    if (st === 'Pending') return 0;
    if (st === 'Confirmed' || st === 'Upcoming') return 2;
    if (st === 'In Progress') return 4;
    if (st === 'Completed') return 5;
    return 0;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 100 }]} showsVerticalScrollIndicator={false}>
        {/* 4 KPI Summary Cards */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          {[
            { label: 'Total Bookings', filterKey: 'All Bookings', val: totalCount, color: '#2563EB', bg: '#EFF6FF', iconBg: '#DBEAFE', icon: Calendar },
            { label: 'Pending', filterKey: 'Pending', val: pendingCount, color: '#D97706', bg: '#FFFBEB', iconBg: '#FEF3C7', icon: Clock },
            { label: 'Active', filterKey: 'In Progress', val: activeCount, color: '#F97316', bg: '#FFF7ED', iconBg: '#FFEDD5', icon: Wrench },
            { label: 'Completed', filterKey: 'Completed', val: completedCount, color: '#059669', bg: '#ECFDF5', iconBg: '#D1FAE5', icon: CheckCircle2 },
          ].map((k) => {
            const Icon = k.icon;
            const isSelected = filter === k.filterKey;
            return (
              <TouchableOpacity
                key={k.label}
                activeOpacity={0.8}
                onPress={() => setFilter(k.filterKey)}
                style={{
                  width: '48.4%',
                  backgroundColor: COLORS.white,
                  borderRadius: 16,
                  padding: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  borderWidth: isSelected ? 1.5 : 1,
                  borderColor: isSelected ? COLORS.primary : '#E5E7EB',
                  elevation: 2,
                  shadowColor: '#000',
                  shadowOpacity: 0.04,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 2 },
                }}
              >
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: k.iconBg, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} color={k.color} strokeWidth={2} />
                </View>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.textPrimary }}>{k.val}</Text>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textSecondary }}>{k.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Search Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: COLORS.white,
            borderRadius: 14,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: COLORS.border,
            marginBottom: 12,
          }}
        >
          <Search size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by Booking ID, Reg No, or Service..."
            placeholderTextColor={COLORS.textSecondary}
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 13, color: COLORS.textPrimary }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color={COLORS.textSecondary} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <View style={{ backgroundColor: COLORS.white, borderRadius: 20, padding: 28, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: COLORS.border }}>
            <Calendar size={44} color={COLORS.primary} strokeWidth={1.5} />
            <Text style={{ fontSize: 17, fontWeight: '800', color: COLORS.textPrimary }}>No Bookings Yet</Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' }}>
              Your service bookings will appear here.
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 11, marginTop: 6 }}
              onPress={() => (onBookAgain ? onBookAgain() : onBack())}
            >
              <Text style={{ color: COLORS.white, fontWeight: '800', fontSize: 13 }}>Book Your Service</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filtered.map((b) => {
            const st = normalizeStatus(b);
            const isCompleted = st === 'Completed';
            const isCancelled = st === 'Cancelled';
            const isActive = !isCompleted && !isCancelled;
            const totalAmt = Number(b.totalAmount ?? 0);
            const advAmt = Number(b.advancePaid ?? 0);
            const remAmt = b.paymentStatus === 'Fully Paid' ? 0 : Number(b.remainingAmount ?? Math.max(0, totalAmt - advAmt));

            return (
              <View key={b.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.bookingId}>#{b.id}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: isCompleted ? '#ECFDF5' : isCancelled ? '#FEF2F2' : '#FFF7ED',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: isCompleted ? COLORS.success : isCancelled ? COLORS.emergency : COLORS.primary },
                      ]}
                    >
                      {st}
                    </Text>
                  </View>
                </View>

                <Text style={styles.dateText}>{b.date} • {b.time}</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 }}>
                  {b.service || b.serviceName}
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 2 }}>
                  {b.centerName || 'CCCP Authorized Service Center'}
                  {b.vehicle?.regNumber ? ` • ${b.vehicle.brand || ''} ${b.vehicle.model || ''} (${b.vehicle.regNumber})` : ''}
                </Text>

                {/* Payment Summary */}
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 10, gap: 4, borderWidth: 1, borderColor: COLORS.border }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>Total: ₹{totalAmt} • Advance: ₹{advAmt}</Text>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: b.paymentStatus === 'Fully Paid' ? COLORS.success : COLORS.primary }}>
                      {b.paymentStatus || 'Advance Paid'}
                    </Text>
                  </View>
                  {remAmt > 0 && !isCancelled && (
                    <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.textPrimary }}>
                      Remaining Balance: ₹{remAmt}
                    </Text>
                  )}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
                  <TouchableOpacity
                    style={[styles.outlineBtn, { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }]}
                    onPress={() => setSelectedBooking(b)}
                  >
                    <Text style={[styles.outlineText, { fontSize: 12 }]} numberOfLines={1}>View Details</Text>
                  </TouchableOpacity>
                  {isActive && (
                    <TouchableOpacity
                      style={[styles.outlineOrangeBtn, { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }]}
                      onPress={onTrack}
                    >
                      <Text style={[styles.outlineOrangeText, { fontSize: 12 }]} numberOfLines={1}>Track Service</Text>
                    </TouchableOpacity>
                  )}
                  {isActive && (
                    <TouchableOpacity
                      style={[styles.outlineBtn, { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderColor: '#FECACA', backgroundColor: '#FEF2F2' }]}
                      onPress={() => setCancelTarget(b)}
                    >
                      <Text style={[styles.outlineText, { fontSize: 12, color: COLORS.emergency }]} numberOfLines={1}>Cancel</Text>
                    </TouchableOpacity>
                  )}
                  {isCompleted && (
                    <TouchableOpacity
                      style={[styles.outlineOrangeBtn, { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }]}
                      onPress={() => (onBookAgain ? onBookAgain() : onBack())}
                    >
                      <Text style={[styles.outlineOrangeText, { fontSize: 12 }]} numberOfLines={1}>Book Again</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Booking Details Modal */}
      <Modal visible={Boolean(selectedBooking)} transparent animationType="slide" onRequestClose={() => setSelectedBooking(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '88%', backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: COLORS.textPrimary }}>Booking Details #{selectedBooking?.id}</Text>
              <TouchableOpacity onPress={() => setSelectedBooking(null)}>
                <X size={22} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            {selectedBooking && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, gap: 4, borderWidth: 1, borderColor: COLORS.border }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.navy }}>Service &amp; Center</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary }}>{selectedBooking.service || selectedBooking.serviceName}</Text>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{selectedBooking.centerName || 'CCCP Authorized Service Center'}</Text>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{selectedBooking.date} • {selectedBooking.time}</Text>
                  {selectedBooking.assignedTechName ? (
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Technician: {selectedBooking.assignedTechName}</Text>
                  ) : null}
                </View>

                {selectedBooking.vehicle && (
                  <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, gap: 4, borderWidth: 1, borderColor: COLORS.border }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.navy }}>Vehicle Details</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary }}>
                      {selectedBooking.vehicle.brand} {selectedBooking.vehicle.model} ({selectedBooking.vehicle.regNumber})
                    </Text>
                  </View>
                )}

                {/* Vertical Service Progress Timeline */}
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, gap: 8, borderWidth: 1, borderColor: COLORS.border }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.navy }}>Service Progress Tracking</Text>
                  {TIMELINE_STEPS.map((stepLabel, idx) => {
                    const activeIdx = getTimelineIndex(normalizeStatus(selectedBooking));
                    const done = idx <= activeIdx;
                    return (
                      <View key={stepLabel} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <CheckCircle2 size={16} color={done ? COLORS.success : '#CBD5E1'} strokeWidth={2} />
                        <Text style={{ fontSize: 12, fontWeight: done ? '700' : '500', color: done ? COLORS.textPrimary : COLORS.textSecondary }}>
                          {stepLabel}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Payment Summary */}
                <View style={{ backgroundColor: '#FFF9F2', borderRadius: 14, padding: 14, gap: 6, borderWidth: 1, borderColor: '#FDE6D2' }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Total Service Amount</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary }}>₹{Number(selectedBooking.totalAmount ?? 0)}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Advance Paid</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.success }}>₹{Number(selectedBooking.advancePaid ?? 0)}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Remaining Balance</Text>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: selectedBooking.paymentStatus === 'Fully Paid' ? COLORS.success : COLORS.primary }}>
                      ₹{selectedBooking.paymentStatus === 'Fully Paid' ? 0 : Number(selectedBooking.remainingAmount ?? 0)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Payment Status</Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: selectedBooking.paymentStatus === 'Fully Paid' ? COLORS.success : COLORS.primary }}>
                      {selectedBooking.paymentStatus || 'Pending'}
                    </Text>
                  </View>
                </View>

                {selectedBooking.paymentStatus !== 'Fully Paid' && normalizeStatus(selectedBooking) !== 'Cancelled' && (
                  <>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary }}>Pay Remaining Balance via</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {['UPI', 'Card', 'Net Banking'].map((m) => (
                        <TouchableOpacity
                          key={m}
                          onPress={() => setPayMethod(m)}
                          style={{
                            flex: 1,
                            paddingVertical: 9,
                            borderRadius: 10,
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: payMethod === m ? COLORS.primary : COLORS.border,
                            backgroundColor: payMethod === m ? '#FFF5E8' : COLORS.white,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '700', color: payMethod === m ? COLORS.primary : COLORS.textPrimary }}>{m}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TouchableOpacity
                      style={{ backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}
                      onPress={async () => {
                        const bal = Number(selectedBooking.remainingAmount ?? 0);
                        const txnId = `TXN-BAL-${Date.now().toString(36).toUpperCase()}`;
                        try {
                          if (onPayBalance) {
                            await onPayBalance(selectedBooking._id || selectedBooking.id, payMethod, txnId);
                          }
                          setSelectedBooking({ ...selectedBooking, paymentStatus: 'Fully Paid', remainingAmount: 0 });
                          setPaymentSuccessInfo({ amount: bal, method: payMethod, txnId });
                        } catch (err) {
                          setAlertState({ visible: true, title: 'Payment Failed', message: err?.message || 'Unable to process remaining balance payment.' });
                        }
                      }}
                    >
                      <CreditCard size={18} color={COLORS.white} strokeWidth={1.75} />
                      <Text style={{ color: COLORS.white, fontWeight: '800', fontSize: 14 }}>
                        Pay Remaining Balance (₹{Number(selectedBooking.remainingAmount ?? 0)})
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal visible={Boolean(cancelTarget)} transparent animationType="fade" onRequestClose={() => setCancelTarget(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View style={{ width: '100%', backgroundColor: COLORS.white, borderRadius: 24, padding: 22, alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={38} color={COLORS.emergency} strokeWidth={1.75} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.textPrimary }}>Cancel Booking?</Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' }}>
              Are you sure you want to cancel booking #{cancelTarget?.id}?
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginTop: 6 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' }}
                onPress={() => setCancelTarget(null)}
              >
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>Keep</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: COLORS.emergency, alignItems: 'center' }}
                onPress={async () => {
                  try {
                    if (onCancelBooking && cancelTarget) {
                      await onCancelBooking(cancelTarget._id || cancelTarget.id);
                    }
                  } catch (err) {
                    setAlertState({ visible: true, title: 'Cancellation Failed', message: err?.message || 'Unable to cancel booking.' });
                  } finally {
                    setCancelTarget(null);
                  }
                }}
              >
                <Text style={{ fontWeight: '800', color: COLORS.white }}>Cancel Booking</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom CCCP Payment Success Modal */}
      <Modal visible={Boolean(paymentSuccessInfo)} transparent animationType="fade" onRequestClose={() => setPaymentSuccessInfo(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View style={{ width: '100%', backgroundColor: COLORS.white, borderRadius: 24, padding: 24, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#F3E8D8' }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={34} color={COLORS.success} strokeWidth={2} />
            </View>
            <Text style={{ fontSize: 19, fontWeight: '800', color: COLORS.textPrimary }}>Payment Successful</Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 }}>
              Remaining balance <Text style={{ fontWeight: '800', color: COLORS.textPrimary }}>₹{paymentSuccessInfo?.amount}</Text> paid via {paymentSuccessInfo?.method}.
            </Text>
            <View style={{ backgroundColor: '#FFF9F2', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#FDE6D2' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primary }}>Transaction ID: {paymentSuccessInfo?.txnId}</Text>
            </View>
            <TouchableOpacity
              style={{ width: '100%', backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 4 }}
              onPress={() => setPaymentSuccessInfo(null)}
            >
              <Text style={{ color: COLORS.white, fontWeight: '800', fontSize: 15 }}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </View>
  );
}

export function NotificationsScreen({ notifications = [], onBack, onMarkRead, onNotificationPress }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 34 }} />
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyNotifWrap}>
          <View style={styles.emptyNotifCircle}>
            <Bell size={40} color="#F5820D" strokeWidth={1.6} />
          </View>
          <Text style={styles.emptyNotifTitle}>No Notifications Yet</Text>
          <Text style={styles.emptyNotifSub}>
            You&apos;re all caught up! Service updates and alerts will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
          {notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              style={[styles.notifCard, !n.read && styles.notifUnread]}
              onPress={() => (onNotificationPress ? onNotificationPress(n) : onMarkRead(n.id))}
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
      )}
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
  emptyNotifWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, paddingBottom: 90, gap: 10 },
  emptyNotifCircle: { width: 82, height: 82, borderRadius: 41, backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FED7AA', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyNotifTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
  emptyNotifSub: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 20 },
});
