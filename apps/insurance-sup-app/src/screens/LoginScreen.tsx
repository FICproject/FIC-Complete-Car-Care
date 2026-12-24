import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Shield, ShieldCheck } from 'lucide-react-native';
import { loginSupervisor } from '../api/insuranceApi';
import { BrandGradientButton } from '../components/BrandButton';
import { FicShieldLogo, LoginBackdropWaves } from '../components/BrandVisuals';
import { ThemeTokens } from '../theme/tokens';
import { SupervisorProfile } from '../types/insurance';

interface LoginScreenProps {
  theme: ThemeTokens;
  onLoginSuccess: (token: string, profile: SupervisorProfile, offline?: boolean) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ theme, onLoginSuccess }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your supervisor email or phone number and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await loginSupervisor(identifier, password);
      if (!res.success || !res.data?.token) {
        setError(res.message || 'Sign in failed.');
        return;
      }
      onLoginSuccess(res.data.token, res.data.user, res.offline);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LoginBackdropWaves isDark={theme.isDark} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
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
          <View style={styles.logoWrap}>
            <FicShieldLogo isDark={theme.isDark} subtitle="Complete Car Care Platform" />
          </View>

          <View style={[styles.roleLine, { borderBottomColor: theme.border }]}>
            <Shield size={14} color={theme.brand} strokeWidth={1.75} />
            <Text style={[styles.roleText, { color: theme.brand }]}>Insurance Supervisor</Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>Welcome Back!</Text>
          <Text style={[styles.subtitle, { color: theme.textSubtle }]}>
            Handle insurance operations with confidence. Sign in with your authorized supervisor account.
          </Text>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' }]}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: theme.textMuted }]}>Email or Mobile Number</Text>
          <View style={[styles.inputWrap, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <Mail size={18} color={theme.brand} strokeWidth={1.75} />
            <TextInput
              value={identifier}
              onChangeText={setIdentifier}
              placeholder="insurancesup@ficcccp.in"
              placeholderTextColor={theme.textSubtle}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.input, { color: theme.text }]}
            />
          </View>

          <Text style={[styles.label, { color: theme.textMuted }]}>Password</Text>
          <View style={[styles.inputWrap, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <Lock size={18} color={theme.brand} strokeWidth={1.75} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor={theme.textSubtle}
              secureTextEntry={!showPassword}
              style={[styles.input, { color: theme.text }]}
            />
            <TouchableOpacity onPress={() => setShowPassword(p => !p)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              {showPassword ? (
                <EyeOff size={18} color={theme.textSubtle} strokeWidth={1.75} />
              ) : (
                <Eye size={18} color={theme.textSubtle} strokeWidth={1.75} />
              )}
            </TouchableOpacity>
          </View>

          <BrandGradientButton
            pill
            label={loading ? 'Signing in...' : 'Sign In'}
            onPress={handleSubmit}
            disabled={loading}
            height={50}
            startColor="#7C6FF6"
            endColor="#4338CA"
            style={{ marginTop: 8 }}
            icon={loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : undefined}
            trailingIcon={!loading ? <ArrowRight size={17} color="#FFFFFF" strokeWidth={2} /> : undefined}
          />

          <View style={styles.secureRow}>
            <ShieldCheck size={14} color={theme.brand} strokeWidth={1.75} />
            <Text style={[styles.secureText, { color: theme.textMuted }]}>Secure Access</Text>
          </View>

          <Text style={[styles.footerNote, { color: theme.textSubtle }]}>
            For password resets, contact your Main Admin. Your last synced queue stays available offline after sign-in.
          </Text>
          <Text style={[styles.footerNote, { color: theme.textSubtle, marginTop: 10, fontWeight: '600' }]}>
            © Copyright reserved to Forge India Connect Pvt. Ltd.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 14,
  },
  roleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 14,
    marginBottom: 16,
    borderBottomWidth: 1,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 18,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#BE123C',
    fontSize: 13,
    fontWeight: '600',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 4,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  secureText: {
    fontSize: 12,
    fontWeight: '700',
  },
  footerNote: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 8,
  },
});
