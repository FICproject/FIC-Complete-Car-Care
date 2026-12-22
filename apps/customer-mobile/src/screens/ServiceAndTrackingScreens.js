import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, TextInput, ActivityIndicator, Linking, Modal } from 'react-native';
import {
  ChevronLeft,
  Truck,
  CheckCircle2,
  MapPin,
  Phone,
  User,
  Navigation,
  Car,
  CreditCard,
  Plus,
  Calendar as CalendarIcon,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import {
  fetchServices,
  fetchServiceCenters,
  fetchAvailableSlots,
  createPaymentOrderApi,
  verifyAdvancePaymentApi,
  normalizeBooking,
} from '../services/api';

function ScreenHeader({ title, onBack }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 34 }} />
    </View>
  );
}

export function TowingServiceScreen({ onBack, onRequestTowing }) {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Towing Service" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.illustrationBox}>
          <Truck size={68} color={COLORS.primary} strokeWidth={1.5} />
        </View>

        <Text style={styles.title}>Vehicle breakdown?{'\n'}We&apos;ll tow you to safety.</Text>

        <View style={styles.featureList}>
          {['24/7 Availability', 'Fast Response', 'Safe & Reliable'].map((item) => (
            <View key={item} style={styles.featureRow}>
              <CheckCircle2 size={18} color={COLORS.success} strokeWidth={2} />
              <Text style={styles.featureText}>{item}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={onRequestTowing}>
          <Text style={styles.primaryBtnText}>Request Towing</Text>
        </TouchableOpacity>

        <Text style={styles.subHeading}>How It Works?</Text>
        <View style={styles.stepsCard}>
          {[
            { num: '1', label: 'Request Service' },
            { num: '2', label: 'Track Technician' },
            { num: '3', label: 'Get Help' },
          ].map((st) => (
            <View key={st.num} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepNum}>{st.num}</Text>
              </View>
              <Text style={styles.stepLabel}>{st.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function LiveTrackingScreen({ activeBooking = null, onBack }) {
  const stages = [
    'Service Accepted',
    'Technician Assigned',
    'Vehicle Picked Up',
    'Service Started',
    'Service Completed',
  ];
  const rawSt = String(activeBooking?.backendStatus || activeBooking?.bookingStatus || '').toLowerCase();
  const currentStage = ['delivered', 'completed', 'qc_approved'].includes(rawSt)
    ? 4
    : ['in_progress', 'in progress', 'service_started', 'qc_pending'].includes(rawSt)
    ? 3
    : ['picked_up', 'vehicle picked up'].includes(rawSt)
    ? 2
    : activeBooking?.assignedTechName || rawSt === 'assigned'
    ? 1
    : 0;
  const techName = activeBooking?.assignedTechName || 'Assigning Technician...';
  const techPhone = activeBooking?.assignedTechPhone || activeBooking?.centerPhone || '';
  const centerSubtitle = activeBooking?.centerName
    ? `${activeBooking.centerName}${activeBooking.id ? ` • #${activeBooking.id}` : ''}`
    : 'Certified CCCP Technician';

  return (
    <View style={styles.container}>
      <ScreenHeader title="Track Your Service" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Assigned Technician Card with Call Option */}
        <View style={styles.techCard}>
          <View style={styles.techAvatar}>
            <User size={24} color={COLORS.navy} strokeWidth={1.75} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.techStatus}>{techName}</Text>
            <Text style={styles.techEta}>Status: {stages[currentStage]}</Text>
            <Text style={styles.techReg}>{centerSubtitle}</Text>
          </View>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => {
              if (techPhone) {
                Linking.openURL(`tel:${techPhone}`);
              } else {
                Alert.alert('Contact Unavailable', 'A technician contact number will appear once assigned.');
              }
            }}
          >
            <Phone size={18} color={COLORS.white} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        {/* Service Status & Progress */}
        <View style={styles.progressCard}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 4 }}>
            Service Status Updates
          </Text>
          {stages.map((stage, idx) => {
            const done = idx <= currentStage;
            return (
              <View key={stage} style={styles.progressItem}>
                <CheckCircle2
                  size={18}
                  color={done ? COLORS.primary : '#D4C8BA'}
                  strokeWidth={2}
                />
                <Text style={[styles.progressLabel, done && styles.progressLabelDone]}>
                  {stage}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 16, paddingBottom: 120 },
  illustrationBox: { height: 150, backgroundColor: COLORS.white, borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, lineHeight: 29 },
  featureList: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 28, paddingVertical: 15, alignItems: 'center' },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  subHeading: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  stepsCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  stepLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  mapBox: { height: 220, backgroundColor: '#EFECE6', borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, padding: 20, justifyContent: 'space-between', alignItems: 'center' },
  mapPinTop: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  mapPinMid: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  routeLine: { width: 3, height: 70, backgroundColor: COLORS.primary, borderRadius: 2 },
  mapLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  techCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  techAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  techStatus: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  techEta: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  techReg: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  callBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  progressCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  progressItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressLabel: { fontSize: 13, color: COLORS.textSecondary },
  progressLabelDone: { color: COLORS.textPrimary, fontWeight: '700' },
});

export function ServiceRequestScreen({ onBack, onConfirm, initialCenter = null, initialService = null, onViewBookings, vehicles: propVehicles = [], onAddVehicle }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [servicesList, setServicesList] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [centersList, setCentersList] = useState([]);
  const [selectedCenter, setSelectedCenter] = useState(initialCenter);

  const [localVehicles, setLocalVehicles] = useState(propVehicles);
  const vehicles = propVehicles.length > 0 ? propVehicles : localVehicles;
  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0] || null;
  const [selectedVehicle, setSelectedVehicle] = useState(defaultVehicle);
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [newReg, setNewReg] = useState('');
  const [newModel, setNewModel] = useState('');

  const futureDates = Array.from({ length: 28 }, (_, idx) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + idx + 2);
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  });
  const [selectedDate, setSelectedDate] = useState('Today');
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const toApiDate = (label) => {
    const dt = new Date();
    if (label === 'Today') return dt.toISOString().slice(0, 10);
    if (label === 'Tomorrow') {
      dt.setDate(dt.getDate() + 1);
      return dt.toISOString().slice(0, 10);
    }
    const parsed = new Date(label);
    return Number.isNaN(parsed.getTime()) ? dt.toISOString().slice(0, 10) : parsed.toISOString().slice(0, 10);
  };

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchServices(), fetchServiceCenters()])
      .then(([srvs, ctrs]) => {
        if (!mounted) return;
        setServicesList(srvs);
        if (initialService) {
          const matched = srvs.find((s) => s.id === initialService.id || s.name === initialService.name);
          setSelectedServices([matched || initialService]);
        } else if (srvs.length > 0) {
          setSelectedServices([srvs[0]]);
        }
        setCentersList(ctrs);
        if (!initialCenter && ctrs.length > 0) setSelectedCenter(ctrs[0]);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [initialCenter, initialService]);

  useEffect(() => {
    if (propVehicles.length > 0 && !selectedVehicle) {
      setSelectedVehicle(propVehicles.find((v) => v.isDefault) || propVehicles[0]);
    }
  }, [propVehicles, selectedVehicle]);

  useEffect(() => {
    let mounted = true;
    if (selectedCenter?.id) {
      fetchAvailableSlots(selectedCenter.id, toApiDate(selectedDate))
        .then((s) => {
          if (!mounted) return;
          setSlots(s);
          const firstAvail = s.find((item) => item.available);
          setSelectedSlot(firstAvail ? firstAvail.time : '');
        })
        .catch(() => {
          if (mounted) {
            setSlots([]);
            setSelectedSlot('');
          }
        });
    }
    return () => {
      mounted = false;
    };
  }, [selectedCenter, selectedDate]);

  const toggleService = (srv) => {
    setSelectedServices((prev) => {
      const exists = prev.some((s) => s.id === srv.id);
      if (exists) {
        return prev.length > 1 ? prev.filter((s) => s.id !== srv.id) : prev;
      }
      return [...prev, srv];
    });
  };

  const subtotal = selectedServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  const gst = Math.round(subtotal * 0.18);
  const totalAmount = subtotal + gst;
  const advanceAmount = Math.round(totalAmount * 0.3);
  const remainingAmount = totalAmount - advanceAmount;

  const handleAddVehicle = async () => {
    if (!newReg.trim() || !newModel.trim()) {
      Alert.alert('Validation', 'Please enter vehicle registration and model.');
      return;
    }
    const vPayload = {
      reg: newReg.trim().toUpperCase(),
      brand: newModel.trim().split(' ')[0] || 'Car',
      model: newModel.trim(),
      type: 'Car',
      fuel: 'Petrol',
      year: String(new Date().getFullYear()),
      color: 'White',
      isDefault: vehicles.length === 0,
    };
    try {
      const saved = onAddVehicle ? await onAddVehicle(vPayload) : { id: `v-${Date.now()}`, ...vPayload };
      const finalV = saved || vPayload;
      if (!onAddVehicle) {
        setLocalVehicles((prev) => [finalV, ...prev]);
      }
      setSelectedVehicle(finalV);
      setNewReg('');
      setNewModel('');
      setAddingVehicle(false);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to save vehicle.');
    }
  };

  const handlePaymentAndConfirm = async () => {
    if (!selectedCenter?.id) {
      Alert.alert('Validation', 'Please select a service center.');
      return;
    }
    if (!selectedVehicle?.id) {
      Alert.alert('Validation', 'Please select or add a vehicle.');
      return;
    }
    if (!selectedServices[0]?.id) {
      Alert.alert('Validation', 'Please select at least one service.');
      return;
    }
    if (!selectedSlot) {
      Alert.alert('Validation', 'Please select an available time slot.');
      return;
    }
    setSubmitting(true);
    try {
      const idempotencyKey = `mob-bk-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const scheduledDate = toApiDate(selectedDate);
      const orderRes = await createPaymentOrderApi({
        vehicleId: selectedVehicle._id || selectedVehicle.id,
        franchiseId: selectedCenter._id || selectedCenter.id,
        serviceId: selectedServices[0]._id || selectedServices[0].id,
        services: selectedServices.map((s) => ({
          serviceId: s._id || s.id,
          name: s.name,
          price: Number(s.price) || 0,
        })),
        scheduledDate,
        timeSlot: selectedSlot,
        servicePincode: selectedCenter.pincode || '',
        serviceAddress: selectedCenter.address || '',
        serviceMode: 'workshop',
        idempotencyKey,
      });

      const orderData = orderRes?.data;
      const createdBooking = orderData?.booking;
      const orderId = orderData?.orderId;
      const payableAdvance = Number(orderData?.advanceAmount ?? advanceAmount);
      if (!createdBooking?._id || !orderId) {
        throw new Error(orderRes?.message || 'Unable to create booking payment order.');
      }

      const advanceTxnId = `TXN-ADV-${Date.now().toString(36).toUpperCase()}`;
      const verifyRes = await verifyAdvancePaymentApi(createdBooking._id, {
        orderId,
        transactionId: advanceTxnId,
        paymentMethod,
        paidAmount: payableAdvance,
      });

      if (!verifyRes?.success) {
        throw new Error(verifyRes?.message || 'Advance payment verification failed. Booking not confirmed.');
      }

      const normalized = normalizeBooking(verifyRes?.data?.booking || verifyRes?.data || {
        ...createdBooking,
        status: 'booked',
        advancePaid: payableAdvance,
        balanceDue: Math.max(0, totalAmount - payableAdvance),
        paymentStatus: 'PARTIAL',
        paymentMethod,
        advanceTxnId,
        serviceName: selectedServices.map((s) => s.name).join(', '),
        centerName: selectedCenter.name,
      });

      setConfirmedBooking({
        ...normalized,
        id: normalized.id,
        serviceName: normalized.serviceName || selectedServices.map((s) => s.name).join(', '),
        centerName: normalized.centerName || selectedCenter.name,
        date: normalized.date || scheduledDate,
        time: normalized.time || selectedSlot,
        advancePaid: normalized.advancePaid || payableAdvance,
        remainingAmount: normalized.remainingAmount ?? Math.max(0, totalAmount - payableAdvance),
      });
      setStep(7);
      if (onConfirm) {
        onConfirm(normalized);
      }
    } catch (e) {
      Alert.alert('Booking Not Confirmed', e?.message || 'Advance payment failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Book Service" onBack={onBack} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: 10, color: COLORS.textSecondary }}>Loading services &amp; centers...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={step === 7 ? 'Booking Confirmed' : `Book Service (Step ${step}/6)`}
        onBack={() => (step > 1 && step < 7 ? setStep(step - 1) : onBack())}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {step === 1 && (
          <>
            <Text style={styles.subHeading}>1. Select Services (Multi-select)</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
              {servicesList.map((srv) => {
                const active = selectedServices.some((s) => s.id === srv.id);
                return (
                  <TouchableOpacity
                    key={srv.id}
                    onPress={() => toggleService(srv)}
                    style={{
                      width: '48.2%',
                      borderRadius: 16,
                      padding: 12,
                      borderWidth: 1.5,
                      borderColor: active ? '#F97316' : '#E5E7EB',
                      backgroundColor: active ? '#FFF9F2' : COLORS.white,
                      justifyContent: 'space-between',
                      minHeight: 132,
                    }}
                  >
                    <View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary, flex: 1 }} numberOfLines={2}>
                          {srv.name}
                        </Text>
                        <View
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 9,
                            borderWidth: 1.5,
                            borderColor: active ? '#F97316' : '#D1D5DB',
                            backgroundColor: active ? '#F97316' : 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {active && <CheckCircle2 size={12} color={COLORS.white} strokeWidth={2.5} />}
                        </View>
                      </View>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 4, lineHeight: 15 }} numberOfLines={2}>
                        {srv.description}
                      </Text>
                    </View>
                    <View style={{ marginTop: 8 }}>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#F97316' }}>
                        {srv.price > 0 ? `₹${srv.price}` : 'Free'}
                      </Text>
                      <Text style={{ fontSize: 10, color: COLORS.navy, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>
                        {srv.category} • {srv.duration}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 14 }]} onPress={() => setStep(2)}>
              <Text style={styles.primaryBtnText}>
                Next: Select Service Center ({selectedServices.length} selected • ₹{subtotal})
              </Text>
            </TouchableOpacity>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.subHeading}>2. Select Service Center</Text>
            {centersList.map((c) => {
              const active = selectedCenter?.id === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setSelectedCenter(c)}
                  style={[
                    styles.stepsCard,
                    {
                      borderColor: active ? COLORS.primary : COLORS.border,
                      backgroundColor: active ? '#FFF5E8' : COLORS.white,
                      marginBottom: 8,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary }}>{c.name}</Text>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{c.address}</Text>
                  <Text style={{ fontSize: 11, color: COLORS.primary, fontWeight: '700' }}>
                    {c.distance || 'Nearby'} • {c.hours || 'Open 24/7'}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(3)}>
              <Text style={styles.primaryBtnText}>Next: Select Vehicle</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 3 && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.subHeading}>3. Select Vehicle</Text>
              <TouchableOpacity
                onPress={() => setAddingVehicle((v) => !v)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <Plus size={16} color={COLORS.primary} strokeWidth={2} />
                <Text style={{ color: COLORS.primary, fontWeight: '700', fontSize: 13 }}>Add Vehicle</Text>
              </TouchableOpacity>
            </View>
            {addingVehicle && (
              <View style={[styles.stepsCard, { gap: 8, marginBottom: 8 }]}>
                <TextInput
                  placeholder="Registration (e.g. KA 01 XY 4321)"
                  value={newReg}
                  onChangeText={setNewReg}
                  style={{ borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, color: COLORS.textPrimary }}
                  placeholderTextColor={COLORS.textSecondary}
                />
                <TextInput
                  placeholder="Car Model (e.g. Honda City)"
                  value={newModel}
                  onChangeText={setNewModel}
                  style={{ borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, color: COLORS.textPrimary }}
                  placeholderTextColor={COLORS.textSecondary}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleAddVehicle}>
                  <Text style={styles.primaryBtnText}>Save Vehicle</Text>
                </TouchableOpacity>
              </View>
            )}
            {vehicles.map((v) => {
              const active = selectedVehicle?.id === v.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => setSelectedVehicle(v)}
                  style={[
                    styles.stepsCard,
                    {
                      borderColor: active ? COLORS.primary : COLORS.border,
                      backgroundColor: active ? '#FFF5E8' : COLORS.white,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      marginBottom: 8,
                    },
                  ]}
                >
                  <Car size={24} color={COLORS.navy} strokeWidth={1.75} />
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary }}>{v.reg}</Text>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{v.model} • {v.fuel}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(4)}>
              <Text style={styles.primaryBtnText}>Next: Date &amp; Time</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 4 && (
          <>
            <Text style={styles.subHeading}>4. Select Date &amp; Time Slot</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, alignItems: 'center' }}>
              {['Today', 'Tomorrow'].map((d) => {
                const active = selectedDate === d;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setSelectedDate(d)}
                    style={{
                      flex: 1,
                      height: 44,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: active ? 1.5 : 1,
                      borderColor: active ? '#F97316' : '#E5E7EB',
                      backgroundColor: active ? '#FFF7ED' : '#FFFFFF',
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#EA580C' : COLORS.textPrimary }}>{d}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                onPress={() => setCalendarModalVisible(true)}
                style={{
                  minWidth: 48,
                  paddingHorizontal: !['Today', 'Tomorrow'].includes(selectedDate) ? 12 : 0,
                  height: 44,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  borderWidth: !['Today', 'Tomorrow'].includes(selectedDate) ? 1.5 : 1,
                  borderColor: !['Today', 'Tomorrow'].includes(selectedDate) ? '#F97316' : '#E5E7EB',
                  backgroundColor: !['Today', 'Tomorrow'].includes(selectedDate) ? '#FFF7ED' : '#FFFFFF',
                }}
              >
                <CalendarIcon
                  size={18}
                  color={!['Today', 'Tomorrow'].includes(selectedDate) ? '#EA580C' : '#374151'}
                  strokeWidth={2}
                />
                {!['Today', 'Tomorrow'].includes(selectedDate) && (
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>{selectedDate}</Text>
                )}
              </TouchableOpacity>
            </View>
            <Modal visible={calendarModalVisible} transparent animationType="fade" onRequestClose={() => setCalendarModalVisible(false)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 24 }}>
                <View style={{ maxHeight: '65%', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, gap: 12 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.textPrimary }}>Select Future Date</Text>
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {futureDates.map((d) => (
                      <TouchableOpacity
                        key={d}
                        onPress={() => {
                          setSelectedDate(d);
                          setCalendarModalVisible(false);
                        }}
                        style={{
                          width: '48%',
                          paddingVertical: 10,
                          borderRadius: 10,
                          alignItems: 'center',
                          borderWidth: 1,
                          borderColor: selectedDate === d ? '#F97316' : '#E5E7EB',
                          backgroundColor: selectedDate === d ? '#FFF7ED' : '#F8FAFC',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: selectedDate === d ? '#EA580C' : COLORS.textPrimary }}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <TouchableOpacity
                    onPress={() => setCalendarModalVisible(false)}
                    style={{ backgroundColor: '#F3F4F6', borderRadius: 12, paddingVertical: 11, alignItems: 'center' }}
                  >
                    <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {slots.map((slot) => {
                const active = selectedSlot === slot.time;
                return (
                  <TouchableOpacity
                    key={slot.time}
                    disabled={!slot.available}
                    onPress={() => setSelectedSlot(slot.time)}
                    style={{
                      width: '31%',
                      paddingVertical: 10,
                      borderRadius: 12,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: !slot.available ? '#E5E7EB' : active ? COLORS.primary : COLORS.border,
                      backgroundColor: !slot.available ? '#F3F4F6' : active ? COLORS.primary : COLORS.white,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: !slot.available ? '#9CA3AF' : active ? COLORS.white : COLORS.textPrimary,
                      }}
                    >
                      {slot.time}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 14 }]}
              onPress={() => {
                if (!selectedSlot) {
                  Alert.alert('Validation', 'Please select an available time slot.');
                  return;
                }
                setStep(5);
              }}
            >
              <Text style={styles.primaryBtnText}>Next: Booking Summary</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 5 && (
          <>
            <Text style={styles.subHeading}>5. Booking Summary</Text>
            <View style={[styles.stepsCard, { gap: 8 }]}>
              <Text style={{ fontWeight: '800', color: COLORS.textPrimary }}>Services: {selectedServices.map((s) => s.name).join(', ')}</Text>
              <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Center: {selectedCenter?.name}</Text>
              <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Vehicle: {selectedVehicle?.reg} ({selectedVehicle?.model})</Text>
              <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>Schedule: {selectedDate} at {selectedSlot}</Text>
              <View style={{ height: 1, backgroundColor: COLORS.border, marginVertical: 6 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: COLORS.textSecondary }}>Service Subtotal</Text>
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>₹{subtotal}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: COLORS.textSecondary }}>GST (18%)</Text>
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>₹{gst}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <Text style={{ fontWeight: '800', fontSize: 15, color: COLORS.textPrimary }}>Total Amount</Text>
                <Text style={{ fontWeight: '800', fontSize: 15, color: COLORS.primary }}>₹{totalAmount}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(6)}>
              <Text style={styles.primaryBtnText}>Proceed to Advance Payment</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 6 && (
          <>
            <Text style={styles.subHeading}>6. Partial Advance Payment</Text>
            <View style={[styles.stepsCard, { gap: 10 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CreditCard size={24} color={COLORS.primary} strokeWidth={1.75} />
                <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary }}>Pay 30% Advance to Confirm</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: COLORS.textSecondary }}>Advance Payable Now (30%)</Text>
                <Text style={{ fontWeight: '800', fontSize: 16, color: COLORS.primary }}>₹{advanceAmount}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: COLORS.textSecondary }}>Remaining Balance (Pay after service)</Text>
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>₹{remainingAmount}</Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 6 }}>Select Payment Method</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['UPI', 'Card', 'Net Banking'].map((method) => {
                  const active = paymentMethod === method;
                  return (
                    <TouchableOpacity
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      style={{
                        flex: 1,
                        paddingVertical: 9,
                        borderRadius: 10,
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: active ? COLORS.primary : COLORS.border,
                        backgroundColor: active ? '#FFF5E8' : COLORS.white,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? COLORS.primary : COLORS.textPrimary }}>{method}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
            <TouchableOpacity style={styles.primaryBtn} disabled={submitting} onPress={handlePaymentAndConfirm}>
              <Text style={styles.primaryBtnText}>{submitting ? 'Processing...' : `Pay ₹${advanceAmount} & Confirm Booking`}</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 7 && confirmedBooking && (
          <View style={[styles.stepsCard, { alignItems: 'center', gap: 10, paddingVertical: 24 }]}>
            <CheckCircle2 size={52} color={COLORS.success} strokeWidth={1.75} />
            <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.textPrimary }}>Booking Confirmed!</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.primary }}>Booking ID: #{confirmedBooking.id}</Text>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' }}>
              {confirmedBooking.serviceName} at {confirmedBooking.centerName} • {confirmedBooking.date} ({confirmedBooking.time})
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.success, fontWeight: '700' }}>
              Advance Paid: ₹{confirmedBooking.advancePaid} • Balance: ₹{confirmedBooking.remainingAmount}
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { width: '100%', marginTop: 10 }]}
              onPress={() => onViewBookings && onViewBookings()}
            >
              <Text style={styles.primaryBtnText}>Go to My Bookings</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
