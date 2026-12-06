import React, { createContext, useContext, useState, useEffect } from 'react';
import { storage } from '@/utils/storage';

const ThemeContext = createContext();

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const prefs = storage.getPreferences() || {};
    // Explicit user choice wins; otherwise dark by default (brand)
    if (prefs.theme === 'light' || prefs.theme === 'dark') return prefs.theme;
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);

    const prefs = storage.getPreferences() || {};
    storage.setPreferences({ ...prefs, theme });

    // Keep browser chrome in sync with brand red on dark
    const metaTheme = document.querySelector('meta[name="theme-color"]:not([media])');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#E02020' : '#E02020');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const value = {
    theme,
    setTheme,
    toggleTheme,
    isDark: theme === 'dark',
    isLight: theme === 'light',
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
