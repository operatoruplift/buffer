'use client';

import { useEffect } from 'react';
import { applyTheme, THEME_KEY } from '@/lib/theme';

/** Keeps an unsaved theme aligned with the system, and restores the attribute after hydration. */
export function ThemeSync() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const follow = () => {
      let saved: string | null = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch { /* ignore */ }
      if (saved === 'dark' || saved === 'light') {
        applyTheme(saved, false);
        return;
      }
      applyTheme(media.matches ? 'dark' : 'light', false);
    };
    follow();
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);
  return null;
}
