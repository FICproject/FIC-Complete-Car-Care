import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ImageBackground,
  Image,
  Animated,
  ScrollView,
} from 'react-native';
import { Car, Phone, Lock, Eye, EyeOff, CheckSquare, Square, User, Mail, KeyRound, ArrowLeft } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

export function SplashScreen({ onContinue }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 2500,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(onContinue, 2500);
    return () => clearTimeout(timer);
  }, [onContinue, progress]);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, overflow: 'hidden' }}>
      <ImageBackground
        source={{ uri: 'splash_bg' }}
        resizeMode="cover"
        style={styles.splashContainer}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 48 }}>
          <View
            style={{
              width: 150,
              height: 10,
              borderRadius: 5,
              backgroundColor: '#E5E7EB',
              overflow: 'hidden',
            }}
          >
            <Animated.View
              style={{
                height: '100%',
                width: widthInterpolated,
                backgroundColor: COLORS.primary,
                borderRadius: 5,
              }}
            />
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}

export function LoginScreen({ onLogin, onRegisterPress, onForgotPasswordPress }) {
  const [mobile, setMobile] = useState('9876543210');
  const [password, setPassword] = useState('password123');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);

  const handleLogin = () => {
    if (!mobile.trim() || !password.trim()) {
      Alert.alert('Validation', 'Please enter Mobile Number and Password.');
      return;
    }
    onLogin({ mobile: mobile.trim(), name: 'Balamurugan' });
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <View style={styles.authHeader}>
        <Image source={{ uri: 'cccp_logo' }} style={{ width: 72, height: 72, resizeMode: 'contain' }} />
        <Text style={styles.brandTitleSmall}>CCCP</Text>
        <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
      </View>

      <View style={styles.authCard}>
        <Text style={styles.welcomeTitle}>Welcome Back!</Text>
        <Text style={styles.welcomeSub}>Login to continue with CCCP</Text>

        <View style={styles.inputRow}>
          <Phone size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.inputField}
            value={mobile}
            onChangeText={setMobile}
            placeholder="Mobile Number"
            keyboardType="phone-pad"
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

        <View style={styles.rowBetween}>
          <TouchableOpacity style={styles.row} onPress={() => setRemember((r) => !r)}>
            {remember ? (
              <CheckSquare size={16} color={COLORS.primary} strokeWidth={1.75} />
            ) : (
              <Square size={16} color={COLORS.textSecondary} strokeWidth={1.75} />
            )}
            <Text style={styles.rememberText}>Remember Me</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onForgotPasswordPress}>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
          <Text style={styles.primaryBtnText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onRegisterPress} style={styles.registerRow}>
          <Text style={styles.registerLabel}>
            Don&apos;t have an account? <Text style={styles.registerLink}>Register Here</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export function RegisterScreen({ onRegisterSuccess, onLoginPress }) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const handleRegister = () => {
    if (!fullName.trim()) {
      Alert.alert('Validation', 'Please enter your Full Name.');
      return;
    }
    if (!/^\d{10}$/.test(mobile.trim())) {
      Alert.alert('Validation', 'Please enter a valid 10-digit Mobile Number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Validation', 'Please enter a valid Email Address.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Validation', 'Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Validation', 'Passwords do not match.');
      return;
    }
    Alert.alert('Account Created', 'Your CCCP account has been registered.', [
      { text: 'OK', onPress: () => onRegisterSuccess({ name: fullName.trim(), mobile: mobile.trim(), email: email.trim() }) },
    ]);
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <ScrollView contentContainerStyle={styles.authScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.authHeader}>
          <Image source={{ uri: 'cccp_logo' }} style={{ width: 64, height: 64, resizeMode: 'contain' }} />
          <Text style={styles.brandTitleSmall}>CCCP</Text>
          <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.welcomeTitle}>Create Account</Text>
          <Text style={styles.welcomeSub}>Register to get started with CCCP</Text>

          <View style={styles.inputRow}>
            <User size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
              placeholderTextColor={COLORS.textSecondary}
            />
          </View>

          <View style={styles.inputRow}>
            <Phone size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={mobile}
              onChangeText={setMobile}
              placeholder="Mobile Number"
              keyboardType="phone-pad"
              maxLength={10}
              placeholderTextColor={COLORS.textSecondary}
            />
          </View>

          <View style={styles.inputRow}>
            <Mail size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={email}
              onChangeText={setEmail}
              placeholder="Email Address"
              keyboardType="email-address"
              autoCapitalize="none"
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

          <View style={styles.inputRow}>
            <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm Password"
              secureTextEntry={!showConfirmPass}
              placeholderTextColor={COLORS.textSecondary}
            />
            <TouchableOpacity onPress={() => setShowConfirmPass((s) => !s)}>
              {showConfirmPass ? (
                <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              ) : (
                <Eye size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.primaryBtn, { marginTop: 4 }]} onPress={handleRegister}>
            <Text style={styles.primaryBtnText}>Register</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onLoginPress} style={styles.registerRow}>
            <Text style={styles.registerLabel}>
              Already have an account? <Text style={styles.registerLink}>Login</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function ForgotPasswordScreen({ onSendOtp, onBackToLogin }) {
  const [contact, setContact] = useState('');

  const handleSendOtp = () => {
    if (!contact.trim()) {
      Alert.alert('Validation', 'Please enter your Mobile Number or Email Address.');
      return;
    }
    Alert.alert('OTP Sent', `A verification OTP has been sent to ${contact.trim()}.`, [
      { text: 'OK', onPress: () => onSendOtp(contact.trim()) },
    ]);
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <View style={styles.authHeader}>
        <Image source={{ uri: 'cccp_logo' }} style={{ width: 72, height: 72, resizeMode: 'contain' }} />
        <Text style={styles.brandTitleSmall}>CCCP</Text>
        <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
      </View>

      <View style={styles.authCard}>
        <Text style={styles.welcomeTitle}>Forgot Password</Text>
        <Text style={styles.welcomeSub}>Enter your registered mobile number or email address</Text>

        <View style={styles.inputRow}>
          <Phone size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.inputField}
            value={contact}
            onChangeText={setContact}
            placeholder="Mobile Number or Email Address"
            autoCapitalize="none"
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>

        <TouchableOpacity style={[styles.primaryBtn, { marginTop: 4 }]} onPress={handleSendOtp}>
          <Text style={styles.primaryBtnText}>Send OTP</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBackToLogin} style={styles.backToLoginRow}>
          <ArrowLeft size={14} color={COLORS.primary} strokeWidth={2} />
          <Text style={styles.registerLink}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export function OtpVerificationScreen({ contact, onVerifyOtp, onBackToLogin }) {
  const [otp, setOtp] = useState('');

  const handleVerify = () => {
    if (otp.trim().length < 4) {
      Alert.alert('Validation', 'Please enter the verification OTP.');
      return;
    }
    onVerifyOtp();
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <View style={styles.authHeader}>
        <Image source={{ uri: 'cccp_logo' }} style={{ width: 72, height: 72, resizeMode: 'contain' }} />
        <Text style={styles.brandTitleSmall}>CCCP</Text>
        <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
      </View>

      <View style={styles.authCard}>
        <Text style={styles.welcomeTitle}>OTP Verification</Text>
        <Text style={styles.welcomeSub}>Enter the OTP sent to {contact || 'your account'}</Text>

        <View style={styles.inputRow}>
          <KeyRound size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.inputField}
            value={otp}
            onChangeText={setOtp}
            placeholder="Enter 6-digit OTP"
            keyboardType="number-pad"
            maxLength={6}
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>

        <TouchableOpacity style={[styles.primaryBtn, { marginTop: 4 }]} onPress={handleVerify}>
          <Text style={styles.primaryBtnText}>Verify OTP</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBackToLogin} style={styles.backToLoginRow}>
          <ArrowLeft size={14} color={COLORS.primary} strokeWidth={2} />
          <Text style={styles.registerLink}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export function ResetPasswordScreen({ onResetSuccess, onBackToLogin }) {
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleReset = () => {
    if (newPass.length < 6) {
      Alert.alert('Validation', 'New password must be at least 6 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      Alert.alert('Validation', 'Passwords do not match.');
      return;
    }
    Alert.alert('Password Updated', 'Your password has been reset successfully.', [
      { text: 'OK', onPress: onResetSuccess },
    ]);
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <View style={styles.authHeader}>
        <Image source={{ uri: 'cccp_logo' }} style={{ width: 72, height: 72, resizeMode: 'contain' }} />
        <Text style={styles.brandTitleSmall}>CCCP</Text>
        <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
      </View>

      <View style={styles.authCard}>
        <Text style={styles.welcomeTitle}>Reset Password</Text>
        <Text style={styles.welcomeSub}>Create a strong new password for your account</Text>

        <View style={styles.inputRow}>
          <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.inputField}
            value={newPass}
            onChangeText={setNewPass}
            placeholder="New Password"
            secureTextEntry={!showNew}
            placeholderTextColor={COLORS.textSecondary}
          />
          <TouchableOpacity onPress={() => setShowNew((s) => !s)}>
            {showNew ? (
              <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            ) : (
              <Eye size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.inputRow}>
          <Lock size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.inputField}
            value={confirmPass}
            onChangeText={setConfirmPass}
            placeholder="Confirm Password"
            secureTextEntry={!showConfirm}
            placeholderTextColor={COLORS.textSecondary}
          />
          <TouchableOpacity onPress={() => setShowConfirm((s) => !s)}>
            {showConfirm ? (
              <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            ) : (
              <Eye size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.primaryBtn, { marginTop: 4 }]} onPress={handleReset}>
          <Text style={styles.primaryBtnText}>Reset Password</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBackToLogin} style={styles.backToLoginRow}>
          <ArrowLeft size={14} color={COLORS.primary} strokeWidth={2} />
          <Text style={styles.registerLink}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  splashContainer: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'space-between', padding: 24 },
  splashBody: { alignItems: 'center', marginTop: 40 },
  logoRing: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFF0DC', borderWidth: 3, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontSize: 34, fontWeight: '900', color: COLORS.navy, marginTop: 10, letterSpacing: 1 },
  brandTag: { fontSize: 12, fontWeight: '700', color: COLORS.navy, marginTop: 2 },
  splashHeadline: { fontSize: 20, fontWeight: '800', color: COLORS.navy, textAlign: 'center', marginTop: 28, lineHeight: 28 },
  splashSub: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6 },
  suvPlaceholder: { marginTop: 36, width: '100%', height: 150, borderRadius: 24, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  splashBtn: { backgroundColor: COLORS.primary, borderRadius: 28, paddingVertical: 15, alignItems: 'center' },
  authContainer: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', padding: 20 },
  authHeader: { alignItems: 'center', marginBottom: 20 },
  logoRingSmall: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFF0DC', borderWidth: 2.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  brandTitleSmall: { fontSize: 26, fontWeight: '900', color: COLORS.navy, marginTop: 6 },
  brandTagSmall: { fontSize: 11, fontWeight: '700', color: COLORS.navy },
  authCard: { backgroundColor: '#FAF7F0', borderRadius: 24, padding: 22, borderWidth: 1, borderColor: COLORS.border },
  welcomeTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  welcomeSub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, marginBottom: 18 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 12, gap: 10 },
  inputField: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rememberText: { fontSize: 12, color: COLORS.textSecondary },
  forgotText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 24, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  orText: { textAlign: 'center', fontSize: 12, color: COLORS.textSecondary, marginVertical: 12 },
  googleBtn: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 24, paddingVertical: 12, alignItems: 'center', backgroundColor: COLORS.white },
  googleBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  registerRow: { marginTop: 16, alignItems: 'center' },
  registerLabel: { fontSize: 12, color: COLORS.textSecondary },
  registerLink: { color: COLORS.primary, fontWeight: '700' },
  authScroll: { flexGrow: 1, justifyContent: 'center' },
  backToLoginRow: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
