import React, { createContext, useContext, useEffect, useState } from 'react';
import { getAccentHex } from '../constants/themes';

const ThemeContext = createContext(null);

const MODE_KEY = 'qlct_theme_mode';
const ACCENT_KEY = 'qlct_theme_accent';

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [accent, setAccent] = useState(() => {
    const saved = localStorage.getItem(ACCENT_KEY);
    return ['blue', 'emerald', 'purple', 'orange'].includes(saved) ? saved : 'blue';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', accent);
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem(ACCENT_KEY, accent);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', mode === 'dark' ? '#0f172a' : getAccentHex(accent));
    }
  }, [mode, accent]);

  const toggleMode = () => setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const syncFromProfile = (profile) => {
    if (!profile) return;
    if (profile.themeMode && (profile.themeMode === 'dark' || profile.themeMode === 'light')) {
      setMode(profile.themeMode);
    }
    if (
      profile.accentTheme &&
      ['blue', 'emerald', 'purple', 'orange'].includes(profile.accentTheme)
    ) {
      setAccent(profile.accentTheme);
    }
  };

  return (
    <ThemeContext.Provider
      value={{ mode, setMode, toggleMode, accent, setAccent, syncFromProfile }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
};
