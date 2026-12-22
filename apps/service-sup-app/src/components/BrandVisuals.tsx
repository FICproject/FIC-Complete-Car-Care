import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import {
  Camera,
  ChevronRight,
  Cpu,
  Droplets,
  Gauge,
  Package,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import { ThemeTokens, formatINR } from '../theme/tokens';
import { RevenueDayPoint, StoreProduct } from '../types/portal';
import { isHttpUrl } from '../utils/format';

interface FicServiceLogoProps {
  compact?: boolean;
  subtitle?: string;
  isDark?: boolean;
}

export const FicServiceLogo: React.FC<FicServiceLogoProps> = ({
  compact = false,
  subtitle = 'Complete Car Care Platform',
  isDark = false,
}) => {
  const iconSize = compact ? 30 : 42;
  return (
    <View style={styles.logoRow}>
      <Svg width={iconSize} height={iconSize} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id="ficSvcShieldRim" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#0EA5E9" />
            <Stop offset="0.55" stopColor="#1D4ED8" />
            <Stop offset="1" stopColor="#F59E0B" />
          </LinearGradient>
        </Defs>
        <Path
          d="M24 3 L41 10 V23 C41 34 33.8 41.6 24 45 C14.2 41.6 7 34 7 23 V10 Z"
          fill="url(#ficSvcShieldRim)"
        />
        <Path
          d="M24 6.5 L37.8 12.2 V22.8 C37.8 31.8 31.9 38.2 24 41.2 C16.1 38.2 10.2 31.8 10.2 22.8 V12.2 Z"
          fill={isDark ? '#111C2F' : '#FFFFFF'}
        />
        <Path
          d="M15.5 27.5 L17.6 21.8 C18.1 20.5 19.3 19.8 20.7 19.8 H27.3 C28.7 19.8 29.9 20.5 30.4 21.8 L32.5 27.5 Z"
          fill="#0B2545"
        />
        <Rect x="14" y="26.5" width="20" height="5.2" rx="2.6" fill="#0B2545" />
        <Circle cx="18.2" cy="29.1" r="1.4" fill="#F59E0B" />
        <Circle cx="29.8" cy="29.1" r="1.4" fill="#F59E0B" />
      </Svg>
      <View>
        <View style={styles.wordmarkRow}>
          <Text
            style={[
              styles.wordmarkFic,
              compact && styles.wordmarkCompact,
              { color: isDark ? '#7DD3FC' : '#1D4ED8' },
            ]}
          >
            FIC
          </Text>
          <Text
            style={[
              styles.wordmarkCccp,
              compact && styles.wordmarkCompact,
              { color: '#F59E0B' },
            ]}
          >
            {' '}CCCP
          </Text>
        </View>
        {subtitle ? (
          <Text
            style={[
              styles.logoSubtitle,
              compact && styles.logoSubtitleCompact,
              { color: isDark ? '#8DA3BF' : '#61748F' },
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

export const ServiceLoginWaves: React.FC<{ isDark?: boolean }> = ({ isDark = false }) => (
  <Svg
    style={StyleSheet.absoluteFill}
    width="100%"
    height="100%"
    viewBox="0 0 400 820"
    preserveAspectRatio="none"
  >
    <Defs>
      <LinearGradient id="svcLoginBg" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={isDark ? '#0B1E38' : '#E3F2FD'} />
        <Stop offset="0.5" stopColor={isDark ? '#09111E' : '#F8FBFF'} />
        <Stop offset="1" stopColor={isDark ? '#0D1E34' : '#E8F3FF'} />
      </LinearGradient>
      <LinearGradient id="svcWaveBlue" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#0EA5E9" stopOpacity={isDark ? '0.28' : '0.42'} />
        <Stop offset="1" stopColor="#1D4ED8" stopOpacity={isDark ? '0.16' : '0.24'} />
      </LinearGradient>
      <LinearGradient id="svcWaveGold" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#F59E0B" stopOpacity={isDark ? '0.24' : '0.38'} />
        <Stop offset="1" stopColor="#FBBF24" stopOpacity="0.06" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="400" height="820" fill="url(#svcLoginBg)" />
    <Path d="M0 0 H195 C125 68 58 152 0 245 Z" fill="url(#svcWaveBlue)" />
    <Path d="M400 0 H245 C315 55 360 120 400 205 Z" fill="url(#svcWaveBlue)" />
    <Path d="M0 820 H170 C95 760 45 695 0 610 Z" fill="url(#svcWaveBlue)" />
    <Path d="M400 820 H195 C275 765 345 700 400 615 Z" fill="url(#svcWaveBlue)" />
    <Path d="M0 820 H112 C62 775 28 730 0 680 Z" fill="url(#svcWaveGold)" />
    <Path d="M400 820 H290 C340 780 375 735 400 685 Z" fill="url(#svcWaveGold)" />
  </Svg>
);

interface ServiceHeroBannerProps {
  theme: ThemeTokens;
  supervisorName: string;
  dateLabel: string;
  dutyStatus: 'on_duty' | 'on_break';
  onToggleDuty: () => void;
}

export const ServiceHeroBanner: React.FC<ServiceHeroBannerProps> = ({
  theme,
  supervisorName,
  dateLabel,
  dutyStatus,
  onToggleDuty,
}) => {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning,' : hour < 17 ? 'Good Afternoon,' : 'Good Evening,';
  const shortName = supervisorName ? supervisorName.split(' ')[0] : 'Supervisor';
  const isOnDuty = dutyStatus === 'on_duty';

  return (
    <View style={[styles.heroWrap, { borderColor: theme.brandBorder }]}>
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 400 132"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="svcHeroGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.heroBg} />
            <Stop offset="1" stopColor={theme.heroBgEnd} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="132" fill="url(#svcHeroGrad)" />
        <Circle cx="362" cy="18" r="78" fill="#0EA5E9" fillOpacity={theme.isDark ? '0.18' : '0.14'} />
        <Circle cx="305" cy="126" r="56" fill="#F59E0B" fillOpacity={theme.isDark ? '0.12' : '0.12'} />
        <Path
          d="M0 100 Q135 66 268 104 T400 84 V132 H0 Z"
          fill={theme.surface}
          fillOpacity={theme.isDark ? '0.2' : '0.5'}
        />
      </Svg>
      <View style={styles.heroContent}>
        <View style={styles.heroTextCol}>
          <Text style={[styles.heroGreeting, { color: theme.textMuted }]}>{greeting}</Text>
          <Text style={[styles.heroTitle, { color: theme.text }]} numberOfLines={1}>
            Service Supervisor
          </Text>
          <Text style={[styles.heroDate, { color: theme.textSubtle }]}>
            {shortName} · {dateLabel}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onToggleDuty}
          activeOpacity={0.85}
          style={[
            styles.dutyBtn,
            {
              backgroundColor: theme.isDark
                ? isOnDuty
                  ? 'rgba(16, 185, 129, 0.2)'
                  : 'rgba(245, 158, 11, 0.2)'
                : isOnDuty
                ? '#ECFDF5'
                : '#FFFBEB',
              borderColor: isOnDuty ? '#A7F3D0' : '#FDE68A',
            },
          ]}
        >
          <View
            style={[
              styles.dutyDot,
              { backgroundColor: isOnDuty ? '#10B981' : '#F59E0B' },
            ]}
          />
          <Text
            style={[
              styles.dutyText,
              { color: isOnDuty ? '#047857' : '#B45309' },
            ]}
          >
            {isOnDuty ? 'On Duty' : 'On Break'}
          </Text>
          <ChevronRight size={12} color={isOnDuty ? '#047857' : '#B45309'} strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

interface RevenueBarChartProps {
  theme: ThemeTokens;
  data: RevenueDayPoint[];
}

export const RevenueBarChart: React.FC<RevenueBarChartProps> = ({ theme, data }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(data.length - 1);
  const maxVal = Math.max(...data.map(d => d.completedRevenue + d.pendingRevenue), 1);
  const active = data[selectedIdx] || data[0];

  return (
    <View style={styles.chartWrap}>
      {active ? (
        <View style={[styles.chartTooltip, { backgroundColor: theme.brandSoft, borderColor: theme.brandBorder }]}>
          <Text style={[styles.chartTooltipTitle, { color: theme.text }]}>{active.day}</Text>
          <Text style={[styles.chartTooltipVal, { color: theme.brandEnd }]}>
            {formatINR(active.completedRevenue + active.pendingRevenue)} · {active.jobsCompleted} jobs
          </Text>
        </View>
      ) : null}
      <View style={styles.barsRow}>
        {data.map((pt, idx) => {
          const total = pt.completedRevenue + pt.pendingRevenue;
          const heightPct = Math.max(12, Math.round((total / maxVal) * 100));
          const completedShare = Math.round((pt.completedRevenue / Math.max(total, 1)) * 100);
          const isSel = idx === selectedIdx;
          return (
            <TouchableOpacity
              key={pt.day}
              onPress={() => setSelectedIdx(idx)}
              activeOpacity={0.8}
              style={styles.barCol}
            >
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${heightPct}%`,
                      borderWidth: isSel ? 1.5 : 0,
                      borderColor: isSel ? theme.brandGold : 'transparent',
                    },
                  ]}
                >
                  <View style={{ flex: Math.max(1, 100 - completedShare), backgroundColor: '#FBBF24' }} />
                  <View style={{ flex: Math.max(1, completedShare), backgroundColor: isSel ? '#0284C7' : '#0B2545' }} />
                </View>
              </View>
              <Text
                style={[
                  styles.barLabel,
                  { color: isSel ? theme.brandEnd : theme.textSubtle, fontWeight: isSel ? '800' : '600' },
                ]}
              >
                {pt.day.replace(' Dec', '')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={[styles.chartLegend, { borderTopColor: theme.border }]}>
        <View style={styles.legendLeft}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#0B2545' }]} />
            <Text style={[styles.legendText, { color: theme.textSubtle }]}>Completed</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FBBF24' }]} />
            <Text style={[styles.legendText, { color: theme.textSubtle }]}>Pending</Text>
          </View>
        </View>
        <Text style={[styles.legendSum, { color: theme.text }]}>
          {formatINR(data.reduce((s, d) => s + d.completedRevenue, 0))} 7d
        </Text>
      </View>
    </View>
  );
};

export const EquipmentVisual: React.FC<{
  product: StoreProduct;
  theme: ThemeTokens;
  height?: number;
}> = ({ product, theme, height = 112 }) => {
  if (isHttpUrl(product.imageUrl)) {
    return (
      <Image
        source={{ uri: product.imageUrl }}
        style={[styles.eqImg, { height }]}
        resizeMode="cover"
      />
    );
  }

  const iconProps = { size: 32, color: theme.brandEnd, strokeWidth: 1.75 };
  const IconEl =
    product.visualType === 'pressure_washer' || product.visualType === 'vacuum' ? (
      <Droplets {...iconProps} />
    ) : product.visualType === 'polisher' ? (
      <Gauge {...iconProps} />
    ) : product.visualType === 'diagnostics' ? (
      <Cpu {...iconProps} />
    ) : product.visualType === 'toolkit' ? (
      <Wrench {...iconProps} />
    ) : (
      <Package {...iconProps} />
    );

  return (
    <View
      style={[
        styles.eqFallback,
        { height, backgroundColor: theme.brandSoft, borderBottomColor: theme.border },
      ]}
    >
      <View style={[styles.eqIconRing, { backgroundColor: theme.surface, borderColor: theme.brandBorder }]}>
        {IconEl}
      </View>
      <Text style={[styles.eqSkuLabel, { color: theme.textSubtle }]} numberOfLines={1}>
        {product.sku}
      </Text>
    </View>
  );
};

export const QcPhotoPreview: React.FC<{
  label: string;
  phase: 'before' | 'after';
  url?: string;
  uploadedAt?: string;
  theme: ThemeTokens;
  height?: number;
}> = ({ label, phase, url, uploadedAt, theme, height = 156 }) => {
  const isAfter = phase === 'after';
  if (isHttpUrl(url)) {
    return (
      <View style={[styles.qcFrame, { height, borderColor: theme.border }]}>
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={[styles.qcTag, { backgroundColor: isAfter ? '#059669' : '#0F172A' }]}>
          <Text style={styles.qcTagText}>{isAfter ? 'AFTER' : 'BEFORE'}</Text>
        </View>
        {uploadedAt ? (
          <View style={styles.qcTimeTag}>
            <Text style={styles.qcTimeText}>{uploadedAt}</Text>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.qcFrame,
        styles.qcPlaceholder,
        {
          height,
          backgroundColor: isAfter
            ? theme.isDark
              ? 'rgba(16, 185, 129, 0.14)'
              : '#ECFDF5'
            : theme.isDark
            ? 'rgba(14, 165, 233, 0.12)'
            : '#F0F5FC',
          borderColor: isAfter ? '#6EE7B7' : theme.brandBorder,
        },
      ]}
    >
      <View style={[styles.qcIconCircle, { backgroundColor: theme.surface }]}>
        {isAfter ? (
          <ShieldCheck size={24} color="#059669" strokeWidth={1.75} />
        ) : (
          <Camera size={24} color={theme.brandEnd} strokeWidth={1.75} />
        )}
      </View>
      <Text style={[styles.qcPhaseTitle, { color: isAfter ? '#047857' : theme.text }]}>
        {isAfter ? 'After Service Finish' : 'Before Check-In Photo'}
      </Text>
      <Text style={[styles.qcPhaseSub, { color: theme.textSubtle }]} numberOfLines={1}>
        {label} {uploadedAt ? `· ${uploadedAt}` : ''}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  wordmarkRow: { flexDirection: 'row', alignItems: 'baseline' },
  wordmarkFic: { fontSize: 20, fontWeight: '900', letterSpacing: 0.4 },
  wordmarkCccp: { fontSize: 20, fontWeight: '900', letterSpacing: 0.4 },
  wordmarkCompact: { fontSize: 15 },
  logoSubtitle: { fontSize: 10.5, fontWeight: '600', marginTop: -2 },
  logoSubtitleCompact: { fontSize: 9.5 },
  heroWrap: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroTextCol: { flex: 1 },
  heroGreeting: { fontSize: 12, fontWeight: '600' },
  heroTitle: { fontSize: 19, fontWeight: '800', marginTop: 1, letterSpacing: -0.2 },
  heroDate: { fontSize: 11, fontWeight: '500', marginTop: 3 },
  dutyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dutyDot: { width: 7, height: 7, borderRadius: 3.5 },
  dutyText: { fontSize: 11, fontWeight: '700' },
  chartWrap: { gap: 10 },
  chartTooltip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chartTooltipTitle: { fontSize: 11.5, fontWeight: '700' },
  chartTooltipVal: { fontSize: 11.5, fontWeight: '800' },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 118,
    gap: 8,
    paddingTop: 4,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 5 },
  barTrack: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  barFill: { width: 22, borderRadius: 6, overflow: 'hidden', flexDirection: 'column' },
  barLabel: { fontSize: 10 },
  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  legendLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 2 },
  legendText: { fontSize: 11 },
  legendSum: { fontSize: 11.5, fontWeight: '800' },
  eqImg: { width: '100%' },
  eqFallback: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderBottomWidth: 1,
  },
  eqIconRing: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eqSkuLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  qcFrame: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', position: 'relative' },
  qcPlaceholder: { alignItems: 'center', justifyContent: 'center', padding: 14, gap: 6 },
  qcIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qcPhaseTitle: { fontSize: 12.5, fontWeight: '800' },
  qcPhaseSub: { fontSize: 10.5 },
  qcTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  qcTagText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '800', letterSpacing: 0.4 },
  qcTimeTag: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  qcTimeText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '600' },
});
