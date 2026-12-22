import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { Check, FileText, ShieldCheck } from 'lucide-react-native';
import { ThemeTokens } from '../theme/tokens';
import { LeadStage, STAGE_META, STAGE_ORDER } from '../types/insurance';

interface FicShieldLogoProps {
  compact?: boolean;
  subtitle?: string;
  isDark?: boolean;
}

export const FicShieldLogo: React.FC<FicShieldLogoProps> = ({
  compact = false,
  subtitle = 'Complete Car Care Platform',
  isDark = false,
}) => {
  const iconSize = compact ? 30 : 40;
  return (
    <View style={styles.logoRow}>
      <Svg width={iconSize} height={iconSize} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id="ficShieldRim" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#2563EB" />
            <Stop offset="0.55" stopColor="#6B5CE7" />
            <Stop offset="1" stopColor="#F59E0B" />
          </LinearGradient>
        </Defs>
        <Path
          d="M24 3 L41 10 V23 C41 34 33.8 41.6 24 45 C14.2 41.6 7 34 7 23 V10 Z"
          fill="url(#ficShieldRim)"
        />
        <Path
          d="M24 6.5 L37.8 12.2 V22.8 C37.8 31.8 31.9 38.2 24 41.2 C16.1 38.2 10.2 31.8 10.2 22.8 V12.2 Z"
          fill={isDark ? '#151E32' : '#FFFFFF'}
        />
        {/* Minimal car silhouette emblem */}
        <Path
          d="M15.5 27.5 L17.6 21.8 C18.1 20.5 19.3 19.8 20.7 19.8 H27.3 C28.7 19.8 29.9 20.5 30.4 21.8 L32.5 27.5 Z"
          fill="#1E3A8A"
        />
        <Rect x="14" y="26.5" width="20" height="5.2" rx="2.6" fill="#1E3A8A" />
        <Circle cx="18.2" cy="29.1" r="1.4" fill="#F59E0B" />
        <Circle cx="29.8" cy="29.1" r="1.4" fill="#F59E0B" />
      </Svg>
      <View>
        <View style={styles.wordmarkRow}>
          <Text style={[styles.wordmarkFic, compact && styles.wordmarkCompact, { color: isDark ? '#93C5FD' : '#1D4ED8' }]}>
            FIC
          </Text>
          <Text style={[styles.wordmarkCccp, compact && styles.wordmarkCompact, { color: '#F59E0B' }]}>
            {' '}CCCP
          </Text>
        </View>
        {subtitle ? (
          <Text
            style={[
              styles.logoSubtitle,
              compact && styles.logoSubtitleCompact,
              { color: isDark ? '#94A3B8' : '#64748B' },
            ]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

export const LoginBackdropWaves: React.FC<{ isDark?: boolean }> = ({ isDark = false }) => (
  <Svg
    style={StyleSheet.absoluteFill}
    width="100%"
    height="100%"
    viewBox="0 0 400 820"
    preserveAspectRatio="none"
  >
    <Defs>
      <LinearGradient id="loginBgGrad" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={isDark ? '#151B34' : '#EEF0FF'} />
        <Stop offset="0.5" stopColor={isDark ? '#0B1220' : '#F8F9FD'} />
        <Stop offset="1" stopColor={isDark ? '#131830' : '#F1EDFF'} />
      </LinearGradient>
      <LinearGradient id="ribbonPurple" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#7C6FF6" stopOpacity={isDark ? '0.32' : '0.45'} />
        <Stop offset="1" stopColor="#4338CA" stopOpacity={isDark ? '0.18' : '0.28'} />
      </LinearGradient>
      <LinearGradient id="ribbonGold" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#F59E0B" stopOpacity={isDark ? '0.24' : '0.36'} />
        <Stop offset="1" stopColor="#FBBF24" stopOpacity="0.06" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="400" height="820" fill="url(#loginBgGrad)" />
    {/* Top-left & top-right lavender ribbons */}
    <Path d="M0 0 H190 C120 70 55 155 0 250 Z" fill="url(#ribbonPurple)" />
    <Path d="M400 0 H245 C315 55 360 120 400 205 Z" fill="url(#ribbonPurple)" />
    {/* Bottom diagonal purple + gold ribbons */}
    <Path d="M0 820 H165 C95 760 45 695 0 610 Z" fill="url(#ribbonPurple)" />
    <Path d="M400 820 H195 C275 765 345 700 400 615 Z" fill="url(#ribbonPurple)" />
    <Path d="M0 820 H110 C60 775 28 730 0 680 Z" fill="url(#ribbonGold)" />
    <Path d="M400 820 H290 C340 780 375 735 400 685 Z" fill="url(#ribbonGold)" />
  </Svg>
);

interface DashboardHeroBannerProps {
  theme: ThemeTokens;
  supervisorName: string;
  dateLabel: string;
}

export const DashboardHeroBanner: React.FC<DashboardHeroBannerProps> = ({
  theme,
  supervisorName,
  dateLabel,
}) => {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning,' : hour < 17 ? 'Good Afternoon,' : 'Good Evening,';
  const shortName = supervisorName ? supervisorName.split(' ')[0] : 'Supervisor';

  return (
    <View
      style={[
        styles.heroWrap,
        {
          borderColor: theme.brandBorder,
        },
      ]}
    >
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 400 128"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.heroBg} />
            <Stop offset="1" stopColor={theme.heroBgEnd} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="128" fill="url(#heroGrad)" />
        <Circle cx="360" cy="18" r="76" fill={theme.brand} fillOpacity={theme.isDark ? '0.16' : '0.1'} />
        <Circle cx="310" cy="122" r="56" fill="#F59E0B" fillOpacity={theme.isDark ? '0.12' : '0.12'} />
        <Path
          d="M0 98 Q130 68 265 102 T400 84 V128 H0 Z"
          fill={theme.surface}
          fillOpacity={theme.isDark ? '0.2' : '0.45'}
        />
      </Svg>
      <View style={styles.heroContent}>
        <View style={styles.heroTextCol}>
          <Text style={[styles.heroGreeting, { color: theme.textMuted }]}>{greeting}</Text>
          <Text style={[styles.heroTitle, { color: theme.text }]} numberOfLines={1}>
            Insurance Supervisor
          </Text>
          <Text style={[styles.heroDate, { color: theme.textSubtle }]}>
            {shortName} · {dateLabel}
          </Text>
        </View>
        <View
          style={[
            styles.heroBadge,
            {
              backgroundColor: theme.isDark ? 'rgba(124, 111, 246, 0.25)' : 'rgba(255, 255, 255, 0.85)',
              borderColor: theme.brandBorder,
            },
          ]}
        >
          <ShieldCheck size={28} color={theme.brand} strokeWidth={1.75} />
        </View>
      </View>
    </View>
  );
};

interface PolicyProgressStepperProps {
  theme: ThemeTokens;
  stage: LeadStage;
  customerName: string;
  regNumber: string;
  onPress: () => void;
}

export const PolicyProgressStepper: React.FC<PolicyProgressStepperProps> = ({
  theme,
  stage,
  customerName,
  regNumber,
  onPress,
}) => {
  const currentIdx = STAGE_ORDER.indexOf(stage);
  const shortLabels: Record<LeadStage, string> = {
    new_details: 'Details',
    filling_in_app: 'Filling',
    call_for_otp: 'OTP',
    quote_shared: 'Quote',
    payment_completed: 'PDF',
    policy_issued: 'Done',
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.stepperCard,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          shadowColor: theme.shadow,
        },
      ]}
    >
      <View style={styles.stepperHeader}>
        <Text style={[styles.stepperCustomer, { color: theme.text }]} numberOfLines={1}>
          {customerName}
        </Text>
        <Text style={[styles.stepperReg, { color: theme.brand }]}>{regNumber}</Text>
      </View>

      <View style={styles.stepsRow}>
        {STAGE_ORDER.map((st, idx) => {
          const done = idx < currentIdx || (stage === 'policy_issued' && idx <= currentIdx);
          const active = idx === currentIdx && stage !== 'policy_issued';
          const isPdfStep = st === 'payment_completed' && active;
          return (
            <React.Fragment key={st}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    done
                      ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
                      : active
                      ? {
                          backgroundColor: isPdfStep ? theme.brand : theme.brandSoft,
                          borderColor: theme.brand,
                        }
                      : { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
                  ]}
                >
                  {done ? (
                    <Check size={11} color="#FFFFFF" strokeWidth={2.5} />
                  ) : isPdfStep ? (
                    <FileText size={11} color="#FFFFFF" strokeWidth={2} />
                  ) : (
                    <View
                      style={[
                        styles.stepInnerDot,
                        { backgroundColor: active ? theme.brand : theme.borderStrong },
                      ]}
                    />
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    {
                      color: active ? theme.brand : done ? theme.text : theme.textSubtle,
                      fontWeight: active ? '700' : '600',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {shortLabels[st]}
                </Text>
              </View>
              {idx < STAGE_ORDER.length - 1 ? (
                <View
                  style={[
                    styles.stepLine,
                    { backgroundColor: idx < currentIdx ? '#2563EB' : theme.border },
                  ]}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
      <Text style={[styles.stepperHint, { color: theme.textSubtle }]}>
        Current stage: {STAGE_META[stage].label} — tap to open workspace
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  wordmarkRow: { flexDirection: 'row', alignItems: 'baseline' },
  wordmarkFic: { fontSize: 19, fontWeight: '900', letterSpacing: 0.4 },
  wordmarkCccp: { fontSize: 19, fontWeight: '900', letterSpacing: 0.4 },
  wordmarkCompact: { fontSize: 15 },
  logoSubtitle: { fontSize: 10, fontWeight: '600', marginTop: -2 },
  logoSubtitleCompact: { fontSize: 9.5 },
  heroWrap: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTextCol: { flex: 1 },
  heroGreeting: { fontSize: 12, fontWeight: '600' },
  heroTitle: { fontSize: 19, fontWeight: '800', marginTop: 1, letterSpacing: -0.2 },
  heroDate: { fontSize: 11, fontWeight: '500', marginTop: 3 },
  heroBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  stepperHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  stepperCustomer: { fontSize: 13, fontWeight: '700', flex: 1 },
  stepperReg: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  stepItem: { alignItems: 'center', width: 38, gap: 5 },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInnerDot: { width: 7, height: 7, borderRadius: 3.5 },
  stepLabel: { fontSize: 9.5, textAlign: 'center' },
  stepLine: { flex: 1, height: 2, marginTop: 11, borderRadius: 1 },
  stepperHint: { fontSize: 10.5, marginTop: 10 },
});
