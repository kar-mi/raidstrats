export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';
const THEME_COLOR: Record<Theme, string> = { dark: '#131314', light: '#ffffff' };

/** The theme on <html>; the inline script in index.html sets it before first paint (the saved choice, else dark). */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** Applies a theme and remembers it, so the choice survives reloads. */
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* storage may be blocked; the theme still applies for this page */ }
}
