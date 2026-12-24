import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ImageBackground,
  Image,
  Animated,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Lock, Eye, EyeOff, CheckSquare, Square, User, Mail, KeyRound, ArrowLeft, MapPin, Check, Home as HomeIcon, Navigation, Phone } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import CustomAlertModal from '../components/CustomAlertModal';
import { detectCurrentAddress, openDeviceLocationSettings } from '../utils/location';
import { validateLoginIdentifier } from '../shared';

export function SplashScreen({ onContinue }) {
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
      duration: 2400,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(onContinue, 2500);
    return () => {
      progress.removeListener(listenerId);
      clearTimeout(timer);
    };
  }, [onContinue, progress, fadeAnim]);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: '#0A1E3F', overflow: 'hidden' }}>
      <ImageBackground
        source={{ uri: 'customer_splash_bg' }}
        resizeMode="cover"
        style={styles.splashContainer}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 44 }}>
          <View
            style={{
              width: 160,
              height: 7,
              borderRadius: 999,
              backgroundColor: 'rgba(11, 31, 69, 0.75)',
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.28)',
            }}
          >
            <Animated.View
              style={{
                height: '100%',
                width: widthInterpolated,
                backgroundColor: '#F97316',
                borderRadius: 999,
              }}
            />
          </View>
          <Text style={styles.copyrightLight}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
        </View>
      </ImageBackground>
    </Animated.View>
  );
}

export function LoginScreen({ onLogin, onRegisterPress, onForgotPasswordPress }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const showAlert = (title, message) => {
    setAlertState({ visible: true, title, message });
  };

  const handleLogin = async () => {
    if (submitting) return;
    const rawId = identifier.trim();
    const rawPass = password.trim();
    if (!rawId || !rawPass) {
      showAlert('Validation', 'Please enter Mobile Number or Email ID and Password.');
      return;
    }
    const idCheck = validateLoginIdentifier(rawId);
    if (!idCheck.valid) {
      showAlert('Validation', idCheck.message);
      return;
    }
    setSubmitting(true);
    try {
      await onLogin({ identifier: idCheck.value, mobile: idCheck.value, password: rawPass, remember });
    } catch (err) {
      showAlert('Login Failed', err?.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground source={{ uri: 'login_bg' }} style={styles.loginBg} resizeMode="cover">
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'transparent' }]}>
        <View style={styles.authHeader}>
          <Image source={{ uri: 'cccp_logo' }} style={{ width: 68, height: 68, resizeMode: 'contain' }} />
          <Text style={styles.brandTitleSmall}>CCCP</Text>
          <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
        </View>
        <View style={styles.authCard}>
          <Text style={styles.welcomeTitle}>Welcome Back!</Text>
          <Text style={styles.welcomeSub}>Login to continue with CCCP</Text>

          <View style={styles.inputRow}>
            <User size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
            <TextInput
              style={styles.inputField}
              value={identifier}
              onChangeText={setIdentifier}
              placeholder="Mobile Number or Email ID"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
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

          <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={submitting}>
            <Text style={styles.primaryBtnText}>{submitting ? 'Logging in...' : 'Login'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onRegisterPress} style={styles.registerRow}>
            <Text style={styles.registerLabel}>
              Don&apos;t have an account? <Text style={styles.registerLink}>Register Here</Text>
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.copyrightDark}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </SafeAreaView>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </ImageBackground>
  );
}

export function RegisterScreen({ onRegisterSuccess, onLoginPress }) {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [errors, setErrors] = useState({});

  const [houseNo, setHouseNo] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [landmark, setLandmark] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  const closeAlert = () => {
    setAlertState((prev) => ({ ...prev, visible: false, onConfirm: null }));
  };

  const handleNext = () => {
    const nextErrors = {};
    if (!fullName.trim()) nextErrors.fullName = 'Full Name is required.';
    if (!/^\d{10}$/.test(mobile.trim())) nextErrors.mobile = 'Enter a valid 10-digit Mobile Number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid Email Address.';
    if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';
    if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setStep(2);
    }
  };

  const handleDetectLocation = async () => {
    if (detectingLoc) return;
    setDetectingLoc(true);
    try {
      const addr = await detectCurrentAddress();
      if (addr.houseNo && !houseNo.trim()) setHouseNo(addr.houseNo);
      if (addr.street) setStreet(addr.street);
      if (addr.area) setArea(addr.area);
      if (addr.city) setCity(addr.city);
      if (addr.state) setStateName(addr.state);
      if (addr.pinCode) setPinCode(addr.pinCode);
      if (addr.landmark) setLandmark(addr.landmark);
      setErrors({});
      showAlert(
        'Location Detected',
        'Your address fields have been populated. You can review or edit them before completing registration.'
      );
    } catch (err) {
      if (err?.code === 'GPS_DISABLED') {
        showAlert(
          'Enable GPS Location',
          err?.message || 'Location/GPS is turned off. Please turn on Location to auto-detect your address.',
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
        showAlert('Location Error', err?.message || 'Could not detect your location. Please ensure GPS is on or enter your address manually.');
      }
    } finally {
      setDetectingLoc(false);
    }
  };

  const handleCompleteRegistration = async () => {
    if (submitting) return;
    const nextErrors = {};
    if (!houseNo.trim()) nextErrors.houseNo = 'House / Door Number is required.';
    if (!street.trim()) nextErrors.street = 'Street Name is required.';
    if (!area.trim()) nextErrors.area = 'Area / Locality is required.';
    if (!city.trim()) nextErrors.city = 'City is required.';
    if (!stateName.trim()) nextErrors.stateName = 'State is required.';
    if (!/^\d{6}$/.test(pinCode.trim())) nextErrors.pinCode = 'Enter a valid 6-digit PIN Code.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onRegisterSuccess({
        name: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        password,
        address: `${houseNo.trim()}, ${street.trim()}, ${area.trim()}`,
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
        landmark: landmark.trim(),
      });
    } catch (err) {
      showAlert('Registration Failed', err?.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground source={{ uri: 'login_bg' }} style={styles.loginBg} resizeMode="cover">
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'transparent' }]}>
        <ScrollView contentContainerStyle={styles.authScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.authHeader}>
          <Image source={{ uri: 'cccp_logo' }} style={{ width: 58, height: 58, resizeMode: 'contain' }} />
          <Text style={styles.brandTitleSmall}>CCCP</Text>
          <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
        </View>

        {/* 2-Step Progress Indicator */}
        <View style={styles.stepBar}>
          <View style={styles.stepItem}>
            <View style={[styles.stepCircle, step >= 1 && styles.stepCircleActive]}>
              {step > 1 ? (
                <Check size={14} color={COLORS.white} strokeWidth={2.5} />
              ) : (
                <Text style={styles.stepNum}>1</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, step === 1 && styles.stepLabelActive]}>Account Details</Text>
          </View>
          <View style={[styles.stepLine, step > 1 && styles.stepLineActive]} />
          <View style={styles.stepItem}>
            <View style={[styles.stepCircle, step === 2 && styles.stepCircleActive]}>
              <Text style={[styles.stepNum, step !== 2 && { color: COLORS.textSecondary }]}>2</Text>
            </View>
            <Text style={[styles.stepLabel, step === 2 && styles.stepLabelActive]}>Address Details</Text>
          </View>
        </View>

        <View style={styles.authCard}>
          {step === 1 ? (
            <>
              <Text style={styles.welcomeTitle}>Create Account</Text>
              <Text style={styles.welcomeSub}>Step 1: Enter your personal account details</Text>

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
              {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}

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
              {errors.mobile && <Text style={styles.errorText}>{errors.mobile}</Text>}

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
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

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
              {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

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
              {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}

              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 6 }]} onPress={handleNext}>
                <Text style={styles.primaryBtnText}>Next</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={onLoginPress} style={styles.registerRow}>
                <Text style={styles.registerLabel}>
                  Already have an account? <Text style={styles.registerLink}>Login</Text>
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.welcomeTitle}>Address Details</Text>
              <Text style={styles.welcomeSub}>Step 2: Enter or detect your current address</Text>

              <TouchableOpacity style={styles.detectBtn} onPress={handleDetectLocation} disabled={detectingLoc}>
                {detectingLoc ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <MapPin size={18} color={COLORS.primary} strokeWidth={2} />
                )}
                <Text style={styles.detectBtnText}>
                  {detectingLoc ? 'Detecting Location...' : 'Detect My Location'}
                </Text>
              </TouchableOpacity>

              <View style={styles.inputRow}>
                <HomeIcon size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={houseNo}
                  onChangeText={setHouseNo}
                  placeholder="House / Door Number"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
              {errors.houseNo && <Text style={styles.errorText}>{errors.houseNo}</Text>}

              <View style={styles.inputRow}>
                <Navigation size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={street}
                  onChangeText={setStreet}
                  placeholder="Street Name"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
              {errors.street && <Text style={styles.errorText}>{errors.street}</Text>}

              <View style={styles.inputRow}>
                <MapPin size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={area}
                  onChangeText={setArea}
                  placeholder="Area / Locality"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
              {errors.area && <Text style={styles.errorText}>{errors.area}</Text>}

              <View style={styles.inputRow}>
                <MapPin size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={city}
                  onChangeText={setCity}
                  placeholder="City"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
              {errors.city && <Text style={styles.errorText}>{errors.city}</Text>}

              <View style={styles.inputRow}>
                <MapPin size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={stateName}
                  onChangeText={setStateName}
                  placeholder="State"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
              {errors.stateName && <Text style={styles.errorText}>{errors.stateName}</Text>}

              <View style={styles.inputRow}>
                <MapPin size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={pinCode}
                  onChangeText={setPinCode}
                  placeholder="PIN Code (6 digits)"
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
              {errors.pinCode && <Text style={styles.errorText}>{errors.pinCode}</Text>}

              <View style={styles.inputRow}>
                <MapPin size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                <TextInput
                  style={styles.inputField}
                  value={landmark}
                  onChangeText={setLandmark}
                  placeholder="Landmark (Optional)"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
                <TouchableOpacity style={styles.backStepBtn} onPress={() => setStep(1)}>
                  <Text style={styles.backStepBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1.5 }]}
                  onPress={handleCompleteRegistration}
                  disabled={submitting}
                >
                  <Text style={styles.primaryBtnText}>
                    {submitting ? 'Submitting...' : 'Complete Registration'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
        <Text style={styles.copyrightDark}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </ScrollView>
      </SafeAreaView>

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
    </ImageBackground>
  );
}

export function ForgotPasswordScreen({ onSendOtp, onBackToLogin }) {
  const [contact, setContact] = useState('');
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '', onConfirm: null });

  const handleSendOtp = () => {
    if (!contact.trim()) {
      setAlertState({ visible: true, title: 'Validation', message: 'Please enter your Mobile Number or Email Address.', onConfirm: null });
      return;
    }
    const target = contact.trim();
    setAlertState({
      visible: true,
      title: 'OTP Sent',
      message: `A verification OTP has been sent to ${target}.`,
      onConfirm: () => {
        setAlertState({ visible: false, title: '', message: '', onConfirm: null });
        onSendOtp(target);
      },
    });
  };

  return (
    <ImageBackground source={{ uri: 'login_bg' }} style={styles.loginBg} resizeMode="cover">
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'transparent' }]}>
        <View style={styles.authHeader}>
        <Image source={{ uri: 'cccp_logo' }} style={{ width: 72, height: 72, resizeMode: 'contain' }} />
        <Text style={styles.brandTitleSmall}>CCCP</Text>
        <Text style={styles.brandTagSmall}>Care • Connect • Assist</Text>
      </View>

      <View style={styles.authCard}>
        <Text style={styles.welcomeTitle}>Forgot Password</Text>
        <Text style={styles.welcomeSub}>Enter your registered mobile number or email address</Text>

        <View style={styles.inputRow}>
          <User size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
          <TextInput
            style={styles.inputField}
            value={contact}
            onChangeText={setContact}
            placeholder="Mobile Number or Email ID"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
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
      <Text style={styles.copyrightDark}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </SafeAreaView>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onConfirm={alertState.onConfirm || (() => setAlertState({ visible: false, title: '', message: '', onConfirm: null }))}
        onClose={() => setAlertState({ visible: false, title: '', message: '', onConfirm: null })}
      />
    </ImageBackground>
  );
}

export function OtpVerificationScreen({ contact, onVerifyOtp, onBackToLogin }) {
  const [otp, setOtp] = useState('');
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  const handleVerify = () => {
    if (otp.trim().length < 4) {
      setAlertState({ visible: true, title: 'Validation', message: 'Please enter the verification OTP.' });
      return;
    }
    onVerifyOtp();
  };

  return (
    <ImageBackground source={{ uri: 'login_bg' }} style={styles.loginBg} resizeMode="cover">
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'transparent' }]}>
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
      <Text style={styles.copyrightDark}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </SafeAreaView>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </ImageBackground>
  );
}

export function ResetPasswordScreen({ onResetSuccess, onBackToLogin }) {
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '', onConfirm: null });

  const handleReset = () => {
    if (newPass.length < 6) {
      setAlertState({ visible: true, title: 'Validation', message: 'New password must be at least 6 characters.', onConfirm: null });
      return;
    }
    if (newPass !== confirmPass) {
      setAlertState({ visible: true, title: 'Validation', message: 'Passwords do not match.', onConfirm: null });
      return;
    }
    setAlertState({
      visible: true,
      title: 'Password Updated',
      message: 'Your password has been reset successfully.',
      onConfirm: () => {
        setAlertState({ visible: false, title: '', message: '', onConfirm: null });
        onResetSuccess();
      },
    });
  };

  return (
    <ImageBackground source={{ uri: 'login_bg' }} style={styles.loginBg} resizeMode="cover">
      <SafeAreaView style={[styles.authContainer, { backgroundColor: 'transparent' }]}>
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
      <Text style={styles.copyrightDark}>© Copyright reserved to Forge India Connect Pvt. Ltd.</Text>
      </SafeAreaView>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        onConfirm={alertState.onConfirm || (() => setAlertState({ visible: false, title: '', message: '', onConfirm: null }))}
        onClose={() => setAlertState({ visible: false, title: '', message: '', onConfirm: null })}
      />
    </ImageBackground>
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
  loginBg: { flex: 1, width: '100%', height: '100%' },
  loginSafe: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: 150 },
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
  stepBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 14, paddingHorizontal: 10 },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepCircle: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  stepCircleActive: { backgroundColor: '#F97316' },
  stepNum: { fontSize: 12, fontWeight: '800', color: COLORS.white },
  stepLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  stepLabelActive: { color: '#F97316' },
  stepLine: { flex: 1, height: 2, backgroundColor: '#E5E7EB', marginHorizontal: 8 },
  stepLineActive: { backgroundColor: '#F97316' },
  errorText: { fontSize: 11, color: COLORS.emergency, marginTop: -8, marginBottom: 8, marginLeft: 4 },
  detectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: '#F97316', borderRadius: 14, paddingVertical: 11, marginBottom: 12, backgroundColor: '#FFF7ED' },
  detectBtnText: { fontSize: 13, fontWeight: '800', color: '#F97316' },
  backStepBtn: { flex: 1, borderRadius: 24, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  backStepBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  copyrightLight: { marginTop: 14, fontSize: 10, color: 'rgba(255,255,255,0.82)', textAlign: 'center', fontWeight: '500' },
  copyrightDark: { marginTop: 16, fontSize: 10, color: COLORS.textSecondary, textAlign: 'center', fontWeight: '500' },
});
