import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { BrandGradientButton } from './BrandButton';
import { ThemeTokens } from '../theme/tokens';
import {
  FUEL_TYPES,
  FuelType,
  INTAKE_CHANNELS,
  NCB_SLABS,
  PLAN_TYPES,
  POLICY_TYPES,
  PlanType,
  PolicyType,
} from '../types/insurance';

export interface NewLeadFormState {
  customerName: string;
  phone: string;
  regNumber: string;
  carMake: string;
  carModel: string;
  carVariant: string;
  fuelType: FuelType;
  regYear: string;
  rtoCode: string;
  policyType: PolicyType;
  previousExpiryDate: string;
  planType: PlanType;
  claimMadeLastYear: boolean;
  ncbPercent: string;
  source: string;
  lockedRewardAmount: string;
  referrerName: string;
  referrerGarage: string;
  referrerPhone: string;
  notes: string;
}

interface NewLeadModalProps {
  visible: boolean;
  theme: ThemeTokens;
  form: NewLeadFormState;
  submitting?: boolean;
  onChange: React.Dispatch<React.SetStateAction<NewLeadFormState>>;
  onClose: () => void;
  onSubmit: () => void;
}

export const NewLeadModal: React.FC<NewLeadModalProps> = ({
  visible,
  theme,
  form,
  submitting = false,
  onChange,
  onClose,
  onSubmit,
}) => {
  const inputStyle = [
    styles.input,
    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
  ];
  const isTechReferral = form.source === 'Technician Referral';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={[styles.header, { backgroundColor: theme.brand }]}>
            <Text style={styles.headerTitle}>New Insurance Lead</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={22} color="#FFFFFF" strokeWidth={1.75} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
            <Text style={[styles.sectionTag, { color: theme.brand }]}>Customer & Vehicle</Text>

            <Text style={[styles.label, { color: theme.textMuted }]}>Customer Name *</Text>
            <TextInput
              value={form.customerName}
              onChangeText={v => onChange(f => ({ ...f, customerName: v }))}
              placeholder="e.g. Karthik Subramanian"
              placeholderTextColor={theme.textSubtle}
              style={inputStyle}
            />

            <View style={styles.rowGap}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>10-Digit Mobile *</Text>
                <TextInput
                  value={form.phone}
                  onChangeText={v => onChange(f => ({ ...f, phone: v.replace(/\D/g, '').slice(0, 10) }))}
                  keyboardType="phone-pad"
                  placeholder="9845123409"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Reg Number / New Car *</Text>
                <TextInput
                  value={form.regNumber}
                  onChangeText={v => {
                    const upper = v.toUpperCase();
                    onChange(f => ({
                      ...f,
                      regNumber: upper,
                      rtoCode: upper.length >= 5 && !f.rtoCode ? upper.slice(0, 5) : f.rtoCode,
                    }));
                  }}
                  autoCapitalize="characters"
                  placeholder="KA-03-MN-4410"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
            </View>

            <View style={styles.rowGap}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Make *</Text>
                <TextInput
                  value={form.carMake}
                  onChangeText={v => onChange(f => ({ ...f, carMake: v }))}
                  placeholder="Hyundai"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Model *</Text>
                <TextInput
                  value={form.carModel}
                  onChangeText={v => onChange(f => ({ ...f, carModel: v }))}
                  placeholder="Creta"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
            </View>

            <View style={styles.rowGap}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Variant</Text>
                <TextInput
                  value={form.carVariant}
                  onChangeText={v => onChange(f => ({ ...f, carVariant: v }))}
                  placeholder="SX 1.5 IVT"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Reg Year</Text>
                <TextInput
                  value={form.regYear}
                  onChangeText={v => onChange(f => ({ ...f, regYear: v.replace(/\D/g, '').slice(0, 4) }))}
                  keyboardType="numeric"
                  placeholder="2023"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>RTO Code</Text>
                <TextInput
                  value={form.rtoCode}
                  onChangeText={v => onChange(f => ({ ...f, rtoCode: v.toUpperCase().slice(0, 10) }))}
                  autoCapitalize="characters"
                  placeholder="KA-03"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>Fuel Type</Text>
            <View style={styles.wrapRow}>
              {FUEL_TYPES.map(ft => {
                const active = form.fuelType === ft;
                return (
                  <TouchableOpacity
                    key={ft}
                    onPress={() => onChange(f => ({ ...f, fuelType: ft }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brand : theme.surfaceAlt,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ft}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionTag, { color: theme.brand, marginTop: 14 }]}>Policy & NCB Details</Text>

            <Text style={[styles.label, { color: theme.textMuted }]}>Policy Type</Text>
            <View style={styles.wrapRow}>
              {POLICY_TYPES.map(pt => {
                const active = form.policyType === pt;
                return (
                  <TouchableOpacity
                    key={pt}
                    onPress={() => onChange(f => ({ ...f, policyType: pt }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brand : theme.surfaceAlt,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{pt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>Desired Plan Type</Text>
            <View style={styles.wrapRow}>
              {PLAN_TYPES.map(pl => {
                const active = form.planType === pl;
                return (
                  <TouchableOpacity
                    key={pl}
                    onPress={() => onChange(f => ({ ...f, planType: pl }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brand : theme.surfaceAlt,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{pl}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>Previous Expiry Date (YYYY-MM-DD)</Text>
            <TextInput
              value={form.previousExpiryDate}
              onChangeText={v => onChange(f => ({ ...f, previousExpiryDate: v }))}
              placeholder="2026-12-30"
              placeholderTextColor={theme.textSubtle}
              style={inputStyle}
            />

            <View style={[styles.switchRow, { borderColor: theme.border }]}>
              <Text style={[styles.switchLabel, { color: theme.text }]}>Claim Made Last Year (resets NCB)</Text>
              <Switch
                value={form.claimMadeLastYear}
                onValueChange={v =>
                  onChange(f => ({ ...f, claimMadeLastYear: v, ncbPercent: v ? '0' : f.ncbPercent }))
                }
              />
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>Eligible NCB %</Text>
            <View style={styles.wrapRow}>
              {NCB_SLABS.map(slab => {
                const active = form.ncbPercent === slab;
                const disabled = form.claimMadeLastYear && slab !== '0';
                return (
                  <TouchableOpacity
                    key={slab}
                    disabled={disabled}
                    onPress={() => onChange(f => ({ ...f, ncbPercent: slab }))}
                    style={[
                      styles.chip,
                      {
                        opacity: disabled ? 0.45 : 1,
                        backgroundColor: active ? theme.brand : theme.surfaceAlt,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>
                      {slab}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionTag, { color: theme.brand, marginTop: 14 }]}>Intake Channel & Referral</Text>

            <Text style={[styles.label, { color: theme.textMuted }]}>Intake Channel</Text>
            <View style={styles.wrapRow}>
              {INTAKE_CHANNELS.map(ch => {
                const active = form.source === ch;
                return (
                  <TouchableOpacity
                    key={ch}
                    onPress={() => onChange(f => ({ ...f, source: ch }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brand : theme.surfaceAlt,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ch}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {(isTechReferral || form.source === 'Service-to-Insurance') ? (
              <View style={{ marginTop: 6 }}>
                <View style={styles.rowGap}>
                  <View style={styles.flex1}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>Referrer / Advisor Name</Text>
                    <TextInput
                      value={form.referrerName}
                      onChangeText={v => onChange(f => ({ ...f, referrerName: v }))}
                      placeholder="Rajesh Kumar"
                      placeholderTextColor={theme.textSubtle}
                      style={inputStyle}
                    />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>Locked Reward (INR)</Text>
                    <TextInput
                      value={form.lockedRewardAmount}
                      onChangeText={v => onChange(f => ({ ...f, lockedRewardAmount: v.replace(/\D/g, '') }))}
                      keyboardType="numeric"
                      placeholder="400"
                      placeholderTextColor={theme.textSubtle}
                      style={inputStyle}
                    />
                  </View>
                </View>
                <View style={styles.rowGap}>
                  <View style={styles.flex1}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>Workshop / Garage Name</Text>
                    <TextInput
                      value={form.referrerGarage}
                      onChangeText={v => onChange(f => ({ ...f, referrerGarage: v }))}
                      placeholder="FIC Hub Indiranagar"
                      placeholderTextColor={theme.textSubtle}
                      style={inputStyle}
                    />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>Technician Mobile</Text>
                    <TextInput
                      value={form.referrerPhone}
                      onChangeText={v => onChange(f => ({ ...f, referrerPhone: v.replace(/\D/g, '').slice(0, 10) }))}
                      keyboardType="phone-pad"
                      placeholder="9845601122"
                      placeholderTextColor={theme.textSubtle}
                      style={inputStyle}
                    />
                  </View>
                </View>
              </View>
            ) : null}

            <Text style={[styles.label, { color: theme.textMuted }]}>Supervisor Verification Notes</Text>
            <TextInput
              value={form.notes}
              onChangeText={v => onChange(f => ({ ...f, notes: v }))}
              placeholder="Preferred covers, callback slot, inspection notes..."
              placeholderTextColor={theme.textSubtle}
              multiline
              style={[inputStyle, styles.multiline]}
            />

            <BrandGradientButton
              label={submitting ? 'Creating Lead...' : 'Create Insurance Lead'}
              onPress={onSubmit}
              disabled={submitting}
              style={{ marginTop: 14 }}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, maxHeight: '92%', overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  body: { padding: 16 },
  sectionTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 4 },
  label: { fontSize: 11, fontWeight: '600', marginBottom: 4, marginTop: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, height: 42, fontSize: 13 },
  multiline: { height: 74, paddingTop: 10, textAlignVertical: 'top' },
  rowGap: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 2 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  chipText: { fontSize: 11, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1 },
  switchLabel: { fontSize: 12, fontWeight: '600', flex: 1, paddingRight: 8 },
});
