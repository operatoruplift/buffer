import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/Brand';
import { ThemeToggle } from '@/components/ThemeToggle';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found — Buffer',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className={styles.page}>
      <header className={styles.bar}>
        <Link href="/" aria-label="Buffer home"><Brand /></Link>
        <ThemeToggle className="buffer-theme-toggle site-theme-toggle" />
      </header>
      <div className={styles.body}>
        <p className={styles.kicker}>404</p>
        <h1>This page is not here.</h1>
        <p>The address may be mistyped, or the link may be out of date. The explorer and the funding board are still open.</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/">Back to Buffer</Link>
          <Link className={styles.secondary} href="/app">Open the explorer</Link>
          <Link className={styles.secondary} href="/app/funding">Funding board</Link>
        </div>
      </div>
    </main>
  );
}
