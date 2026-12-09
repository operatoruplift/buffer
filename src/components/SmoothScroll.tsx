'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/** Smooth scrolling for the whole app; it yields to reduced-motion users. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
