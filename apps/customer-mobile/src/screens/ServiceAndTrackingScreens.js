import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Linking,
  Modal,
} from 'react-native';
import {
  ChevronLeft,
  Truck,
  CheckCircle2,
  Phone,
  User,
  Car,
  CreditCard,
  Plus,
  Calendar as CalendarIcon,
  Star,
  MapPin,
  Clock,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import CustomAlertModal from '../components/CustomAlertModal';
import {
  fetchServices,
  fetchServiceCenters,
  fetchAvailableSlots,
  createPaymentOrderApi,
  verifyAdvancePaymentApi,
  normalizeBooking,
} from '../services/api';

import {
  DEFAULT_TIME_SLOTS,
  mergeTimeSlots as mergeWithDefaultSlots,
  computeBookingPricing,
} from '../shared';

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
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });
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
                setAlertState({
                  visible: true,
                  title: 'Contact Unavailable',
                  message: 'A technician contact number will appear once assigned.',
                });
              }
            }}
          >
            <Phone size={18} color={COLORS.white} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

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

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </View>
  );
}

export function ServiceRequestScreen({
  onBack,
  onConfirm,
  initialCenter = null,
  initialService = null,
  onViewBookings,
  vehicles: propVehicles = [],
  services: propServices = [],
  centers: propCenters = [],
  onAddVehicle,
}) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(propServices.length === 0 || propCenters.length === 0);
  const [submitting, setSubmitting] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const showAlert = (title, message) => setAlertState({ visible: true, title, message });

  const [servicesList, setServicesList] = useState(propServices);
  const [selectedServices, setSelectedServices] = useState(() => {
    if (initialService) return [initialService];
    return propServices.length > 0 ? [propServices[0]] : [];
  });
  const [centersList, setCentersList] = useState(propCenters);
  const [centerSearch, setCenterSearch] = useState('');
  const [detectingNearMe, setDetectingNearMe] = useState(false);
  const [selectedCenter, setSelectedCenter] = useState(
    initialCenter || (propCenters.length > 0 ? propCenters[0] : null)
  );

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
  const [slots, setSlots] = useState(DEFAULT_TIME_SLOTS);
  const [selectedSlot, setSelectedSlot] = useState(DEFAULT_TIME_SLOTS[0].time);
  const [notes, setNotes] = useState('');
  const [serviceMode, setServiceMode] = useState('workshop'); // 'workshop' | 'pickup'
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const toApiDate = useCallback((label) => {
    const dt = new Date();
    if (label === 'Today') return dt.toISOString().slice(0, 10);
    if (label === 'Tomorrow') {
      dt.setDate(dt.getDate() + 1);
      return dt.toISOString().slice(0, 10);
    }
    const parsed = new Date(label);
    return Number.isNaN(parsed.getTime()) ? dt.toISOString().slice(0, 10) : parsed.toISOString().slice(0, 10);
  }, []);

  useEffect(() => {
    let mounted = true;
    if (propServices.length > 0 && servicesList.length === 0) {
      setServicesList(propServices);
    }
    if (propCenters.length > 0 && centersList.length === 0) {
      setCentersList(propCenters);
      if (!selectedCenter) setSelectedCenter(initialCenter || propCenters[0]);
    }
    Promise.allSettled([fetchServices(), fetchServiceCenters()])
      .then(([srvsRes, ctrsRes]) => {
        if (!mounted) return;
        const srvs = srvsRes.status === 'fulfilled' && srvsRes.value.length > 0 ? srvsRes.value : propServices;
        const ctrs = ctrsRes.status === 'fulfilled' && ctrsRes.value.length > 0 ? ctrsRes.value : propCenters;
        setServicesList(srvs);
        setSelectedServices((prev) => {
          if (initialService) {
            const matched = srvs.find((s) => s.id === initialService.id || s.name === initialService.name);
            return [matched || initialService];
          }
          if (prev.length > 0) return prev;
          return srvs.length > 0 ? [srvs[0]] : [];
        });
        setCentersList(ctrs);
        setSelectedCenter((prev) => {
          if (initialCenter) return initialCenter;
          if (prev && ctrs.some((c) => c.id === prev.id)) return prev;
          return ctrs.length > 0 ? ctrs[0] : prev;
        });
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [initialCenter, initialService, propServices, propCenters]);

  useEffect(() => {
    if (propVehicles.length > 0 && !selectedVehicle) {
      setSelectedVehicle(propVehicles.find((v) => v.isDefault) || propVehicles[0]);
    }
  }, [propVehicles, selectedVehicle]);

  useEffect(() => {
    let mounted = true;
    const applySlots = (raw) => {
      const merged = mergeWithDefaultSlots(raw);
      setSlots(merged);
      setSelectedSlot((prev) => {
        const stillValid = merged.some((item) => item.time === prev && item.available);
        if (stillValid) return prev;
        const firstAvail = merged.find((item) => item.available);
        return firstAvail ? firstAvail.time : DEFAULT_TIME_SLOTS[0].time;
      });
    };

    if (selectedCenter?.id) {
      fetchAvailableSlots(selectedCenter.id, toApiDate(selectedDate))
        .then((s) => {
          if (mounted) applySlots(s);
        })
        .catch(() => {
          if (mounted) applySlots([]);
        });
    } else {
      applySlots([]);
    }
    return () => {
      mounted = false;
    };
  }, [selectedCenter, selectedDate, toApiDate]);

  const toggleService = (srv) => {
    setSelectedServices((prev) => {
      const exists = prev.some((s) => s.id === srv.id);
      if (exists) {
        return prev.length > 1 ? prev.filter((s) => s.id !== srv.id) : prev;
      }
      return [...prev, srv];
    });
  };

  const {
    subtotal,
    taxes: gst,
    total: totalAmount,
    advanceAmount,
    balanceDue: remainingAmount,
  } = computeBookingPricing(selectedServices, { includeGst: true });

  const handleAddVehicle = async () => {
    if (!newReg.trim() || !newModel.trim()) {
      showAlert('Validation', 'Please enter vehicle registration and model.');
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
      showAlert('Error', err?.message || 'Unable to save vehicle.');
    }
  };

  const handlePaymentAndConfirm = async () => {
    if (!selectedVehicle?.id) {
      showAlert('Validation', 'Please select or add a vehicle.');
      setStep(1);
      return;
    }
    if (!selectedCenter?.id) {
      showAlert('Validation', 'Please select a service center.');
      setStep(2);
      return;
    }
    if (!selectedServices[0]?.id) {
      showAlert('Validation', 'Please select at least one service.');
      setStep(3);
      return;
    }
    if (!selectedSlot) {
      showAlert('Validation', 'Please select an available time slot.');
      setStep(4);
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
        serviceMode,
        notes: notes.trim(),
        customerNotes: notes.trim(),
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
        notes: notes.trim(),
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
        await onConfirm(normalized);
      }
    } catch (e) {
      showAlert('Booking Not Confirmed', e?.message || 'Advance payment failed. Please try again.');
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
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Step 1/6: Select Vehicle */}
        {step === 1 && (
          <>
            <View style={styles.rowBetween}>
              <Text style={styles.subHeading}>1. Select Vehicle</Text>
              <TouchableOpacity
                onPress={() => setAddingVehicle((v) => !v)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <Plus size={16} color={COLORS.primary} strokeWidth={2} />
                <Text style={{ color: COLORS.primary, fontWeight: '700', fontSize: 13 }}>Add Vehicle</Text>
              </TouchableOpacity>
            </View>
            {addingVehicle && (
              <View style={[styles.stepsCard, { gap: 8 }]}>
                <TextInput
                  placeholder="Registration (e.g. KA 01 XY 4321)"
                  value={newReg}
                  onChangeText={setNewReg}
                  autoCapitalize="characters"
                  style={styles.textInput}
                  placeholderTextColor={COLORS.textSecondary}
                />
                <TextInput
                  placeholder="Car Model (e.g. Honda City)"
                  value={newModel}
                  onChangeText={setNewModel}
                  style={styles.textInput}
                  placeholderTextColor={COLORS.textSecondary}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleAddVehicle}>
                  <Text style={styles.primaryBtnText}>Save Vehicle</Text>
                </TouchableOpacity>
              </View>
            )}
            {vehicles.length === 0 ? (
              <View style={[styles.stepsCard, { alignItems: 'center', paddingVertical: 24 }]}>
                <Car size={34} color="#F5820D" strokeWidth={1.6} />
                <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>No Saved Vehicles</Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' }}>
                  Tap + Add Vehicle above to register your car before booking.
                </Text>
              </View>
            ) : (
              vehicles.map((v) => {
                const active = selectedVehicle?.id === v.id;
                const vReg = v.regNumber || v.reg || '';
                const vLabel = [v.brand || v.make, v.model].filter(Boolean).join(' ') || v.model || 'Vehicle';
                return (
                  <TouchableOpacity
                    key={v.id}
                    onPress={() => setSelectedVehicle(v)}
                    style={[
                      styles.stepsCard,
                      styles.selectCard,
                      active && styles.selectCardActive,
                    ]}
                  >
                    <Car size={24} color={COLORS.navy} strokeWidth={1.75} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary }}>{vReg}</Text>
                      <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                        {vLabel} • {v.fuelType || v.fuel || 'Petrol'}
                      </Text>
                    </View>
                    {active ? <CheckCircle2 size={20} color="#F5820D" strokeWidth={2.2} /> : null}
                  </TouchableOpacity>
                );
              })
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 6 }]}
              onPress={() => {
                if (!selectedVehicle?.id) {
                  showAlert('Validation', 'Please select or add a vehicle to continue.');
                  return;
                }
                setStep(2);
              }}
            >
              <Text style={styles.primaryBtnText}>Next: Select Service Center</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step 2/6: Select Service Center */}
        {step === 2 && (() => {
          const q = centerSearch.trim().toLowerCase();
          const filteredCenters = centersList.filter((c) => {
            if (!q) return true;
            return (
              String(c.name || '').toLowerCase().includes(q) ||
              String(c.address || '').toLowerCase().includes(q) ||
              String(c.city || '').toLowerCase().includes(q) ||
              String(c.pincode || c.pinCode || '').includes(q)
            );
          });
          return (
          <>
            <Text style={styles.subHeading}>2. Select Service Center</Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: COLORS.white,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: COLORS.border,
                paddingHorizontal: 14,
                height: 48,
                gap: 8,
              }}
            >
              <MapPin size={16} color={COLORS.textSecondary} />
              <TextInput
                style={{ flex: 1, fontSize: 13, color: COLORS.textPrimary }}
                value={centerSearch}
                onChangeText={setCenterSearch}
                placeholder="Search city, area, or PIN code..."
                placeholderTextColor={COLORS.textSecondary}
              />
              <TouchableOpacity
                onPress={() => {
                  setDetectingNearMe(true);
                  navigator.geolocation.getCurrentPosition(
                    async (pos) => {
                      try {
                        const { latitude, longitude } = pos.coords;
                        const res = await fetch(
                          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`
                        );
                        const json = await res.json();
                        const pin = String(json?.address?.postcode || '').replace(/\D/g, '').slice(0, 6);
                        const city = json?.address?.city || json?.address?.town || '';
                        if (pin) setCenterSearch(pin);
                        else if (city) setCenterSearch(city);
                      } catch {
                        // ignore
                      } finally {
                        setDetectingNearMe(false);
                      }
                    },
                    () => setDetectingNearMe(false),
                    { enableHighAccuracy: true, timeout: 10000 }
                  );
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: '#FFF3E8',
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#FF6B00' }}>
                  {detectingNearMe ? 'Locating...' : 'Near Me'}
                </Text>
              </TouchableOpacity>
            </View>
            {filteredCenters.length === 0 ? (
              <View style={[styles.stepsCard, { alignItems: 'center', paddingVertical: 24 }]}>
                <MapPin size={34} color="#F5820D" strokeWidth={1.6} />
                <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>No Service Centers Available</Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' }}>
                  Unable to load nearby workshops right now. Please try again.
                </Text>
              </View>
            ) : (
              filteredCenters.map((c) => {
                const active = selectedCenter?.id === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setSelectedCenter(c)}
                    style={[
                      styles.stepsCard,
                      active && styles.selectCardActive,
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary, flex: 1, paddingRight: 8 }}>
                        {c.name}
                      </Text>
                      <View style={styles.ratingPill}>
                        <Star size={12} color="#F59E0B" fill="#F59E0B" strokeWidth={1.75} />
                        <Text style={styles.ratingText}>{c.rating || '4.8'}</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{c.address || c.city || 'Authorized CCCP Hub'}</Text>
                    <Text style={{ fontSize: 11, color: '#EA580C', fontWeight: '700' }}>
                      {c.distance || 'Nearby'} • {c.hours || 'Open 8:00 AM - 8:00 PM'}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 6 }]}
              onPress={() => {
                if (!selectedCenter?.id) {
                  showAlert('Validation', 'Please select a service center to continue.');
                  return;
                }
                setStep(3);
              }}
            >
              <Text style={styles.primaryBtnText}>Next: Select Services</Text>
            </TouchableOpacity>
          </>
          );
        })()}

        {/* Step 3/6: Select Services (Multi-select) */}
        {step === 3 && (
          <>
            <Text style={styles.subHeading}>3. Select Services (Multi-select)</Text>
            {servicesList.length === 0 ? (
              <View style={[styles.stepsCard, { alignItems: 'center', paddingVertical: 24 }]}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>No Services Available</Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' }}>
                  Service catalog is still loading. Please go back and retry.
                </Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
                {servicesList.map((srv) => {
                  const active = selectedServices.some((s) => s.id === srv.id);
                  return (
                    <TouchableOpacity
                      key={srv.id}
                      onPress={() => toggleService(srv)}
                      style={[
                        styles.serviceCard,
                        active && styles.serviceCardActive,
                      ]}
                    >
                      <View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                          <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary, flex: 1 }} numberOfLines={2}>
                            {srv.name}
                          </Text>
                          <View style={[styles.checkCircle, active && styles.checkCircleActive]}>
                            {active && <CheckCircle2 size={12} color={COLORS.white} strokeWidth={2.5} />}
                          </View>
                        </View>
                        <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 4, lineHeight: 15 }} numberOfLines={2}>
                          {srv.description}
                        </Text>
                      </View>
                      <View style={{ marginTop: 8 }}>
                        <Text style={{ fontSize: 15, fontWeight: '900', color: '#F5820D' }}>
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
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 10 }]}
              onPress={() => {
                if (selectedServices.length === 0) {
                  showAlert('Validation', 'Please select at least one service.');
                  return;
                }
                setStep(4);
              }}
            >
              <Text style={styles.primaryBtnText}>
                Next: Date &amp; Time ({selectedServices.length} selected • ₹{subtotal})
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step 4/6: Select Date & Time Slot */}
        {step === 4 && (
          <>
            <Text style={styles.subHeading}>4. Select Date &amp; Time Slot</Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              {['Today', 'Tomorrow'].map((d) => {
                const active = selectedDate === d;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setSelectedDate(d)}
                    style={[styles.datePill, active && styles.datePillActive]}
                  >
                    <Text style={[styles.datePillText, active && styles.datePillTextActive]}>{d}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                onPress={() => setCalendarModalVisible(true)}
                style={[
                  styles.calendarTrigger,
                  !['Today', 'Tomorrow'].includes(selectedDate) && styles.datePillActive,
                ]}
              >
                <CalendarIcon
                  size={18}
                  color={!['Today', 'Tomorrow'].includes(selectedDate) ? '#EA580C' : '#374151'}
                  strokeWidth={2}
                />
                {!['Today', 'Tomorrow'].includes(selectedDate) && (
                  <Text style={styles.datePillTextActive}>{selectedDate}</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.slotsSection}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Clock size={15} color={COLORS.navy} strokeWidth={2} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.navy }}>
                  Available Time Slots ({selectedDate})
                </Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {slots.map((slot) => {
                  const active = selectedSlot === slot.time;
                  return (
                    <TouchableOpacity
                      key={slot.time}
                      disabled={!slot.available}
                      onPress={() => setSelectedSlot(slot.time)}
                      style={[
                        styles.slotPill,
                        !slot.available && styles.slotPillDisabled,
                        active && slot.available && styles.slotPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.slotPillText,
                          !slot.available && styles.slotPillTextDisabled,
                          active && slot.available && styles.slotPillTextActive,
                        ]}
                      >
                        {slot.time}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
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
                          borderColor: selectedDate === d ? '#F5820D' : '#E5E7EB',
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

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 10 }]}
              onPress={() => {
                if (!selectedSlot) {
                  showAlert('Validation', 'Please select an available time slot.');
                  return;
                }
                setStep(5);
              }}
            >
              <Text style={styles.primaryBtnText}>Next: Notes</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step 5/6: Additional Notes */}
        {step === 5 && (
          <>
            <Text style={styles.subHeading}>5. Additional Notes</Text>
            <View style={styles.stepsCard}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary }}>
                Service Preference
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
                {[
                  { id: 'workshop', label: 'Workshop Drop-off' },
                  { id: 'pickup', label: 'Pickup & Drop' },
                ].map((opt) => {
                  const active = serviceMode === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => setServiceMode(opt.id)}
                      style={[styles.modePill, active && styles.modePillActive]}
                    >
                      <Text style={[styles.modePillText, active && styles.modePillTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 10 }}>
                Customer Instructions / Notes (Optional)
              </Text>
              <TextInput
                style={styles.notesInput}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={500}
                value={notes}
                onChangeText={setNotes}
                placeholder="Any specific car issue, noise, preferred drop time, or instructions for the technician..."
                placeholderTextColor="#94A3B8"
              />
            </View>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 6 }]} onPress={() => setStep(6)}>
              <Text style={styles.primaryBtnText}>Next: Booking Summary</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step 6/6: Booking Summary & 25% Advance Payment */}
        {step === 6 && (
          <>
            <Text style={styles.subHeading}>6. Booking Summary &amp; 25% Payment</Text>
            <View style={[styles.stepsCard, { gap: 8 }]}>
              <Text style={styles.summaryTitle}>
                Services: {selectedServices.map((s) => s.name).join(', ')}
              </Text>
              <Text style={styles.summaryMeta}>
                Vehicle: {selectedVehicle?.regNumber || selectedVehicle?.reg} ({selectedVehicle?.model})
              </Text>
              <Text style={styles.summaryMeta}>Center: {selectedCenter?.name}</Text>
              <Text style={styles.summaryMeta}>
                Schedule: {selectedDate} • {selectedSlot} ({serviceMode === 'pickup' ? 'Pickup & Drop' : 'Workshop Drop-off'})
              </Text>
              {notes.trim() ? (
                <Text style={styles.summaryMeta}>Notes: {notes.trim()}</Text>
              ) : null}

              <View style={styles.divider} />

              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.textSecondary }}>Service Subtotal</Text>
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>₹{subtotal}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.textSecondary }}>GST (18%)</Text>
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>₹{gst}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ fontWeight: '800', fontSize: 15, color: COLORS.textPrimary }}>Total Amount</Text>
                <Text style={{ fontWeight: '800', fontSize: 15, color: COLORS.textPrimary }}>₹{totalAmount}</Text>
              </View>

              <View style={styles.divider} />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <CreditCard size={20} color="#F5820D" strokeWidth={1.75} />
                <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.textPrimary }}>
                  Pay 25% Advance to Confirm
                </Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.textSecondary }}>25% Advance Payable Now</Text>
                <Text style={{ fontWeight: '900', fontSize: 17, color: '#F5820D' }}>₹{advanceAmount}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.textSecondary }}>Remaining Balance (After Service)</Text>
                <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>₹{remainingAmount}</Text>
              </View>

              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 6 }}>
                Select Payment Method
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['UPI', 'Card', 'Net Banking'].map((method) => {
                  const active = paymentMethod === method;
                  return (
                    <TouchableOpacity
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      style={[styles.methodPill, active && styles.methodPillActive]}
                    >
                      <Text style={[styles.methodPillText, active && styles.methodPillTextActive]}>{method}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity style={styles.primaryBtn} disabled={submitting} onPress={handlePaymentAndConfirm}>
              <Text style={styles.primaryBtnText}>
                {submitting ? 'Processing...' : `Pay ₹${advanceAmount} & Confirm Booking`}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step 7: Confirmed */}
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
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 14, paddingBottom: 120 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  illustrationBox: { height: 150, backgroundColor: COLORS.white, borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, lineHeight: 29 },
  featureList: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  primaryBtn: { backgroundColor: '#F5820D', borderRadius: 28, paddingVertical: 15, alignItems: 'center' },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  subHeading: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  stepsCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  selectCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  selectCardActive: { borderColor: '#F5820D', backgroundColor: '#FFF7ED', borderWidth: 1.5 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFBEB', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: '#FDE68A' },
  ratingText: { fontSize: 11, fontWeight: '800', color: '#92400E' },
  textInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, height: 42, color: COLORS.textPrimary, backgroundColor: '#F8FAFC' },
  serviceCard: { width: '48.2%', borderRadius: 16, padding: 12, borderWidth: 1.5, borderColor: '#E5E7EB', backgroundColor: COLORS.white, justifyContent: 'space-between', minHeight: 132 },
  serviceCardActive: { borderColor: '#F5820D', backgroundColor: '#FFF9F2' },
  checkCircle: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#D1D5DB', alignItems: 'center', justifyContent: 'center' },
  checkCircleActive: { borderColor: '#F5820D', backgroundColor: '#F5820D' },
  datePill: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  datePillActive: { borderWidth: 1.5, borderColor: '#F5820D', backgroundColor: '#FFF7ED' },
  datePillText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  datePillTextActive: { fontSize: 13, fontWeight: '700', color: '#EA580C' },
  calendarTrigger: { minWidth: 48, paddingHorizontal: 10, height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  slotsSection: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  slotPill: { width: '48.2%', paddingVertical: 12, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#F8FAFC' },
  slotPillActive: { borderColor: '#F5820D', backgroundColor: '#F5820D' },
  slotPillDisabled: { borderColor: '#E5E7EB', backgroundColor: '#F1F5F9' },
  slotPillText: { fontSize: 12, fontWeight: '700', color: '#1E293B', textAlign: 'center' },
  slotPillTextActive: { color: '#FFFFFF' },
  slotPillTextDisabled: { color: '#94A3B8' },
  modePill: { flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#F8FAFC' },
  modePillActive: { borderColor: '#F5820D', backgroundColor: '#FFF7ED' },
  modePillText: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  modePillTextActive: { color: '#EA580C' },
  notesInput: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, padding: 12, minHeight: 110, fontSize: 14, color: '#1E293B', backgroundColor: '#F8FAFC' },
  summaryTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  summaryMeta: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  methodPill: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  methodPillActive: { borderColor: '#F5820D', backgroundColor: '#FFF5E8' },
  methodPillText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  methodPillTextActive: { color: '#EA580C' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  stepLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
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
