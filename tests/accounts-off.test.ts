import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => undefined }), usePathname: () => '/', useSearchParams: () => new URLSearchParams() }));

const RETIRED = 'https://vhbngdatlowfnwaymvuq.supabase.co';
const WORKING = 'https://buffer-test.supabase.co';

function configure(url: string | undefined, key = 'sb_publishable_test') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', key);
  vi.stubEnv('NEXT_PUBLIC_AUTH_EMAIL_READY', 'true');
}
async function text(load: () => Promise<{ default: unknown }>, props: Record<string, unknown> = {}) {
  const { default: component } = await load();
  return renderToStaticMarkup(createElement(component as ComponentType, props))
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
}

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe('the account service', () => {
  it.each([[RETIRED], [`${RETIRED}/`], [` ${RETIRED} `], [undefined], ['']])('is off for %j', async url => {
    configure(url);
    const { accountServiceUrl, accountsConfigured } = await import('../src/lib/account-service');
    expect(accountServiceUrl()).toBe('');
    expect(accountsConfigured()).toBe(false);
  });

  it('is on for a working project, and off without its public key', async () => {
    configure(WORKING);
    expect((await import('../src/lib/account-service')).accountServiceUrl()).toBe(WORKING);
    expect((await import('../src/lib/account-service')).accountsConfigured()).toBe(true);
    configure(WORKING, '');
    expect((await import('../src/lib/account-service')).accountsConfigured()).toBe(false);
  });

  it('never sends the rate-limit secret or a monitoring request to the retired project', async () => {
    configure(RETIRED);
    vi.stubEnv('RATE_LIMIT_SECRET', 'secret'); vi.stubEnv('BUFFER_ALERT_WORKER_SECRET', 'secret'); vi.stubEnv('SOLANA_RPC_URL', 'https://rpc.example');
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const { consumeSharedLimit } = await import('../src/server/rate-limit');
    expect(await consumeSharedLimit(new Request('https://buffer.example/api/snapshot'), 'snapshot', 30)).toBeNull();
    expect((await import('../src/server/monitoring/repository')).monitoringConfigured()).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('pages while accounts are off', () => {
  it('the sign-in page says so and offers no form', async () => {
    configure(RETIRED);
    const page = await text(() => import('../src/components/AuthForm'));
    expect(page).toContain('Accounts are switched off');
    expect(page).toContain('Continue without an account');
    for (const offer of ['Email address', 'Forgot password?', 'Create account', 'Already have']) expect(page).not.toContain(offer);
  });

  it('the website stops offering a sign-in', async () => {
    configure(RETIRED);
    const page = await text(() => import('../src/components/Landing'));
    expect(page).toContain('Cloud accounts are switched off right now.');
    expect(page).not.toMatch(/Sign in\b|Cloud sign in|Optional cloud|account sync/);
  });

  it('saved reports and monitoring say what is switched off', async () => {
    configure(RETIRED);
    expect(await text(() => import('../src/components/AccountPanel'), { report: null })).toContain('Cloud reports are switched off right now.');
    const monitoring = await text(() => import('../src/components/LiveMonitoringPanel'), { snapshot: null, ownerId: null, sessionId: 'device' });
    expect(monitoring).toContain('Monitoring is switched off right now.');
    expect(monitoring).not.toMatch(/Sign in|Read a Velocity account to configure/);
  });

  it('the policy and terms do not promise a control nobody can reach', async () => {
    configure(RETIRED);
    const privacy = await text(() => import('../src/app/privacy/page'));
    expect(privacy).toContain('Accounts are switched off right now.');
    expect(privacy).toContain('This control can’t run while accounts are switched off');
    for (const promise of ['from inside the app at any time', 'use the password recovery email first', 'are available in the app at any time']) expect(privacy).not.toContain(promise);
    expect(await text(() => import('../src/app/terms/page'))).toContain('Accounts are switched off right now');
  });
});

describe('pages while accounts are on', () => {
  it('keep their sign-in, their promises and no notice', async () => {
    configure(WORKING);
    expect(await text(() => import('../src/components/AuthForm'))).toContain('Email address');
    expect(await text(() => import('../src/components/Landing'))).toContain('Optional cloud accounts keep a separate private library');
    expect(await text(() => import('../src/app/privacy/page'))).toContain('You can delete your account and its data from inside the app at any time.');
    for (const load of [() => import('../src/components/AuthForm'), () => import('../src/components/Landing'), () => import('../src/app/privacy/page'), () => import('../src/app/terms/page')]) {
      expect(await text(load)).not.toContain('switched off');
    }
  });
});
