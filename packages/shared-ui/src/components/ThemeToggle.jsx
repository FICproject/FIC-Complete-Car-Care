import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { applyTheme, getStoredTheme } from '../lib/theme.js';

export function useTheme() {
  const [theme, setTheme] = useState(() => getStoredTheme());

  useEffect(() => {
    applyTheme(theme);
  }, []);

  useEffect(() => {
    const onCustom = (e) => {
      const next = e.detail === 'dark' ? 'dark' : 'light';
      setTheme(next);
    };
    const onStorage = (e) => {
      if (e.key === 'cccp_theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
        applyTheme(e.newValue);
        setTheme(e.newValue);
      }
    };
    window.addEventListener('cccp:theme-changed', onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('cccp:theme-changed', onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
  };

  return { theme, isDark: theme === 'dark', toggleTheme };
}

export function ThemeToggle({ className = '', variant = 'default' }) {
  const { isDark, toggleTheme } = useTheme();

  const surfaceCls =
    variant === 'dark'
      ? 'border-white/15 bg-white/10 hover:bg-white/20 text-white dark:text-amber-300'
      : 'border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-amber-300';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${surfaceCls} ${className}`}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.75} />
      ) : (
        <Moon size={16} strokeWidth={1.75} />
      )}
    </button>
  );
}
