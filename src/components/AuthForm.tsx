'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getWallets } from '@wallet-standard/app';
import type { Wallet, WalletAccount } from '@wallet-standard/base';
import { WalletBackpack, WalletPhantom, WalletSolflare } from '@web3icons/react';
import { toast } from 'sonner';
import { getSupabase } from '@/lib/supabase';
import { Brand } from './Brand';
import { LiquidGlass } from './LiquidGlass';
import { authErrorMessage, AuthOperationError, clearRecovery, inspectAuthCallback, recoveryDeadline, rememberRecovery, runAuthOperation } from '@/lib/auth-flow';
import { persistedAuthIdentity, persistedAuthSession, sameAuthSession, sessionIdentity, withIdentityBoundAuthSignIn, withIdentityBoundAuthUpdate, type AuthSessionIdentity } from '@/lib/auth-storage';

type Mode = 'signin' | 'signup' | 'forgot' | 'reset';
type ConnectFeature = { connect(input?: { silent?: boolean }): Promise<{ accounts: readonly WalletAccount[] }> };
export default function AuthForm({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [passwordStep, setPasswordStep] = useState(false);
  const emailStep = mode === 'signin' && !passwordStep;
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const mounted = useRef(false);
  const generation = useRef(0);
  const modeRef = useRef<Mode>(initialMode);
  const recoveryUntil = useRef(0);
  const recoverySession = useRef<AuthSessionIdentity | null>(null);
  const operation = useRef<{ controller: AbortController; mode: Mode; email: string } | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const emailDeliveryReady = process.env.NEXT_PUBLIC_AUTH_EMAIL_READY === 'true';
  const emailActionUnavailable = !emailDeliveryReady && (mode === 'signup' || mode === 'forgot');
  const cancelOperation = useCallback(() => {
    generation.current++;
    operation.current?.controller.abort();
    operation.current = null;
  }, []);
  const changeMode = useCallback((next: Mode) => {
    cancelOperation();
    if (next !== 'reset') { recoverySession.current = null; recoveryUntil.current = 0; clearRecovery(); }
    modeRef.current = next;
    setMode(next);
    setPasswordStep(false);
    setBusy(false);
    setMessage('');
    setPassword('');
    setPasswordVisible(false);
  }, [cancelOperation]);
  useEffect(() => {
    mounted.current = true;
    const callback = inspectAuthCallback(location.href);
    const db = getSupabase();
    if (!db) return () => { mounted.current = false; cancelOperation(); };
    const reconciliations = new Set<number>();
    const { data: { subscription } } = db.auth.onAuthStateChange((event, session) => {
      if (!mounted.current) return;
      if ((event === 'SIGNED_OUT' && persistedAuthIdentity(process.env.NEXT_PUBLIC_SUPABASE_URL!)) || (session && !sameAuthSession(sessionIdentity(session), persistedAuthSession(process.env.NEXT_PUBLIC_SUPABASE_URL!)))) {
        cancelOperation();
        setBusy(false);
        setSessionUser(null);
        const ticket = generation.current;
        // SDK notifications follow asynchronous storage work; another session may already be persisted.
        const timer = window.setTimeout(() => {
          reconciliations.delete(timer);
          void db.auth.getSession().then(({ data, error }) => {
            if (!mounted.current || generation.current !== ticket) return;
            if (modeRef.current === 'reset' && (!sameAuthSession(recoverySession.current, sessionIdentity(data.session)) || !recoveryDeadline(sessionIdentity(data.session)))) changeMode('signin');
            setSessionUser(data.session?.user || null);
            if (error) toast.error('Your current session could not be restored. Please sign in again.');
          }, () => {
            if (mounted.current && generation.current === ticket) toast.error('Your current session could not be restored. Please sign in again.');
          });
        }, 0);
        reconciliations.add(timer);
        return;
      }
      const current = operation.current;
      const identity = sessionIdentity(session);
      const ownSignIn = current && ['signin', 'signup'].includes(current.mode) && session?.user.email?.toLowerCase() === current.email.toLowerCase();
      if (event === 'PASSWORD_RECOVERY' && session) {
        if (!identity || !sameAuthSession(identity, persistedAuthSession(process.env.NEXT_PUBLIC_SUPABASE_URL!))) {
          changeMode('signin');
          toast.error('This recovery session could not be verified. Open a new recovery link.');
          return;
        }
        changeMode('reset');
        recoverySession.current = identity;
        recoveryUntil.current = Math.min((session.expires_at || 0) * 1000, Date.now() + 15 * 60_000);
        rememberRecovery(identity, session.expires_at);
      } else if (event === 'INITIAL_SESSION' && session) {
        const deadline = recoveryDeadline(sameAuthSession(identity, persistedAuthSession(process.env.NEXT_PUBLIC_SUPABASE_URL!)) ? identity : null);
        if (deadline) { recoverySession.current = identity; recoveryUntil.current = deadline; changeMode('reset'); }
      } else if (event === 'SIGNED_IN' && session) {
        const deadline = recoveryDeadline(sameAuthSession(identity, persistedAuthSession(process.env.NEXT_PUBLIC_SUPABASE_URL!)) ? identity : null);
        if (ownSignIn) clearRecovery();
        else if (current) changeMode('signin');
        else if (deadline) { recoverySession.current = identity; recoveryUntil.current = deadline; changeMode('reset'); }
        else if (modeRef.current === 'reset') changeMode('signin');
      } else if (event === 'TOKEN_REFRESHED' && modeRef.current === 'reset' && !sameAuthSession(recoverySession.current, identity)) {
        changeMode('signin');
        toast.error('Your account session changed. Open the recovery link again before changing a password.');
      } else if (event === 'SIGNED_OUT') {
        const wasRecovery = modeRef.current === 'reset';
        clearRecovery();
        recoveryUntil.current = 0;
        if (current || wasRecovery) changeMode('signin');
        if (wasRecovery) setMessage('Your recovery session has expired. Request a new recovery link.');
      }
      setSessionUser(session?.user || null);
    });
    let timeout = window.setTimeout(() => {
      if (mounted.current) setMessage('Session restoration is taking longer than expected. You can continue without an account or reload to retry.');
    }, 15_000);
    void db.auth.initialize().then(({ error }) => {
      if (!mounted.current) return;
      window.clearTimeout(timeout);
      timeout = 0;
      setAuthReady(true);
      if (callback.present) history.replaceState(history.state, '', callback.cleanUrl);
      if (callback.error || (callback.present && error)) {
        changeMode('signin');
        clearRecovery();
        toast.error('This account link is invalid or has expired. Request a new link or sign in with your password.');
      } else if (error) setMessage('Your previous session could not be restored. Please sign in again.');
    }, () => {
      if (!mounted.current) return;
      window.clearTimeout(timeout);
      timeout = 0;
      setAuthReady(true);
      if (callback.present) history.replaceState(history.state, '', callback.cleanUrl);
      toast.error('Your previous session could not be restored. Please sign in again.');
    });
    return () => {
      mounted.current = false;
      cancelOperation();
      window.clearTimeout(timeout);
      reconciliations.forEach(timer => window.clearTimeout(timer));
      subscription.unsubscribe();
    };
  }, [cancelOperation, changeMode]);

  useEffect(() => {
    if (mode !== 'reset') return;
    const timer = window.setTimeout(() => {
      clearRecovery();
      changeMode('signin');
      toast.error('Your recovery session has expired. Request a new recovery link.');
    }, Math.max(0, recoveryUntil.current - Date.now()));
    return () => window.clearTimeout(timer);
  }, [mode, changeMode]);

  useEffect(() => {
    const registry = getWallets();
    const sync = () => setWallets(registry.get().filter((wallet) => 'standard:connect' in wallet.features && wallet.chains.some((chain) => chain.startsWith('solana:'))));
    sync();
    const offRegister = registry.on('register', sync);
    const offUnregister = registry.on('unregister', sync);
    return () => { offRegister(); offUnregister(); };
  }, []);

  async function connectWallet(wallet: Wallet) {
    const feature = wallet.features['standard:connect'] as ConnectFeature | undefined;
    if (!feature) { toast.error(`${wallet.name} does not support the standard connection flow.`); return; }
    try {
      const { accounts } = await feature.connect();
      const account = accounts.find((item) => item.chains.some((chain) => chain.startsWith('solana:')));
      if (!account) { toast.error(`${wallet.name} did not share a Solana address.`); return; }
      toast.success('Wallet connected');
      router.push(`/app?authority=${encodeURIComponent(account.address)}`);
    } catch {
      toast.error('The wallet did not share an address. Try again.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emailStep) {
      if (!event.currentTarget.reportValidity()) return;
      setEmail(email.trim());
      setMessage('');
      setPasswordStep(true);
      return;
    }
    const db = getSupabase();
    if (!db) { toast.error('Email sign-in is unavailable right now.'); return; }
    if (!authReady || busy || operation.current || emailActionUnavailable) return;
    const submittedMode = mode;
    const expectedSession = recoverySession.current;
    if (submittedMode === 'reset' && (!expectedSession || !sameAuthSession(expectedSession, persistedAuthSession(process.env.NEXT_PUBLIC_SUPABASE_URL!)))) {
      changeMode('signin');
      setSessionUser(null);
      setMessage('Your account session changed. Open the recovery link again before changing a password.');
      return;
    }
    if (submittedMode === 'reset' && (!sessionUser || recoveryUntil.current <= Date.now())) {
      changeMode('signin');
      toast.error('Your recovery session has expired. Request a new recovery link.');
      return;
    }
    const controller = new AbortController();
    const ticket = ++generation.current;
    operation.current = { controller, mode: submittedMode, email: email.trim() };
    const isCurrent = () => mounted.current && generation.current === ticket && !controller.signal.aborted;
    setBusy(true); setMessage('');
    try {
      if (submittedMode === 'forgot') {
        const { error } = await runAuthOperation('forgot', () => db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/auth` }), controller.signal);
        if (!isCurrent()) return;
        if (error) throw error;
        setMessage('If an account exists for this email, a recovery link will arrive shortly.');
      } else if (submittedMode === 'reset') {
        const { error } = await runAuthOperation('reset', signal => withIdentityBoundAuthUpdate(process.env.NEXT_PUBLIC_SUPABASE_URL!, expectedSession!, () => db.auth.updateUser({ password }), signal), controller.signal, undefined, expectedSession!);
        if (!isCurrent()) return;
        if (error) throw error;
        clearRecovery();
        router.push('/app');
      } else if (submittedMode === 'signup') {
        const { data, error } = await runAuthOperation('signup', signal => withIdentityBoundAuthSignIn(process.env.NEXT_PUBLIC_SUPABASE_URL!, 'signup', () => db.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${location.origin}/auth` } }), signal), controller.signal);
        if (!isCurrent()) return;
        if (error) throw error;
        if (data.session) router.push('/app');
        else setMessage('Check your email for a confirmation link, then sign in to save your reports.');
      } else {
        const { error } = await runAuthOperation('signin', signal => withIdentityBoundAuthSignIn(process.env.NEXT_PUBLIC_SUPABASE_URL!, 'signin', () => db.auth.signInWithPassword({ email: email.trim(), password }), signal), controller.signal);
        if (!isCurrent()) return;
        if (error) throw error;
        router.push('/app');
      }
    } catch (error) {
      if (isCurrent()) {
        const sessionChanged = (error instanceof AuthOperationError && error.code === 'session') || (submittedMode === 'reset' && !sameAuthSession(expectedSession, persistedAuthSession(process.env.NEXT_PUBLIC_SUPABASE_URL!)));
        if (sessionChanged) { changeMode('signin'); setSessionUser(null); }
        toast.error(authErrorMessage(sessionChanged ? new AuthOperationError('session') : error, submittedMode));
      }
    } finally {
      if (isCurrent()) { operation.current = null; setBusy(false); }
    }
  }
  const inputClass = 'h-[50px] w-full rounded-lg border border-[#778fae]/30 bg-white/70 px-3.5 text-base text-[#15253b] shadow-[inset_0_1px_2px_rgba(55,79,110,0.03)] placeholder:text-[#65748b] focus:bg-white/90 focus:outline-2 focus:outline-offset-[3px] focus:outline-[#315fe8]';
  return <div className="relative isolate flex h-full flex-col overflow-hidden bg-white text-[#18251e]">
    <div className="flex min-h-0 flex-1 items-stretch justify-center">
      <div className="flex w-full bg-[#e5e7eb] p-2">
        <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-[18px] bg-[#315fe8] px-4 py-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle,rgba(147,180,255,0.35)_4px,transparent_4.5px),radial-gradient(circle,transparent_3px,rgba(147,180,255,0.55)_3.5px,rgba(147,180,255,0.55)_4px,transparent_4.5px)] [background-position:0_0,20px_20px] [background-size:40px_40px]" />
          <section aria-labelledby="auth-title" className="relative isolate z-[1] mx-auto w-full max-w-[512px] rounded-2xl bg-white p-[clamp(16px,4vw,28px)]">
            <LiquidGlass video={null} paused reducedMotion />
            <div className="relative z-[1] text-center">
              <div className="mb-5 flex flex-col items-center">
                <span className="mb-3.5 inline-flex"><Brand /></span>
                <p id="auth-title" className="text-[18px] font-semibold tracking-[.02em] text-[#18251e]">Welcome to the future of finance</p>
                <p className="mt-1.5 self-stretch rounded-md bg-[#315fe8]/20 px-3 py-2 text-[15px] leading-[1.5] text-[#2445a8]">Clear, read-only views of your Solana perpetual positions.</p>
                {(mode === 'forgot' || mode === 'reset') && <p className="text-[15px] leading-[1.75] text-[#45566c]">{mode === 'forgot' ? 'We’ll send a recovery link to your account’s email address.' : 'Set a new password for your private cloud library.'}</p>}
                {sessionUser && mode !== 'reset' && <p role="status" className="text-[15px] leading-[1.75] text-[#45566c]">Signed in as {sessionUser.email || 'your cloud account'}. <Link href="/app">Open your library</Link></p>}
              </div>
              <form onSubmit={submit} className="flex flex-col gap-4">
                {mode !== 'reset' && <div className="text-left">
                  <label htmlFor="auth-email" className="mb-2 block text-[15px] font-semibold text-[#2e4054]">Email address</label>
                  <input id="auth-email" type="email" name="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required maxLength={254} placeholder="you@example.com" disabled={busy} className={inputClass} />
                </div>}
                {mode !== 'forgot' && !emailStep && <div className="text-left">
                  <label htmlFor="auth-password" className="mb-2 block text-[15px] font-semibold text-[#2e4054]">Password</label>
                  <div className="relative">
                    <input id="auth-password" type={passwordVisible ? 'text' : 'password'} name="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={mode === 'signin' ? 1 : 12} maxLength={128} required placeholder={mode === 'signin' ? 'Your password' : 'At least 12 characters'} disabled={busy} className={`${inputClass} pr-[66px]`} />
                    <button type="button" className="absolute right-[3px] top-[3px] min-h-11 min-w-[58px] rounded-[5px] px-2.5 text-sm font-semibold text-[#3b5280] hover:bg-[#315fe8]/5" onClick={() => setPasswordVisible(value => !value)} aria-label={passwordVisible ? 'Hide password' : 'Show password'} aria-pressed={passwordVisible}>{passwordVisible ? 'Hide' : 'Show'}</button>
                  </div>
                </div>}
                <button type="submit" className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full border border-black bg-black px-[18px] py-2.5 text-base font-medium text-white hover:bg-[#222] disabled:opacity-50" disabled={busy || (!emailStep && (!authReady || emailActionUnavailable))}>{busy ? 'One moment…' : emailStep ? 'Continue' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send recovery link' : mode === 'reset' ? 'Update password' : 'Sign in'}</button>
                <p role="status" aria-live="polite" className="-mt-2 text-sm leading-[1.7] text-[#374b68] empty:hidden">{message}</p>
              </form>
              <div className="mt-3.5">
                <p className="text-[13px] text-[#5b6878]">or continue with</p>
                <div className="mt-3 flex flex-wrap justify-center gap-3">
                  {wallets.length ? wallets.map((wallet) => (
                    <span key={wallet.name} className="group relative inline-flex">
                      <button type="button" className="grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-[#315fe8] bg-[#315fe8] text-white hover:bg-[#254dcc]" onClick={() => void connectWallet(wallet)} aria-label={`Continue with ${wallet.name}`}>
                        {wallet.icon
                          // Wallet icons are data: URIs supplied by the wallet itself; next/image cannot optimize them.
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={wallet.icon} alt="" width={26} height={26} />
                          : <WalletPhantom size={28} variant="mono" color="#fff" />}
                      </button>
                      <span role="tooltip" className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-[#18251e] px-2 py-1 text-[10px] text-white opacity-0 group-hover:opacity-100">{wallet.name}</span>
                    </span>
                  )) : [
                    { name: 'Phantom', href: 'https://phantom.app/download', Icon: WalletPhantom },
                    { name: 'Solflare', href: 'https://solflare.com/download', Icon: WalletSolflare },
                    { name: 'Backpack', href: 'https://backpack.app/download', Icon: WalletBackpack },
                  ].map(({ name, href, Icon }) => (
                    <span key={name} className="group relative inline-flex">
                      <a href={href} target="_blank" rel="noreferrer noopener" className="grid h-12 w-12 place-items-center rounded-full border border-[#315fe8] bg-[#315fe8] hover:bg-[#254dcc]" aria-label={`Install ${name}`}>
                        <Icon size={28} variant="mono" color="#fff" />
                      </a>
                      <span role="tooltip" className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-[#18251e] px-2 py-1 text-[10px] text-white opacity-0 group-hover:opacity-100">{name}</span>
                    </span>
                  ))}
                </div>
              </div>
              {mode !== 'reset' && <div className="mt-6 flex flex-col items-center text-base">
                <p className="text-center font-semibold leading-[1.7] text-[#465970]">{mode === 'signup' || mode === 'forgot' ? 'Already have an account?' : 'New to Buffer?'} <button type="button" className="min-h-6 border-0! bg-transparent! p-0! font-[inherit] font-semibold text-[#254fc6]! underline decoration-[#254fc6]/35 underline-offset-[3px] hover:decoration-current" disabled={busy} onClick={() => changeMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create account' : 'Sign in'}</button></p>
                {mode === 'signin' && <p className="leading-[1.7] text-[#465970]">Trouble signing in? <button type="button" className="min-h-6 border-0! bg-transparent! p-0! font-[inherit] font-medium text-[#254fc6]! underline decoration-[#254fc6]/35 underline-offset-[3px] hover:decoration-current" disabled={busy} onClick={() => changeMode('forgot')}>Reset password</button></p>}
              </div>}
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>;
}
