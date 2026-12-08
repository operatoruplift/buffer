import Link from 'next/link';
import { Toaster } from 'sonner';
import AuthForm from '@/components/AuthForm';
import { Brand } from '@/components/Brand';
import './utilities.css';
export const metadata = { title: 'Sign in — Buffer', robots: { index: false, follow: true } };
export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return <div className="relative h-[100svh] overflow-hidden bg-white">
    <main aria-label="Buffer sign-in" className="grid h-full grid-cols-[minmax(12px,1fr)_minmax(0,600px)_minmax(12px,1fr)] grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] bg-white">
      <div aria-hidden="true" className="border-b-2 border-r-2 border-[#e5e7eb]" />
      <div aria-hidden="true" />
      <div aria-hidden="true" className="border-b-2 border-l-2 border-[#e5e7eb]" />
      <div aria-hidden="true" />
      <div data-auth-center className="relative min-w-0">
        <span aria-hidden="true" className="absolute -left-1 -top-1 z-10 size-2 rounded-full bg-[#9ca3af]" />
        <span aria-hidden="true" className="absolute -right-1 -top-1 z-10 size-2 rounded-full bg-[#9ca3af]" />
        <span aria-hidden="true" className="absolute -bottom-1 -left-1 z-10 size-2 rounded-full bg-[#9ca3af]" />
        <span aria-hidden="true" className="absolute -bottom-1 -right-1 z-10 size-2 rounded-full bg-[#9ca3af]" />
        <AuthForm initialMode={mode === 'signup' ? 'signup' : 'signin'} />
      </div>
      <div aria-hidden="true" />
      <div aria-hidden="true" className="border-t-2 border-r-2 border-[#e5e7eb]" />
      <footer className="border-t-0! px-6 pb-4 text-center text-[#18251e]">
        <p className="text-[10px] leading-[1.8]">The public explorer and device reports are ready to use. An account is separate from your wallet and never grants permission to trade. By creating an account you agree to the <Link className="text-inherit! underline! underline-offset-2" href="/terms">Terms of use</Link>; the <Link className="text-inherit! underline! underline-offset-2" href="/privacy">Privacy policy</Link> explains what is stored and how to delete it.</p>
      </footer>
      <div aria-hidden="true" className="border-t-2 border-l-2 border-[#e5e7eb]" />
    </main>
    <Toaster position="bottom-center" richColors />
  </div>;
}
