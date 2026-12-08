export const THEME_KEY = 'buffer-theme';

export type ThemeName = 'light' | 'dark';

/** Runs before paint. Saved choice wins. Otherwise follow the system. */
export const THEME_BOOT = `(function(){try{var k='buffer-theme';var s=localStorage.getItem(k);var t=s==='dark'||s==='light'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var r=document.documentElement;r.setAttribute('data-theme',t);r.style.colorScheme=t;}catch(e){}})();`;

export function readTheme(): ThemeName {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: ThemeName, persist: boolean) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#07090d' : '#f7f8f5');
  if (persist) {
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ }
  }
  window.dispatchEvent(new Event('buffer-theme'));
}
