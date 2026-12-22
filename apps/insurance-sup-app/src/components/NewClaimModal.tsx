import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { ThemeTokens } from '../theme/tokens';
import {
  ClaimStage,
  ClaimType,
  InsuranceLead,
  PARTNER_INSURERS,
} from '../types/insurance';

export interface NewClaimFormState {
  leadId?: string;
  policyNumber: string;
  insurer: string;
  customerName: string;
  phone: string;
  regNumber: string;
  vehicleSummary: string;
  claimType: ClaimType;
  incidentDate: string;
  workshop: string;
  estimatedAmount: string;
  description: string;
  stage: ClaimStage;
}

interface NewClaimModalProps {
  visible: boolean;
  theme: ThemeTokens;
  issuedPolicies: InsuranceLead[];
  form: NewClaimFormState;
  onChange: React.Dispatch<React.SetStateAction<NewClaimFormState>>;
  onClose: () => void;
  onSubmit: () => void;
}

export const NewClaimModal: React.FC<NewClaimModalProps> = ({
  visible,
  theme,
  issuedPolicies,
  form,
  onChange,
  onClose,
  onSubmit,
}) => {
  const inputStyle = [
    styles.input,
    { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
  ];

  const handlePrefill = (policy: InsuranceLead) => {
    onChange(f => ({
      ...f,
      leadId: policy.id,
      policyNumber: policy.policyNumber || '',
      insurer: policy.insurer || PARTNER_INSURERS[0],
      customerName: policy.customerName,
      phone: policy.phone,
      regNumber: policy.regNumber,
      vehicleSummary: `${policy.carMake} ${policy.carModel} ${policy.carVariant || ''} (${policy.fuelType}, ${policy.regYear})`.trim(),
    }));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={[styles.header, { backgroundColor: '#E11D48' }]}>
            <Text style={styles.headerTitle}>Log Accident / Insurance Claim</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={22} color="#FFFFFF" strokeWidth={1.75} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
            {issuedPolicies.length > 0 ? (
              <View style={{ marginBottom: 8 }}>
                <Text style={[styles.label, { color: theme.brand }]}>
                  Quick Prefill from Issued Policy Vault (Optional)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                  {issuedPolicies.map(p => (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => handlePrefill(p)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: form.leadId === p.id ? theme.brand : theme.surfaceAlt,
                          borderColor: form.leadId === p.id ? theme.brand : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: form.leadId === p.id ? '#FFFFFF' : theme.textMuted },
                        ]}
                      >
                        {p.regNumber} · {p.customerName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.rowGap}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Policy Number *</Text>
                <TextInput
                  value={form.policyNumber}
                  onChangeText={v => onChange(f => ({ ...f, policyNumber: v }))}
                  placeholder="ICICI-3001-2026-441908"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Registration Number *</Text>
                <TextInput
                  value={form.regNumber}
                  onChangeText={v => onChange(f => ({ ...f, regNumber: v.toUpperCase() }))}
                  autoCapitalize="characters"
                  placeholder="KA-03-MN-4410"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>Insurer *</Text>
            <View style={styles.wrapRow}>
              {PARTNER_INSURERS.map(ins => {
                const active = form.insurer === ins;
                return (
                  <TouchableOpacity
                    key={ins}
                    onPress={() => onChange(f => ({ ...f, insurer: ins }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? '#E11D48' : theme.surfaceAlt,
                        borderColor: active ? '#E11D48' : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ins}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.rowGap}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Customer Name *</Text>
                <TextInput
                  value={form.customerName}
                  onChangeText={v => onChange(f => ({ ...f, customerName: v }))}
                  placeholder="Customer full name"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Customer Mobile *</Text>
                <TextInput
                  value={form.phone}
                  onChangeText={v => onChange(f => ({ ...f, phone: v.replace(/\D/g, '').slice(0, 10) }))}
                  keyboardType="phone-pad"
                  placeholder="9845123409"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>Vehicle Model *</Text>
            <TextInput
              value={form.vehicleSummary}
              onChangeText={v => onChange(f => ({ ...f, vehicleSummary: v }))}
              placeholder="Hyundai Creta SX (Petrol, 2023)"
              placeholderTextColor={theme.textSubtle}
              style={inputStyle}
            />

            <Text style={[styles.label, { color: theme.textMuted }]}>Claim Type</Text>
            <View style={styles.wrapRow}>
              {(['Cashless', 'Reimbursement'] as ClaimType[]).map(ct => {
                const active = form.claimType === ct;
                return (
                  <TouchableOpacity
                    key={ct}
                    onPress={() => onChange(f => ({ ...f, claimType: ct }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? '#E11D48' : theme.surfaceAlt,
                        borderColor: active ? '#E11D48' : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{ct}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.rowGap}>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Incident Date</Text>
                <TextInput
                  value={form.incidentDate}
                  onChangeText={v => onChange(f => ({ ...f, incidentDate: v }))}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Estimated Repair Cost (INR)</Text>
                <TextInput
                  value={form.estimatedAmount}
                  onChangeText={v => onChange(f => ({ ...f, estimatedAmount: v.replace(/\D/g, '') }))}
                  keyboardType="numeric"
                  placeholder="25000"
                  placeholderTextColor={theme.textSubtle}
                  style={inputStyle}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.textMuted }]}>FIC Partner Garage</Text>
            <TextInput
              value={form.workshop}
              onChangeText={v => onChange(f => ({ ...f, workshop: v }))}
              placeholder="FIC Hub Indiranagar"
              placeholderTextColor={theme.textSubtle}
              style={inputStyle}
            />

            <Text style={[styles.label, { color: theme.textMuted }]}>Incident & Damage Description *</Text>
            <TextInput
              value={form.description}
              onChangeText={v => onChange(f => ({ ...f, description: v }))}
              placeholder="Describe impact location and damaged panels..."
              placeholderTextColor={theme.textSubtle}
              multiline
              style={[inputStyle, styles.multiline]}
            />

            <TouchableOpacity onPress={onSubmit} style={[styles.submitBtn, { backgroundColor: '#E11D48' }]}>
              <Text style={styles.submitBtnText}>Save Claim Case</Text>
            </TouchableOpacity>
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
  label: { fontSize: 11, fontWeight: '600', marginBottom: 4, marginTop: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, height: 42, fontSize: 13 },
  multiline: { height: 74, paddingTop: 10, textAlignVertical: 'top' },
  rowGap: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 2 },
  chipsRow: { gap: 8, paddingVertical: 4 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  chipText: { fontSize: 11, fontWeight: '600' },
  submitBtn: { height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
