import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Image,
  Animated,
  Modal,
  ActivityIndicator,
} from 'react-native';
import {
  ChevronLeft,
  User,
  Calendar,
  MapPin,
  LogOut,
  ChevronRight,
  Headphones,
  MessageSquare,
  Phone,
  Gift,
  Shield,
  CheckCircle2,
  ShieldCheck,
  Edit3,
  Bell,
  BadgeCheck,
  CreditCard,
  X,
  Trash2,
  Crosshair,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import CustomAlertModal from '../components/CustomAlertModal';
import { detectCurrentAddress, openDeviceLocationSettings } from '../utils/location';
import { validatePasswordChange } from '../shared';

function Header({ title, onBack }) {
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

function getPaymentStatusColors(statusText) {
  const s = String(statusText || '').toLowerCase();
  if (s.includes('fully') || s === 'paid' || s === 'successful') {
    return { color: COLORS.success, bg: '#ECFDF5' };
  }
  if (s.includes('fail') || s.includes('cancel')) {
    return { color: COLORS.emergency, bg: '#FEF2F2' };
  }
  return { color: '#EA580C', bg: '#FFF7ED' };
}

export function ProfileScreen({
  user,
  bookings = [],
  onBack,
  onNavigate,
  onEditProfile,
  onChangePassword,
  onLogout,
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const addressScrollRef = useRef(null);
  const [activeModal, setActiveModal] = useState(null); // 'addresses' | 'payments' | 'changePassword' | 'about' | 'privacy' | 'terms'
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [alertState, setAlertState] = useState({
    visible: false,
    title: '',
    message: '',
    confirmText: 'OK',
    cancelText: '',
    onConfirm: null,
  });

  const showAlert = (title, message, options = {}) => {
    setAlertState({
      visible: true,
      title,
      message,
      confirmText: options.confirmText || 'OK',
      cancelText: options.cancelText || '',
      onConfirm: options.onConfirm || null,
    });
  };
  const closeAlert = () => setAlertState((prev) => ({ ...prev, visible: false, onConfirm: null }));

  const [addresses, setAddresses] = useState([
    {
      id: 'addr-1',
      label: 'Home',
      house: '12th Main Road',
      street: 'HAL 2nd Stage',
      area: 'Indiranagar',
      city: user?.city || 'Bengaluru',
      state: user?.state || 'Karnataka',
      pincode: user?.pincode || user?.pinCode || '560038',
      landmark: '',
      isDefault: true,
    },
  ]);
  const [newAddrLabel, setNewAddrLabel] = useState('Home');
  const [newAddrHouse, setNewAddrHouse] = useState('');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrArea, setNewAddrArea] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrState, setNewAddrState] = useState('');
  const [newAddrPin, setNewAddrPin] = useState('');
  const [newAddrLandmark, setNewAddrLandmark] = useState('');
  const [newAddrDefault, setNewAddrDefault] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [showAddrForm, setShowAddrForm] = useState(true);
  const [detectingLoc, setDetectingLoc] = useState(false);

  // Change Password modal state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrPass, setShowCurrPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfPass, setShowConfPass] = useState(false);
  const [updatingPass, setUpdatingPass] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const accountMenu = [
    { label: 'Personal Information', icon: User, color: '#F97316', bg: '#FFF7ED', onPress: onEditProfile },
    { label: 'Change Password', icon: Lock, color: '#0F766E', bg: '#F0FDFA', onPress: () => setActiveModal('changePassword') },
    { label: 'My Addresses', icon: MapPin, color: '#0EA5E9', bg: '#F0F9FF', onPress: () => setActiveModal('addresses') },
    { label: 'My Bookings', icon: Calendar, color: '#2563EB', bg: '#EFF6FF', onPress: () => onNavigate && onNavigate('Bookings') },
    { label: 'My Insurance', icon: ShieldCheck, color: '#9333EA', bg: '#FAF5FF', onPress: () => onNavigate && onNavigate('Insurance') },
    { label: 'Payment History', icon: CreditCard, color: '#10B981', bg: '#ECFDF5', onPress: () => setActiveModal('payments') },
    { label: 'Notifications', icon: Bell, color: '#8B5CF6', bg: '#F5F3FF', onPress: () => onNavigate && onNavigate('Notifications') },
    { label: 'Help & Support', icon: Headphones, color: '#EF4444', bg: '#FEF2F2', onPress: () => onNavigate && onNavigate('HelpSupport') },
  ];

  const resetAddressForm = (keepLabel = 'Home') => {
    setEditingAddrId(null);
    setNewAddrLabel(keepLabel);
    setNewAddrHouse('');
    setNewAddrStreet('');
    setNewAddrArea('');
    setNewAddrCity('');
    setNewAddrState('');
    setNewAddrPin('');
    setNewAddrLandmark('');
    setNewAddrDefault(false);
  };

  const handleStartEditAddress = (addr) => {
    setEditingAddrId(addr.id);
    setNewAddrLabel(addr.label || 'Home');
    setNewAddrHouse(addr.house || '');
    setNewAddrStreet(addr.street || '');
    setNewAddrArea(addr.area || '');
    setNewAddrCity(addr.city || '');
    setNewAddrState(addr.state || '');
    setNewAddrPin(addr.pincode || '');
    setNewAddrLandmark(addr.landmark || '');
    setNewAddrDefault(Boolean(addr.isDefault));
    setShowAddrForm(true);
    setTimeout(() => {
      addressScrollRef.current?.scrollToEnd?.({ animated: true });
    }, 120);
  };

  const handleSelectAddressLabel = (lbl) => {
    setNewAddrLabel(lbl);
    setShowAddrForm(true);
  };

  const handleAddOrUpdateAddress = () => {
    const cleanPin = newAddrPin.replace(/\D/g, '').slice(0, 6);
    if (!newAddrStreet.trim() && !newAddrHouse.trim()) {
      showAlert('Missing Details', 'Please enter House / Door Number or Street Name.');
      return;
    }
    if (!newAddrCity.trim() || cleanPin.length !== 6) {
      showAlert('Missing Details', 'Please enter a valid City and 6-digit PIN Code.');
      return;
    }
    if (editingAddrId) {
      setAddresses((prev) =>
        prev.map((a) => {
          if (a.id === editingAddrId) {
            return {
              ...a,
              label: newAddrLabel,
              house: newAddrHouse.trim(),
              street: newAddrStreet.trim(),
              area: newAddrArea.trim(),
              city: newAddrCity.trim(),
              state: newAddrState.trim() || 'Karnataka',
              pincode: cleanPin,
              landmark: newAddrLandmark.trim(),
              isDefault: newAddrDefault || a.isDefault,
            };
          }
          return newAddrDefault ? { ...a, isDefault: false } : a;
        })
      );
      resetAddressForm();
      showAlert('Address Updated', 'Your saved address has been updated.');
      return;
    }
    setAddresses((prev) => [
      ...(newAddrDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev),
      {
        id: `addr-${Date.now()}`,
        label: newAddrLabel,
        house: newAddrHouse.trim(),
        street: newAddrStreet.trim(),
        area: newAddrArea.trim(),
        city: newAddrCity.trim(),
        state: newAddrState.trim() || 'Karnataka',
        pincode: cleanPin,
        landmark: newAddrLandmark.trim(),
        isDefault: newAddrDefault || prev.length === 0,
      },
    ]);
    resetAddressForm();
    showAlert('Address Saved', 'Your new address has been added.');
  };

  const handleDetectLocation = async () => {
    if (detectingLoc) return;
    setDetectingLoc(true);
    setShowAddrForm(true);
    try {
      const addr = await detectCurrentAddress();
      if (addr.houseNo && !newAddrHouse.trim()) setNewAddrHouse(addr.houseNo);
      if (addr.street) setNewAddrStreet(addr.street);
      if (addr.area) setNewAddrArea(addr.area);
      if (addr.city) setNewAddrCity(addr.city);
      if (addr.state) setNewAddrState(addr.state);
      if (addr.pinCode) setNewAddrPin(addr.pinCode);
      if (addr.landmark) setNewAddrLandmark(addr.landmark);
      showAlert('Location Detected', 'Address fields have been filled from your live GPS location. Review and tap Save Address.');
    } catch (err) {
      if (err?.code === 'GPS_DISABLED') {
        showAlert(
          'Enable GPS Location',
          err?.message || 'Location/GPS is turned off on your device. Turn it on to detect your current address.',
          {
            confirmText: 'Open Settings',
            cancelText: 'Cancel',
            onConfirm: () => {
              closeAlert();
              openDeviceLocationSettings();
            },
          }
        );
      } else if (err?.code === 'PERMISSION_DENIED') {
        showAlert('Permission Denied', err?.message || 'Please allow location permission or enter your address manually.');
      } else {
        showAlert('Location Error', err?.message || 'Could not detect your current location.');
      }
    } finally {
      setDetectingLoc(false);
    }
  };

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowCurrPass(false);
    setShowNewPass(false);
    setShowConfPass(false);
  };

  const handleUpdatePassword = async () => {
    if (updatingPass) return;
    const check = validatePasswordChange({
      currentPassword,
      newPassword,
      confirmPassword: confirmNewPassword,
    });
    if (!check.valid) {
      showAlert('Validation', check.message);
      return;
    }
    setUpdatingPass(true);
    try {
      if (onChangePassword) {
        await onChangePassword(currentPassword, newPassword);
      } else {
        throw new Error('Password update service is unavailable.');
      }
      resetPasswordForm();
      setActiveModal(null);
      showAlert('Password Updated', 'Your account password has been changed successfully.');
    } catch (err) {
      showAlert('Update Failed', err?.message || 'Unable to update password. Please verify your current password.');
    } finally {
      setUpdatingPass(false);
    }
  };

  const formatAddressLine = (addr) => {
    const parts = [addr.house, addr.street, addr.area, addr.city, addr.state].filter(Boolean);
    const joined = parts.join(', ');
    return addr.pincode ? `${joined} - ${addr.pincode}` : joined;
  };

  const computePaymentBreakdown = (b) => {
    const total = Number(b.totalAmount ?? 0);
    const advance = Number(b.advancePaid ?? 0);
    const isPaid = String(b.paymentStatus || '').toLowerCase().includes('fully') || b.paymentStatus === 'Paid';
    const balance = isPaid ? 0 : Number(b.remainingAmount ?? b.balanceDue ?? Math.max(0, total - advance));
    const subtotal = Number(b.subtotal ?? Math.round(total / 1.18));
    const taxes = Number(b.taxAmount ?? b.gst ?? Math.max(0, total - subtotal));
    const discount = Number(b.discountAmount ?? b.discount ?? 0);
    const services = Array.isArray(b.services) && b.services.length > 0
      ? b.services.map((s) => (typeof s === 'string' ? { name: s, price: null } : { name: s.name || s.title || 'Service', price: s.price ?? null }))
      : [{ name: b.service || b.serviceName || 'Car Service', price: subtotal || total }];
    return {
      total,
      advance,
      balance,
      subtotal,
      taxes,
      discount,
      isPaid,
      services,
      txnId: b.balanceTxnId || b.advanceTxnId || b.transactionId || `TXN-${b.id}`,
      method: b.balanceMethod || b.paymentMethod || 'UPI',
      status: b.paymentStatus || (isPaid ? 'Fully Paid' : advance > 0 ? 'Advance Paid' : 'Pending'),
    };
  };

  return (
    <View style={styles.container}>
      <Header title="My Profile" onBack={onBack} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 100 }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.profileHeroCard, { opacity: fadeAnim }]}>
          <View style={styles.profileAvatarRing}>
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={{ width: 60, height: 60, borderRadius: 30 }} />
            ) : (
              <User size={28} color={COLORS.navy} strokeWidth={1.75} />
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.heroName} numberOfLines={1}>
                {user?.name || 'Customer'}
              </Text>
              <BadgeCheck size={16} color={COLORS.success} strokeWidth={2} />
            </View>
            <Text style={styles.heroPhone} numberOfLines={1}>
              {user?.phone || '+91 9876543210'}
            </Text>
            <Text style={styles.heroEmail} numberOfLines={1}>
              {user?.email || 'customer@cccp.in'}
            </Text>
          </View>
          <TouchableOpacity style={styles.heroEditBtn} onPress={onEditProfile}>
            <Edit3 size={14} color="#EA580C" strokeWidth={2} />
            <Text style={styles.heroEditText}>Edit</Text>
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.menuCard}>
          {accountMenu.map((item, idx) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.label}
                style={[styles.menuRow, idx < accountMenu.length - 1 && styles.menuBorder]}
                onPress={item.onPress}
              >
                <View style={styles.menuLeft}>
                  <View style={[styles.smallIcon, { backgroundColor: item.bg }]}>
                    <Icon size={16} color={item.color} strokeWidth={1.75} />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </View>
                <ChevronRight size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <LogOut size={18} color={COLORS.emergency} strokeWidth={1.75} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* My Addresses Modal */}
      <Modal visible={activeModal === 'addresses'} transparent animationType="slide" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.sheetOverlay}>
          <View style={[styles.sheetCard, { maxHeight: '90%' }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>My Addresses</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <X size={22} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <ScrollView
              ref={addressScrollRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 10, paddingBottom: 24 }}
            >
              {addresses.map((addr) => {
                const isEditing = editingAddrId === addr.id;
                return (
                  <View
                    key={addr.id}
                    style={[
                      styles.addressCard,
                      (addr.isDefault || isEditing) && { borderColor: COLORS.primary, backgroundColor: '#FFFDF8' },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.addressLabel}>
                        {addr.label} {addr.isDefault ? '(Default)' : ''}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                        <TouchableOpacity onPress={() => handleStartEditAddress(addr)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Edit3 size={16} color="#F97316" strokeWidth={1.75} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            if (editingAddrId === addr.id) resetAddressForm();
                            setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
                          }}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Trash2 size={16} color={COLORS.emergency} strokeWidth={1.75} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text style={styles.addressText}>{formatAddressLine(addr)}</Text>
                    {addr.landmark ? <Text style={styles.addressLandmark}>Landmark: {addr.landmark}</Text> : null}
                  </View>
                );
              })}

              <View style={[styles.rowBetween, { marginTop: 6 }]}>
                <Text style={styles.formSectionTitle}>
                  {editingAddrId ? 'Edit Address' : 'Add New Address'}
                </Text>
                {editingAddrId ? (
                  <TouchableOpacity onPress={() => resetAddressForm()}>
                    <Text style={styles.cancelEditText}>Cancel Edit</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['Home', 'Work', 'Other'].map((lbl) => {
                  const active = newAddrLabel === lbl;
                  return (
                    <TouchableOpacity
                      key={lbl}
                      onPress={() => handleSelectAddressLabel(lbl)}
                      style={[styles.labelChip, active && styles.labelChipActive]}
                    >
                      <Text style={[styles.labelChipText, active && styles.labelChipTextActive]}>{lbl}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                onPress={handleDetectLocation}
                disabled={detectingLoc}
                style={styles.liveLocBtn}
              >
                {detectingLoc ? (
                  <ActivityIndicator size="small" color="#EA580C" />
                ) : (
                  <Crosshair size={16} color="#EA580C" strokeWidth={2} />
                )}
                <Text style={styles.liveLocText}>
                  {detectingLoc ? 'Detecting location...' : 'Use Current Live Location'}
                </Text>
              </TouchableOpacity>

              {showAddrForm && (
                <View style={{ gap: 9 }}>
                  <View>
                    <Text style={styles.inputLabel}>House / Door Number</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. No. 42, Flat 3B"
                      placeholderTextColor="#94A3B8"
                      value={newAddrHouse}
                      onChangeText={setNewAddrHouse}
                    />
                  </View>
                  <View>
                    <Text style={styles.inputLabel}>Street Name *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 12th Main Road"
                      placeholderTextColor="#94A3B8"
                      value={newAddrStreet}
                      onChangeText={setNewAddrStreet}
                    />
                  </View>
                  <View>
                    <Text style={styles.inputLabel}>Area / Locality</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. HAL 2nd Stage, Indiranagar"
                      placeholderTextColor="#94A3B8"
                      value={newAddrArea}
                      onChangeText={setNewAddrArea}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>City *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="City"
                        placeholderTextColor="#94A3B8"
                        value={newAddrCity}
                        onChangeText={setNewAddrCity}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>State *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="State"
                        placeholderTextColor="#94A3B8"
                        value={newAddrState}
                        onChangeText={setNewAddrState}
                      />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>PIN Code *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="6 digits"
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={newAddrPin}
                        onChangeText={(t) => setNewAddrPin(t.replace(/\D/g, '').slice(0, 6))}
                      />
                    </View>
                    <View style={{ flex: 1.2 }}>
                      <Text style={styles.inputLabel}>Landmark (Optional)</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Nearby landmark"
                        placeholderTextColor="#94A3B8"
                        value={newAddrLandmark}
                        onChangeText={setNewAddrLandmark}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => setNewAddrDefault((d) => !d)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}
                  >
                    <CheckCircle2 size={18} color={newAddrDefault ? '#F5820D' : '#CBD5E1'} strokeWidth={2} />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textPrimary }}>
                      Set as Default Address
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.saveBtn} onPress={handleAddOrUpdateAddress}>
                    <Text style={styles.saveText}>
                      {editingAddrId ? 'Update Address' : 'Save Address'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment History Modal */}
      <Modal
        visible={activeModal === 'payments'}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setSelectedPayment(null);
          setActiveModal(null);
        }}
      >
        <View style={styles.sheetOverlay}>
          <View style={[styles.sheetCard, { maxHeight: '85%' }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {selectedPayment ? 'Payment Details' : 'Payment History'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (selectedPayment) setSelectedPayment(null);
                  else setActiveModal(null);
                }}
              >
                <X size={22} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {selectedPayment ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 20 }}>
                {(() => {
                  const detail = computePaymentBreakdown(selectedPayment);
                  const badgeStyle = getPaymentStatusColors(detail.status);
                  return (
                    <>
                      <View style={styles.payDetailHero}>
                        <Text style={styles.payDetailTotal}>₹{detail.total}</Text>
                        <View style={[styles.payStatusPill, { backgroundColor: badgeStyle.bg }]}>
                          <Text style={[styles.payStatusPillText, { color: badgeStyle.color }]}>{detail.status}</Text>
                        </View>
                        <Text style={styles.payDetailMeta}>
                          Booking #{selectedPayment.id} • {selectedPayment.date || 'N/A'}{selectedPayment.time ? ` • ${selectedPayment.time}` : ''}
                        </Text>
                      </View>

                      <View style={styles.payDetailCard}>
                        <Text style={styles.paySectionLabel}>Services Included</Text>
                        {detail.services.map((s, idx) => (
                          <View key={`${s.name}-${idx}`} style={styles.payRow}>
                            <Text style={styles.payItemName}>{s.name}</Text>
                            {s.price !== null ? <Text style={styles.payItemVal}>₹{Number(s.price)}</Text> : null}
                          </View>
                        ))}
                      </View>

                      <View style={styles.payDetailCard}>
                        <Text style={styles.paySectionLabel}>Cost Breakdown</Text>
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Subtotal</Text>
                          <Text style={styles.payItemVal}>₹{detail.subtotal}</Text>
                        </View>
                        {detail.discount > 0 && (
                          <View style={styles.payRow}>
                            <Text style={styles.payItemLabel}>Discount</Text>
                            <Text style={[styles.payItemVal, { color: COLORS.success }]}>-₹{detail.discount}</Text>
                          </View>
                        )}
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Taxes / GST</Text>
                          <Text style={styles.payItemVal}>₹{detail.taxes}</Text>
                        </View>
                        <View style={styles.payDivider} />
                        <View style={styles.payRow}>
                          <Text style={styles.payBoldLabel}>Total Amount</Text>
                          <Text style={styles.payBoldVal}>₹{detail.total}</Text>
                        </View>
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Advance Paid</Text>
                          <Text style={[styles.payItemVal, { color: COLORS.success }]}>₹{detail.advance}</Text>
                        </View>
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Balance Due</Text>
                          <Text style={[styles.payItemVal, { color: detail.balance > 0 ? '#EA580C' : COLORS.success }]}>
                            ₹{detail.balance}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.payDetailCard}>
                        <Text style={styles.paySectionLabel}>Transaction Information</Text>
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Payment Method</Text>
                          <Text style={styles.payItemVal}>{detail.method}</Text>
                        </View>
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Transaction ID</Text>
                          <Text style={[styles.payItemVal, { flex: 1, textAlign: 'right', paddingLeft: 12 }]} numberOfLines={2}>
                            {detail.txnId}
                          </Text>
                        </View>
                        <View style={styles.payRow}>
                          <Text style={styles.payItemLabel}>Date &amp; Time</Text>
                          <Text style={styles.payItemVal}>
                            {selectedPayment.date || 'N/A'}{selectedPayment.time ? ` • ${selectedPayment.time}` : ''}
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity style={styles.saveBtn} onPress={() => setSelectedPayment(null)}>
                        <Text style={styles.saveText}>Back to Payment History</Text>
                      </TouchableOpacity>
                    </>
                  );
                })()}
              </ScrollView>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
                {bookings.length === 0 ? (
                  <Text style={styles.emptyModalText}>No payment transactions yet.</Text>
                ) : (
                  bookings.map((b) => {
                    const badgeStyle = getPaymentStatusColors(b.paymentStatus);
                    return (
                      <TouchableOpacity
                        key={b.id}
                        activeOpacity={0.8}
                        onPress={() => setSelectedPayment(b)}
                        style={styles.paymentCard}
                      >
                        <View style={styles.paymentCardTop}>
                          <Text style={styles.paymentTitle}>
                            #{b.id} • {b.service || b.serviceName || 'Car Service'}
                          </Text>
                          <Text style={styles.paymentPrice}>₹{Number(b.totalAmount ?? 0)}</Text>
                        </View>
                        <View style={[styles.rowBetween, { marginTop: 4 }]}>
                          <Text style={styles.paymentMeta}>
                            {b.date || 'N/A'} • {b.paymentMethod || 'UPI'}
                          </Text>
                          <View style={[styles.payMiniBadge, { backgroundColor: badgeStyle.bg }]}>
                            <Text style={[styles.payMiniBadgeText, { color: badgeStyle.color }]}>
                              {b.paymentStatus || 'Pending'}
                            </Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={activeModal === 'changePassword'}
        transparent
        animationType="fade"
        onRequestClose={() => {
          resetPasswordForm();
          setActiveModal(null);
        }}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.creamModalCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.creamModalTitle}>Change Password</Text>
              <TouchableOpacity
                onPress={() => {
                  resetPasswordForm();
                  setActiveModal(null);
                }}
              >
                <X size={20} color="#475569" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.creamModalSub}>
              Use at least 8 characters with a mix of letters and numbers.
            </Text>

            <View style={styles.passFieldWrap}>
              <Lock size={16} color="#64748B" strokeWidth={1.75} />
              <TextInput
                style={styles.passFieldInput}
                placeholder="Current Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showCurrPass}
                value={currentPassword}
                onChangeText={setCurrentPassword}
              />
              <TouchableOpacity onPress={() => setShowCurrPass((v) => !v)}>
                {showCurrPass ? (
                  <EyeOff size={18} color="#64748B" strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color="#64748B" strokeWidth={1.75} />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.passFieldWrap}>
              <Lock size={16} color="#64748B" strokeWidth={1.75} />
              <TextInput
                style={styles.passFieldInput}
                placeholder="New Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showNewPass}
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <TouchableOpacity onPress={() => setShowNewPass((v) => !v)}>
                {showNewPass ? (
                  <EyeOff size={18} color="#64748B" strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color="#64748B" strokeWidth={1.75} />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.passFieldWrap}>
              <Lock size={16} color="#64748B" strokeWidth={1.75} />
              <TextInput
                style={styles.passFieldInput}
                placeholder="Confirm New Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showConfPass}
                value={confirmNewPassword}
                onChangeText={setConfirmNewPassword}
              />
              <TouchableOpacity onPress={() => setShowConfPass((v) => !v)}>
                {showConfPass ? (
                  <EyeOff size={18} color="#64748B" strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color="#64748B" strokeWidth={1.75} />
                )}
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity
                style={styles.creamCancelBtn}
                onPress={() => {
                  resetPasswordForm();
                  setActiveModal(null);
                }}
              >
                <Text style={styles.creamCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { flex: 1.4, borderRadius: 999 }]}
                disabled={updatingPass}
                onPress={handleUpdatePassword}
              >
                <Text style={styles.saveText}>
                  {updatingPass ? 'Updating...' : 'Update Password'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* About / Privacy / Terms Modal */}
      <Modal visible={['about', 'privacy', 'terms'].includes(activeModal)} transparent animationType="fade" onRequestClose={() => setActiveModal(null)}>
        <View style={styles.centerOverlay}>
          <View style={styles.creamModalCard}>
            <Text style={styles.creamModalTitle}>
              {activeModal === 'about' ? 'About CCCP' : activeModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </Text>
            <Text style={styles.creamModalSub}>
              {activeModal === 'about'
                ? 'CCCP (Complete Car Care Platform) v1.0.0\nCare • Connect • Assist\nYour trusted automotive service, roadside assistance, and vehicle care partner.'
                : activeModal === 'privacy'
                ? 'CCCP respects your privacy. Your personal details, vehicle records, and booking history are encrypted and used strictly to deliver automotive services.'
                : 'By using the CCCP Customer App, you agree to standard service booking, cancellation, and two-stage payment terms.'}
            </Text>
            <TouchableOpacity style={[styles.saveBtn, { borderRadius: 999, marginTop: 8 }]} onPress={() => setActiveModal(null)}>
              <Text style={styles.saveText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        confirmText={alertState.confirmText}
        cancelText={alertState.cancelText}
        onConfirm={alertState.onConfirm || closeAlert}
        onCancel={closeAlert}
        onClose={closeAlert}
      />
    </View>
  );
}

export function EditProfileScreen({ user, onBack, onSave }) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [dob, setDob] = useState(user?.dob || '15 Aug 1995');
  const [gender, setGender] = useState(user?.gender || 'Male');
  const [address, setAddress] = useState(user?.address || '12th Main Road, Indiranagar');
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [stateName, setStateName] = useState(user?.state || 'Karnataka');
  const [pinCode, setPinCode] = useState(user?.pinCode || user?.pincode || '560038');
  const [saving, setSaving] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const handleSave = async () => {
    if (saving) return;
    if (!name.trim() || !email.trim()) {
      setAlertState({ visible: true, title: 'Validation', message: 'Name and Email are required.' });
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...user,
        name: name.trim(),
        email: email.trim(),
        dob: dob.trim(),
        gender: gender.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
      });
    } catch (err) {
      setAlertState({ visible: true, title: 'Update Failed', message: err?.message || 'Unable to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Edit Profile" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.sectionCard}>
          <Text style={styles.fieldLabel}>Full Name *</Text>
          <TextInput style={styles.fieldInput} value={name} onChangeText={setName} />

          <Text style={styles.fieldLabel}>Email Address *</Text>
          <TextInput style={styles.fieldInput} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

          <Text style={styles.fieldLabel}>Date of Birth</Text>
          <TextInput style={styles.fieldInput} value={dob} onChangeText={setDob} />

          <Text style={styles.fieldLabel}>Gender</Text>
          <TextInput style={styles.fieldInput} value={gender} onChangeText={setGender} />

          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput style={styles.fieldInput} value={address} onChangeText={setAddress} />

          <Text style={styles.fieldLabel}>City</Text>
          <TextInput style={styles.fieldInput} value={city} onChangeText={setCity} />

          <Text style={styles.fieldLabel}>State</Text>
          <TextInput style={styles.fieldInput} value={stateName} onChangeText={setStateName} />

          <Text style={styles.fieldLabel}>PIN Code</Text>
          <TextInput style={styles.fieldInput} value={pinCode} onChangeText={setPinCode} keyboardType="number-pad" maxLength={6} />

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity style={[styles.cancelBtn, { flex: 1 }]} onPress={onBack}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1.5, marginTop: 0 }]} onPress={handleSave} disabled={saving}>
              <Text style={styles.primaryBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </TouchableOpacity>
          </View>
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

export function HelpSupportScreen({ onBack, onOpenLiveChat }) {
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });
  return (
    <View style={styles.container}>
      <Header title="Help & Support" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.centerBox}>
          <View style={styles.illusCircle}>
            <Headphones size={48} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <Text style={styles.bigTitle}>We&apos;re here to help!</Text>
          <Text style={styles.subText}>
            Get in touch with our support team anytime you need assistance.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => (onOpenLiveChat ? onOpenLiveChat() : setAlertState({ visible: true, title: 'Live Chat', message: 'Connecting to CCCP Support agent...' }))}
        >
          <MessageSquare size={18} color={COLORS.white} strokeWidth={1.75} />
          <Text style={styles.primaryBtnText}>Live Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => setAlertState({ visible: true, title: 'Call Support', message: 'Dialing 1800-123-CCCP...' })}
        >
          <Phone size={18} color={COLORS.navy} strokeWidth={1.75} />
          <Text style={styles.secondaryBtnText}>Call Us</Text>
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

export function OffersRewardsScreen({ onBack }) {
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });
  return (
    <View style={styles.container}>
      <Header title="Offers & Rewards" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.centerBox}>
          <View style={styles.illusCircle}>
            <Gift size={48} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <Text style={styles.bigTitle}>Special Offers{'\n'}Just for You!</Text>
          <Text style={styles.subText}>
            Get exclusive discounts and rewards on CCCP services.
          </Text>
        </View>

        <View style={styles.offerCard}>
          <Text style={styles.offerCode}>CCCP20</Text>
          <Text style={styles.offerTitle}>Get 20% off on your next service!</Text>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => setAlertState({ visible: true, title: 'Offers', message: 'Promo code CCCP20 copied!' })}
        >
          <Text style={styles.primaryBtnText}>View Offers</Text>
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

export function SafetyTipsScreen({ onBack }) {
  const tips = [
    'Keep an emergency kit',
    'Check tyre pressure regularly',
    'Avoid driving in extreme weather',
    'Follow traffic rules',
  ];

  return (
    <View style={styles.container}>
      <Header title="Safety Tips" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.centerBox}>
          <View style={styles.illusCircle}>
            <Shield size={48} color={COLORS.primary} strokeWidth={1.75} />
          </View>
          <Text style={styles.bigTitle}>Stay Safe on the Road</Text>
        </View>

        <View style={styles.tipsCard}>
          {tips.map((t) => (
            <View key={t} style={styles.tipRow}>
              <CheckCircle2 size={18} color={COLORS.success} strokeWidth={2} />
              <Text style={styles.tipText}>{t}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={onBack}>
          <Text style={styles.primaryBtnText}>Know More</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  scroll: { padding: 16, gap: 16, paddingBottom: 100 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  profileHeroCard: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB', padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profileAvatarRing: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFF7ED', borderWidth: 2, borderColor: '#F97316', alignItems: 'center', justifyContent: 'center' },
  heroName: { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  heroPhone: { fontSize: 14, color: '#4B5563', marginTop: 2 },
  heroEmail: { fontSize: 14, color: '#6B7280', marginTop: 1 },
  heroEditBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFF7ED', borderRadius: 9999, paddingHorizontal: 12, paddingVertical: 7, marginLeft: 8 },
  heroEditText: { fontSize: 14, fontWeight: '600', color: '#EA580C' },
  menuCard: { backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  menuRow: { paddingHorizontal: 16, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  smallIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  logoutBtn: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 14, fontWeight: '800', color: COLORS.emergency },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.52)', justifyContent: 'flex-end' },
  sheetCard: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#1E293B' },
  centerOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.52)', justifyContent: 'center', alignItems: 'center', padding: 22 },
  creamModalCard: { width: '100%', backgroundColor: '#FAF6F0', borderRadius: 20, padding: 22, gap: 10, borderWidth: 1, borderColor: '#EDE4D7' },
  creamModalTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  creamModalSub: { fontSize: 13, color: '#475569', lineHeight: 19, marginBottom: 4 },
  creamCancelBtn: { flex: 1, borderRadius: 999, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D6CFC4', backgroundColor: '#FFFFFF' },
  creamCancelText: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  addressCard: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  addressLabel: { fontSize: 13, fontWeight: '800', color: COLORS.navy },
  addressText: { fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 18 },
  addressLandmark: { fontSize: 11, color: '#64748B', marginTop: 2 },
  formSectionTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  cancelEditText: { fontSize: 12, fontWeight: '700', color: '#EA580C' },
  labelChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  labelChipActive: { borderColor: '#F5820D', backgroundColor: '#FFF7ED' },
  labelChipText: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  labelChipTextActive: { color: '#F5820D' },
  liveLocBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FDBA74', borderRadius: 12, paddingVertical: 11 },
  liveLocText: { fontSize: 13, fontWeight: '700', color: '#EA580C' },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 14, color: '#1E293B' },
  saveBtn: { backgroundColor: '#F5820D', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  passFieldWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2D9CC', borderRadius: 14, paddingHorizontal: 14, height: 48 },
  passFieldInput: { flex: 1, fontSize: 14, color: '#1E293B' },
  emptyModalText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 20 },
  paymentCard: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 13, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  paymentCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  paymentTitle: { flex: 1, paddingRight: 12, fontSize: 13, fontWeight: '800', color: '#1E293B', lineHeight: 19 },
  paymentPrice: { flexShrink: 0, fontSize: 14, fontWeight: '800', color: COLORS.success },
  paymentMeta: { fontSize: 12, color: COLORS.textSecondary, flex: 1, paddingRight: 8 },
  payMiniBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, flexShrink: 0 },
  payMiniBadgeText: { fontSize: 11, fontWeight: '700' },
  payDetailHero: { backgroundColor: '#FAF6F0', borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#EDE4D7', gap: 6 },
  payDetailTotal: { fontSize: 28, fontWeight: '900', color: '#1E293B' },
  payStatusPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  payStatusPillText: { fontSize: 12, fontWeight: '800' },
  payDetailMeta: { fontSize: 12, color: '#475569', textAlign: 'center' },
  payDetailCard: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  paySectionLabel: { fontSize: 12, fontWeight: '800', color: COLORS.navy, textTransform: 'uppercase', letterSpacing: 0.4 },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  payItemName: { flex: 1, paddingRight: 12, fontSize: 13, fontWeight: '700', color: '#1E293B' },
  payItemLabel: { fontSize: 13, color: '#475569' },
  payItemVal: { flexShrink: 0, fontSize: 13, fontWeight: '700', color: '#1E293B' },
  payBoldLabel: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  payBoldVal: { flexShrink: 0, fontSize: 15, fontWeight: '900', color: '#F5820D' },
  payDivider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 2 },
  centerBox: { alignItems: 'center', paddingVertical: 14, gap: 10 },
  illusCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#FFF0DC', alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  subText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 16 },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 28, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  secondaryBtn: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 28, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryBtnText: { color: COLORS.navy, fontSize: 15, fontWeight: '800' },
  offerCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', gap: 6 },
  offerCode: { fontSize: 12, fontWeight: '800', color: COLORS.primary, backgroundColor: '#FFF0DC', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  offerTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  tipsCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tipText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  sectionCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F3E8D8', gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary, marginTop: 6 },
  fieldInput: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 13, color: COLORS.textPrimary },
  cancelBtn: { borderRadius: 28, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
});
