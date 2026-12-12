import React, { useCallback, useEffect, useState } from 'react';
import {
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
  ClerkProvider,
  SignIn,
  SignUp,
  useAuth,
  useClerk,
  useUser
} from '@clerk/react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldCheck
} from 'lucide-react';

const publishableKey = String(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim();

function normalizePath(value: string): string {
  return value.replace(/\/+$/, '') || '/';
}

type VerificationState = {
  state: 'idle' | 'checking' | 'success' | 'error';
  message: string;
  subject?: string;
  verifiedSessionId?: string | null;
};

function ClerkAuthPOCContent({
  signUpRoute,
  onNavigate
}: {
  signUpRoute: boolean;
  onNavigate: (to: string) => void;
}) {
  const { isLoaded, isSignedIn, getToken, sessionId } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [verification, setVerification] = useState<VerificationState>({
    state: 'idle',
    message: ''
  });

  const [connecting, setConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState('');

  const verifyWithServer = async () => {
    setVerification({
      state: 'checking',
      message: 'Server-ka Express ayaa xaqiijinaya token-ka Clerk...'
    });
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Clerk session token lama helin. Fadlan dib u gal.');
      }

      const response = await fetch('/api/auth/clerk-poc/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'omit'
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.authenticated !== true) {
        throw new Error(payload.error || 'Server-ku ma xaqiijin session-ka Clerk.');
      }

      setVerification({
        state: 'success',
        message: 'Session-ka Clerk waxaa si guul leh u xaqiijiyey Express backend.',
        subject: payload.subject,
        verifiedSessionId: payload.sessionId ?? null
      });
    } catch (error) {
      setVerification({
        state: 'error',
        message: error instanceof Error ? error.message : 'Xaqiijinta server-ka way fashilantay.'
      });
    }
  };


  const connectToQuantora = async () => {
    setConnecting(true);
    setConnectionError('');
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Clerk session token lama helin. Fadlan dib u gal.');
      }

      const response = await fetch('/api/auth/clerk-poc/connect', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'same-origin'
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.success !== true) {
        throw new Error(payload.error || 'Clerk lama xiriirin akoonka Quantora.');
      }

      // The HttpOnly Quantora session cookie is now set; let the main app hydrate it.
      window.location.assign('/dashboard');
    } catch (error) {
      setConnectionError(
        error instanceof Error
          ? error.message
          : 'Isku-xirka Quantora wuu fashilmay. Fadlan mar kale isku day.'
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError('');
    try {
      // Revoke the Quantora application session before ending the Clerk session.
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      }).catch(() => undefined);
      await signOut({ redirectUrl: '/auth-poc' });
      setVerification({ state: 'idle', message: '' });
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : 'Ka bixitaanka Clerk wuu fashilmay.'
      );
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--color-bg)] text-[var(--color-text-primary)] flex flex-col font-sans">
      <header className="h-16 px-4 sm:px-8 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-4">
        <a
          href="/auth-poc"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/auth-poc');
          }}
          className="flex items-center gap-3 min-w-0"
        >
          <img
            src="/brand-mark.svg"
            alt="Quantora"
            className="w-8 h-8 rounded-[var(--radius-sm)] shrink-0 object-contain"
          />
          <div className="text-left min-w-0">
            <span className="text-sm font-bold tracking-tight block truncate">QUANTORA</span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-muted)] block truncate">
              Clerk Auth · Web POC
            </span>
          </div>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/auth-poc/sign-up"
            className="inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-brand)] px-3 py-2 text-xs font-bold text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-hover)] transition"
          >
            Samee akoon · Sign Up
          </a>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quantora Home</span>
          </a>
        </div>
      </header>

      <ClerkLoading>
        <main className="flex-1 grid place-items-center px-4 py-12">
          <div className="flex items-center gap-3 px-5 py-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] text-sm text-[var(--color-text-secondary)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--color-brand)]" />
            <span>Nidaamka tijaabada Clerk waa la diyaarinayaa...</span>
          </div>
        </main>
      </ClerkLoading>

      <ClerkFailed>
        <main className="flex-1 grid place-items-center px-4 py-12">
          <section className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-danger-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)]">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-[var(--color-danger)] mt-0.5" />
              <div>
                <h1 className="text-base font-bold text-[var(--color-text-primary)]">
                  Clerk SDK lama soo dejin karin
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  Hubi in `VITE_CLERK_PUBLISHABLE_KEY` uu sax yahay iyo in internet-ka ama domain-ka Clerk uu furan yahay.
                </p>
              </div>
            </div>
          </section>
        </main>
      </ClerkFailed>

      <ClerkLoaded>
        {!isLoaded ? (
          <main className="flex-1 grid place-items-center px-4 py-12">
            <div className="flex items-center gap-3 px-5 py-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] text-sm text-[var(--color-text-secondary)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--color-brand)]" />
              <span>Session-ka waa la hubinayaa...</span>
            </div>
          </main>
        ) : isSignedIn ? (
          <main className="flex-1 px-4 py-8 sm:py-12">
            <section className="mx-auto w-full max-w-xl rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-[var(--shadow-md)]">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--color-brand)]">
                    Quantora · Clerk Session Active
                  </p>
                  <h1 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                    Aqoonsiga waa la xaqiijiyey
                  </h1>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-success)]">
                  <CheckCircle2 className="w-4 h-4" />
                  Signed in
                </span>
              </div>

              <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 space-y-2.5">
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Akoonka tijaabada</p>
                  <p className="mt-0.5 break-all text-sm font-semibold text-[var(--color-text-primary)]">
                    {user?.primaryEmailAddress?.emailAddress || 'Email-ka lama helin'}
                  </p>
                </div>
                <div className="pt-2 border-t border-[var(--color-border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[var(--color-text-muted)] block">Email verification</span>
                    <span className="font-medium text-[var(--color-text-primary)]">
                      {user?.primaryEmailAddress?.verification?.status === 'verified'
                        ? 'La xaqiijiyey (Verified)'
                        : 'Weli lama xaqiijin'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--color-text-muted)] block">Clerk Session ID</span>
                    <span className="font-mono tabular-nums break-all text-[var(--color-text-primary)]">
                      {sessionId || '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => void verifyWithServer()}
                  disabled={verification.state === 'checking'}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-brand)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-hover)] transition disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                >
                  {verification.state === 'checking' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>
                    {verification.state === 'checking'
                      ? 'Waa la xaqiijinayaa...'
                      : 'Tijaabi xaqiijinta server-ka'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition disabled:opacity-60 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{signingOut ? 'Waa la baxayaa...' : 'Ka bax'}</span>
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {user?.primaryEmailAddress?.verification?.status === 'verified' ? (
                  <button
                    type="button"
                    onClick={() => void connectToQuantora()}
                    disabled={connecting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-brand)] px-4 py-3 text-sm font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-hover)] transition disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                  >
                    {connecting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{connecting ? 'Akoonka waa la xiriirinayaa...' : 'Ku xidh akoonka Quantora'}</span>
                  </button>
                ) : (
                  <p className="rounded-[var(--radius-sm)] border border-[var(--color-warning-border)] bg-[var(--color-surface-muted)] p-3 text-xs text-[var(--color-text-secondary)]">
                    Xaqiiji email-kaaga Clerk ka hor intaadan ku xidhin akoonka Quantora.
                  </p>
                )}
                {connectionError && (
                  <div role="alert" className="rounded-[var(--radius-sm)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-3.5 text-sm text-[var(--color-danger)]">
                    {connectionError}
                  </div>
                )}
              </div>

              {signOutError && (
                <div
                  role="alert"
                  className="mt-4 rounded-[var(--radius-sm)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-3.5 text-sm text-[var(--color-danger)]"
                >
                  {signOutError}
                </div>
              )}

              {verification.message && (
                <div
                  role="status"
                  className={`mt-4 rounded-[var(--radius-sm)] border p-4 text-sm ${
                    verification.state === 'success'
                      ? 'border-[var(--color-success-border)] bg-[var(--color-success-soft)] text-[var(--color-success)]'
                      : verification.state === 'error'
                        ? 'border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  <p className="font-medium">{verification.message}</p>
                  {verification.subject && (
                    <p className="mt-2 break-all text-xs font-mono tabular-nums text-[var(--color-text-primary)]">
                      Clerk user ID: {verification.subject}
                    </p>
                  )}
                </div>
              )}

              <p className="mt-6 pt-4 border-t border-[var(--color-border)] text-xs leading-relaxed text-[var(--color-text-muted)]">
                Aqoonsiga Clerk waxaa lagu xiriirinayaa akoon Supabase oo hore u jiray oo leh isla email la xaqiijiyey.
                Quantora wuxuu sii ilaalinayaa school_id iyo role-ka ku jira kaydka xogta; mobile login-kiisa lama beddelin.
              </p>
            </section>
          </main>
        ) : (
          <main className="flex-1 px-4 py-8 sm:py-12">
            <div className="mx-auto w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <section className="lg:col-span-5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xs)] space-y-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--color-brand)]">
                    Phase 2 · Web Auth POC
                  </p>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                    Tijaabada gelitaanka Clerk
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    Ku tijaabi gelitaanka email iyo password, diiwaangelinta akoon cusub, xaqiijinta email-ka, iyo soo-celinta password-ka (Forgot / Reset password).
                  </p>
                </div>

                <nav aria-label="Doorashada gelitaanka" className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href="/auth-poc"
                    aria-current={!signUpRoute ? 'page' : undefined}
                    className={`inline-flex items-center justify-center rounded-[var(--radius-sm)] px-3 py-3 text-sm font-bold border transition ${
                      !signUpRoute
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    Sign In
                  </a>
                  <a
                    href="/auth-poc/sign-up"
                    aria-current={signUpRoute ? 'page' : undefined}
                    className={`inline-flex items-center justify-center rounded-[var(--radius-sm)] px-3 py-3 text-sm font-bold border transition ${
                      signUpRoute
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]'
                        : 'border-[var(--color-brand)] bg-[var(--color-brand)] text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-hover)]'
                    }`}
                  >
                    Samee akoon · Sign Up
                  </a>
                </nav>

                <ul className="space-y-2 pt-3 border-t border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
                  <li>· Web-ka oo keliya (Capacitor mobile ma saamaynayo).</li>
                  <li>· Supabase ayaa weli haya xogta dugsiga, `school_id`, iyo roles-ka.</li>
                  <li>· Express wuxuu token-ka ku hubiyaa `/api/auth/clerk-poc/verify`.</li>
                </ul>
              </section>

              <section className="lg:col-span-7 flex flex-col items-center">
                <div className="w-full flex justify-center">
                  {signUpRoute ? (
                    <SignUp
                      routing="hash"
                      signInUrl="/auth-poc"
                      fallbackRedirectUrl="/auth-poc"
                    />
                  ) : (
                    <SignIn
                      routing="hash"
                      signUpUrl="/auth-poc/sign-up"
                      fallbackRedirectUrl="/auth-poc"
                    />
                  )}
                </div>

                <p className="mt-4 max-w-md text-center text-xs leading-relaxed text-[var(--color-text-muted)]">
                  Aqoonsiga Clerk wuxuu ku xirmi karaa oo keliya akoon Quantora oo hore u jiray oo leh email la xaqiijiyey.
                </p>
              </section>
            </div>
          </main>
        )}
      </ClerkLoaded>
    </div>
  );
}

export function ClerkAuthPOCPage() {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateWithMode = useCallback((to: string, replace = false) => {
    try {
      const resolved = new URL(to, window.location.origin);
      const nextNormalized = normalizePath(resolved.pathname);
      if (
        resolved.origin !== window.location.origin ||
        (nextNormalized !== '/auth-poc' && !nextNormalized.startsWith('/auth-poc/'))
      ) {
        if (replace) {
          window.location.replace(resolved.toString());
        } else {
          window.location.assign(resolved.toString());
        }
        return;
      }
      const nextUrl = `${resolved.pathname}${resolved.search}${resolved.hash}`;
      if (replace) {
        window.history.replaceState(null, '', nextUrl);
      } else {
        window.history.pushState(null, '', nextUrl);
      }
      setPathname(nextNormalized);
    } catch {
      window.location.assign(to);
    }
  }, []);

  const routerPush = useCallback((to: string) => navigateWithMode(to, false), [navigateWithMode]);
  const routerReplace = useCallback((to: string) => navigateWithMode(to, true), [navigateWithMode]);

  const signUpRoute =
    pathname === '/auth-poc/sign-up' || pathname.startsWith('/auth-poc/sign-up/');

  if (!publishableKey) {
    return (
      <main className="min-h-screen grid place-items-center bg-[var(--color-bg)] px-5 text-center text-[var(--color-text-primary)]">
        <div className="max-w-md rounded-[var(--radius-lg)] border border-[var(--color-warning-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)]">
          <h1 className="text-xl font-bold">Clerk publishable key lama helin</h1>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
            Ku dar `VITE_CLERK_PUBLISHABLE_KEY` deegaanka maxalliga ah, kadib dib u bilow server-ka.
          </p>
        </div>
      </main>
    );
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      routerPush={routerPush}
      routerReplace={routerReplace}
      signInUrl="/auth-poc"
      signUpUrl="/auth-poc/sign-up"
      signInFallbackRedirectUrl="/auth-poc"
      signUpFallbackRedirectUrl="/auth-poc"
      afterSignOutUrl="/auth-poc"
      appearance={{
        variables: {
          colorPrimary: '#0891b2',
          borderRadius: '0.625rem',
          fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, sans-serif'
        }
      }}
    >
      <ClerkAuthPOCContent signUpRoute={signUpRoute} onNavigate={routerPush} />
    </ClerkProvider>
  );
}
