import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Animated,
  ScrollView,
  ImageBackground,
  Image,
} from 'react-native';
import {
  Wrench,
  Lock,
  Eye,
  EyeOff,
  Mail,
  ArrowLeft,
  CheckSquare,
  Square,
  CheckCircle2,
  User,
  Phone,
  ShieldCheck,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { TechDialog } from '../components/TechDialog';
import { loginApi } from '../services/api';

const SPLASH_BG = { uri: 'tech_splash_bg' };
const LOGIN_BG = { uri: 'tech_login_bg' };

export function TechSplashScreen({ onContinue }) {
  const progress = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [pct, setPct] = useState(0);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();

    const listenerId = progress.addListener(({ value }) => {
      setPct(Math.round(value * 100));
    });

    Animated.timing(progress, {
      toValue: 1,
      duration: 2200,
      useNativeDriver: false,
    }).start();

    const t = setTimeout(onContinue, 2350);
    return () => {
      progress.removeListener(listenerId);
      clearTimeout(t);
    };
  }, [progress, fadeAnim, onContinue]);

  const widthInterpolate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ImageBackground source={SPLASH_BG} style={{ flex: 1, justifyContent: 'flex-end' }} resizeMode="cover">
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 44 }}>
          <View style={{ width: 160, height: 7, borderRadius: 999, backgroundColor: 'rgba(15, 23, 42, 0.7)', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
            <Animated.View style={{ height: '100%', backgroundColor: '#E5091B', borderRadius: 999, width: widthInterpolate }} />
          </View>
          <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
        </View>
      </ImageBackground>
    </Animated.View>
  );
}

export function TechLoginScreen({ onLogin, initialError = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [dialog, setDialog] = useState({
    visible: Boolean(initialError),
    title: 'Session Notice',
    message: initialError || '',
    type: 'error',
  });

  useEffect(() => {
    if (initialError) {
      setDialog({ visible: true, title: 'Session Notice', message: initialError, type: 'error' });
    }
  }, [initialError]);

  const handleLogin = async () => {
    if (submitting) return;
    if (!email.trim() || !password.trim()) {
      setDialog({ visible: true, title: 'Invalid Login Credentials', message: 'Please enter your Email Address / Mobile Number and Password.', type: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginApi(email.trim(), password);
      const token = res?.data?.token || res?.token;
      const loggedUser = res?.data?.user || res?.user;
      if (!token || !loggedUser) {
        throw new Error('Unexpected login response from server.');
      }
      if (loggedUser.role && loggedUser.role !== 'technician') {
        throw new Error('This app is reserved for approved CCCP Technician accounts.');
      }
      if (loggedUser.isActive === false || String(loggedUser.status || '').toLowerCase() === 'suspended') {
        throw new Error('Your technician account is suspended or inactive. Contact Admin.');
      }
      await onLogin(loggedUser, token, rememberMe);
    } catch (err) {
      setDialog({
        visible: true,
        title: 'Login Failed',
        message: err?.message || 'Unable to sign in. Please verify your credentials.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReset = () => {
    if (!resetEmail.trim()) {
      setDialog({ visible: true, title: 'Email Required', message: 'Please enter your registered email address.', type: 'error' });
      return;
    }
    setResetSent(true);
  };

  if (forgotMode) {
    return (
      <ImageBackground source={LOGIN_BG} style={{ flex: 1 }} resizeMode="cover">
        <View style={{ flex: 1, backgroundColor: 'rgba(10, 22, 48, 0.72)', padding: 22, justifyContent: 'center' }}>
          <TouchableOpacity
            onPress={() => {
              setForgotMode(false);
              setResetSent(false);
            }}
            style={{ position: 'absolute', top: 44, left: 20, flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2} />
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>Back to Login</Text>
          </TouchableOpacity>

          <View style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)', borderRadius: 20, padding: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', gap: 14 }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>Forgot Password</Text>
            <Text style={{ fontSize: 13, color: '#CBD5E1' }}>
              Enter your registered email address to receive a password reset link.
            </Text>

            {resetSent ? (
              <View style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', borderWidth: 1, borderColor: '#10B981', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={20} color="#10B981" />
                <Text style={{ color: '#FFFFFF', fontSize: 13, flex: 1 }}>
                  Password reset requests for technician accounts are handled by your Franchise Owner or Admin desk. Please contact support for {resetEmail}.
                </Text>
              </View>
            ) : (
              <>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>Email Address</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12 }}>
                  <Mail size={18} color="#CBD5E1" strokeWidth={1.75} />
                  <TextInput
                    style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, color: '#FFFFFF', fontSize: 14 }}
                    placeholder="Enter registered email"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={resetEmail}
                    onChangeText={setResetEmail}
                  />
                </View>
                <TouchableOpacity
                  style={{ backgroundColor: '#E5091B', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}
                  onPress={handleSendReset}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>Send Reset Link</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
        </View>
      </ImageBackground>
    );
  }

  return (
    <ImageBackground source={LOGIN_BG} style={{ flex: 1 }} resizeMode="cover">
      <View style={{ flex: 1, backgroundColor: 'rgba(10, 22, 48, 0.68)' }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 24 }}>
            <Image source={{ uri: 'tech_app_logo' }} style={{ width: 64, height: 64, borderRadius: 16, marginBottom: 10 }} />
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#FFFFFF' }}>CCCP Technician</Text>
            <Text style={{ fontSize: 13, color: '#CBD5E1', marginTop: 2 }}>Partner Portal</Text>
          </View>

          <View style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)', borderRadius: 20, padding: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', gap: 12 }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', marginBottom: 4 }}>Login</Text>

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>Email Address</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12 }}>
              <Mail size={18} color="#CBD5E1" strokeWidth={1.75} />
              <TextInput
                style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, color: '#FFFFFF', fontSize: 14 }}
                placeholder="Enter email address"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>Password</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12 }}>
              <Lock size={18} color="#CBD5E1" strokeWidth={1.75} />
              <TextInput
                style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, color: '#FFFFFF', fontSize: 14 }}
                placeholder="Enter password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPass}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPass((s) => !s)}>
                {showPass ? <EyeOff size={18} color="#CBD5E1" /> : <Eye size={18} color="#CBD5E1" />}
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
              <TouchableOpacity
                onPress={() => setRememberMe((r) => !r)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                {rememberMe ? <CheckSquare size={16} color="#E5091B" /> : <Square size={16} color="#CBD5E1" />}
                <Text style={{ fontSize: 12, color: '#FFFFFF', fontWeight: '600' }}>Remember Me</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setForgotMode(true)}>
                <Text style={{ fontSize: 12, color: '#F87171', fontWeight: '700' }}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={{ backgroundColor: '#E5091B', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6, opacity: submitting ? 0.7 : 1 }}
              disabled={submitting}
              onPress={handleLogin}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>{submitting ? 'Signing in...' : 'Login'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
        </ScrollView>
        <TechDialog
          visible={dialog.visible}
          title={dialog.title}
          message={dialog.message}
          type={dialog.type}
          onConfirm={() => setDialog((d) => ({ ...d, visible: false }))}
        />
      </View>
    </ImageBackground>
  );
}

export function TechRegisterScreen({ onRegisterSuccess, onBackToLogin }) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [spec, setSpec] = useState('');
  const [password, setPassword] = useState('');
  const [regDialog, setRegDialog] = useState({ visible: false, title: '', message: '', type: 'info', onConfirm: null });

  const handleRegister = () => {
    if (!name.trim() || !/^\d{10}$/.test(mobile.trim()) || !email.trim() || password.length < 6) {
      setRegDialog({
        visible: true,
        title: 'Validation Error',
        message: 'Please fill all fields with a valid 10-digit mobile and 6+ char password.',
        type: 'error',
        onConfirm: () => setRegDialog((d) => ({ ...d, visible: false })),
      });
      return;
    }
    setRegDialog({
      visible: true,
      title: 'Approval Required',
      message: 'Technician accounts are created and approved by your Franchise Owner or CCCP Admin. Once approved, sign in with your registered email or mobile number.',
      type: 'info',
      onConfirm: () => {
        setRegDialog((d) => ({ ...d, visible: false }));
        onRegisterSuccess();
      },
    });
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.authCard}>
          <Text style={styles.welcomeTitle}>Technician Registration</Text>
          <Text style={styles.welcomeSub}>Join the CCCP certified partner network</Text>

          <View style={styles.inputRow}>
            <User size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={name} onChangeText={setName} placeholder="Full Name" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Phone size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={mobile} onChangeText={setMobile} placeholder="Mobile Number (10 digits)" keyboardType="phone-pad" maxLength={10} placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Mail size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={email} onChangeText={setEmail} placeholder="Email Address" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <ShieldCheck size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={spec} onChangeText={setSpec} placeholder="Specialization (e.g. Engine, AC)" placeholderTextColor={COLORS.textSecondary} />
          </View>
          <View style={styles.inputRow}>
            <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput style={styles.inputField} value={password} onChangeText={setPassword} placeholder="Password (6+ chars)" secureTextEntry placeholderTextColor={COLORS.textSecondary} />
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleRegister}>
            <Text style={styles.primaryBtnText}>Create Account</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onBackToLogin} style={styles.backRow}>
            <ArrowLeft size={15} color={COLORS.primary} strokeWidth={2} />
            <Text style={styles.linkAccent}>Back to Sign In</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.copyrightDark}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </ScrollView>
      <TechDialog
        visible={regDialog.visible}
        title={regDialog.title}
        message={regDialog.message}
        type={regDialog.type}
        onConfirm={regDialog.onConfirm || (() => setRegDialog((d) => ({ ...d, visible: false })))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  splashContainer: { flex: 1, backgroundColor: COLORS.primary, justifyContent: 'space-between', padding: 28 },
  splashCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  splashBadge: { width: 88, height: 88, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  splashBrand: { fontSize: 30, fontWeight: '900', color: COLORS.white },
  splashTag: { fontSize: 13, fontWeight: '700', color: '#CCFBF1', marginTop: 4 },
  splashSub: { fontSize: 12, color: '#99F6E4', marginTop: 10 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden', marginBottom: 18 },
  progressFill: { height: '100%', backgroundColor: COLORS.accent, borderRadius: 3 },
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
  copyrightDark: { marginTop: 16, fontSize: 10, color: COLORS.textSecondary, textAlign: 'center', fontWeight: '500' },
});
