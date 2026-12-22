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
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import { loginSupervisor } from '../api/insuranceApi';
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
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={[styles.brandBadge, { backgroundColor: theme.brand }]}>
            <ShieldCheck size={28} color="#FFFFFF" strokeWidth={1.75} />
          </View>

          <Text style={[styles.eyebrow, { color: theme.brand }]}>FIC CCCP</Text>
          <Text style={[styles.title, { color: theme.text }]}>Insurance Supervisor Desk</Text>
          <Text style={[styles.subtitle, { color: theme.textSubtle }]}>
            Sign in with your authorized insurance supervisor account to manage leads, quotes, OTP calls, and policies.
          </Text>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' }]}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: theme.textMuted }]}>Email or Mobile Number</Text>
          <View style={[styles.inputWrap, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <Mail size={18} color={theme.textSubtle} strokeWidth={1.75} />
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
            <Lock size={18} color={theme.textSubtle} strokeWidth={1.75} />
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

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
            style={[styles.submitBtn, { backgroundColor: theme.brand, opacity: loading ? 0.75 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitText}>Sign In to Desk</Text>
            )}
          </TouchableOpacity>

          <Text style={[styles.footerNote, { color: theme.textSubtle }]}>
            Authorized Insurance Supervisor access only. Offline cache activates automatically if the network is unavailable.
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
    borderRadius: 20,
    padding: 24,
  },
  brandBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 20,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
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
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  submitBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footerNote: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 18,
  },
});
