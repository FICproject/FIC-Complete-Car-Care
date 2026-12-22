import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, TextInput, Image, Animated, Modal } from 'react-native';
import {
  ChevronLeft,
  User,
  Calendar,
  MapPin,
  HelpCircle,
  LogOut,
  ChevronRight,
  Headphones,
  MessageSquare,
  Phone,
  Gift,
  Shield,
  CheckCircle2,
  Car,
  ShieldCheck,
  Edit3,
  Bell,
  Globe,
  FileText,
  BadgeCheck,
  CreditCard,
  Building2,
  Info,
  X,
  Plus,
  Trash2,
  Crosshair,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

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

export function ProfileScreen({
  user,
  bookings = [],
  onBack,
  onNavigate,
  onEditProfile,
  onLogout,
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [activeModal, setActiveModal] = useState(null); // 'addresses' | 'payments' | 'about' | 'privacy' | 'terms'
  const [addresses, setAddresses] = useState([
    {
      id: 'addr-1',
      label: 'Home',
      house: '12th Main Road',
      street: 'HAL 2nd Stage, Indiranagar',
      city: user?.city || 'Bengaluru',
      state: user?.state || 'Karnataka',
      pincode: user?.pincode || '560038',
      isDefault: true,
    },
  ]);
  const [newAddrLabel, setNewAddrLabel] = useState('Work');
  const [newAddrLine, setNewAddrLine] = useState('');
  const [newAddrLandmark, setNewAddrLandmark] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrDistrict, setNewAddrDistrict] = useState('');
  const [newAddrState, setNewAddrState] = useState('');
  const [newAddrPin, setNewAddrPin] = useState('');
  const [newAddrDefault, setNewAddrDefault] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [detectingLoc, setDetectingLoc] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const accountMenu = [
    { label: 'Personal Information', icon: User, color: '#F97316', bg: '#FFF7ED', onPress: onEditProfile },
    { label: 'My Addresses', icon: MapPin, color: '#0EA5E9', bg: '#F0F9FF', onPress: () => setActiveModal('addresses') },
    { label: 'My Bookings', icon: Calendar, color: '#2563EB', bg: '#EFF6FF', onPress: () => onNavigate && onNavigate('Bookings') },
    { label: 'My Insurance', icon: ShieldCheck, color: '#9333EA', bg: '#FAF5FF', onPress: () => onNavigate && onNavigate('Insurance') },
    { label: 'Payment History', icon: CreditCard, color: '#10B981', bg: '#ECFDF5', onPress: () => setActiveModal('payments') },
    { label: 'Notifications', icon: Bell, color: '#8B5CF6', bg: '#F5F3FF', onPress: () => onNavigate && onNavigate('Notifications') },
    { label: 'Help & Support', icon: Headphones, color: '#EF4444', bg: '#FEF2F2', onPress: () => onNavigate && onNavigate('HelpSupport') },
  ];

  const resetAddressForm = () => {
    setEditingAddrId(null);
    setNewAddrLabel('Work');
    setNewAddrLine('');
    setNewAddrLandmark('');
    setNewAddrCity('');
    setNewAddrDistrict('');
    setNewAddrState('');
    setNewAddrPin('');
    setNewAddrDefault(false);
  };

  const handleAddAddress = () => {
    if (!newAddrLine.trim() || !newAddrCity.trim() || !newAddrPin.trim()) {
      Alert.alert('Missing Details', 'Please enter street address, city, and PIN code.');
      return;
    }
    if (editingAddrId) {
      setAddresses((prev) =>
        prev.map((a) => {
          if (a.id === editingAddrId) {
            return {
              ...a,
              label: newAddrLabel,
              house: newAddrLine.trim(),
              street: newAddrLandmark.trim(),
              city: newAddrCity.trim(),
              district: newAddrDistrict.trim(),
              state: newAddrState.trim() || 'Karnataka',
              pincode: newAddrPin.trim(),
              isDefault: newAddrDefault || a.isDefault,
            };
          }
          return newAddrDefault ? { ...a, isDefault: false } : a;
        })
      );
      resetAddressForm();
      return;
    }
    setAddresses((prev) => [
      ...(newAddrDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev),
      {
        id: `addr-${Date.now()}`,
        label: newAddrLabel,
        house: newAddrLine.trim(),
        street: newAddrLandmark.trim(),
        city: newAddrCity.trim(),
        district: newAddrDistrict.trim(),
        state: newAddrState.trim() || 'Karnataka',
        pincode: newAddrPin.trim(),
        isDefault: newAddrDefault,
      },
    ]);
    resetAddressForm();
  };

  const handleDetectLocation = () => {
    setDetectingLoc(true);
    setTimeout(() => {
      setNewAddrLine('12th Main Road, HAL 2nd Stage');
      setNewAddrLandmark('Indiranagar');
      setNewAddrCity('Bengaluru');
      setNewAddrDistrict('Bengaluru Urban');
      setNewAddrState('Karnataka');
      setNewAddrPin('560038');
      setDetectingLoc(false);
    }, 600);
  };

  return (
    <View style={styles.container}>
      <Header title="My Profile" onBack={onBack} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 100 }]} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={{
            opacity: fadeAnim,
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            padding: 16,
            marginBottom: 14,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: '#FFF7ED',
              borderWidth: 2,
              borderColor: '#F97316',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={{ width: 60, height: 60, borderRadius: 30 }} />
            ) : (
              <User size={28} color={COLORS.navy} strokeWidth={1.75} />
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#1A1A1A' }} numberOfLines={1}>
                {user?.name || 'Customer'}
              </Text>
              <BadgeCheck size={16} color={COLORS.success} strokeWidth={2} />
            </View>
            <Text style={{ fontSize: 14, color: '#4B5563', marginTop: 2 }} numberOfLines={1}>
              {user?.phone || '+91 9876543210'}
            </Text>
            <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 1 }} numberOfLines={1}>
              {user?.email || 'customer@cccp.in'}
            </Text>
          </View>
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              backgroundColor: '#FFF7ED',
              borderRadius: 9999,
              paddingHorizontal: 12,
              paddingVertical: 7,
              marginLeft: 8,
            }}
            onPress={onEditProfile}
          >
            <Edit3 size={14} color="#EA580C" strokeWidth={2} />
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#EA580C' }}>Edit</Text>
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
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '85%', backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: COLORS.textPrimary }}>My Addresses</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <X size={22} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
              {addresses.map((addr) => (
                <View key={addr.id} style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: addr.isDefault ? COLORS.primary : COLORS.border }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.navy }}>{addr.label} {addr.isDefault ? '(Default)' : ''}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingAddrId(addr.id);
                          setNewAddrLabel(addr.label);
                          setNewAddrLine(addr.house || '');
                          setNewAddrLandmark(addr.street || '');
                          setNewAddrCity(addr.city || '');
                          setNewAddrDistrict(addr.district || '');
                          setNewAddrState(addr.state || '');
                          setNewAddrPin(addr.pincode || '');
                          setNewAddrDefault(Boolean(addr.isDefault));
                        }}
                      >
                        <Edit3 size={16} color="#F97316" strokeWidth={1.75} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setAddresses((prev) => prev.filter((a) => a.id !== addr.id))}>
                        <Trash2 size={16} color={COLORS.emergency} strokeWidth={1.75} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 4 }}>
                    {addr.house}{addr.street ? `, ${addr.street}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                  </Text>
                </View>
              ))}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary }}>
                  {editingAddrId ? 'Edit Address' : 'Add New Address'}
                </Text>
                {editingAddrId && (
                  <TouchableOpacity onPress={resetAddressForm}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>Cancel Edit</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['Home', 'Work', 'Other'].map((lbl) => (
                  <TouchableOpacity
                    key={lbl}
                    onPress={() => setNewAddrLabel(lbl)}
                    style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: newAddrLabel === lbl ? COLORS.primary : COLORS.border, backgroundColor: newAddrLabel === lbl ? '#FFF7ED' : COLORS.white }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: newAddrLabel === lbl ? COLORS.primary : COLORS.textPrimary }}>{lbl}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                onPress={handleDetectLocation}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: '#FFF7ED',
                  borderWidth: 1,
                  borderColor: '#FDBA74',
                  borderRadius: 12,
                  paddingVertical: 11,
                }}
              >
                <Crosshair size={16} color="#EA580C" strokeWidth={2} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#EA580C' }}>
                  {detectingLoc ? 'Detecting location...' : 'Use Current Live Location'}
                </Text>
              </TouchableOpacity>
              <TextInput style={styles.input} placeholder="Street / Area" value={newAddrLine} onChangeText={setNewAddrLine} />
              <TextInput style={styles.input} placeholder="Building / Landmark" value={newAddrLandmark} onChangeText={setNewAddrLandmark} />
              <TextInput style={styles.input} placeholder="City" value={newAddrCity} onChangeText={setNewAddrCity} />
              <TextInput style={styles.input} placeholder="District" value={newAddrDistrict} onChangeText={setNewAddrDistrict} />
              <TextInput style={styles.input} placeholder="State" value={newAddrState} onChangeText={setNewAddrState} />
              <TextInput style={styles.input} placeholder="PIN Code" keyboardType="number-pad" value={newAddrPin} onChangeText={setNewAddrPin} />
              <TouchableOpacity
                onPress={() => setNewAddrDefault((d) => !d)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}
              >
                <CheckCircle2 size={18} color={newAddrDefault ? '#F97316' : '#CBD5E1'} strokeWidth={2} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.textPrimary }}>Set as Default Address</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  backgroundColor: '#F97316',
                  borderRadius: 12,
                  height: 48,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 4,
                }}
                onPress={handleAddAddress}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
                  {editingAddrId ? 'Update Address' : 'Save Address'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment History Modal */}
      <Modal visible={activeModal === 'payments'} transparent animationType="slide" onRequestClose={() => setActiveModal(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '80%', backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: COLORS.textPrimary }}>Payment History</Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <X size={22} color={COLORS.textSecondary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
              {bookings.length === 0 ? (
                <Text style={{ fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 20 }}>No payment transactions yet.</Text>
              ) : (
                bookings.map((b) => (
                  <View key={b.id} style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.border, gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary }}>#{b.id} • {b.service || b.serviceName}</Text>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.success }}>₹{Number(b.totalAmount ?? 0)}</Text>
                    </View>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>{b.date} • {b.paymentMethod || 'UPI'} • {b.paymentStatus || 'Pending'}</Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* About / Privacy / Terms Modal */}
      <Modal visible={['about', 'privacy', 'terms'].includes(activeModal)} transparent animationType="fade" onRequestClose={() => setActiveModal(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View style={{ width: '100%', backgroundColor: COLORS.white, borderRadius: 24, padding: 22, gap: 10 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.textPrimary }}>
              {activeModal === 'about' ? 'About CCCP' : activeModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 }}>
              {activeModal === 'about'
                ? 'CCCP (Complete Car Care Platform) v1.0.0\nCare • Connect • Assist\nYour trusted automotive service, roadside assistance, and vehicle care partner.'
                : activeModal === 'privacy'
                ? 'CCCP respects your privacy. Your personal details, vehicle records, and booking history are encrypted and used strictly to deliver automotive services.'
                : 'By using the CCCP Customer App, you agree to standard service booking, cancellation, and two-stage payment terms.'}
            </Text>
            <TouchableOpacity style={styles.saveBtn} onPress={() => setActiveModal(null)}>
              <Text style={styles.saveText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  const [pinCode, setPinCode] = useState(user?.pinCode || '560038');

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) return;
    if (!name.trim() || !email.trim()) {
      Alert.alert('Validation', 'Name and Email are required.');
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
      Alert.alert('Update Failed', err?.message || 'Unable to update profile.');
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
          <TextInput style={styles.fieldInput} value={email} onChangeText={setEmail} keyboardType="email-address" />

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
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1.5, marginTop: 0 }]} onPress={handleSave}>
              <Text style={styles.primaryBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function HelpSupportScreen({ onBack }) {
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
          onPress={() => Alert.alert('Live Chat', 'Connecting to CCCP Support agent...')}
        >
          <MessageSquare size={18} color={COLORS.white} strokeWidth={1.75} />
          <Text style={styles.primaryBtnText}>Live Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => Alert.alert('Call Support', 'Dialing 1800-123-CCCP...')}
        >
          <Phone size={18} color={COLORS.navy} strokeWidth={1.75} />
          <Text style={styles.secondaryBtnText}>Call Us</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export function OffersRewardsScreen({ onBack }) {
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
          onPress={() => Alert.alert('Offers', 'Promo code CCCP20 copied!')}
        >
          <Text style={styles.primaryBtnText}>View Offers</Text>
        </TouchableOpacity>
      </ScrollView>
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
  profileTop: { alignItems: 'center', paddingVertical: 12 },
  avatarCircle: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#FFF0DC', borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, marginTop: 10 },
  profilePhone: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  menuCard: { backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  menuRow: { paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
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
  profileCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#F3E8D8', flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#FFF0DC', borderWidth: 1.5, borderColor: '#F97316', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: 58, height: 58 },
  profileSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  editPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFF7ED', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: '#FED7AA' },
  editPillText: { fontSize: 12, fontWeight: '800', color: '#F97316' },
  sectionCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#F3E8D8', gap: 6 },
  sectionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  iconTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  smallIconBox: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontSize: 12, fontWeight: '800', color: '#F97316' },
  infoLine: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  activeBadge: { backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  activeBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.success },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: '#F3E8D8' },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoutBtn: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 14, fontWeight: '800', color: COLORS.emergency },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary, marginTop: 6 },
  fieldInput: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 13, color: COLORS.textPrimary },
  cancelBtn: { borderRadius: 28, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
});
