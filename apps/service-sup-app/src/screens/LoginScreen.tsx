import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { COLORS, SHADOW } from '../theme/tokens';

interface LoginScreenProps {
  onLoginSuccess: (user: { name: string; email: string; role: string; offline?: boolean }) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<'service_sup' | 'insurance_sup'>('service_sup');
  const [identifier, setIdentifier] = useState('servicesup@ficcccp.in');
  const [password, setPassword] = useState('Password@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<'id' | 'pw' | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleSignIn = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your work email or mobile number and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('http://10.0.2.2:3000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        const user = json.data?.user || {};
        if (user.role && user.role !== 'service_sup') {
          setError('Access denied: This app is restricted to Service Supervisors.');
          return;
        }
        onLoginSuccess({
          name: user.name || 'Service Supervisor',
          email: user.email || identifier.trim(),
          role: 'service_sup',
        });
        return;
      }
      if (
        identifier.trim().toLowerCase() === 'servicesup@ficcccp.in' &&
        password === 'Password@123'
      ) {
        onLoginSuccess({
          name: 'Karthik N.',
          email: 'servicesup@ficcccp.in',
          role: 'service_sup',
          offline: true,
        });
        return;
      }
      setError(json?.message || 'Invalid credentials. Please check and try again.');
    } catch {
      if (
        identifier.trim().toLowerCase() === 'servicesup@ficcccp.in' &&
        password === 'Password@123'
      ) {
        onLoginSuccess({
          name: 'Karthik N.',
          email: 'servicesup@ficcccp.in',
          role: 'service_sup',
          offline: true,
        });
      } else {
        setError('Unable to reach server. Use Offline Operations Mode below.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOfflineMode = () => {
    onLoginSuccess({
      name: 'Karthik N.',
      email: 'servicesup@ficcccp.in',
      role: 'service_sup',
      offline: true,
    });
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.lightBg} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Decorative Curve */}
          <View style={styles.topDecorLeft} />
          <View style={styles.topDecorRight} />

          {/* Brand Header */}
          <Animated.View style={[styles.brandSection, { opacity: fadeAnim }]}>
            <View style={styles.logoRow}>
              <Image source={require('../assets/fic_logo.jpg')} style={styles.logoImg} />
              <View>
                <View style={styles.brandTitleRow}>
                  <Text style={styles.brandFic}>FIC</Text>
                </View>
                <Text style={styles.brandSub}>Complete Car Care Project</Text>
              </View>
            </View>
          </Animated.View>

          {/* Welcome + Automotive Hero */}
          <Animated.View
            style={[
              styles.heroSection,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <View style={styles.heroTextCol}>
              <Text style={styles.welcomeTitle}>Welcome Back!</Text>
              <Text style={styles.welcomeSub}>Sign in to continue your journey</Text>
            </View>
            <Image
              source={require('../assets/service_hero.jpg')}
              style={styles.heroImage}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Role Toggle Pill */}
          <View style={styles.roleToggleWrap}>
            <TouchableOpacity
              style={[styles.roleToggleBtn, selectedRole === 'service_sup' && styles.roleToggleActive]}
              onPress={() => setSelectedRole('service_sup')}
            >
              <Wrench size={14} color={selectedRole === 'service_sup' ? '#FFFFFF' : COLORS.textPrimary} strokeWidth={1.75} />
              <Text style={[styles.roleToggleText, selectedRole === 'service_sup' && styles.roleToggleTextActive]}>
                Service Supervisor
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleToggleBtn, selectedRole === 'insurance_sup' && styles.roleToggleActive]}
              onPress={() => setSelectedRole('insurance_sup')}
            >
              <ShieldCheck size={14} color={selectedRole === 'insurance_sup' ? '#FFFFFF' : COLORS.textPrimary} strokeWidth={1.75} />
              <Text style={[styles.roleToggleText, selectedRole === 'insurance_sup' && styles.roleToggleTextActive]}>
                Insurance Supervisor
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Card */}
          <Animated.View style={[styles.formCard, { opacity: fadeAnim }]}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View
              style={[
                styles.inputWrap,
                focusedField === 'id' && styles.inputFocused,
              ]}
            >
              <Mail size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              <TextInput
                style={styles.input}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="Email / Mobile Number"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => setFocusedField('id')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <View
              style={[
                styles.inputWrap,
                focusedField === 'pw' && styles.inputFocused,
              ]}
            >
              <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry={!showPassword}
                onFocus={() => setFocusedField('pw')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showPassword ? (
                  <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberRow}
                onPress={() => setRememberMe((v) => !v)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Check size={12} color="#FFFFFF" strokeWidth={2.5} />}
                </View>
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  setError('Contact Main Admin to reset your Service Supervisor password.')
                }
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.signInBtn, loading && styles.btnDisabled]}
              onPress={handleSignIn}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <View style={styles.signInInner}>
                  <Text style={styles.signInText}>Sign In</Text>
                  <ArrowRight size={18} color="#FFFFFF" strokeWidth={2} />
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or</Text>
              <View style={styles.orLine} />
            </View>

            <TouchableOpacity
              style={styles.offlineBtn}
              onPress={handleOfflineMode}
              activeOpacity={0.8}
            >
              <Send size={16} color={COLORS.textPrimary} strokeWidth={1.75} />
              <Text style={styles.offlineText}>Offline Operations Mode</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Secure Access Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>FIC CCCP • v1.0.0</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  topDecorLeft: {
    position: 'absolute',
    top: -60,
    left: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#DCEBFF',
    opacity: 0.7,
  },
  topDecorRight: {
    position: 'absolute',
    top: -40,
    right: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFF4D8',
    opacity: 0.65,
  },
  brandSection: { alignItems: 'center', marginTop: 8 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoImg: { width: 44, height: 44, borderRadius: 12 },
  brandTitleRow: { flexDirection: 'row', alignItems: 'baseline' },
  brandFic: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  brandCccp: { fontSize: 22, fontWeight: '800', color: COLORS.gold },
  brandSub: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    ...SHADOW,
  },
  roleBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  roleToggleWrap: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    ...SHADOW,
  },
  roleToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 20,
  },
  roleToggleActive: { backgroundColor: '#0B2545' },
  roleToggleText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  roleToggleTextActive: { color: '#FFFFFF', fontWeight: '700' },
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12,
    backgroundColor: COLORS.lightBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroTextCol: { flex: 1, paddingRight: 8 },
  welcomeTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  welcomeSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 18 },
  heroImage: { width: 130, height: 84, borderRadius: 12 },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  errorBox: {
    backgroundColor: '#FDECEE',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F9C6CB',
  },
  errorText: { color: COLORS.danger, fontSize: 12, fontWeight: '600' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.mutedBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 12,
    gap: 10,
  },
  inputFocused: { borderColor: COLORS.primary, backgroundColor: '#FFFFFF' },
  input: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: { backgroundColor: COLORS.primary },
  rememberText: { fontSize: 13, color: COLORS.textPrimary },
  forgotText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  signInBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 25,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  btnDisabled: { opacity: 0.7 },
  signInInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  signInText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  orText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  offlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  offlineText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  footerText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
});
