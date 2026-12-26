import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  PermissionsAndroid,
} from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  Store,
  Truck,
  Upload,
  Camera,
  FileText,
  ShieldCheck,
  Building2,
} from 'lucide-react-native';
import { registerFranchiseApi } from '../services/api';

const PARTNER_PROFILES = [
  { id: 'Existing Garage Owner', title: 'Existing Garage Owner', sub: 'Running a multi-brand car workshop' },
  { id: 'Car Service Centre', title: 'Car Service Centre', sub: 'Established multi-bay service hub' },
  { id: 'Detailing & Wash Studio', title: 'Detailing & Wash Studio', sub: 'Foam wash, PPF, ceramic & detailing' },
  { id: 'New Hub Investor', title: 'New Hub Investor', sub: 'Setting up a new CCCP franchise hub' },
];

const DELIVERY_MODES = [
  { id: 'Shop Visit (In-Bay)', label: 'Shop Visit (In-Bay)', icon: Store },
  { id: 'Doorstep / Pickup & Drop', label: 'Doorstep / Pickup & Drop', icon: Truck },
];

const SERVICES_OFFERED = [
  'Periodic Maintenance',
  'Foam & Interior Detailing',
  'AC & Cooling Care',
  'Brakes & Suspension',
  'Battery & Electrical',
  'Wheel Alignment & Tyres',
  'Denting & Painting',
  'Ceramic & PPF Coating',
];

const STEP_META = [
  { step: 1, label: '1. Owner', subtitle: 'Step 1 of 4 • Owner & Login Details', pct: '25%' },
  { step: 2, label: '2. Workshop', subtitle: 'Step 2 of 4 • Workshop & Services', pct: '50%' },
  { step: 3, label: '3. KYC & Bank', subtitle: 'Step 3 of 4 • KYC & Payout Account', pct: '75%' },
  { step: 4, label: '4. Documents', subtitle: 'Step 4 of 4 • Documents & Review', pct: '100%' },
];

export default function FranchiseRegistrationScreen({ onBack }) {
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(1);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locError, setLocError] = useState('');
  const [submittedAppId, setSubmittedAppId] = useState('');
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    partnerProfile: 'Existing Garage Owner',
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    garageName: '',
    address: '',
    city: '',
    state: 'Karnataka',
    district: '',
    pincode: '',
    latitude: null,
    longitude: null,
    premisesType: 'Rented',
    bayCount: 4,
    techCount: 3,
    supportedModes: ['Shop Visit (In-Bay)'],
    authorizedServices: ['Periodic Maintenance', 'Foam & Interior Detailing'],
    panNumber: '',
    aadhaarNumber: '',
    gstin: '',
    tradeLicenseNo: '',
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
    kycDocs: {
      ownerIdProof: '',
      bankProof: '',
      gstOrTradeDoc: '',
      workshopPhotos: [],
    },
    mouSigned: false,
  });

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const toggleMode = (mode) => {
    setForm((prev) => {
      const exists = prev.supportedModes.includes(mode);
      const next = exists
        ? prev.supportedModes.filter((m) => m !== mode)
        : [...prev.supportedModes, mode];
      return { ...prev, supportedModes: next };
    });
    if (errors.supportedModes) setErrors((prev) => ({ ...prev, supportedModes: '' }));
  };

  const toggleService = (srv) => {
    setForm((prev) => {
      const exists = prev.authorizedServices.includes(srv);
      const next = exists
        ? prev.authorizedServices.filter((s) => s !== srv)
        : [...prev.authorizedServices, srv];
      return { ...prev, authorizedServices: next };
    });
    if (errors.authorizedServices) setErrors((prev) => ({ ...prev, authorizedServices: '' }));
  };

  const handleDetectLocation = async () => {
    setLocError('');
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          setLocError('Location permission denied. Please enable GPS permission.');
          return;
        }
      }
      setDetectingLoc(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`
            );
            const json = await res.json();
            const addr = json?.address || {};
            const cityVal = addr.city || addr.town || addr.village || '';
            const districtVal = addr.state_district || addr.county || cityVal;
            const stateVal = addr.state || '';
            const pinVal = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
            const fullAddr = json?.display_name || '';
            setForm((prev) => ({
              ...prev,
              address: fullAddr || prev.address,
              city: cityVal || prev.city,
              district: districtVal || prev.district,
              state: stateVal || prev.state,
              pincode: pinVal || prev.pincode,
              latitude,
              longitude,
            }));
          } catch {
            setLocError('Unable to fetch address from GPS coordinates.');
          } finally {
            setDetectingLoc(false);
          }
        },
        () => {
          setDetectingLoc(false);
          setLocError('Location unavailable. Please turn on GPS.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } catch {
      setDetectingLoc(false);
      setLocError('Unable to access device location.');
    }
  };

  const handlePincodeChange = async (v) => {
    const clean = v.replace(/\D/g, '').slice(0, 6);
    setField('pincode', clean);
    if (clean.length === 6) {
      if (!/^[1-9][0-9]{5}$/.test(clean)) {
        setErrors((prev) => ({
          ...prev,
          pincode: 'Invalid pincode. Please enter a valid 6-digit Indian pincode.',
        }));
        return;
      }
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
        const json = await res.json();
        const entry = Array.isArray(json) ? json[0] : null;
        if (entry?.Status === 'Success' && Array.isArray(entry.PostOffice) && entry.PostOffice.length > 0) {
          const po = entry.PostOffice[0];
          setForm((prev) => ({
            ...prev,
            city: po.Block && po.Block !== 'NA' ? po.Block : po.Name || prev.city,
            district: po.District || prev.district,
            state: po.State || prev.state,
          }));
          setErrors((prev) => ({ ...prev, pincode: '', city: '', district: '', state: '' }));
        } else {
          setErrors((prev) => ({
            ...prev,
            pincode: 'Invalid pincode. Please enter a valid 6-digit Indian pincode.',
          }));
        }
      } catch {
        // ignore network error
      }
    }
  };

  const attachMockDoc = (field, label) => {
    setForm((prev) => ({
      ...prev,
      kycDocs: {
        ...prev.kycDocs,
        [field]: label,
      },
    }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const attachWorkshopPhoto = () => {
    setForm((prev) => ({
      ...prev,
      kycDocs: {
        ...prev.kycDocs,
        workshopPhotos: [
          ...prev.kycDocs.workshopPhotos,
          `workshop_photo_${prev.kycDocs.workshopPhotos.length + 1}.jpg`,
        ],
      },
    }));
    if (errors.workshopPhotos) setErrors((prev) => ({ ...prev, workshopPhotos: '' }));
  };

  const validateStep = (s) => {
    const errs = {};
    if (s === 1) {
      if (!form.name.trim()) errs.name = 'Owner full name is required.';
      if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, '').slice(-10))) {
        errs.phone = 'Enter a valid 10-digit mobile number.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        errs.email = 'Enter a valid email address.';
      }
      if (form.password.length < 6) errs.password = 'Password must be at least 6 characters.';
      if (form.confirmPassword !== form.password) {
        errs.confirmPassword = 'Passwords do not match.';
      }
    } else if (s === 2) {
      if (!form.garageName.trim()) errs.garageName = 'Workshop / Garage name is required.';
      if (!form.address.trim()) errs.address = 'Workshop address is required.';
      if (!form.city.trim()) errs.city = 'City is required.';
      if (!form.state.trim()) errs.state = 'State is required.';
      if (!form.district.trim()) errs.district = 'District is required.';
      if (!/^[1-9][0-9]{5}$/.test(form.pincode.trim())) {
        errs.pincode = 'Invalid pincode. Please enter a valid 6-digit Indian pincode.';
      }
      if (form.supportedModes.length === 0) errs.supportedModes = 'Select at least 1 delivery mode.';
      if (form.authorizedServices.length === 0) errs.authorizedServices = 'Select at least 1 service.';
    } else if (s === 3) {
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.panNumber.trim().toUpperCase())) {
        errs.panNumber = 'Enter a valid 10-character PAN (e.g. ABCDE1234F).';
      }
      if (form.aadhaarNumber.replace(/\D/g, '').length !== 12) {
        errs.aadhaarNumber = 'Enter a valid 12-digit Aadhaar number.';
      }
      if (!form.accountHolderName.trim()) errs.accountHolderName = 'Account holder name is required.';
      if (form.accountNumber.replace(/\D/g, '').length < 8) {
        errs.accountNumber = 'Enter a valid bank account number.';
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode.trim().toUpperCase())) {
        errs.ifscCode = 'Enter a valid 11-character IFSC code.';
      }
    } else if (s === 4) {
      if (!form.kycDocs.ownerIdProof) errs.ownerIdProof = 'Please attach Owner PAN or Aadhaar copy.';
      if (!form.kycDocs.bankProof) errs.bankProof = 'Please attach a cancelled cheque or bank proof.';
      if (form.kycDocs.workshopPhotos.length === 0) {
        errs.workshopPhotos = 'Attach at least 1 workshop front or service bay photo.';
      }
      if (!form.mouSigned) {
        errs.mouSigned = 'Please accept the FIC CCCP Franchise MOU & Quality SLA terms.';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(4) || submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        partnerProfile: form.partnerProfile,
        name: form.name.trim(),
        phone: form.phone.replace(/\D/g, '').slice(-10),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        garageName: form.garageName.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        district: form.district.trim(),
        pincode: form.pincode.trim(),
        premisesType: form.premisesType,
        bayCount: form.bayCount,
        techCount: form.techCount,
        supportedModes: form.supportedModes,
        authorizedServices: form.authorizedServices,
        panNumber: form.panNumber.trim().toUpperCase(),
        aadhaarNumber: form.aadhaarNumber.replace(/\D/g, ''),
        gstin: form.gstin.trim().toUpperCase(),
        tradeLicenseNo: form.tradeLicenseNo.trim(),
        bankDetails: {
          accountHolderName: form.accountHolderName.trim(),
          accountNumber: form.accountNumber.replace(/\D/g, ''),
          ifscCode: form.ifscCode.trim().toUpperCase(),
          upiId: form.upiId.trim(),
        },
        kycDocs: form.kycDocs,
        mouSigned: form.mouSigned,
      };
      const res = await registerFranchiseApi(payload);
      const appId =
        res?.data?.applicationId ||
        res?.data?.franchise?.franchiseCode ||
        res?.data?.user?.employeeCode ||
        `FIC-APP-${Math.floor(1000 + Math.random() * 8999)}`;
      setSubmittedAppId(appId);
      try {
        const channelId = await notifee.createChannel({
          id: 'cccp_high_priority',
          name: 'CCCP Updates',
          importance: AndroidImportance.HIGH,
        });
        await notifee.displayNotification({
          title: 'Franchise Registration Submitted',
          body: 'Your workshop registration is under review. We will notify you once approved.',
          android: { channelId, pressAction: { id: 'default' } },
        });
      } catch {
        // ignore notification errors
      }
    } catch (err) {
      setErrors((prev) => ({ ...prev, submit: err?.message || 'Unable to submit application.' }));
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedAppId) {
    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <ArrowLeft size={22} color="#1E293B" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Partner With Us</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.successWrap}>
          <View style={styles.successIconCircle}>
            <CheckCircle2 size={44} color="#F97316" />
          </View>
          <Text style={styles.successTitle}>Application Submitted!</Text>
          <Text style={styles.successSub}>
            Your CCCP Franchise application is now Pending review by our Main Admin team.
          </Text>
          <View style={styles.appIdBox}>
            <Text style={styles.appIdLabel}>Application ID</Text>
            <Text style={styles.appIdValue}>{submittedAppId}</Text>
            <Text style={styles.appStatusPill}>Status: Pending Approval</Text>
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={onBack}>
            <Text style={styles.primaryBtnText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!started) {
    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <ArrowLeft size={22} color="#1E293B" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Partner With Us</Text>
          <View style={{ width: 32 }} />
        </View>
        <ScrollView contentContainerStyle={styles.landingContent}>
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Building2 size={32} color="#F97316" />
            </View>
            <Text style={styles.heroTitle}>Grow Your Car Care Business with CCCP</Text>
            <Text style={styles.heroSub}>
              Join India&apos;s trusted multi-brand car care network. Get steady bookings, OEM parts support, and automated payouts.
            </Text>
            <View style={styles.perksRow}>
              {['Auto Payouts', 'OEM Parts', 'Steady Bookings', 'Brand Trust'].map((p) => (
                <View key={p} style={styles.perkChip}>
                  <Text style={styles.perkText}>{p}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStarted(true)}>
              <Text style={styles.primaryBtnText}>Apply Now</Text>
              <ArrowRight size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  const meta = STEP_META[step - 1];

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ArrowLeft size={22} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Franchise Registration</Text>
        <Text style={styles.pctText}>{meta.pct}</Text>
      </View>

      <View style={styles.progressHeader}>
        <Text style={styles.progressSub}>{meta.subtitle}</Text>
        <View style={styles.progressBarRow}>
          {STEP_META.map((m) => (
            <View key={m.step} style={styles.progressSegWrap}>
              <View
                style={[
                  styles.progressSeg,
                  step >= m.step ? styles.progressSegActive : styles.progressSegIdle,
                ]}
              />
              <Text
                style={[
                  styles.progressLabel,
                  step === m.step && styles.progressLabelActive,
                ]}
                numberOfLines={1}
              >
                {m.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.label}>Partner Profile</Text>
            <View style={styles.profileGrid}>
              {PARTNER_PROFILES.map((p) => {
                const active = form.partnerProfile === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.profileCard, active && styles.profileCardActive]}
                    onPress={() => setField('partnerProfile', p.id)}
                  >
                    <Text style={styles.profileCardTitle}>{p.title}</Text>
                    <Text style={styles.profileCardSub}>{p.sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Owner Full Name *</Text>
            <TextInput
              style={[styles.input, errors.name && styles.inputErr]}
              placeholder="e.g., Vikram Shetty"
              placeholderTextColor="#94A3B8"
              value={form.name}
              onChangeText={(v) => setField('name', v)}
            />
            {errors.name ? <Text style={styles.errText}>{errors.name}</Text> : null}

            <Text style={styles.label}>Mobile Number *</Text>
            <View style={[styles.phoneRow, errors.phone && styles.inputErr]}>
              <Text style={styles.phonePrefix}>+91</Text>
              <TextInput
                style={styles.phoneInput}
                placeholder="9845012345"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                maxLength={10}
                value={form.phone}
                onChangeText={(v) => setField('phone', v.replace(/\D/g, ''))}
              />
            </View>
            {errors.phone ? <Text style={styles.errText}>{errors.phone}</Text> : null}

            <Text style={styles.label}>Business / Owner Email *</Text>
            <TextInput
              style={[styles.input, errors.email && styles.inputErr]}
              placeholder="owner@workshop.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={(v) => setField('email', v)}
            />
            {errors.email ? <Text style={styles.errText}>{errors.email}</Text> : null}

            <Text style={styles.label}>Create Password *</Text>
            <View style={[styles.passRow, errors.password && styles.inputErr]}>
              <TextInput
                style={styles.passInput}
                placeholder="Minimum 6 characters"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPass}
                value={form.password}
                onChangeText={(v) => setField('password', v)}
              />
              <TouchableOpacity onPress={() => setShowPass((s) => !s)}>
                {showPass ? <EyeOff size={18} color="#64748B" /> : <Eye size={18} color="#64748B" />}
              </TouchableOpacity>
            </View>
            {errors.password ? <Text style={styles.errText}>{errors.password}</Text> : null}

            <Text style={styles.label}>Confirm Password *</Text>
            <View style={[styles.passRow, errors.confirmPassword && styles.inputErr]}>
              <TextInput
                style={styles.passInput}
                placeholder="Re-enter password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showConfirm}
                value={form.confirmPassword}
                onChangeText={(v) => setField('confirmPassword', v)}
              />
              <TouchableOpacity onPress={() => setShowConfirm((s) => !s)}>
                {showConfirm ? <EyeOff size={18} color="#64748B" /> : <Eye size={18} color="#64748B" />}
              </TouchableOpacity>
            </View>
            {errors.confirmPassword ? <Text style={styles.errText}>{errors.confirmPassword}</Text> : null}
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <View style={styles.workshopTopRow}>
              <Text style={styles.label}>Workshop / Garage Name *</Text>
              <TouchableOpacity
                style={styles.detectLocBtn}
                onPress={handleDetectLocation}
                disabled={detectingLoc}
              >
                {detectingLoc ? (
                  <ActivityIndicator size="small" color="#FF6B00" />
                ) : (
                  <>
                    <MapPin size={13} color="#FF6B00" />
                    <Text style={styles.detectLocText}>Detect Live Location</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
            {locError ? <Text style={styles.errText}>{locError}</Text> : null}
            <TextInput
              style={[styles.input, errors.garageName && styles.inputErr]}
              placeholder="e.g., AutoCare Hub HSR Layout"
              placeholderTextColor="#94A3B8"
              value={form.garageName}
              onChangeText={(v) => setField('garageName', v)}
            />
            {errors.garageName ? <Text style={styles.errText}>{errors.garageName}</Text> : null}

            <Text style={styles.label}>Workshop Address *</Text>
            <TextInput
              style={[styles.input, errors.address && styles.inputErr]}
              placeholder="Plot / Building No., Street, Landmark"
              placeholderTextColor="#94A3B8"
              value={form.address}
              onChangeText={(v) => setField('address', v)}
            />
            {errors.address ? <Text style={styles.errText}>{errors.address}</Text> : null}

            <Text style={styles.label}>City *</Text>
            <TextInput
              style={[styles.input, errors.city && styles.inputErr]}
              placeholder="Bengaluru"
              placeholderTextColor="#94A3B8"
              value={form.city}
              onChangeText={(v) => setField('city', v)}
            />
            {errors.city ? <Text style={styles.errText}>{errors.city}</Text> : null}

            <Text style={styles.label}>State *</Text>
            <TextInput
              style={[styles.input, errors.state && styles.inputErr]}
              placeholder="Karnataka"
              placeholderTextColor="#94A3B8"
              value={form.state}
              onChangeText={(v) => setField('state', v)}
            />
            {errors.state ? <Text style={styles.errText}>{errors.state}</Text> : null}

            <Text style={styles.label}>District *</Text>
            <TextInput
              style={[styles.input, errors.district && styles.inputErr]}
              placeholder="Bengaluru Urban"
              placeholderTextColor="#94A3B8"
              value={form.district}
              onChangeText={(v) => setField('district', v)}
            />
            {errors.district ? <Text style={styles.errText}>{errors.district}</Text> : null}

            <Text style={styles.label}>Service Pincode *</Text>
            <View style={[styles.passRow, errors.pincode && styles.inputErr]}>
              <MapPin size={16} color="#F97316" />
              <TextInput
                style={[styles.passInput, { marginLeft: 8 }]}
                placeholder="560102"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                maxLength={6}
                value={form.pincode}
                onChangeText={handlePincodeChange}
              />
            </View>
            {errors.pincode ? <Text style={styles.errText}>{errors.pincode}</Text> : null}

            <Text style={styles.label}>Premises</Text>
            <View style={styles.toggleRow}>
              {['Owned', 'Rented'].map((type) => {
                const active = form.premisesType === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.toggleBtn, active && styles.toggleBtnActive]}
                    onPress={() => setField('premisesType', type)}
                  >
                    <Text style={[styles.toggleText, active && styles.toggleTextActive]}>{type}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.steppersRow}>
              <View style={styles.stepperBox}>
                <Text style={styles.label}>Service Bays</Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    onPress={() => setField('bayCount', Math.max(1, form.bayCount - 1))}
                    style={styles.stepBtn}
                  >
                    <Text style={styles.stepBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepVal}>{form.bayCount}</Text>
                  <TouchableOpacity
                    onPress={() => setField('bayCount', form.bayCount + 1)}
                    style={styles.stepBtn}
                  >
                    <Text style={styles.stepBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.stepperBox}>
                <Text style={styles.label}>Technicians</Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    onPress={() => setField('techCount', Math.max(1, form.techCount - 1))}
                    style={styles.stepBtn}
                  >
                    <Text style={styles.stepBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepVal}>{form.techCount}</Text>
                  <TouchableOpacity
                    onPress={() => setField('techCount', form.techCount + 1)}
                    style={styles.stepBtn}
                  >
                    <Text style={styles.stepBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <Text style={styles.label}>Service Delivery Modes *</Text>
            <View style={styles.modesCol}>
              {DELIVERY_MODES.map((m) => {
                const Icon = m.icon;
                const active = form.supportedModes.includes(m.id);
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.modeCard, active && styles.modeCardActive]}
                    onPress={() => toggleMode(m.id)}
                  >
                    <Icon size={17} color={active ? '#F97316' : '#64748B'} />
                    <Text style={[styles.modeText, active && styles.modeTextActive]}>{m.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.supportedModes ? <Text style={styles.errText}>{errors.supportedModes}</Text> : null}

            <View style={styles.srvHeader}>
              <Text style={styles.label}>Services Offered *</Text>
              <Text style={styles.srvCount}>{form.authorizedServices.length} selected</Text>
            </View>
            <View style={styles.srvGrid}>
              {SERVICES_OFFERED.map((srv) => {
                const active = form.authorizedServices.includes(srv);
                return (
                  <TouchableOpacity
                    key={srv}
                    style={[styles.srvChip, active && styles.srvChipActive]}
                    onPress={() => toggleService(srv)}
                  >
                    <Text style={[styles.srvText, active && styles.srvTextActive]}>{srv}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.authorizedServices ? <Text style={styles.errText}>{errors.authorizedServices}</Text> : null}
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Identity & Tax Details</Text>
            <Text style={styles.label}>PAN Number *</Text>
            <TextInput
              style={[styles.input, errors.panNumber && styles.inputErr]}
              placeholder="ABCDE1234F"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              maxLength={10}
              value={form.panNumber}
              onChangeText={(v) => setField('panNumber', v.toUpperCase())}
            />
            {errors.panNumber ? <Text style={styles.errText}>{errors.panNumber}</Text> : null}

            <Text style={styles.label}>Aadhaar Number *</Text>
            <TextInput
              style={[styles.input, errors.aadhaarNumber && styles.inputErr]}
              placeholder="1234 5678 9012"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              maxLength={14}
              value={form.aadhaarNumber}
              onChangeText={(v) => {
                const digits = v.replace(/\D/g, '').slice(0, 12);
                const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                setField('aadhaarNumber', formatted);
              }}
            />
            {errors.aadhaarNumber ? <Text style={styles.errText}>{errors.aadhaarNumber}</Text> : null}

            <Text style={styles.label}>GSTIN (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="29ABCDE1234F1Z5"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              maxLength={15}
              value={form.gstin}
              onChangeText={(v) => setField('gstin', v.toUpperCase())}
            />

            <Text style={styles.label}>Trade License No. (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="BBMP/TL/2026/..."
              placeholderTextColor="#94A3B8"
              value={form.tradeLicenseNo}
              onChangeText={(v) => setField('tradeLicenseNo', v)}
            />

            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>Settlement Bank Account</Text>
            <Text style={styles.sectionSub}>
              Automated payouts are transferred directly to this account after service delivery.
            </Text>

            <Text style={styles.label}>Account Holder Name *</Text>
            <TextInput
              style={[styles.input, errors.accountHolderName && styles.inputErr]}
              placeholder="AutoCare Hub Pvt Ltd"
              placeholderTextColor="#94A3B8"
              value={form.accountHolderName}
              onChangeText={(v) => setField('accountHolderName', v)}
            />
            {errors.accountHolderName ? <Text style={styles.errText}>{errors.accountHolderName}</Text> : null}

            <Text style={styles.label}>Bank Account Number *</Text>
            <TextInput
              style={[styles.input, errors.accountNumber && styles.inputErr]}
              placeholder="50200012345678"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={form.accountNumber}
              onChangeText={(v) => setField('accountNumber', v.replace(/\D/g, ''))}
            />
            {errors.accountNumber ? <Text style={styles.errText}>{errors.accountNumber}</Text> : null}

            <Text style={styles.label}>IFSC Code *</Text>
            <TextInput
              style={[styles.input, errors.ifscCode && styles.inputErr]}
              placeholder="HDFC0001234"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              maxLength={11}
              value={form.ifscCode}
              onChangeText={(v) => setField('ifscCode', v.toUpperCase())}
            />
            {errors.ifscCode ? <Text style={styles.errText}>{errors.ifscCode}</Text> : null}

            <Text style={styles.label}>Business UPI ID (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="autocarehub@okhdfcbank"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              value={form.upiId}
              onChangeText={(v) => setField('upiId', v)}
            />
          </View>
        )}

        {step === 4 && (
          <View style={styles.card}>
            {errors.submit ? <Text style={styles.errText}>{errors.submit}</Text> : null}

            <View style={[styles.docBox, errors.ownerIdProof && styles.docBoxErr]}>
              <View style={styles.docHeader}>
                <FileText size={16} color="#F97316" />
                <Text style={styles.docTitle}>Owner PAN / Aadhaar *</Text>
              </View>
              <TouchableOpacity
                style={styles.uploadBtn}
                onPress={() => attachMockDoc('ownerIdProof', 'owner_pan_aadhaar.pdf')}
              >
                <Upload size={15} color="#F97316" />
                <Text style={styles.uploadBtnText}>
                  {form.kycDocs.ownerIdProof || 'Choose File'}
                </Text>
              </TouchableOpacity>
              {errors.ownerIdProof ? <Text style={styles.errText}>{errors.ownerIdProof}</Text> : null}
            </View>

            <View style={[styles.docBox, errors.bankProof && styles.docBoxErr]}>
              <View style={styles.docHeader}>
                <ShieldCheck size={16} color="#F97316" />
                <Text style={styles.docTitle}>Cancelled Cheque / Bank Proof *</Text>
              </View>
              <TouchableOpacity
                style={styles.uploadBtn}
                onPress={() => attachMockDoc('bankProof', 'cancelled_cheque.pdf')}
              >
                <Upload size={15} color="#F97316" />
                <Text style={styles.uploadBtnText}>
                  {form.kycDocs.bankProof || 'Choose File'}
                </Text>
              </TouchableOpacity>
              {errors.bankProof ? <Text style={styles.errText}>{errors.bankProof}</Text> : null}
            </View>

            <View style={styles.docBox}>
              <View style={styles.docHeader}>
                <FileText size={16} color="#F97316" />
                <Text style={styles.docTitle}>GST / Trade License (Optional)</Text>
              </View>
              <TouchableOpacity
                style={styles.uploadBtn}
                onPress={() => attachMockDoc('gstOrTradeDoc', 'gst_license.pdf')}
              >
                <Upload size={15} color="#F97316" />
                <Text style={styles.uploadBtnText}>
                  {form.kycDocs.gstOrTradeDoc || 'Choose File'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.docBox, errors.workshopPhotos && styles.docBoxErr]}>
              <View style={styles.docHeader}>
                <Camera size={16} color="#F97316" />
                <Text style={styles.docTitle}>Workshop Photos *</Text>
              </View>
              <TouchableOpacity style={styles.uploadBtn} onPress={attachWorkshopPhoto}>
                <Camera size={15} color="#F97316" />
                <Text style={styles.uploadBtnText}>
                  {form.kycDocs.workshopPhotos.length > 0
                    ? `${form.kycDocs.workshopPhotos.length} photo(s) attached`
                    : 'Upload Photos'}
                </Text>
              </TouchableOpacity>
              {errors.workshopPhotos ? <Text style={styles.errText}>{errors.workshopPhotos}</Text> : null}
            </View>

            <View style={styles.summaryBox}>
              <Text style={styles.summaryLine}>
                <Text style={styles.summaryBold}>Owner:</Text> {form.name} ({form.phone})
              </Text>
              <Text style={styles.summaryLine}>
                <Text style={styles.summaryBold}>Hub:</Text> {form.garageName}
              </Text>
              <Text style={styles.summaryLine}>
                <Text style={styles.summaryBold}>Zone:</Text> {form.city} • {form.pincode}
              </Text>
              <Text style={styles.summaryLine}>
                <Text style={styles.summaryBold}>KYC:</Text> {form.panNumber} • {form.aadhaarNumber}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.mouRow}
              onPress={() => setField('mouSigned', !form.mouSigned)}
            >
              <View style={[styles.checkbox, form.mouSigned && styles.checkboxActive]}>
                {form.mouSigned && <Check size={13} color="#FFFFFF" strokeWidth={3} />}
              </View>
              <Text style={styles.mouText}>
                I accept the <Text style={styles.summaryBold}>CCCP Franchise MOU & Quality SLA</Text>, confirming genuine OEM/OES parts usage, live photo QC updates, and platform settlement terms.
              </Text>
            </TouchableOpacity>
            {errors.mouSigned ? <Text style={styles.errText}>{errors.mouSigned}</Text> : null}
          </View>
        )}

        <View style={styles.footerRow}>
          <TouchableOpacity
            disabled={step === 1}
            onPress={() => setStep((s) => Math.max(1, s - 1))}
            style={[styles.prevBtn, step === 1 && { opacity: 0.4 }]}
          >
            <ArrowLeft size={16} color="#1E293B" />
            <Text style={styles.prevBtnText}>Previous</Text>
          </TouchableOpacity>

          {step < 4 ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={handleNext}>
              <Text style={styles.primaryBtnText}>Next Step</Text>
              <ArrowRight size={16} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handleSubmit}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Register Franchise</Text>
                  <ArrowRight size={16} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFF9F2' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 17, fontWeight: '800', color: '#1E293B' },
  pctText: { fontSize: 13, fontWeight: '800', color: '#F97316' },
  progressHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  progressSub: { fontSize: 12, color: '#64748B', marginBottom: 8 },
  progressBarRow: { flexDirection: 'row', gap: 6 },
  progressSegWrap: { flex: 1 },
  progressSeg: { height: 4, borderRadius: 2, marginBottom: 4 },
  progressSegActive: { backgroundColor: '#F97316' },
  progressSegIdle: { backgroundColor: '#E5E7EB' },
  progressLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },
  progressLabelActive: { color: '#1E293B', fontWeight: '800' },
  scroll: { flex: 1 },
  formContent: { padding: 16, paddingBottom: 140, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: '700', color: '#1E293B', marginTop: 6 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  sectionSub: { fontSize: 11, color: '#64748B', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
  },
  inputErr: { borderColor: '#EF4444' },
  errText: { fontSize: 11, color: '#EF4444', fontWeight: '600' },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    overflow: 'hidden',
  },
  phonePrefix: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFF7ED',
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 13,
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
  },
  phoneInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#1E293B' },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  passInput: { flex: 1, paddingVertical: 10, fontSize: 13, color: '#1E293B' },
  profileGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  profileCard: {
    width: '48.5%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#FFFFFF',
  },
  profileCardActive: { borderColor: '#F97316', backgroundColor: '#FFF7ED' },
  profileCardTitle: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  profileCardSub: { fontSize: 10, color: '#64748B', marginTop: 2 },
  toggleRow: { flexDirection: 'row', gap: 8 },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  toggleBtnActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  toggleText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  toggleTextActive: { color: '#FFFFFF' },
  steppersRow: { flexDirection: 'row', gap: 12 },
  stepperBox: { flex: 1 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
  },
  stepBtn: { paddingHorizontal: 8, paddingVertical: 2 },
  stepBtnText: { fontSize: 16, fontWeight: '800', color: '#F97316' },
  stepVal: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  modesCol: { gap: 8 },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
  },
  modeCardActive: { borderColor: '#F97316', backgroundColor: '#FFF7ED' },
  modeText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  modeTextActive: { color: '#F97316' },
  srvHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  srvCount: { fontSize: 11, fontWeight: '700', color: '#F97316' },
  srvGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  srvChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  srvChipActive: { borderColor: '#F97316', backgroundColor: '#FFF7ED' },
  srvText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  srvTextActive: { color: '#F97316', fontWeight: '700' },
  docBox: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    backgroundColor: '#FFFDF9',
  },
  docBoxErr: { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },
  docHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  docTitle: { fontSize: 12, fontWeight: '700', color: '#1E293B' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FFF7ED',
  },
  uploadBtnText: { fontSize: 12, fontWeight: '700', color: '#F97316' },
  summaryBox: {
    backgroundColor: '#FFF7ED',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 12,
    gap: 4,
    marginTop: 4,
  },
  summaryLine: { fontSize: 12, color: '#1E293B' },
  summaryBold: { fontWeight: '800', color: '#1E293B' },
  mouRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 6 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  mouText: { flex: 1, fontSize: 11.5, color: '#64748B', lineHeight: 16 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  prevBtnText: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F97316',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  landingContent: { padding: 16 },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
  heroSub: { fontSize: 12.5, color: '#64748B', textAlign: 'center', lineHeight: 18 },
  perksRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginVertical: 4 },
  perkChip: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  perkText: { fontSize: 11, fontWeight: '700', color: '#F97316' },
  successWrap: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 14 },
  successIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B' },
  successSub: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19 },
  appIdBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    alignItems: 'center',
    width: '100%',
    gap: 4,
  },
  appIdLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  appIdValue: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  appStatusPill: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '700',
    color: '#F97316',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  workshopTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detectLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF3E8',
    borderWidth: 1,
    borderColor: '#FF6B00',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  detectLocText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF6B00',
  },
});
