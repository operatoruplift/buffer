import Link from 'next/link';
import { Toaster } from 'sonner';
import AuthForm from '@/components/AuthForm';
import { ThemeToggle } from '@/components/ThemeToggle';
import { accountsConfigured } from '@/lib/account-service';
import './utilities.css';
export const metadata = { title: 'Sign in — Buffer', robots: { index: false, follow: true } };
export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return <div data-auth-shell className="auth-page relative min-h-[100svh]">
    <div className="auth-tools"><ThemeToggle className="buffer-theme-toggle site-theme-toggle" /></div>
    <main aria-label="Buffer sign-in" className="grid min-h-[100svh] grid-cols-[minmax(12px,1fr)_minmax(0,600px)_minmax(12px,1fr)] grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <div aria-hidden="true" className="border-b-2 border-r-2 border-[var(--auth-ring)]" />
      <div aria-hidden="true" />
      <div aria-hidden="true" className="border-b-2 border-l-2 border-[var(--auth-ring)]" />
      <div aria-hidden="true" />
      <div data-auth-center className="relative min-w-0">
        <span aria-hidden="true" className="absolute -left-1 -top-1 z-10 size-2 rounded-full bg-[var(--auth-dot)]" />
        <span aria-hidden="true" className="absolute -right-1 -top-1 z-10 size-2 rounded-full bg-[var(--auth-dot)]" />
        <span aria-hidden="true" className="absolute -bottom-1 -left-1 z-10 size-2 rounded-full bg-[var(--auth-dot)]" />
        <span aria-hidden="true" className="absolute -bottom-1 -right-1 z-10 size-2 rounded-full bg-[var(--auth-dot)]" />
        <AuthForm initialMode={mode === 'signup' ? 'signup' : 'signin'} />
      </div>
      <div aria-hidden="true" />
      <div aria-hidden="true" className="border-t-2 border-r-2 border-[var(--auth-ring)]" />
      <footer className="border-t-0! px-6 pb-4 text-center text-[var(--auth-ink)]">
        <p className="text-[10px] leading-[1.8]">The public explorer and device reports are ready to use. {accountsConfigured() ? 'An account is separate from your wallet and never grants permission to trade. By creating an account you agree to the' : 'They are covered by the'} <Link className="text-inherit! underline! underline-offset-2" href="/terms">Terms of use</Link>; the <Link className="text-inherit! underline! underline-offset-2" href="/privacy">Privacy policy</Link> explains what is stored and how to delete it.</p>
      </footer>
      <div aria-hidden="true" className="border-t-2 border-l-2 border-[var(--auth-ring)]" />
    </main>
    <Toaster position="bottom-center" richColors />
  </div>;
}
