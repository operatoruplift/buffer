'use client';

import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Icon } from '@/components/Icons';

/** Phone-only sheet for header links. On a wide screen the items stay in the bar. */
export function AppHeaderMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  function closeIfLink(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as Element).closest('a')) setOpen(false);
  }
  return (
    <div className={open ? 'app-header-menu is-open' : 'app-header-menu'}>
      <button type="button" className="app-header-menu-opener" aria-expanded={open} aria-label="Open app menu" onClick={() => setOpen(true)}>
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>
      <button type="button" className="app-header-menu-backdrop" aria-label="Close app menu" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} />
      <div className="app-header-menu-panel">
        <div className="app-header-menu-top">
          <span>Buffer</span>
          <button type="button" aria-label="Close app menu" onClick={() => setOpen(false)}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="app-header-menu-links" onClick={closeIfLink}>{children}</div>
      </div>
    </div>
  );
}
