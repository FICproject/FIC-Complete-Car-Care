import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Linking,
  Modal,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Truck,
  Fuel,
  Disc,
  BatteryCharging,
  Wrench,
  AlertTriangle,
  Crosshair,
  CheckCircle2,
  Phone,
  Navigation,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

const EMERGENCY_SERVICES = [
  {
    id: 'towing',
    title: 'Towing Service',
    desc: 'Vehicle breakdown or accident towing.',
    icon: Truck,
    color: '#F97316',
    bg: '#FFF7ED',
  },
  {
    id: 'fuel',
    title: 'Fuel Delivery',
    desc: 'Emergency petrol or diesel delivery.',
    icon: Fuel,
    color: '#0EA5E9',
    bg: '#F0F9FF',
  },
  {
    id: 'puncture',
    title: 'Puncture Repair',
    desc: 'Tyre puncture and roadside repair.',
    icon: Disc,
    color: '#8B5CF6',
    bg: '#F5F3FF',
  },
  {
    id: 'battery',
    title: 'Battery Jump Start',
    desc: 'Assistance for discharged vehicle batteries.',
    icon: BatteryCharging,
    color: '#10B981',
    bg: '#ECFDF5',
  },
  {
    id: 'repairs',
    title: 'Minor Repairs',
    desc: 'Small mechanical and roadside repairs.',
    icon: Wrench,
    color: '#F59E0B',
    bg: '#FFFBEB',
  },
  {
    id: 'accident',
    title: 'Accident Assistance',
    desc: 'Emergency help following a vehicle accident.',
    icon: AlertTriangle,
    color: '#EF4444',
    bg: '#FEF2F2',
  },
];

const BRAND_MODELS = {
  'Maruti Suzuki': ['Swift (Hatchback)', 'Baleno (Hatchback)', 'Dzire (Sedan)', 'Brezza (SUV)', 'Ertiga (MPV)'],
  Hyundai: ['i20 (Hatchback)', 'Verna (Sedan)', 'Creta (SUV)', 'Venue (Compact SUV)', 'Aura (Sedan)', 'Alcazar (SUV)'],
  Tata: ['Nexon (SUV)', 'Punch (Micro SUV)', 'Altroz (Hatchback)', 'Harrier (SUV)', 'Safari (SUV)'],
  Mahindra: ['XUV700 (SUV)', 'Scorpio-N (SUV)', 'Thar (SUV)', 'XUV 3XO (Compact SUV)'],
  Honda: ['City (Sedan)', 'Amaze (Sedan)', 'Elevate (SUV)'],
  Toyota: ['Innova Crysta (MPV)', 'Fortuner (SUV)', 'Glanza (Hatchback)', 'Hyryder (SUV)'],
  Kia: ['Seltos (SUV)', 'Sonet (Compact SUV)', 'Carens (MPV)'],
  Volkswagen: ['Virtus (Sedan)', 'Taigun (SUV)'],
  Skoda: ['Slavia (Sedan)', 'Kushaq (SUV)'],
  MG: ['Hector (SUV)', 'Astor (SUV)', 'ZS EV (SUV)'],
  Renault: ['Kwid (Hatchback)', 'Triber (MPV)', 'Kiger (SUV)'],
  BMW: ['3 Series (Sedan)', 'X1 (SUV)', 'X5 (SUV)'],
  'Mercedes-Benz': ['C-Class (Sedan)', 'E-Class (Sedan)', 'GLA (SUV)'],
  Audi: ['A4 (Sedan)', 'Q3 (SUV)', 'Q5 (SUV)'],
};
const BRANDS = Object.keys(BRAND_MODELS);

export default function EmergencyAssistanceScreen({
  user,
  vehicles = [],
  onBack,
  onTrack,
  onSubmitEmergency,
}) {
  const { theme } = useTheme();
  const defaultVehicle = vehicles[0] || {};
  const [selectedService, setSelectedService] = useState(null);
  const [confirmedRequest, setConfirmedRequest] = useState(null);

  const [vehicleBrand, setVehicleBrand] = useState(defaultVehicle.brand || '');
  const [vehicleModel, setVehicleModel] = useState(defaultVehicle.model || '');
  const [dropdownModal, setDropdownModal] = useState(null); // 'brand' | 'model'
  const [brandSearch, setBrandSearch] = useState('');
  const [regNumber, setRegNumber] = useState(defaultVehicle.regNumber || '');
  const [address, setAddress] = useState(user?.address || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState(user?.city || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [instructions, setInstructions] = useState('');
  const [problemDesc, setProblemDesc] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || user?.mobile || '');
  const [coords, setCoords] = useState({ latitude: null, longitude: null });
  const [submitting, setSubmitting] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDetectLocation = () => {
    if (!navigator?.geolocation) {
      setErrorMsg('GPS is unavailable on this device. Please enter your address and PIN code manually.');
      return;
    }
    setDetecting(true);
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords || {};
        setCoords({ latitude: latitude ?? null, longitude: longitude ?? null });
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            { headers: { 'User-Agent': 'CCCPCustomerApp/1.0' } }
          );
          const data = await res.json();
          const addr = data?.address || {};
          setAddress(addr.road || addr.neighbourhood || addr.suburb || address);
          setStreet(addr.suburb || addr.neighbourhood || street);
          setCity(addr.city || addr.town || addr.village || addr.state_district || city);
          setPincode(addr.postcode || pincode);
        } catch {
          setErrorMsg('GPS coordinates captured. Please verify your address and PIN code.');
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setDetecting(false);
        setErrorMsg('Unable to detect location. Please enable GPS or enter your address manually.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
    );
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!vehicleBrand.trim() || !vehicleModel.trim() || !regNumber.trim() || !address.trim() || !city.trim()) {
      setErrorMsg('Please select vehicle brand, model, registration number, address, and city.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    const fullAddress = `${address}${street ? `, ${street}` : ''}, ${city}${pincode ? ` - ${pincode}` : ''}`;
    const payload = {
      serviceType: selectedService.title,
      customerName: user?.name || '',
      customerPhone: contactPhone.trim() || user?.phone || user?.mobile || '',
      vehicleMake: vehicleBrand.trim(),
      vehicleModel: vehicleModel.trim(),
      vehicleRegNo: regNumber.trim().toUpperCase(),
      address: fullAddress,
      city: city.trim(),
      pincode: pincode.trim(),
      description: problemDesc.trim() || instructions.trim(),
      instructions: instructions.trim(),
      latitude: coords.latitude,
      longitude: coords.longitude,
      idempotencyKey: `mob-emg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
    try {
      const saved = onSubmitEmergency ? await onSubmitEmergency(payload) : null;
      const reqObj = {
        id: saved?.requestCode || saved?.bookingCode || saved?._id || saved?.id || 'SUBMITTED',
        service: selectedService.title,
        vehicle: `${vehicleBrand} ${vehicleModel} (${regNumber})`,
        address: fullAddress,
        dateTime: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        status: saved?.status || 'Submitted',
      };
      setConfirmedRequest(reqObj);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to submit emergency request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // 3. Confirmation Screen
  if (confirmedRequest) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <ChevronLeft size={22} color={theme.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Request Confirmed</Text>
          <View style={{ width: 34 }} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, alignItems: 'center', gap: 10, paddingVertical: 24 }]}>
            <CheckCircle2 size={52} color={COLORS.success} strokeWidth={1.75} />
            <Text style={{ fontSize: 19, fontWeight: '800', color: theme.textPrimary }}>Emergency Request Submitted</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#F97316' }}>Request ID: #{confirmedRequest.id}</Text>
            <View style={{ width: '100%', gap: 6, marginTop: 8 }}>
              <Text style={{ fontSize: 13, color: theme.textSecondary }}>Service: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{confirmedRequest.service}</Text></Text>
              <Text style={{ fontSize: 13, color: theme.textSecondary }}>Vehicle: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{confirmedRequest.vehicle}</Text></Text>
              <Text style={{ fontSize: 13, color: theme.textSecondary }}>Location: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{confirmedRequest.address}</Text></Text>
              <Text style={{ fontSize: 13, color: theme.textSecondary }}>Time: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{confirmedRequest.dateTime}</Text></Text>
              <Text style={{ fontSize: 13, color: theme.textSecondary }}>Status: <Text style={{ fontWeight: '800', color: COLORS.success }}>{confirmedRequest.status}</Text></Text>
            </View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={onTrack}>
            <Navigation size={16} color="#FFFFFF" strokeWidth={2} />
            <Text style={styles.primaryBtnText}>Track Assistance</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.outlineBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => Linking.openURL('tel:+918041238900')}
          >
            <Phone size={16} color={theme.textPrimary} strokeWidth={2} />
            <Text style={[styles.outlineBtnText, { color: theme.textPrimary }]}>Call Support</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.outlineBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={onBack}
          >
            <Text style={[styles.outlineBtnText, { color: theme.textPrimary }]}>Back to Dashboard</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // 2. Emergency Request Form
  if (selectedService) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={() => setSelectedService(null)} style={styles.backBtn}>
            <ChevronLeft size={22} color={theme.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{selectedService.title}</Text>
          <View style={{ width: 34 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Vehicle Details</Text>
            <TouchableOpacity
              style={[styles.dropdownBtn, { backgroundColor: theme.input, borderColor: theme.border }]}
              onPress={() => {
                setBrandSearch('');
                setDropdownModal('brand');
              }}
            >
              <Text style={{ fontSize: 14, color: vehicleBrand ? theme.textPrimary : '#9CA3AF' }}>
                {vehicleBrand || 'Select Vehicle Brand *'}
              </Text>
              <ChevronDown size={18} color="#6B7280" strokeWidth={2} />
            </TouchableOpacity>
            <TouchableOpacity
              disabled={!vehicleBrand}
              style={[styles.dropdownBtn, { backgroundColor: theme.input, borderColor: theme.border, opacity: vehicleBrand ? 1 : 0.6 }]}
              onPress={() => setDropdownModal('model')}
            >
              <Text style={{ fontSize: 14, color: vehicleModel ? theme.textPrimary : '#9CA3AF' }}>
                {vehicleModel || (vehicleBrand ? 'Select Vehicle Model / Type *' : 'Select brand first')}
              </Text>
              <ChevronDown size={18} color="#6B7280" strokeWidth={2} />
            </TouchableOpacity>
            <TextInput
              style={[styles.input, { backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
              placeholder="Vehicle Registration Number *"
              placeholderTextColor="#9CA3AF"
              value={regNumber}
              onChangeText={setRegNumber}
            />
          </View>

          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Location Details</Text>
            <TouchableOpacity style={styles.detectBtn} onPress={handleDetectLocation}>
              <Crosshair size={16} color="#EA580C" strokeWidth={2} />
              <Text style={styles.detectBtnText}>{detecting ? 'Detecting location...' : 'Detect My Location'}</Text>
            </TouchableOpacity>
            <TextInput
              style={[styles.input, { backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
              placeholder="Address *"
              placeholderTextColor="#9CA3AF"
              value={address}
              onChangeText={setAddress}
            />
            <TextInput
              style={[styles.input, { backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
              placeholder="Street / Area"
              placeholderTextColor="#9CA3AF"
              value={street}
              onChangeText={setStreet}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1, backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
                placeholder="City *"
                placeholderTextColor="#9CA3AF"
                value={city}
                onChangeText={setCity}
              />
              <TextInput
                style={[styles.input, { flex: 1, backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
                placeholder="PIN Code"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={pincode}
                onChangeText={setPincode}
              />
            </View>
            <TextInput
              style={[styles.input, { backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
              placeholder="Additional location instructions"
              placeholderTextColor="#9CA3AF"
              value={instructions}
              onChangeText={setInstructions}
            />
          </View>

          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Additional Information</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top', backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
              placeholder="Describe the vehicle problem or incident..."
              placeholderTextColor="#9CA3AF"
              multiline
              value={problemDesc}
              onChangeText={setProblemDesc}
            />
            <TextInput
              style={[styles.input, { backgroundColor: theme.input, borderColor: theme.border, color: theme.textPrimary }]}
              placeholder="Contact Number *"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              value={contactPhone}
              onChangeText={setContactPhone}
            />
          </View>

          {errorMsg ? <Text style={{ color: COLORS.emergency, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{errorMsg}</Text> : null}

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit}>
            <Text style={styles.primaryBtnText}>Submit Emergency Request</Text>
          </TouchableOpacity>
        </ScrollView>

        <Modal visible={Boolean(dropdownModal)} transparent animationType="fade" onRequestClose={() => setDropdownModal(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 24 }}>
            <View style={{ maxHeight: '70%', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, gap: 10 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#1F2937' }}>
                {dropdownModal === 'brand' ? 'Select Vehicle Brand' : `Select ${vehicleBrand} Model`}
              </Text>
              {dropdownModal === 'brand' && (
                <TextInput
                  style={[styles.input, { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB', color: '#1F2937' }]}
                  placeholder="Search brand..."
                  placeholderTextColor="#9CA3AF"
                  value={brandSearch}
                  onChangeText={setBrandSearch}
                />
              )}
              <ScrollView showsVerticalScrollIndicator={false}>
                {(dropdownModal === 'brand'
                  ? BRANDS.filter((b) => b.toLowerCase().includes(brandSearch.trim().toLowerCase()))
                  : BRAND_MODELS[vehicleBrand] || []
                ).map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}
                    onPress={() => {
                      if (dropdownModal === 'brand') {
                        setVehicleBrand(item);
                        setVehicleModel('');
                      } else {
                        setVehicleModel(item);
                      }
                      setDropdownModal(null);
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1F2937' }}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // 1. Emergency Assistance Main Screen (6 services)
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={theme.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Emergency Assistance</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {EMERGENCY_SERVICES.map((srv) => {
          const Icon = srv.icon;
          return (
            <TouchableOpacity
              key={srv.id}
              activeOpacity={0.8}
              style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
              onPress={() => {
                setErrorMsg('');
                setSelectedService(srv);
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View style={[styles.iconBox, { backgroundColor: srv.bg }]}>
                  <Icon size={24} color={srv.color} strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{srv.title}</Text>
                  <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>{srv.desc}</Text>
                </View>
              </View>
              <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 56,
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  scroll: { padding: 16, gap: 12, paddingBottom: 100 },
  card: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 10,
  },
  iconBox: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  requestBtn: {
    backgroundColor: '#F97316',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  requestBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
  },
  dropdownBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 12,
    paddingVertical: 11,
  },
  detectBtnText: { fontSize: 13, fontWeight: '700', color: '#EA580C' },
  primaryBtn: {
    backgroundColor: '#F97316',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  outlineBtn: {
    borderRadius: 12,
    height: 46,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '700' },
});
