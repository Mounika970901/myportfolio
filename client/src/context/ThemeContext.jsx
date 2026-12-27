import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

const STORAGE_KEY = 'pm_theme_mode';

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return { r: 215, g: 255, b: 100 };
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

/**
 * Picks high-contrast foreground text (#171A18 dark or #FFFFFF light) for any chosen accent color.
 */
export function getContrastInk(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? '#171A18' : '#FFFFFF';
}

function getSoftTint(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const THEME_PRESETS = {
  'graphite-lime': {
    label: 'Graphite & Electric Lime',
    headingFont: 'Space Grotesk',
    bodyFont: 'Manrope',
    monoFont: 'IBM Plex Mono',
    dark: {
      bg: '#171A18',
      surface: '#202520',
      textPrimary: '#F1F2EB',
      textSecondary: '#92998E',
      accent: '#D7FF64',
      border: '#343B34',
    },
    light: {
      bg: '#F5F6F0',
      surface: '#FFFFFF',
      textPrimary: '#20251F',
      textSecondary: '#737A70',
      accent: '#B4D94B',
      border: '#DDE1D5',
    },
  },
  'editorial-paper': {
    label: 'Editorial Paper & Terracotta',
    headingFont: 'Playfair Display',
    bodyFont: 'Manrope',
    monoFont: 'DM Mono',
    dark: {
      bg: '#171614',
      surface: '#22201D',
      textPrimary: '#F6F3EE',
      textSecondary: '#A49E94',
      accent: '#D47259',
      border: '#38342F',
    },
    light: {
      bg: '#F6F3EE',
      surface: '#FBF9F5',
      textPrimary: '#171614',
      textSecondary: '#56524B',
      accent: '#9A3B26',
      border: '#D8D2C7',
    },
  },
  'obsidian-mono': {
    label: 'Obsidian & Signal Amber',
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    monoFont: 'IBM Plex Mono',
    dark: {
      bg: '#121212',
      surface: '#1B1B1B',
      textPrimary: '#F3F3F1',
      textSecondary: '#9A9A95',
      accent: '#F5C451',
      border: '#2E2E2B',
    },
    light: {
      bg: '#F7F7F5',
      surface: '#FFFFFF',
      textPrimary: '#141414',
      textSecondary: '#666662',
      accent: '#C98F0E',
      border: '#DFDFDA',
    },
  },
  'slate-cyan': {
    label: 'Mineral Slate & Mint',
    headingFont: 'DM Sans',
    bodyFont: 'Inter',
    monoFont: 'IBM Plex Mono',
    dark: {
      bg: '#131819',
      surface: '#1B2224',
      textPrimary: '#ECF2F2',
      textSecondary: '#8B9A9D',
      accent: '#5EEAD4',
      border: '#2C373A',
    },
    light: {
      bg: '#F2F6F6',
      surface: '#FFFFFF',
      textPrimary: '#141E20',
      textSecondary: '#5A6B6E',
      accent: '#0F9488',
      border: '#D3DEDE',
    },
  },
};

function resolveInitialMode() {
  if (typeof window === 'undefined') return 'dark';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function applyThemeTokens(mode, themeConfig) {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);

  const fallback = THEME_PRESETS['graphite-lime'];
  const palette = themeConfig?.[mode] || fallback[mode];
  const merged = { ...fallback[mode], ...palette };

  root.style.setProperty('--bg-paper', merged.bg);
  root.style.setProperty('--bg-surface', merged.surface);
  root.style.setProperty('--bg-elevated', merged.surface);
  root.style.setProperty('--text-primary', merged.textPrimary);
  root.style.setProperty('--text-secondary', merged.textSecondary);
  root.style.setProperty('--text-muted', merged.textSecondary);
  root.style.setProperty('--accent', merged.accent);
  root.style.setProperty('--accent-ink', getContrastInk(merged.accent));
  root.style.setProperty('--accent-soft', getSoftTint(merged.accent, mode === 'dark' ? 0.14 : 0.22));
  root.style.setProperty('--border-hairline', merged.border);
  root.style.setProperty('--border-strong', merged.border);

  const headingFont = themeConfig?.headingFont || fallback.headingFont;
  const bodyFont = themeConfig?.bodyFont || fallback.bodyFont;
  const monoFont = themeConfig?.monoFont || fallback.monoFont;

  root.style.setProperty('--font-heading', `"${headingFont}", "Manrope", sans-serif`);
  root.style.setProperty('--font-serif', `"${headingFont}", "Manrope", sans-serif`);
  root.style.setProperty('--font-sans', `"${bodyFont}", -apple-system, BlinkMacSystemFont, sans-serif`);
  root.style.setProperty('--font-mono', `"${monoFont}", ui-monospace, monospace`);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', merged.bg);
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(resolveInitialMode);
  const [themeConfig, setThemeConfig] = useState(THEME_PRESETS['graphite-lime']);

  // Keep DOM CSS variables synced whenever mode or DB themeConfig changes
  useEffect(() => {
    applyThemeTokens(mode, themeConfig);
  }, [mode, themeConfig]);

  // Honor admin's defaultMode only if the visitor has not manually toggled yet
  const syncThemeConfig = useCallback((config) => {
    if (!config || typeof config !== 'object') return;
    setThemeConfig(config);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved && (config.defaultMode === 'dark' || config.defaultMode === 'light')) {
        setMode(config.defaultMode);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const setExplicitMode = useCallback((next) => {
    if (next !== 'dark' && next !== 'light') return;
    setMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const activePalette = themeConfig?.[mode] || THEME_PRESETS['graphite-lime'][mode];

  return (
    <ThemeContext.Provider
      value={{
        mode,
        isDark: mode === 'dark',
        themeConfig,
        activePalette,
        toggleTheme,
        setMode: setExplicitMode,
        syncThemeConfig,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

