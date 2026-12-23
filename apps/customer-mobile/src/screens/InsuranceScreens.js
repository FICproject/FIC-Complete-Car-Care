import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Modal,
  NativeModules,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {
  ChevronLeft,
  ShieldCheck,
  Plus,
  Car,
  ChevronDown,
  CheckSquare,
  Square,
  Download,
  CreditCard,
  FileText,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  X,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import CustomAlertModal from '../components/CustomAlertModal';
import { getAuthToken, getInsuranceDocumentUrl } from '../services/api';
import {
  CAR_BRANDS,
  CUSTOMER_FUEL_TYPES,
  CUSTOMER_POLICY_TYPES,
  CUSTOMER_PLAN_TYPES,
  CUSTOMER_NCB_SLABS,
  LEAD_STATUS_META,
  getInsuranceStatusInfo,
  getLeadDisplayFields,
} from '../shared';

export { LEAD_STATUS_META, getInsuranceStatusInfo };

async function triggerPolicyDownload(lead, showAlert) {
  const { fileName } = getLeadDisplayFields(lead);
  const leadId = lead?._id || lead?.id;
  if (!leadId) {
    showAlert('Unavailable', 'Policy record ID is missing.');
    return;
  }
  const url = getInsuranceDocumentUrl(leadId);
  const token = getAuthToken() || '';
  const mimeType = lead?.policyDocumentMimeType || 'application/pdf';

  if (
    Platform.OS === 'android' &&
    typeof NativeModules?.CccpNotification?.downloadPolicyDocument === 'function'
  ) {
    try {
      await NativeModules.CccpNotification.downloadPolicyDocument(url, token, fileName, mimeType);
      showAlert(
        'Download Started',
        `${fileName} is downloading to your phone's Downloads folder. Check your notification bar when complete.`
      );
      return;
    } catch (err) {
      showAlert('Download Failed', err?.message || 'Unable to start policy PDF download.');
      return;
    }
  }

  showAlert(
    'Policy Ready',
    `Please rebuild the latest Android app to download ${fileName} directly, or download it from your Customer Website dashboard.`
  );
}

function DropdownModal({ visible, title, options, selectedValue, onSelect, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.dropdownCard}>
          <View style={styles.dropdownHeader}>
            <Text style={styles.dropdownTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color="#475569" strokeWidth={2} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
            {options.map((opt) => {
              const value = typeof opt === 'object' ? opt.value : opt;
              const label = typeof opt === 'object' ? opt.label : String(opt);
              const active = String(selectedValue) === String(value);
              return (
                <TouchableOpacity
                  key={String(value)}
                  onPress={() => {
                    onSelect(value);
                    onClose();
                  }}
                  style={[styles.dropdownOption, active && styles.dropdownOptionActive]}
                >
                  <Text style={[styles.dropdownOptionText, active && styles.dropdownOptionTextActive]}>
                    {label}
                  </Text>
                  {active ? <CheckCircle2 size={16} color="#F5820D" strokeWidth={2} /> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function PayInsuranceModal({ visible, lead, onClose, onConfirmPay }) {
  const [method, setMethod] = useState('UPI');
  const [paying, setPaying] = useState(false);
  if (!lead) return null;
  const { premium, carTitle, regNo } = getLeadDisplayFields(lead);

  const handlePay = async () => {
    if (paying) return;
    setPaying(true);
    try {
      await onConfirmPay(lead, method);
      onClose();
    } finally {
      setPaying(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.creamModal}>
          <Text style={styles.creamTitle}>Complete Insurance Payment</Text>
          <Text style={styles.creamSub}>
            {carTitle} ({regNo}) • Payable Amount: ₹{premium.toLocaleString('en-IN')}
          </Text>

          <Text style={styles.label}>Select Payment Method</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 14 }}>
            {['UPI', 'Card', 'Net Banking'].map((m) => {
              const active = method === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMethod(m)}
                  style={[styles.methodPill, active && styles.methodPillActive]}
                >
                  <Text style={[styles.methodPillText, active && styles.methodPillTextActive]}>{m}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity style={styles.creamCancelBtn} onPress={onClose} disabled={paying}>
              <Text style={styles.creamCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.payActionBtn, { flex: 1.4 }]} onPress={handlePay} disabled={paying}>
              <Text style={styles.payActionText}>{paying ? 'Processing...' : `Pay ₹${premium.toLocaleString('en-IN')}`}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function InsuranceDashboardScreen({
  policies = [],
  onBack,
  onAddPress,
  onViewDetails,
  onPayNow,
  onRefresh,
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const showAlert = (title, message) => setAlertState({ visible: true, title, message });

  const handleRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleConfirmPay = async (lead, method) => {
    try {
      if (!onPayNow) throw new Error('Payment handler unavailable.');
      await onPayNow(lead._id || lead.id, method);
      showAlert(
        'Payment Completed',
        'Your payment was recorded. Our Insurance Supervisor will upload your policy PDF shortly.'
      );
    } catch (err) {
      showAlert('Payment Failed', err?.message || 'Unable to complete insurance payment.');
    }
  };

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

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 120 }]}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#F5820D']} />
          ) : undefined
        }
      >
        <View style={styles.rowBetween}>
          <Text style={[styles.subtitle, { flex: 1 }]}>
            Live updates from our Insurance Supervisor desk.
          </Text>
          {onRefresh ? (
            <TouchableOpacity onPress={handleRefresh} style={styles.refreshBtn} disabled={refreshing}>
              <RefreshCw size={13} color={COLORS.navy} strokeWidth={2} />
              <Text style={styles.refreshText}>{refreshing ? 'Syncing' : 'Refresh'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {policies.length === 0 ? (
          <View style={styles.emptyCard}>
            <ShieldCheck size={48} color="#F5820D" strokeWidth={1.75} />
            <Text style={styles.emptyTitle}>No Insurance Requests Yet</Text>
            <Text style={styles.emptySub}>
              Submit your car insurance details so our Insurance Supervisor can share quotes and issue your policy here.
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={onAddPress}>
              <Text style={styles.primaryBtnText}>Submit Car Insurance Details</Text>
            </TouchableOpacity>
          </View>
        ) : (
          policies.map((p) => {
            const info = getLeadDisplayFields(p);
            return (
              <View key={p.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.iconBox}>
                    <ShieldCheck size={22} color="#1D4ED8" strokeWidth={1.9} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.leadCodeLine}>
                      {p.leadCode || p.id} {info.regNo ? `• ${info.regNo}` : ''}
                    </Text>
                    <Text style={styles.providerText}>{info.carTitle}</Text>
                    <Text style={styles.vehicleText}>
                      {p.policyType || 'Renewal'} • {p.planType || p.insuranceType || 'Comprehensive'}
                      {p.fuelType ? ` • ${p.fuelType}` : ''}
                      {p.ncbPercent !== undefined ? ` • NCB ${p.ncbPercent}%` : ''}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.statusBanner,
                    { backgroundColor: info.meta.bg, borderColor: info.meta.border },
                  ]}
                >
                  <Text style={[styles.statusBannerText, { color: info.meta.color }]}>
                    {info.meta.label}
                  </Text>
                </View>

                <View style={styles.metaGrid}>
                  <View style={styles.metaCell}>
                    <Text style={styles.metaKey}>Policy Number</Text>
                    <Text style={styles.metaVal} numberOfLines={1}>
                      {info.policyNo || 'Pending Issuance'}
                    </Text>
                  </View>
                  <View style={styles.metaCell}>
                    <Text style={styles.metaKey}>Policy Valid Until</Text>
                    <Text style={styles.metaVal}>{info.validUntil || 'Pending'}</Text>
                  </View>
                  <View style={styles.metaCell}>
                    <Text style={styles.metaKey}>Final Payable</Text>
                    <Text style={styles.metaVal}>
                      {info.premium > 0 ? `₹${info.premium.toLocaleString('en-IN')}` : 'Awaiting Quote'}
                    </Text>
                  </View>
                  <View style={styles.metaCell}>
                    <Text style={styles.metaKey}>IDV</Text>
                    <Text style={styles.metaVal}>
                      {info.idv > 0 ? `₹${info.idv.toLocaleString('en-IN')}` : 'Pending'}
                    </Text>
                  </View>
                </View>

                {info.canPayNow && (
                  <TouchableOpacity
                    style={styles.payActionBtn}
                    onPress={() => setPayTarget(p)}
                  >
                    <CreditCard size={16} color="#FFFFFF" strokeWidth={2} />
                    <Text style={styles.payActionText}>
                      Pay ₹{info.premium.toLocaleString('en-IN')} Now
                    </Text>
                  </TouchableOpacity>
                )}

                {info.canDownloadPolicy && (
                  <TouchableOpacity
                    style={styles.downloadPolicyBtn}
                    onPress={() => triggerPolicyDownload(p, showAlert)}
                  >
                    <Download size={16} color="#FFFFFF" strokeWidth={2} />
                    <Text style={styles.downloadPolicyText}>Download Policy PDF</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.viewBtn} onPress={() => onViewDetails(p)}>
                  <Text style={styles.viewBtnText}>View Details</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      <PayInsuranceModal
        visible={Boolean(payTarget)}
        lead={payTarget}
        onClose={() => setPayTarget(null)}
        onConfirmPay={handleConfirmPay}
      />

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </View>
  );
}

export function AddInsuranceScreen({
  user = null,
  vehicles = [],
  onBack,
  onSave,
}) {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(
    String(user?.phone || user?.mobile || '').replace(/\D/g, '').slice(-10)
  );
  const [regNumber, setRegNumber] = useState('');
  const [carMake, setCarMake] = useState('');
  const [carModel, setCarModel] = useState('');
  const [carVariant, setCarVariant] = useState('');
  const [fuelType, setFuelType] = useState('Petrol');
  const [regYear, setRegYear] = useState(String(new Date().getFullYear()));
  const [rtoCode, setRtoCode] = useState('');
  const [policyType, setPolicyType] = useState('Renewal');
  const [previousExpiryDate, setPreviousExpiryDate] = useState('');
  const [planType, setPlanType] = useState('Zero-Dep');
  const [claimMadeLastYear, setClaimMadeLastYear] = useState(false);
  const [ncbPercent, setNcbPercent] = useState(25);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeDropdown, setActiveDropdown] = useState(null); // 'brand' | 'fuel' | 'policyType' | 'planType' | 'ncb'
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '', onConfirm: null });
  const showAlert = (title, message, onConfirm = null) => setAlertState({ visible: true, title, message, onConfirm });

  const handleQuickFillVehicle = (v) => {
    const reg = String(v.regNumber || v.reg || '').toUpperCase();
    setRegNumber(reg);
    const makeVal = v.brand || v.make || '';
    setCarMake(CAR_BRANDS.includes(makeVal) ? makeVal : makeVal || '');
    setCarModel(v.model || '');
    setCarVariant(v.variant || '');
    const fuelVal = v.fuelType || v.fuel || 'Petrol';
    setFuelType(CUSTOMER_FUEL_TYPES.includes(fuelVal) ? fuelVal : 'Petrol');
    if (v.year) setRegYear(String(v.year));
    const compact = reg.replace(/[^A-Z0-9]/g, '');
    if (compact.length >= 4) {
      setRtoCode(`${compact.slice(0, 2)}-${compact.slice(2, 4)}`);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(0, 10);
    const cleanReg = regNumber.trim().toUpperCase();
    if (cleanName.length < 2) {
      showAlert('Validation', 'Please enter a valid Customer Name (minimum 2 characters).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      showAlert('Validation', 'Please enter a valid 10-digit Mobile Number starting with 6–9.');
      return;
    }
    if (cleanReg.length < 3) {
      showAlert('Validation', 'Please enter your Registration Number (or NEW CAR).');
      return;
    }
    if (!carMake.trim()) {
      showAlert('Validation', 'Please select your car Make / Brand.');
      return;
    }
    if (!carModel.trim()) {
      showAlert('Validation', 'Please enter your car Model.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        customerName: cleanName,
        customerPhone: cleanPhone,
        vehicleRegNo: cleanReg,
        carMake: carMake.trim(),
        carModel: carModel.trim(),
        carVariant: carVariant.trim(),
        fuelType,
        regYear: Number(regYear) || new Date().getFullYear(),
        rtoCode: rtoCode.trim().toUpperCase(),
        policyType,
        previousExpiryDate: previousExpiryDate.trim(),
        planType,
        claimMadeLastYear,
        ncbPercent: claimMadeLastYear ? 0 : ncbPercent,
        notes: notes.trim(),
        source: 'Customer Mobile App',
      });
    } catch (err) {
      showAlert('Submission Failed', err?.message || 'Unable to submit insurance request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Submit Car Insurance Details</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 140 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formBanner}>
          <Text style={styles.formBannerTitle}>Submit Car Insurance Details</Text>
          <Text style={styles.formBannerSub}>
            Enter your car and policy information so our Insurance Supervisor can share partner quotes and issue your policy.
          </Text>
        </View>

        {vehicles.length > 0 && (
          <View style={styles.quickFillCard}>
            <Text style={styles.quickFillTitle}>Quick-fill from your saved garage:</Text>
            <View style={styles.chipWrap}>
              {vehicles.map((v) => (
                <TouchableOpacity
                  key={v.id || v.reg}
                  onPress={() => handleQuickFillVehicle(v)}
                  style={styles.garagePill}
                >
                  <Car size={14} color="#E5091B" strokeWidth={1.75} />
                  <Text style={styles.garagePillText}>
                    {[v.brand || v.make, v.model].filter(Boolean).join(' ')} ({v.regNumber || v.reg})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={styles.label}>Customer Name *</Text>
          <TextInput
            style={styles.input}
            value={customerName}
            onChangeText={(t) => setCustomerName(t.replace(/[^a-zA-Z\s]/g, ''))}
            placeholder="e.g. Karthik Subramanian"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>10-Digit Mobile Number *</Text>
          <TextInput
            style={styles.input}
            value={customerPhone}
            onChangeText={(t) => setCustomerPhone(t.replace(/\D/g, '').slice(0, 10))}
            keyboardType="phone-pad"
            maxLength={10}
            placeholder="e.g. 9845123409"
            placeholderTextColor="#94A3B8"
          />

          <View style={styles.sectionDivider} />
          <Text style={styles.sectionHeading}>VEHICLE IDENTIFICATION</Text>

          <Text style={styles.label}>Reg Number / New Car *</Text>
          <TextInput
            style={styles.input}
            value={regNumber}
            onChangeText={(val) => {
              const up = val.toUpperCase();
              setRegNumber(up);
              const compact = up.replace(/[^A-Z0-9]/g, '');
              if (compact.length >= 4 && !rtoCode) {
                setRtoCode(`${compact.slice(0, 2)}-${compact.slice(2, 4)}`);
              }
            }}
            autoCapitalize="characters"
            placeholder="KA-03-MN-4410"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>Make *</Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setActiveDropdown('brand')}>
            <Text style={[styles.dropdownValue, !carMake && styles.dropdownPlaceholder]}>
              {carMake || 'Select Car Brand'}
            </Text>
            <ChevronDown size={18} color="#64748B" strokeWidth={1.75} />
          </TouchableOpacity>

          <Text style={styles.label}>Model *</Text>
          <TextInput
            style={styles.input}
            value={carModel}
            onChangeText={setCarModel}
            placeholder="Creta"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>Variant</Text>
          <TextInput
            style={styles.input}
            value={carVariant}
            onChangeText={setCarVariant}
            placeholder="SX 1.5 IVT"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>Fuel Type</Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setActiveDropdown('fuel')}>
            <Text style={styles.dropdownValue}>{fuelType}</Text>
            <ChevronDown size={18} color="#64748B" strokeWidth={1.75} />
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Reg Year</Text>
              <TextInput
                style={styles.input}
                value={regYear}
                onChangeText={(t) => setRegYear(t.replace(/\D/g, '').slice(0, 4))}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="2023"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>RTO</Text>
              <TextInput
                style={styles.input}
                value={rtoCode}
                onChangeText={(t) => setRtoCode(t.toUpperCase())}
                autoCapitalize="characters"
                placeholder="KA-03"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <View style={styles.sectionDivider} />
          <Text style={styles.sectionHeading}>POLICY STATUS, CLAIM HISTORY &amp; NCB</Text>

          <Text style={styles.label}>Policy Type</Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setActiveDropdown('policyType')}>
            <Text style={styles.dropdownValue}>{policyType}</Text>
            <ChevronDown size={18} color="#64748B" strokeWidth={1.75} />
          </TouchableOpacity>

          <Text style={styles.label}>Previous Expiry Date</Text>
          <TextInput
            style={styles.input}
            value={previousExpiryDate}
            onChangeText={setPreviousExpiryDate}
            placeholder="dd-mm-yyyy"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.label}>Desired Plan Type</Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setActiveDropdown('planType')}>
            <Text style={styles.dropdownValue}>{planType}</Text>
            <ChevronDown size={18} color="#64748B" strokeWidth={1.75} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxRow}
            activeOpacity={0.8}
            onPress={() => {
              const next = !claimMadeLastYear;
              setClaimMadeLastYear(next);
              if (next) setNcbPercent(0);
            }}
          >
            {claimMadeLastYear ? (
              <CheckSquare size={20} color="#0B2545" strokeWidth={2} />
            ) : (
              <Square size={20} color="#64748B" strokeWidth={1.75} />
            )}
            <Text style={styles.checkboxLabel}>
              Claim made in previous policy year (resets NCB to 0%)
            </Text>
          </TouchableOpacity>

          <Text style={styles.label}>Eligible NCB %</Text>
          <TouchableOpacity
            disabled={claimMadeLastYear}
            style={[styles.dropdownTrigger, claimMadeLastYear && { opacity: 0.55 }]}
            onPress={() => setActiveDropdown('ncb')}
          >
            <Text style={styles.dropdownValue}>
              {claimMadeLastYear ? '0% NCB' : `${ncbPercent}% NCB`}
            </Text>
            <ChevronDown size={18} color="#64748B" strokeWidth={1.75} />
          </TouchableOpacity>

          <View style={styles.sectionDivider} />
          <Text style={styles.label}>Additional Preferences / Add-on Notes (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={notes}
            onChangeText={setNotes}
            maxLength={500}
            placeholder="Preferred insurer, engine protect / RSA add-ons, or best time for supervisor call..."
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.routingHint}>
            Routed directly to the Insurance Supervisor queue upon submission.
          </Text>

          <TouchableOpacity
            style={[styles.submitRedBtn, submitting && { opacity: 0.65 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.submitRedText}>Submit Insurance Request</Text>
                <ArrowRight size={17} color="#FFFFFF" strokeWidth={2} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <DropdownModal
        visible={activeDropdown === 'brand'}
        title="Select Car Brand"
        options={CAR_BRANDS}
        selectedValue={carMake}
        onSelect={setCarMake}
        onClose={() => setActiveDropdown(null)}
      />
      <DropdownModal
        visible={activeDropdown === 'fuel'}
        title="Fuel Type"
        options={CUSTOMER_FUEL_TYPES}
        selectedValue={fuelType}
        onSelect={setFuelType}
        onClose={() => setActiveDropdown(null)}
      />
      <DropdownModal
        visible={activeDropdown === 'policyType'}
        title="Policy Type"
        options={CUSTOMER_POLICY_TYPES}
        selectedValue={policyType}
        onSelect={setPolicyType}
        onClose={() => setActiveDropdown(null)}
      />
      <DropdownModal
        visible={activeDropdown === 'planType'}
        title="Desired Plan Type"
        options={CUSTOMER_PLAN_TYPES}
        selectedValue={planType}
        onSelect={setPlanType}
        onClose={() => setActiveDropdown(null)}
      />
      <DropdownModal
        visible={activeDropdown === 'ncb'}
        title="Eligible NCB %"
        options={CUSTOMER_NCB_SLABS.map((s) => ({ value: s, label: `${s}% NCB` }))}
        selectedValue={ncbPercent}
        onSelect={(val) => setNcbPercent(Number(val))}
        onClose={() => setActiveDropdown(null)}
      />

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onConfirm={() => {
          const cb = alertState.onConfirm;
          setAlertState({ visible: false, title: '', message: '', onConfirm: null });
          if (cb) cb();
        }}
        onClose={() => setAlertState({ visible: false, title: '', message: '', onConfirm: null })}
      />
    </View>
  );
}

export function InsuranceDetailsScreen({ policy, onBack, onPayNow }) {
  const [payVisible, setPayVisible] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  if (!policy) return null;
  const info = getLeadDisplayFields(policy);
  const showAlert = (title, message) => setAlertState({ visible: true, title, message });

  const handleConfirmPay = async (lead, method) => {
    try {
      if (!onPayNow) throw new Error('Payment handler unavailable.');
      await onPayNow(lead._id || lead.id, method);
      showAlert(
        'Payment Completed',
        'Payment received successfully. Our Insurance Supervisor will upload your policy PDF soon.'
      );
    } catch (err) {
      showAlert('Payment Failed', err?.message || 'Unable to complete insurance payment.');
    }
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

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 120 }]}>
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.iconBox}>
              <ShieldCheck size={24} color="#1D4ED8" strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.leadCodeLine}>{policy.leadCode || policy.id}</Text>
              <Text style={styles.providerText}>{info.carTitle}</Text>
              <Text style={styles.vehicleText}>{info.regNo}</Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBanner,
              { backgroundColor: info.meta.bg, borderColor: info.meta.border },
            ]}
          >
            <Text style={[styles.statusBannerText, { color: info.meta.color }]}>
              {info.meta.label}
            </Text>
          </View>

          <View style={styles.detailRows}>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Policy Number</Text>
              <Text style={styles.detailVal}>{info.policyNo || 'Pending Issuance'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Insurer</Text>
              <Text style={styles.detailVal}>{policy.insurerName || policy.provider || 'CCCP Insurance Desk'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Policy Type / Plan</Text>
              <Text style={styles.detailVal}>{policy.policyType || 'Renewal'} • {policy.planType || 'Comprehensive'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Fuel / Year / RTO</Text>
              <Text style={styles.detailVal}>
                {[policy.fuelType, policy.regYear, policy.rtoCode].filter(Boolean).join(' • ') || 'N/A'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Previous Expiry</Text>
              <Text style={styles.detailVal}>{policy.previousExpiryDate || 'N/A'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Policy Valid Until</Text>
              <Text style={styles.detailVal}>{info.validUntil || 'Pending'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>IDV</Text>
              <Text style={styles.detailVal}>
                {info.idv > 0 ? `₹${info.idv.toLocaleString('en-IN')}` : 'Pending'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Final Payable Amount</Text>
              <Text style={[styles.detailVal, { color: '#F5820D' }]}>
                {info.premium > 0 ? `₹${info.premium.toLocaleString('en-IN')}` : 'Awaiting Quote'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Eligible NCB</Text>
              <Text style={styles.detailVal}>{policy.ncbPercent ?? 0}% NCB</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Payment Status</Text>
              <Text style={[styles.detailVal, { color: info.isPaid ? COLORS.success : '#EA580C' }]}>
                {info.isPaid ? 'Paid' : 'Pending'}
              </Text>
            </View>
          </View>

          {info.addons.length > 0 && (
            <View style={{ marginTop: 4 }}>
              <Text style={styles.metaKey}>Additional Plans / Add-Ons</Text>
              <View style={[styles.chipWrap, { marginTop: 6 }]}>
                {info.addons.map((addon) => (
                  <View key={addon} style={styles.addonChip}>
                    <Text style={styles.addonChipText}>{addon}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {info.isPaid && (
            <View style={styles.paidNotice}>
              <CheckCircle2 size={16} color={COLORS.success} strokeWidth={2} />
              <Text style={styles.paidNoticeText}>
                Payment Completed {policy.paymentTransactionId ? `• Ref: ${policy.paymentTransactionId}` : ''}
              </Text>
            </View>
          )}

          {info.canPayNow && (
            <TouchableOpacity style={styles.payActionBtn} onPress={() => setPayVisible(true)}>
              <CreditCard size={16} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.payActionText}>
                Pay ₹{info.premium.toLocaleString('en-IN')} Now
              </Text>
            </TouchableOpacity>
          )}

          {info.canDownloadPolicy && (
            <TouchableOpacity
              style={styles.downloadPolicyBtn}
              onPress={() => triggerPolicyDownload(policy, showAlert)}
            >
              <FileText size={16} color="#FFFFFF" strokeWidth={2} />
              <Text style={styles.downloadPolicyText}>Download Policy PDF</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <PayInsuranceModal
        visible={payVisible}
        lead={policy}
        onClose={() => setPayVisible(false)}
        onConfirmPay={handleConfirmPay}
      />

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFDF9' },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#F3E8D8', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, flex: 1, textAlign: 'center' },
  addHeaderBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F5820D', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  addHeaderText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  scroll: { padding: 16, gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  subtitle: { fontSize: 13, color: COLORS.textSecondary },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  refreshText: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 24, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#F3E8D8' },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },
  card: { backgroundColor: COLORS.white, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: '#E2E8F0', gap: 11 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconBox: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  leadCodeLine: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  providerText: { fontSize: 15, fontWeight: '800', color: '#1E293B', marginTop: 1 },
  vehicleText: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusBanner: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1, alignSelf: 'flex-start' },
  statusBannerText: { fontSize: 12, fontWeight: '800' },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', rowGap: 10 },
  metaCell: { width: '50%', paddingRight: 8 },
  metaKey: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  metaVal: { fontSize: 13, color: '#1E293B', fontWeight: '800', marginTop: 2 },
  viewBtn: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: '#FFFFFF' },
  viewBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  payActionBtn: { backgroundColor: '#E5091B', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  payActionText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  downloadPolicyBtn: { backgroundColor: '#0B2545', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  downloadPolicyText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  primaryBtn: { backgroundColor: '#F5820D', borderRadius: 24, paddingVertical: 13, alignItems: 'center', paddingHorizontal: 20 },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  formBanner: { backgroundColor: '#E5091B', borderRadius: 18, padding: 16, gap: 4 },
  formBannerTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  formBannerSub: { fontSize: 12, color: '#FFE4E6', lineHeight: 18 },
  quickFillCard: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  quickFillTitle: { fontSize: 12, fontWeight: '700', color: '#334155' },
  garagePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  garagePillText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  formCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', gap: 7 },
  sectionDivider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 10 },
  sectionHeading: { fontSize: 12, fontWeight: '800', color: '#1E293B', letterSpacing: 0.6, marginBottom: 2 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 4 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, color: '#1E293B' },
  textArea: { height: 86, paddingTop: 10 },
  dropdownTrigger: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dropdownValue: { fontSize: 14, color: '#1E293B', fontWeight: '600' },
  dropdownPlaceholder: { color: '#94A3B8', fontWeight: '400' },
  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8, marginBottom: 2 },
  checkboxLabel: { flex: 1, fontSize: 13, color: '#334155', lineHeight: 19 },
  routingHint: { fontSize: 12, color: '#64748B', marginTop: 6 },
  submitRedBtn: { backgroundColor: '#E5091B', borderRadius: 12, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 },
  submitRedText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  detailRows: { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10, gap: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  detailKey: { fontSize: 12, color: '#64748B' },
  detailVal: { fontSize: 13, fontWeight: '700', color: '#1E293B', textAlign: 'right', flex: 1, paddingLeft: 12 },
  addonChip: { backgroundColor: '#F1F5F9', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: '#E2E8F0' },
  addonChipText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  paidNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ECFDF5', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#A7F3D0' },
  paidNoticeText: { fontSize: 12, fontWeight: '700', color: '#047857', flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.52)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  dropdownCard: { width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, gap: 6 },
  dropdownHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  dropdownTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  dropdownOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  dropdownOptionActive: { backgroundColor: '#FFF7ED', borderRadius: 8 },
  dropdownOptionText: { fontSize: 14, color: '#1E293B', fontWeight: '500' },
  dropdownOptionTextActive: { color: '#F5820D', fontWeight: '800' },
  creamModal: { width: '100%', maxWidth: 360, backgroundColor: '#FAF6F0', borderRadius: 20, padding: 22, borderWidth: 1, borderColor: '#EDE4D7', gap: 6 },
  creamTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  creamSub: { fontSize: 13, color: '#475569', lineHeight: 19, marginBottom: 6 },
  creamCancelBtn: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D6CFC4', borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  creamCancelText: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  methodPill: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFFFFF' },
  methodPillActive: { borderColor: '#F5820D', backgroundColor: '#FFF7ED' },
  methodPillText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  methodPillTextActive: { color: '#F5820D' },
});
