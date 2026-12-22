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
  brandGold: string;
  brandSoft: string;
  brandBorder: string;
  heroBg: string;
  heroBgEnd: string;
  headerBg: string;
  drawerBg: string;
  bottomBarBg: string;
  inputBg: string;
  modalBg: string;
  overlay: string;
  shadow: string;
  kpi: {
    indigo: { bg: string; border: string; iconBg: string; icon: string; text: string };
    emerald: { bg: string; border: string; iconBg: string; icon: string; text: string };
    amber: { bg: string; border: string; iconBg: string; icon: string; text: string };
    rose: { bg: string; border: string; iconBg: string; icon: string; text: string };
  };
}

export const lightTheme: ThemeTokens = {
  isDark: false,
  bg: '#F4F6FC',
  surface: '#FFFFFF',
  surfaceAlt: '#F5F6FC',
  border: '#E6E9F4',
  borderStrong: '#CFD5E8',
  text: '#141B34',
  textMuted: '#47506B',
  textSubtle: '#69738E',
  brand: '#6B5CE7',
  brandEnd: '#4338CA',
  brandGold: '#F59E0B',
  brandSoft: '#F1EFFD',
  brandBorder: '#D4CEFA',
  heroBg: '#EEEAFE',
  heroBgEnd: '#E0E7FF',
  headerBg: '#FFFFFF',
  drawerBg: '#FFFFFF',
  bottomBarBg: '#FFFFFF',
  inputBg: '#F6F7FC',
  modalBg: '#FFFFFF',
  overlay: 'rgba(20, 27, 52, 0.52)',
  shadow: '#3B3486',
  kpi: {
    indigo: { bg: '#FFFFFF', border: '#E4E2FC', iconBg: '#EFEAFE', icon: '#6B5CE7', text: '#1E1B4B' },
    emerald: { bg: '#FFFFFF', border: '#D1FAE5', iconBg: '#E6F9F0', icon: '#059669', text: '#064E3B' },
    amber: { bg: '#FFFFFF', border: '#FDE7C2', iconBg: '#FEF3DF', icon: '#D97706', text: '#78350F' },
    rose: { bg: '#FFFFFF', border: '#FECDD3', iconBg: '#FFEBEF', icon: '#E11D48', text: '#881337' },
  },
};

export const darkTheme: ThemeTokens = {
  isDark: true,
  bg: '#0B1220',
  surface: '#151E32',
  surfaceAlt: '#0F172A',
  border: '#25314B',
  borderStrong: '#364566',
  text: '#F4F6FC',
  textMuted: '#CBD5E1',
  textSubtle: '#94A3B8',
  brand: '#7C6FF6',
  brandEnd: '#5B4FE0',
  brandGold: '#FBBF24',
  brandSoft: 'rgba(107, 92, 231, 0.2)',
  brandBorder: 'rgba(124, 111, 246, 0.45)',
  heroBg: '#1E1B4B',
  heroBgEnd: '#172554',
  headerBg: '#111827',
  drawerBg: '#111827',
  bottomBarBg: '#111827',
  inputBg: '#0E1525',
  modalBg: '#151E32',
  overlay: 'rgba(2, 6, 23, 0.72)',
  shadow: '#000000',
  kpi: {
    indigo: { bg: '#182138', border: 'rgba(124, 111, 246, 0.35)', iconBg: 'rgba(124, 111, 246, 0.22)', icon: '#A5B4FC', text: '#E0E7FF' },
    emerald: { bg: '#182138', border: 'rgba(16, 185, 129, 0.35)', iconBg: 'rgba(16, 185, 129, 0.2)', icon: '#6EE7B7', text: '#D1FAE5' },
    amber: { bg: '#182138', border: 'rgba(245, 158, 11, 0.35)', iconBg: 'rgba(245, 158, 11, 0.2)', icon: '#FCD34D', text: '#FEF3C7' },
    rose: { bg: '#182138', border: 'rgba(244, 63, 94, 0.35)', iconBg: 'rgba(244, 63, 94, 0.2)', icon: '#FDA4AF', text: '#FFE4E6' },
  },
};

export function formatINR(amount: number): string {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${value.toLocaleString('en-IN')}`;
}
