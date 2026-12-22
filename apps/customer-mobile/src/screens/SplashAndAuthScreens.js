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
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Car, Phone, Lock, Eye, EyeOff, CheckSquare, Square, User, Mail, KeyRound, ArrowLeft, MapPin, Check, Home as HomeIcon, Navigation } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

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
        </View>
      </ImageBackground>
    </Animated.View>
  );
}

export function LoginScreen({ onLogin, onRegisterPress, onForgotPasswordPress }) {
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (submitting) return;
    if (!mobile.trim() || !password.trim()) {
      Alert.alert('Validation', 'Please enter Mobile Number / Email and Password.');
      return;
    }
    setSubmitting(true);
    try {
      await onLogin({ identifier: mobile.trim(), mobile: mobile.trim(), password: password.trim(), remember });
    } catch (err) {
      Alert.alert('Login Failed', err?.message || 'Invalid credentials. Please try again.');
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
    setDetectingLoc(true);
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'CCCP needs your location to auto-fill your address.',
            buttonPositive: 'Allow',
            buttonNegative: 'Deny',
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission Denied', 'Please allow location permission or enter your address manually.');
          setDetectingLoc(false);
          return;
        }
      }

      if (!navigator?.geolocation) {
        Alert.alert('GPS Unavailable', 'Location services are unavailable on this device.');
        setDetectingLoc(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
              { headers: { 'User-Agent': 'CCCPCustomerApp/1.0' } }
            );
            const data = await res.json();
            const addr = data?.address || {};
            setArea(addr.suburb || addr.neighbourhood || addr.road || area);
            setCity(addr.city || addr.town || addr.village || addr.state_district || city);
            setStateName(addr.state || stateName);
            setPinCode(addr.postcode || pinCode);
            Alert.alert('Location Detected', 'Your address fields have been populated. You can edit them if needed.');
          } catch {
            Alert.alert('Geocoding Error', 'Could not resolve address from GPS. Please enter it manually.');
          } finally {
            setDetectingLoc(false);
          }
        },
        (err) => {
          setDetectingLoc(false);
          Alert.alert('GPS Error', err?.message || 'Unable to detect location. Ensure GPS is enabled and retry.');
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    } catch {
      setDetectingLoc(false);
      Alert.alert('Location Error', 'Failed to access device location.');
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
      Alert.alert('Registration Successful', 'Your CCCP account has been created.');
    } catch (err) {
      Alert.alert('Registration Failed', err?.message || 'Unable to create account. Please try again.');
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
      </ScrollView>
      </SafeAreaView>
    </ImageBackground>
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
    </ImageBackground>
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
      </SafeAreaView>
    </ImageBackground>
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
      </SafeAreaView>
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
});
