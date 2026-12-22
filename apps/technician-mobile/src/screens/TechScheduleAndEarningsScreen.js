import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, TextInput, BackHandler } from 'react-native';
import { Calendar, Clock, Wallet, CheckCircle2, Search, ChevronLeft, Briefcase, User, Car, Wrench, Landmark } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export function TechScheduleScreen({ jobs = [], available, onToggleAvailable }) {
  const slots = jobs
    .filter((j) => j.status !== 'Cancelled')
    .map((j) => ({
      id: j.id,
      time: j.bookingDateTime || 'Scheduled',
      job: `${j.service}${j.vehicle ? ` • ${j.vehicle}` : ''} (${j.status})`,
      active: j.status !== 'Completed',
    }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Schedule</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={styles.cardTitle}>Availability Status</Text>
              <Text style={styles.cardSub}>{available ? 'Accepting new service requests' : 'Currently offline'}</Text>
            </View>
            <TouchableOpacity
              style={[styles.toggleBtn, { backgroundColor: available ? COLORS.success : COLORS.textSecondary }]}
              onPress={onToggleAvailable}
            >
              <Text style={styles.toggleText}>{available ? 'Online' : 'Offline'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Assigned Schedule</Text>
        {slots.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.cardSub}>No jobs scheduled yet.</Text>
          </View>
        ) : (
          slots.map((s) => (
            <View key={s.id} style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color={COLORS.primary} strokeWidth={2} />
                <Text style={styles.slotTime}>{s.time}</Text>
              </View>
              <Text style={styles.cardSub}>{s.job}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function EarnRow({ label, value, highlight }) {
  return (
    <View style={styles.earnRow}>
      <Text style={[styles.earnLabel, highlight && { color: COLORS.textPrimary, fontWeight: '800' }]}>{label}</Text>
      <Text style={[styles.earnValue, highlight && { color: COLORS.primary, fontSize: 16, fontWeight: '900' }]}>{value || '—'}</Text>
    </View>
  );
}

export function TechEarningsScreen({ earnings = [] }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEarning, setSelectedEarning] = useState(null);

  useEffect(() => {
    if (!selectedEarning) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setSelectedEarning(null);
      return true;
    });
    return () => sub.remove();
  }, [selectedEarning]);

  const totalNet = earnings.reduce((sum, e) => sum + (e.netEarning || 0), 0);
  const totalGross = earnings.reduce((sum, e) => sum + (e.grossEarning || 0), 0);
  const totalDeductions = earnings.reduce((sum, e) => sum + (e.commissionDeduction || 0) + (e.otherDeductions || 0), 0);
  const paidAmount = earnings.filter((e) => e.paymentStatus === 'Paid').reduce((sum, e) => sum + (e.netEarning || 0), 0);
  const pendingAmount = earnings.filter((e) => e.paymentStatus === 'Pending').reduce((sum, e) => sum + (e.netEarning || 0), 0);

  const filtered = earnings.filter((e) => {
    const matchStatus = statusFilter === 'All' || e.paymentStatus === statusFilter;
    const matchDate = dateFilter === 'All' || e.dateBucket === dateFilter;
    const matchSearch = !searchQuery.trim() || e.jobId.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchStatus && matchDate && matchSearch;
  });

  if (selectedEarning) {
    const isPaid = selectedEarning.paymentStatus === 'Paid';
    return (
      <View style={styles.container}>
        <View style={styles.detailHeader}>
          <TouchableOpacity onPress={() => setSelectedEarning(null)} style={styles.backBtn}>
            <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.detailTitle}>Earning #{selectedEarning.jobId}</Text>
          <View style={{ width: 34 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={styles.secHead}><Briefcase size={15} color={COLORS.primary} strokeWidth={1.75} /><Text style={styles.sectionTitle}>Job Information</Text></View>
            <EarnRow label="Job ID" value={`#${selectedEarning.jobId}`} />
            <EarnRow label="Booking Date" value={selectedEarning.bookingDate} />
            <EarnRow label="Completion Date" value={selectedEarning.completionDate} />
            <EarnRow label="Service Type" value={selectedEarning.serviceType} />
            <EarnRow label="Job Status" value={selectedEarning.jobStatus} />
          </View>

          <View style={styles.card}>
            <View style={styles.secHead}><User size={15} color={COLORS.primary} strokeWidth={1.75} /><Text style={styles.sectionTitle}>Customer Information</Text></View>
            <EarnRow label="Customer Name" value={selectedEarning.customerName} />
            <EarnRow label="Mobile Number" value={selectedEarning.customerMobile ? `+91 ${selectedEarning.customerMobile}` : '—'} />
          </View>

          <View style={styles.card}>
            <View style={styles.secHead}><Car size={15} color={COLORS.primary} strokeWidth={1.75} /><Text style={styles.sectionTitle}>Vehicle Information</Text></View>
            <EarnRow label="Brand" value={selectedEarning.vehicleBrand} />
            <EarnRow label="Model" value={selectedEarning.vehicleModel} />
            <EarnRow label="Registration No." value={selectedEarning.vehicleReg} />
            <EarnRow label="Vehicle Type" value={selectedEarning.vehicleType} />
          </View>

          <View style={styles.card}>
            <View style={styles.secHead}><Wrench size={15} color={COLORS.primary} strokeWidth={1.75} /><Text style={styles.sectionTitle}>Service Information</Text></View>
            <EarnRow label="Category" value={selectedEarning.serviceCategory} />
            <EarnRow label="Description" value={selectedEarning.serviceDescription} />
            <EarnRow label="Work Completed" value={selectedEarning.workCompleted} />
          </View>

          <View style={styles.card}>
            <View style={styles.secHead}><Wallet size={15} color={COLORS.primary} strokeWidth={1.75} /><Text style={styles.sectionTitle}>Earning Breakdown</Text></View>
            <EarnRow label="Customer Service Amount" value={`₹${selectedEarning.customerTotalAmount}`} />
            <EarnRow label="Technician Gross Earning" value={`₹${selectedEarning.grossEarning}`} />
            <EarnRow label="Commission Deduction" value={`-₹${selectedEarning.commissionDeduction}`} />
            <EarnRow label="Other Deductions" value={`-₹${selectedEarning.otherDeductions}`} />
            <EarnRow label="Final Technician Net Earning" value={`₹${selectedEarning.netEarning}`} highlight />
          </View>

          <View style={styles.card}>
            <View style={styles.secHead}><Landmark size={15} color={COLORS.primary} strokeWidth={1.75} /><Text style={styles.sectionTitle}>Payment Information</Text></View>
            <EarnRow label="Payment Status" value={selectedEarning.paymentStatus} />
            <EarnRow label="Payout Amount" value={`₹${selectedEarning.netEarning}`} />
            {isPaid ? (
              <>
                <EarnRow label="Payment Date" value={selectedEarning.paymentDate} />
                <EarnRow label="Transaction ID" value={selectedEarning.transactionId} />
                <EarnRow label="Payment Reference" value={selectedEarning.paymentReference} />
                <EarnRow label="Payout Method" value={selectedEarning.payoutMethod} />
              </>
            ) : (
              <EarnRow label="Expected Payout" value={selectedEarning.expectedPayoutDate || 'Pending processing'} />
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Earnings &amp; Payouts</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* 4 Summary Cards */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>₹{totalNet.toLocaleString('en-IN')}</Text>
            <Text style={styles.kpiLabel}>Total Earnings</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiValue, { color: COLORS.success }]}>₹{paidAmount.toLocaleString('en-IN')}</Text>
            <Text style={styles.kpiLabel}>Paid Amount</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiValue, { color: '#D97706' }]}>₹{pendingAmount.toLocaleString('en-IN')}</Text>
            <Text style={styles.kpiLabel}>Pending Amount</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiValue}>{earnings.length}</Text>
            <Text style={styles.kpiLabel}>Completed Jobs</Text>
          </View>
        </View>

        {/* Financial Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Earnings Summary</Text>
          <EarnRow label="Total Gross Earnings" value={`₹${totalGross.toLocaleString('en-IN')}`} />
          <EarnRow label="Total Deductions" value={`-₹${totalDeductions.toLocaleString('en-IN')}`} />
          <EarnRow label="Total Net Earnings" value={`₹${totalNet.toLocaleString('en-IN')}`} highlight />
          <EarnRow label="Total Amount Received" value={`₹${paidAmount.toLocaleString('en-IN')}`} />
          <EarnRow label="Total Pending Payout" value={`₹${pendingAmount.toLocaleString('en-IN')}`} />
        </View>

        {/* Filters & Search */}
        <Text style={styles.sectionTitle}>Earnings History</Text>
        <View style={styles.searchRow}>
          <Search size={16} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Job ID..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {['All', 'Paid', 'Pending'].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, statusFilter === s && styles.chipActive]}
              onPress={() => setStatusFilter(s)}
            >
              <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
          {['Today', 'This Week', 'This Month'].map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, dateFilter === d && styles.chipActive]}
              onPress={() => setDateFilter(dateFilter === d ? 'All' : d)}
            >
              <Text style={[styles.chipText, dateFilter === d && styles.chipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.cardSub}>No earning records found.</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const isPaid = item.paymentStatus === 'Paid';
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
                onPress={() => setSelectedEarning(item)}
                activeOpacity={0.85}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>#{item.jobId} • {item.serviceType}</Text>
                  <Text style={styles.cardSub}>{item.completionDate}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: isPaid ? COLORS.success : '#D97706' }}>
                    ₹{item.netEarning}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: isPaid ? COLORS.success : '#D97706', marginTop: 2 }}>
                    {item.paymentStatus}
                  </Text>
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
  header: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 6 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  cardSub: { fontSize: 12, color: COLORS.textSecondary },
  toggleBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  toggleText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  slotTime: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  earnBanner: { backgroundColor: COLORS.primary, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiBox: { width: '48.2%', backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  kpiValue: { fontSize: 18, fontWeight: '900', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2, fontWeight: '600' },
  earnRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 12 },
  earnLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  earnValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '700', flex: 1, textAlign: 'right' },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 24, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  detailHeader: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  detailTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
});
