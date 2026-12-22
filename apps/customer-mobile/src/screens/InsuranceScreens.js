import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import {
  ChevronLeft,
  ShieldCheck,
  Plus,
  Car,
  Calendar,
  FileText,
  Edit3,
  Trash2,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

const INSURANCE_TYPES = ['Comprehensive', 'Third Party', 'Own Damage', 'Zero Depreciation'];

export function getInsuranceStatusInfo(expiryDateStr) {
  if (!expiryDateStr) {
    return { status: 'Not Available', days: null, color: '#64748B', bg: '#F1F5F9', label: 'Not Available' };
  }
  const expiry = new Date(expiryDateStr);
  if (Number.isNaN(expiry.getTime())) {
    return { status: 'Active', days: 180, color: COLORS.success, bg: '#ECFDF5', label: 'Active • 180 days left' };
  }
  const now = new Date();
  const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { status: 'Expired', days: 0, color: COLORS.emergency, bg: '#FEF2F2', label: 'Expired • Policy expired' };
  }
  if (diffDays <= 30) {
    return { status: 'Expiring Soon', days: diffDays, color: '#F97316', bg: '#FFF7ED', label: `Expiring Soon • ${diffDays} days left` };
  }
  return { status: 'Active', days: diffDays, color: COLORS.success, bg: '#ECFDF5', label: `Active • ${diffDays} days left` };
}

export function InsuranceDashboardScreen({
  policies,
  onBack,
  onAddPress,
  onViewDetails,
}) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Insurance</Text>
        <TouchableOpacity onPress={onAddPress} style={styles.addHeaderBtn}>
          <Plus size={16} color={COLORS.white} strokeWidth={2.2} />
          <Text style={styles.addHeaderText}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.subtitle}>Manage your vehicle insurance details.</Text>

        {policies.length === 0 ? (
          <View style={styles.emptyCard}>
            <ShieldCheck size={48} color="#F97316" strokeWidth={1.75} />
            <Text style={styles.emptyTitle}>No Insurance Added Yet</Text>
            <Text style={styles.emptySub}>
              Add your vehicle insurance details to keep track of your policy.
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={onAddPress}>
              <Text style={styles.primaryBtnText}>Add Insurance</Text>
            </TouchableOpacity>
          </View>
        ) : (
          policies.map((p) => {
            const info = getInsuranceStatusInfo(p.expiryDate);
            return (
              <View key={p.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.iconBox}>
                    <ShieldCheck size={22} color="#9333EA" strokeWidth={1.9} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.providerText}>{p.provider}</Text>
                    <Text style={styles.vehicleText}>
                      {p.vehicleReg} • {p.vehicleModel}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: info.bg }]}>
                    <Text style={[styles.statusText, { color: info.color }]}>{info.status}</Text>
                  </View>
                </View>

                <View style={styles.metaBox}>
                  <Text style={styles.metaLine}>Policy: {p.policyNumber} • {p.insuranceType}</Text>
                  <Text style={styles.metaLine}>
                    Valid: {p.startDate} → {p.expiryDate}
                  </Text>
                  <Text style={[styles.metaLine, { color: info.color, fontWeight: '700' }]}>
                    {info.label}
                  </Text>
                </View>

                <TouchableOpacity style={styles.viewBtn} onPress={() => onViewDetails(p)}>
                  <Text style={styles.viewBtnText}>View Details</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

export function AddInsuranceScreen({ vehicles = [], initialPolicy = null, onBack, onSave }) {
  const [selectedVehicle, setSelectedVehicle] = useState(
    vehicles.find((v) => v.reg === initialPolicy?.vehicleReg) || vehicles[0] || null
  );
  const [provider, setProvider] = useState(initialPolicy?.provider || '');
  const [policyNumber, setPolicyNumber] = useState(initialPolicy?.policyNumber || '');
  const [insuranceType, setInsuranceType] = useState(initialPolicy?.insuranceType || 'Comprehensive');
  const [startDate, setStartDate] = useState(initialPolicy?.startDate || '2026-01-01');
  const [expiryDate, setExpiryDate] = useState(initialPolicy?.expiryDate || '2027-01-01');
  const [premium, setPremium] = useState(initialPolicy?.premium ? String(initialPolicy.premium) : '');
  const [agentName, setAgentName] = useState(initialPolicy?.agentName || '');
  const [agentContact, setAgentContact] = useState(initialPolicy?.agentContact || '');

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) return;
    if (!selectedVehicle) {
      Alert.alert('Validation', 'Please select a vehicle first.');
      return;
    }
    if (!provider.trim() || !policyNumber.trim() || !startDate.trim() || !expiryDate.trim()) {
      Alert.alert('Validation', 'Please fill in Provider, Policy Number, Start Date, and Expiry Date.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        id: initialPolicy?.id || '',
        vehicleId: selectedVehicle._id || selectedVehicle.id,
        vehicleReg: selectedVehicle.reg,
        vehicleModel: `${selectedVehicle.brand} ${selectedVehicle.model}`.trim(),
        provider: provider.trim(),
        policyNumber: policyNumber.trim().toUpperCase(),
        insuranceType,
        startDate: startDate.trim(),
        expiryDate: expiryDate.trim(),
        premium: premium.trim() || '0',
        agentName: agentName.trim(),
        agentContact: agentContact.trim(),
      });
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save insurance request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{initialPolicy ? 'Edit Insurance' : 'Add Insurance'}</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formCard}>
          <Text style={styles.label}>Select Vehicle *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginVertical: 4 }}>
            {vehicles.map((v) => {
              const active = selectedVehicle?.id === v.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => setSelectedVehicle(v)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{v.reg}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>Insurance Provider Name *</Text>
          <TextInput
            style={styles.input}
            value={provider}
            onChangeText={setProvider}
            placeholder="e.g. HDFC ERGO, ICICI Lombard"
            placeholderTextColor={COLORS.textSecondary}
          />

          <Text style={styles.label}>Policy Number *</Text>
          <TextInput
            style={styles.input}
            value={policyNumber}
            onChangeText={setPolicyNumber}
            placeholder="e.g. POL-2026-7890"
            autoCapitalize="characters"
            placeholderTextColor={COLORS.textSecondary}
          />

          <Text style={styles.label}>Insurance Type</Text>
          <View style={styles.chipWrap}>
            {INSURANCE_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setInsuranceType(t)}
                style={[styles.chip, insuranceType === t && styles.chipActive]}
              >
                <Text style={[styles.chipText, insuranceType === t && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Policy Start Date (YYYY-MM-DD) *</Text>
          <TextInput style={styles.input} value={startDate} onChangeText={setStartDate} placeholder="2026-01-01" />

          <Text style={styles.label}>Policy Expiry Date (YYYY-MM-DD) *</Text>
          <TextInput style={styles.input} value={expiryDate} onChangeText={setExpiryDate} placeholder="2027-01-01" />

          <Text style={styles.label}>Premium Amount (₹)</Text>
          <TextInput
            style={styles.input}
            value={premium}
            onChangeText={setPremium}
            keyboardType="number-pad"
            placeholder="e.g. 12500"
            placeholderTextColor={COLORS.textSecondary}
          />

          <Text style={styles.label}>Agent Name (Optional)</Text>
          <TextInput style={styles.input} value={agentName} onChangeText={setAgentName} placeholder="Optional" placeholderTextColor={COLORS.textSecondary} />

          <Text style={styles.label}>Agent Contact (Optional)</Text>
          <TextInput style={styles.input} value={agentContact} onChangeText={setAgentContact} keyboardType="phone-pad" placeholder="Optional" placeholderTextColor={COLORS.textSecondary} />

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity style={[styles.cancelBtn, { flex: 1 }]} onPress={onBack}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1.5, marginTop: 0 }]} onPress={handleSave}>
              <Text style={styles.primaryBtnText}>Save Insurance</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function InsuranceDetailsScreen({ policy, onBack, onEdit, onDelete }) {
  if (!policy) return null;
  const info = getInsuranceStatusInfo(policy.expiryDate);

  const confirmDelete = () => {
    Alert.alert('Delete Insurance?', `Remove policy ${policy.policyNumber}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(policy.id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Insurance Details</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.iconBox}>
              <ShieldCheck size={24} color="#9333EA" strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.providerText}>{policy.provider}</Text>
              <Text style={styles.vehicleText}>{policy.policyNumber}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: info.bg }]}>
              <Text style={[styles.statusText, { color: info.color }]}>{info.status}</Text>
            </View>
          </View>

          <View style={styles.metaBox}>
            <Text style={styles.metaLine}>Vehicle: {policy.vehicleReg} ({policy.vehicleModel})</Text>
            <Text style={styles.metaLine}>Type: {policy.insuranceType}</Text>
            <Text style={styles.metaLine}>Start Date: {policy.startDate}</Text>
            <Text style={styles.metaLine}>Expiry Date: {policy.expiryDate}</Text>
            <Text style={styles.metaLine}>Premium: ₹{policy.premium || '0'}</Text>
            <Text style={[styles.metaLine, { color: info.color, fontWeight: '700' }]}>{info.label}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            <TouchableOpacity style={[styles.viewBtn, { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6 }]} onPress={() => onEdit(policy)}>
              <Edit3 size={15} color={COLORS.navy} strokeWidth={2} />
              <Text style={styles.viewBtnText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.deleteBtn, { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6 }]} onPress={confirmDelete}>
              <Trash2 size={15} color={COLORS.emergency} strokeWidth={2} />
              <Text style={[styles.viewBtnText, { color: COLORS.emergency }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFDF9' },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#F3E8D8', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  addHeaderBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F97316', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  addHeaderText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  scroll: { padding: 16, gap: 12, paddingBottom: 28 },
  subtitle: { fontSize: 13, color: COLORS.textSecondary },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 24, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#F3E8D8' },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
  card: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F3E8D8', gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FAF5FF', alignItems: 'center', justifyContent: 'center' },
  providerText: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  vehicleText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '800' },
  metaBox: { gap: 4, borderTopWidth: 1, borderTopColor: '#F3E8D8', paddingTop: 8 },
  metaLine: { fontSize: 12, color: COLORS.textSecondary },
  viewBtn: { borderWidth: 1, borderColor: '#F3E8D8', borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: '#FFFDF9' },
  viewBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  deleteBtn: { borderWidth: 1, borderColor: '#FECACA', borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: '#FEF2F2' },
  primaryBtn: { backgroundColor: '#F97316', borderRadius: 24, paddingVertical: 14, alignItems: 'center', paddingHorizontal: 20 },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  formCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#F3E8D8', gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 },
  input: { backgroundColor: '#FFFDF9', borderWidth: 1, borderColor: '#F3E8D8', borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 14, color: COLORS.textPrimary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: '#F3E8D8', backgroundColor: '#FFFDF9' },
  chipActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  chipTextActive: { color: COLORS.white },
  cancelBtn: { borderRadius: 24, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#F3E8D8', backgroundColor: COLORS.white },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
});
