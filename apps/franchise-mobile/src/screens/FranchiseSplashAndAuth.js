import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Animated,
  ScrollView,
  ImageBackground,
  Image,
} from 'react-native';
import { Building2, Phone, Lock, Eye, EyeOff, User, Mail, ArrowLeft, MapPin } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { loginFranchiseApi, registerFranchiseApi } from '../services/api';

export function FranchiseSplashScreen({ onContinue }) {
  const progress = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();

    Animated.timing(progress, {
      toValue: 1,
      duration: 2100,
      useNativeDriver: false,
    }).start();
    const t = setTimeout(onContinue, 2200);
    return () => clearTimeout(t);
  }, [progress, fadeAnim, onContinue]);

  const widthInterpolate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: '#07152E' }}>
      <ImageBackground source={{ uri: 'franchise_splash_bg' }} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 44 }} resizeMode="cover">
        <View style={{ width: 160, height: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' }}>
          <Animated.View style={{ height: '100%', backgroundColor: '#E5091B', borderRadius: 999, width: widthInterpolate }} />
        </View>
        <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </ImageBackground>
    </Animated.View>
  );
}

export function FranchiseLoginScreen({ onLogin, onRegisterPress }) {
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    const id = mobile.trim();
    if (!id || !password.trim()) {
      Alert.alert('Validation', 'Please enter Registered Email or Mobile Number and Password.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await loginFranchiseApi({ identifier: id, password });
      onLogin(result.mobileUser, result);
    } catch (err) {
      Alert.alert('Sign In Failed', err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground source={{ uri: 'franchise_login_bg' }} resizeMode="cover" style={{ flex: 1 }}>
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'rgba(7, 21, 46, 0.45)' }]}>
        <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.authHeader}>
          <Image source={{ uri: 'franchise_app_logo' }} style={{ width: 64, height: 64, borderRadius: 16, marginBottom: 10 }} />
          <Text style={styles.brandTitle}>CCCP Franchise</Text>
          <Text style={styles.brandSub}>Owner Operations App</Text>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.welcomeTitle}>Owner Sign In</Text>
          <Text style={styles.welcomeSub}>Manage bookings, technicians &amp; revenue</Text>

          <View style={styles.inputRow}>
            <Phone size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={mobile}
              onChangeText={setMobile}
              placeholder="Email or Mobile Number"
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor={COLORS.textSecondary}
            />
          </View>

          <View style={styles.inputRow}>
            <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry={!showPass}
              placeholderTextColor={COLORS.textSecondary}
            />
            <TouchableOpacity onPress={() => setShowPass((s) => !s)}>
              {showPass ? (
                <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              ) : (
                <Eye size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.primaryBtn, submitting && { opacity: 0.7 }]} onPress={handleLogin} disabled={submitting}>
            <Text style={styles.primaryBtnText}>{submitting ? 'Signing In...' : 'Sign In'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onRegisterPress} style={styles.linkRow}>
            <Text style={styles.linkLabel}>
              New Franchise Partner? <Text style={styles.linkAccent}>Register Center</Text>
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

export function FranchiseRegisterScreen({ onRegisterSuccess, onBackToLogin }) {
  const [ownerName, setOwnerName] = useState('');
  const [centerName, setCenterName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    const cleanPhone = mobile.replace(/\D/g, '').slice(-10);
    if (!ownerName.trim() || !centerName.trim() || !/^\d{10}$/.test(cleanPhone) || !city.trim() || password.length < 6) {
      Alert.alert('Validation', 'Please fill all fields with a valid 10-digit mobile, city, and 6+ char password.');
      return;
    }
    setSubmitting(true);
    try {
      await registerFranchiseApi({
        name: ownerName.trim(),
        garageName: centerName.trim(),
        email: email.trim() || `${cleanPhone}@franchise.ficcccp.in`,
        phone: cleanPhone,
        city: city.trim(),
        password,
      });
      Alert.alert(
        'Application Submitted',
        'Your franchise registration has been submitted for Admin approval. You can sign in once verified.',
        [{ text: 'OK', onPress: onRegisterSuccess }]
      );
    } catch (err) {
      Alert.alert('Registration Failed', err?.message || 'Unable to submit registration. Please apply via the Franchise Web Portal or contact Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground source={{ uri: 'franchise_login_bg' }} resizeMode="cover" style={{ flex: 1 }}>
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'rgba(7, 21, 46, 0.45)' }]}>
        <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.authCard}>
          <Text style={styles.welcomeTitle}>Register Service Center</Text>
          <Text style={styles.welcomeSub}>Partner with CCCP Complete Car Care</Text>

          <View style={styles.inputRow}>
            <User size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={ownerName} onChangeText={setOwnerName} placeholder="Owner Full Name" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Building2 size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={centerName} onChangeText={setCenterName} placeholder="Service Center Name" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Mail size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={email} onChangeText={setEmail} placeholder="Business Email" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Phone size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={mobile} onChangeText={setMobile} placeholder="Mobile Number (10 digits)" keyboardType="phone-pad" maxLength={10} placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <MapPin size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={city} onChangeText={setCity} placeholder="City" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={password} onChangeText={setPassword} placeholder="Password (6+ chars)" secureTextEntry placeholderTextColor={COLORS.textSecondary} />
          </View>

          <TouchableOpacity style={[styles.primaryBtn, submitting && { opacity: 0.7 }]} onPress={handleRegister} disabled={submitting}>
            <Text style={styles.primaryBtnText}>{submitting ? 'Submitting...' : 'Submit Registration'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onBackToLogin} style={styles.backRow}>
            <ArrowLeft size={15} color={COLORS.primary} strokeWidth={2} />
            <Text style={styles.linkAccent}>Back to Sign In</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  splashContainer: { flex: 1, backgroundColor: COLORS.accent, justifyContent: 'space-between', padding: 28 },
  splashCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  splashBadge: { width: 88, height: 88, borderRadius: 28, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  splashBrand: { fontSize: 30, fontWeight: '900', color: COLORS.white },
  splashTag: { fontSize: 13, fontWeight: '700', color: '#FED7AA', marginTop: 4 },
  splashSub: { fontSize: 12, color: '#94A3B8', marginTop: 10 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden', marginBottom: 18 },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  authContainer: { flex: 1, backgroundColor: COLORS.background },
  authScroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  authHeader: { alignItems: 'center', marginBottom: 20 },
  logoCircle: { width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  brandTitle: { fontSize: 24, fontWeight: '900', color: COLORS.textPrimary },
  brandSub: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  authCard: { backgroundColor: COLORS.white, borderRadius: 24, padding: 22, borderWidth: 1, borderColor: COLORS.border },
  welcomeTitle: { fontSize: 21, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  welcomeSub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, marginBottom: 18 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 12, gap: 10 },
  inputField: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 24, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  linkRow: { marginTop: 16, alignItems: 'center' },
  linkLabel: { fontSize: 12, color: COLORS.textSecondary },
  linkAccent: { color: COLORS.primary, fontWeight: '700' },
  backRow: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  copyrightLight: { marginTop: 16, fontSize: 10, color: 'rgba(255,255,255,0.85)', textAlign: 'center', fontWeight: '500' },
});
