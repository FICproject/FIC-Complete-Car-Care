export interface ThemeTokens {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  brand: string;
  brandEnd: string;
  brandSoft: string;
  brandBorder: string;
  headerBg: string;
  drawerBg: string;
  bottomBarBg: string;
  inputBg: string;
  modalBg: string;
  overlay: string;
  kpi: {
    indigo: { bg: string; border: string; iconBg: string; icon: string; text: string };
    emerald: { bg: string; border: string; iconBg: string; icon: string; text: string };
    amber: { bg: string; border: string; iconBg: string; icon: string; text: string };
    rose: { bg: string; border: string; iconBg: string; icon: string; text: string };
  };
}

export const lightTheme: ThemeTokens = {
  isDark: false,
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textMuted: '#475569',
  textSubtle: '#64748B',
  brand: '#5B52F0',
  brandEnd: '#6E3FF3',
  brandSoft: '#EEF2FF',
  brandBorder: '#C7D2FE',
  headerBg: '#FFFFFF',
  drawerBg: '#FFFFFF',
  bottomBarBg: '#FFFFFF',
  inputBg: '#F8FAFC',
  modalBg: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.55)',
  kpi: {
    indigo: { bg: '#EEF2FF', border: '#C7D2FE', iconBg: '#4F46E5', icon: '#FFFFFF', text: '#312E81' },
    emerald: { bg: '#ECFDF5', border: '#A7F3D0', iconBg: '#059669', icon: '#FFFFFF', text: '#064E3B' },
    amber: { bg: '#FFFBEB', border: '#FDE68A', iconBg: '#D97706', icon: '#FFFFFF', text: '#78350F' },
    rose: { bg: '#FFF1F2', border: '#FECDD3', iconBg: '#E11D48', icon: '#FFFFFF', text: '#881337' },
  },
};

export const darkTheme: ThemeTokens = {
  isDark: true,
  bg: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#0F172A',
  border: '#334155',
  borderStrong: '#475569',
  text: '#F8FAFC',
  textMuted: '#CBD5E1',
  textSubtle: '#94A3B8',
  brand: '#6E65F5',
  brandEnd: '#7C4DFF',
  brandSoft: 'rgba(91, 82, 240, 0.18)',
  brandBorder: 'rgba(110, 63, 243, 0.45)',
  headerBg: '#0F172A',
  drawerBg: '#0F172A',
  bottomBarBg: '#0F172A',
  inputBg: '#0F172A',
  modalBg: '#1E293B',
  overlay: 'rgba(2, 6, 23, 0.72)',
  kpi: {
    indigo: { bg: 'rgba(79, 70, 229, 0.16)', border: 'rgba(99, 102, 241, 0.38)', iconBg: '#4F46E5', icon: '#FFFFFF', text: '#E0E7FF' },
    emerald: { bg: 'rgba(5, 150, 105, 0.16)', border: 'rgba(16, 185, 129, 0.38)', iconBg: '#059669', icon: '#FFFFFF', text: '#D1FAE5' },
    amber: { bg: 'rgba(217, 119, 6, 0.16)', border: 'rgba(245, 158, 11, 0.38)', iconBg: '#D97706', icon: '#FFFFFF', text: '#FEF3C7' },
    rose: { bg: 'rgba(225, 29, 72, 0.16)', border: 'rgba(244, 63, 94, 0.38)', iconBg: '#E11D48', icon: '#FFFFFF', text: '#FFE4E6' },
  },
};

export function formatINR(amount: number): string {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${value.toLocaleString('en-IN')}`;
}
