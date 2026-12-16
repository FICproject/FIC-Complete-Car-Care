import React, { createContext, useContext, useState } from 'react';
import { COLORS } from './colors';

const LIGHT_THEME = {
  dark: false,
  background: COLORS.background,
  card: COLORS.white,
  input: '#F8FAFC',
  textPrimary: COLORS.textPrimary,
  textSecondary: COLORS.textSecondary,
  border: COLORS.border,
  primary: '#F97316',
  navy: COLORS.navy,
  success: COLORS.success,
  emergency: COLORS.emergency,
};

const DARK_THEME = {
  dark: true,
  background: '#121212',
  card: '#1E1E1E',
  input: '#2A2A2A',
  textPrimary: '#FFFFFF',
  textSecondary: '#B0B0B0',
  border: '#333333',
  primary: '#F97316',
  navy: '#FFFFFF',
  success: '#10B981',
  emergency: '#EF4444',
};

const ThemeContext = createContext({
  darkMode: false,
  toggleDarkMode: () => {},
  theme: LIGHT_THEME,
});

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(false);
  const toggleDarkMode = (val) => setDarkMode(typeof val === 'boolean' ? val : !darkMode);
  const theme = darkMode ? DARK_THEME : LIGHT_THEME;
  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode, theme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
