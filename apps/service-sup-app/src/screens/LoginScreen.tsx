import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { loginSupervisor } from '../api/serviceApi';
import { BrandGradientButton } from '../components/BrandButton';
import { FicServiceLogo, ServiceLoginWaves } from '../components/BrandVisuals';
import { ThemeTokens } from '../theme/tokens';
import { SupervisorProfile } from '../types/portal';

interface LoginScreenProps {
  theme: ThemeTokens;
  onAuthenticated: (token: string, profile: SupervisorProfile) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ theme, onAuthenticated }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your registered email or mobile number and password.');
      return;
    }
    setLoading(true);
    const res = await loginSupervisor(identifier, password);
    setLoading(false);

    if (!res.success || !res.data?.token) {
      setError(res.message || 'Sign in failed. Please check your credentials.');
      return;
    }
    onAuthenticated(res.data.token, res.data.profile);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <ServiceLoginWaves isDark={theme.isDark} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: theme.brandBorder,
                shadowColor: theme.shadow,
              },
            ]}
          >
            <View style={styles.logoCenter}>
              <FicServiceLogo isDark={theme.isDark} subtitle="Complete Car Care Platform" />
            </View>

            <View
              style={[
                styles.roleTag,
                { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder },
              ]}
            >
              <Wrench size={14} color={theme.brandEnd} strokeWidth={1.75} />
              <Text style={[styles.roleTagText, { color: theme.brandEnd }]}>
                Service Supervisor
              </Text>
            </View>

            <Text style={[styles.heading, { color: theme.text }]}>Welcome Back!</Text>
            <Text style={[styles.subheading, { color: theme.textSubtle }]}>
              Manage service operations, SLA queues, and QC reviews
            </Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong },
              ]}
            >
              <Mail size={18} color={theme.textSubtle} strokeWidth={1.75} />
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="Email / Mobile Number"
                placeholderTextColor={theme.textSubtle}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[styles.input, { color: theme.text }]}
                editable={!loading}
              />
            </View>

            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.inputBg, borderColor: theme.borderStrong },
              ]}
            >
              <Lock size={18} color={theme.textSubtle} strokeWidth={1.75} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={theme.textSubtle}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                style={[styles.input, { color: theme.text }]}
                editable={!loading}
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(v => !v)}
                style={styles.eyeBtn}
                accessibilityLabel="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff size={18} color={theme.textSubtle} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color={theme.textSubtle} strokeWidth={1.75} />
                )}
              </TouchableOpacity>
            </View>

            <BrandGradientButton
              label="Sign In"
              onPress={handleLogin}
              loading={loading}
              pill
              height={48}
              style={styles.signInBtn}
              trailingIcon={<ArrowRight size={17} color="#FFFFFF" strokeWidth={2} />}
            />

            <Text style={[styles.helpText, { color: theme.textSubtle }]}>
              Forgot your password? Contact Main Admin to reset your credentials.
            </Text>

            <View style={styles.footerRow}>
              <ShieldCheck size={14} color={theme.brandEnd} strokeWidth={1.75} />
              <Text style={[styles.footerText, { color: theme.textSubtle }]}>
                Secure Role-Verified Access
              </Text>
            </View>
            <Text style={[styles.helpText, { color: theme.textSubtle, marginTop: 10 }]}>
              © Copyright reserved to Forge India Connect Pvt. Ltd.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex1: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  logoCenter: { alignItems: 'center', marginBottom: 14 },
  roleTag: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: 18,
  },
  roleTagText: { fontSize: 12, fontWeight: '700' },
  heading: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  subheading: { fontSize: 13, marginTop: 4, marginBottom: 18, lineHeight: 19 },
  errorBox: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorText: { color: '#BE123C', fontSize: 12, fontWeight: '600' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
    marginBottom: 12,
  },
  input: { flex: 1, fontSize: 14, paddingVertical: 0 },
  eyeBtn: { padding: 4 },
  signInBtn: { marginTop: 8 },
  helpText: { fontSize: 11.5, textAlign: 'center', marginTop: 14, lineHeight: 16 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  footerText: { fontSize: 11.5, fontWeight: '600' },
});
