import React, { useState } from 'react';
import {
  ClerkProvider,
  SignIn,
  SignUp,
  useAuth,
  useClerk,
  useUser
} from '@clerk/react';

const publishableKey = String(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim();

function ClerkAuthPOCContent({ signUpRoute }: { signUpRoute: boolean }) {
  const { isLoaded, isSignedIn, getToken, sessionId } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [verification, setVerification] = useState<{
    state: 'idle' | 'checking' | 'success' | 'error';
    message: string;
    subject?: string;
  }>({ state: 'idle', message: '' });

  const verifyWithServer = async () => {
    setVerification({ state: 'checking', message: 'Server-ka ayaa xaqiijinaya session-ka Clerk...' });
    try {
      const token = await getToken();
      if (!token) throw new Error('Clerk session token lama helin.');

      const response = await fetch('/api/auth/clerk-poc/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'omit'
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.authenticated !== true) {
        throw new Error(payload.error || 'Server-ku ma xaqiijin session-ka.');
      }

      setVerification({
        state: 'success',
        message: 'Clerk session-ka waxaa si guul leh u xaqiijiyey Express.',
        subject: payload.subject
      });
    } catch (error) {
      setVerification({
        state: 'error',
        message: error instanceof Error ? error.message : 'Xaqiijinta way fashilantay.'
      });
    }
  };

  if (!isLoaded) {
    return <main className="min-h-screen grid place-items-center bg-slate-950 text-slate-100">Quantora authentication waa la diyaarinayaa...</main>;
  }

  if (isSignedIn) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
        <section className="mx-auto w-full max-w-xl rounded-3xl border border-cyan-900/60 bg-slate-900 p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Quantora · Clerk POC</p>
              <h1 className="mt-2 text-2xl font-bold">Aqoonsiga waa la xaqiijiyey</h1>
            </div>
            <span className="rounded-full bg-emerald-950 px-3 py-1 text-xs font-semibold text-emerald-300">Signed in</span>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-4">
            <p className="text-sm text-slate-400">Akoonka tijaabada</p>
            <p className="mt-1 break-all font-semibold">{user?.primaryEmailAddress?.emailAddress || 'Email-ka lama helin'}</p>
            <p className="mt-3 text-xs text-slate-500">Session ID: {sessionId || '—'}</p>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void verifyWithServer()}
              disabled={verification.state === 'checking'}
              className="flex-1 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-60"
            >
              {verification.state === 'checking' ? 'Waa la xaqiijinayaa...' : 'Tijaabi xaqiijinta server-ka'}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-xl border border-slate-600 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
            >
              Ka bax
            </button>
          </div>
          {verification.message && (
            <div
              role="status"
              className={`mt-4 rounded-xl border p-4 text-sm ${verification.state === 'success' ? 'border-emerald-800 bg-emerald-950/60 text-emerald-200' : verification.state === 'error' ? 'border-rose-800 bg-rose-950/60 text-rose-200' : 'border-slate-700 bg-slate-950 text-slate-200'}`}
            >
              <p>{verification.message}</p>
              {verification.subject && <p className="mt-2 break-all text-xs opacity-75">Clerk user ID: {verification.subject}</p>}
            </div>
          )}
          <p className="mt-6 text-xs leading-relaxed text-slate-500">
            Tani waa tijaabo gooni ah. Weli ma siinayso gelitaan xogta dugsiga, roles-ka ama Supabase.
            Login-kii Quantora ee hore weli waa midka caadiga ah.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:py-12">
      <section className="mx-auto flex w-full max-w-md flex-col items-center">
        <div className="mb-7 text-center">
          <img src="/brand-mark.svg" alt="Quantora" className="mx-auto mb-4 h-14 w-14 rounded-2xl" />
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">Quantora · Authentication Test</p>
          <h1 className="mt-2 text-2xl font-bold">Tijaabada gelitaanka Clerk</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Ku tijaabi email, password, xaqiijinta email-ka iyo soo-celinta password-ka.
          </p>
        </div>
        <div className="w-full overflow-hidden rounded-3xl border border-slate-800 bg-white p-3 shadow-2xl">
          {signUpRoute ? (
            <SignUp routing="path" path="/auth-poc/sign-up" signInUrl="/auth-poc" />
          ) : (
            <SignIn routing="path" path="/auth-poc" signUpUrl="/auth-poc/sign-up" />
          )}
        </div>
        <p className="mt-5 max-w-sm text-center text-xs leading-relaxed text-slate-500">
          Boggan waa POC tijaabo ah oo web-ka oo keliya ah. Ma beddelayo login-ka Quantora mana furayo xog dugsi.
        </p>
      </section>
    </main>
  );
}

export function ClerkAuthPOCPage() {
  const signUpRoute = window.location.pathname.replace(/\\/+$/, '') === '/auth-poc/sign-up';

  if (!publishableKey) {
    return (
      <main className="min-h-screen grid place-items-center bg-slate-950 px-5 text-center text-slate-100">
        <div className="max-w-md rounded-2xl border border-amber-800 bg-slate-900 p-6">
          <h1 className="text-xl font-bold">Clerk key lama helin</h1>
          <p className="mt-2 text-sm text-slate-300">Ku dar VITE_CLERK_PUBLISHABLE_KEY faylka .env, kadib dib u bilow server-ka.</p>
        </div>
      </main>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkAuthPOCContent signUpRoute={signUpRoute} />
    </ClerkProvider>
  );
}
