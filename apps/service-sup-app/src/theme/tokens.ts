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
  brandSky: string;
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
    blue: { bg: string; border: string; iconBg: string; icon: string; text: string };
    emerald: { bg: string; border: string; iconBg: string; icon: string; text: string };
    amber: { bg: string; border: string; iconBg: string; icon: string; text: string };
    rose: { bg: string; border: string; iconBg: string; icon: string; text: string };
  };
}

export const lightTheme: ThemeTokens = {
  isDark: false,
  bg: '#F2F6FC',
  surface: '#FFFFFF',
  surfaceAlt: '#F0F5FC',
  border: '#E1EAF5',
  borderStrong: '#C6D6EA',
  text: '#0E1F38',
  textMuted: '#3E526E',
  textSubtle: '#61748F',
  brand: '#0284C7',
  brandEnd: '#1D4ED8',
  brandSky: '#38BDF8',
  brandGold: '#F59E0B',
  brandSoft: '#EBF5FF',
  brandBorder: '#BFDBFE',
  heroBg: '#DCEEFF',
  heroBgEnd: '#EEF5FF',
  headerBg: '#FFFFFF',
  drawerBg: '#FFFFFF',
  bottomBarBg: '#FFFFFF',
  inputBg: '#F4F8FD',
  modalBg: '#FFFFFF',
  overlay: 'rgba(14, 31, 56, 0.52)',
  shadow: '#1E40AF',
  kpi: {
    blue: { bg: '#FFFFFF', border: '#DBEAFE', iconBg: '#E6F2FF', icon: '#1D4ED8', text: '#0F294A' },
    emerald: { bg: '#FFFFFF', border: '#D1FAE5', iconBg: '#E6F9F0', icon: '#059669', text: '#064E3B' },
    amber: { bg: '#FFFFFF', border: '#FDE7C2', iconBg: '#FEF3DF', icon: '#D97706', text: '#78350F' },
    rose: { bg: '#FFFFFF', border: '#FECDD3', iconBg: '#FFEBEF', icon: '#E11D48', text: '#881337' },
  },
};

export const darkTheme: ThemeTokens = {
  isDark: true,
  bg: '#09111E',
  surface: '#111C2F',
  surfaceAlt: '#0D1726',
  border: '#20314B',
  borderStrong: '#304565',
  text: '#F1F6FC',
  textMuted: '#C5D3E6',
  textSubtle: '#8DA3BF',
  brand: '#38BDF8',
  brandEnd: '#2563EB',
  brandSky: '#7DD3FC',
  brandGold: '#FBBF24',
  brandSoft: 'rgba(14, 165, 233, 0.18)',
  brandBorder: 'rgba(56, 189, 248, 0.38)',
  heroBg: '#0F2744',
  heroBgEnd: '#10213A',
  headerBg: '#0D1625',
  drawerBg: '#0D1625',
  bottomBarBg: '#0D1625',
  inputBg: '#0C1524',
  modalBg: '#111C2F',
  overlay: 'rgba(2, 6, 23, 0.72)',
  shadow: '#000000',
  kpi: {
    blue: { bg: '#152238', border: 'rgba(56, 189, 248, 0.34)', iconBg: 'rgba(56, 189, 248, 0.2)', icon: '#7DD3FC', text: '#E0F2FE' },
    emerald: { bg: '#152238', border: 'rgba(16, 185, 129, 0.34)', iconBg: 'rgba(16, 185, 129, 0.2)', icon: '#6EE7B7', text: '#D1FAE5' },
    amber: { bg: '#152238', border: 'rgba(245, 158, 11, 0.34)', iconBg: 'rgba(245, 158, 11, 0.2)', icon: '#FCD34D', text: '#FEF3C7' },
    rose: { bg: '#152238', border: 'rgba(244, 63, 94, 0.34)', iconBg: 'rgba(244, 63, 94, 0.2)', icon: '#FDA4AF', text: '#FFE4E6' },
  },
};

export function formatINR(amount: number): string {
  const value = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${value.toLocaleString('en-IN')}`;
}
