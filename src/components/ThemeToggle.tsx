'use client';

import { useEffect, useState } from 'react';
import { applyTheme, readTheme, THEME_KEY, type ThemeName } from '@/lib/theme';

export function ThemeToggle({ className = 'buffer-theme-toggle' }: { className?: string }) {
  const [theme, setTheme] = useState<ThemeName | null>(null);

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_KEY) return;
      if (event.newValue === 'dark' || event.newValue === 'light') applyTheme(event.newValue, false);
    };
    window.addEventListener('buffer-theme', sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('buffer-theme', sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className={className}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={theme === null ? undefined : dark}
      onClick={() => applyTheme(dark ? 'light' : 'dark', true)}
    >
      <span className="theme-icon theme-icon-moon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
      </span>
      <span className="theme-icon theme-icon-sun" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </span>
    </button>
  );
}
