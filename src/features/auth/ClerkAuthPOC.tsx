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
  LogOut
} from 'lucide-react';

const publishableKey = String(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim();

function normalizePath(value: string): string {
  return value.replace(/\/+$/, '') || '/';
}

function ClerkAuthPOCContent({
  signUpRoute,
  autoSignOut
}: {
  signUpRoute: boolean;
  autoSignOut: boolean;
}) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState('');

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
        const serverMessage =
          typeof payload.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : 'Server-ku ma dhammeystirin isku-xirka akoonka Quantora.';
        throw new Error(`${serverMessage} (HTTP ${response.status})`);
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

  const autoSignOutStarted = React.useRef(false);

  useEffect(() => {
    if (!autoSignOut || !isLoaded || autoSignOutStarted.current) return;
    autoSignOutStarted.current = true;

    void (async () => {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      }).catch(() => undefined);

      try {
        await signOut({ redirectUrl: '/' });
      } catch {
        window.location.replace('/');
      }
    })();
  }, [autoSignOut, isLoaded, signOut]);

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError('');
    try {
      // Revoke the Quantora application session before ending the Clerk session.
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      }).catch(() => undefined);
      await signOut({ redirectUrl: '/login' });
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
        <a href="/" className="flex items-center gap-3 min-w-0">
          <img
            src="/brand-mark.svg"
            alt="Quantora"
            className="w-8 h-8 rounded-[var(--radius-sm)] shrink-0 object-contain"
          />
          <div className="text-left min-w-0">
            <span className="text-sm font-bold tracking-tight block truncate">QUANTORA</span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-text-muted)] block truncate">
              Secure School Access
            </span>
          </div>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/auth-poc/sign-up"
            className="inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-brand)] px-3 py-2 text-xs font-bold text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-hover)] transition"
          >
            Samee aqoonsi gelitaan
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
            <span>Quantora si ammaan ah ayaa loo furayaa...</span>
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
        {autoSignOut || !isLoaded ? (
          <main className="flex-1 grid place-items-center px-4 py-12">
            <div className="flex items-center gap-3 px-5 py-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] text-sm text-[var(--color-text-secondary)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--color-brand)]" />
              <span>{autoSignOut ? 'Si ammaan ah ayaa looga baxayaa...' : 'Session-ka waa la hubinayaa...'}</span>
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

              <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 space-y-2">
                <p className="text-xs text-[var(--color-text-muted)]">Email-ka Clerk</p>
                <p className="break-all text-sm font-semibold text-[var(--color-text-primary)]">
                  {user?.primaryEmailAddress?.emailAddress || 'Email-ka lama helin'}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {user?.primaryEmailAddress?.verification?.status === 'verified'
                    ? 'Email-ka waa la xaqiijiyey.'
                    : 'Email-ka wali lama xaqiijin.'}
                </p>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-3">
                {user?.primaryEmailAddress?.verification?.status === 'verified' ? (
                  <button
                    type="button"
                    onClick={() => void connectToQuantora()}
                    disabled={connecting}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--color-brand)] px-4 py-3 text-sm font-semibold text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-hover)] transition disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                  >
                    {connecting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{connecting ? 'Quantora waa lagu xiriirinayaa...' : signUpRoute ? 'Diiwaangeli akoonka Quantora' : 'Ku sii wad Quantora'}</span>
                  </button>
                ) : (
                  <p className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-warning-border)] bg-[var(--color-surface-muted)] p-3 text-xs text-[var(--color-text-secondary)]">
                    Xaqiiji email-kaaga Clerk ka hor intaadan gelin Quantora.
                  </p>
                )}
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

              {connectionError && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="mt-4 rounded-[var(--radius-sm)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-4 text-sm text-[var(--color-danger)]"
                >
                  <p className="font-semibold">Dashboard-ka lama furin</p>
                  <p className="mt-1 break-words">{connectionError}</p>
                  <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                    Xogta dugsiga lama beddelin. Sax fariintan ka dib mar kale isku day.
                  </p>
                </div>
              )}

              {signOutError && (
                <div
                  role="alert"
                  className="mt-4 rounded-[var(--radius-sm)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-3.5 text-sm text-[var(--color-danger)]"
                >
                  {signOutError}
                </div>
              )}

              <p className="mt-6 pt-4 border-t border-[var(--color-border)] text-xs leading-relaxed text-[var(--color-text-muted)]">
                Isticmaal email horay uga diiwaangashan Quantora. Supabase ayaa go’aamiya school_id, role iyo rukhsadaha akoonkaaga.
              </p>
            </section>
          </main>
        ) : (
          <main className="flex-1 px-4 py-8 sm:py-12">
            <div className="mx-auto w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <section className="lg:col-span-5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xs)] space-y-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--color-brand)]">
                    QUANTORA · SECURE ACCESS
                  </p>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                    Galitaanka Quantora
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    Ku gal email-kaaga ama Google. Clerk wuxuu xaqiijinayaa aqoonsigaaga; Quantora-na wuxuu ka hubinayaa akoonka dugsiga iyo rukhsadahaaga.
                  </p>
                </div>

                <nav aria-label="Doorashada gelitaanka" className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href="/login"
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
                    Samee aqoonsi gelitaan
                  </a>
                </nav>

                <ul className="space-y-2 pt-3 border-t border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
                  <li>· Web login-ku wuxuu adeegsadaa Clerk; mobile login-kiisa lama beddelin.</li>
                  <li>· Supabase ayaa weli haya xogta dugsiga, `school_id`, iyo roles-ka.</li>
                  <li>· school_id iyo role-ka waxaa laga soo qaataa Supabase, mana dooran kartid adigu.</li>
                </ul>
              </section>

              <section className="lg:col-span-7 flex flex-col items-center">
                <div className="w-full flex justify-center">
                  {signUpRoute ? (
                    <SignUp
                      routing="hash"
                      signInUrl="/login"
                      fallbackRedirectUrl="/auth-poc/sign-up"
                    />
                  ) : (
                    <SignIn
                      routing="hash"
                      signUpUrl="/auth-poc/sign-up"
                      fallbackRedirectUrl="/login"
                    />
                  )}
                </div>

                <p className="mt-4 max-w-md text-center text-xs leading-relaxed text-[var(--color-text-muted)]">
                  Aqoonsigan waxaa lagu xiraa akoon Quantora oo hore u jiray. Diiwaangelinta dugsi cusub ka bilow bogga Quantora Home.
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
      const allowedAuthPaths = [
        '/login',
        '/auth-poc',
        '/auth-poc/sign-up',
        '/auth-poc/sign-out'
      ];
      if (resolved.origin !== window.location.origin || !allowedAuthPaths.includes(nextNormalized)) {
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

  const signUpRoute = pathname === '/auth-poc/sign-up';
  const signOutRoute = pathname === '/auth-poc/sign-out';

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
      signInUrl="/login"
      signUpUrl="/auth-poc/sign-up"
      signInFallbackRedirectUrl="/login"
      signUpFallbackRedirectUrl="/auth-poc/sign-up"
      afterSignOutUrl="/"
      appearance={{
        variables: {
          colorPrimary: '#0891b2',
          borderRadius: '0.625rem',
          fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, sans-serif'
        }
      }}
    >
      <ClerkAuthPOCContent signUpRoute={signUpRoute} autoSignOut={signOutRoute} />
    </ClerkProvider>
  );
}
