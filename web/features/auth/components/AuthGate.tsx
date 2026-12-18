'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';
import { AuthModal } from './AuthModal';
import { Brain, Mail, Map as MapIcon, Swords } from 'lucide-react';
import { Icon } from '@/core/components/Icon';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, isGuest, continueAsGuest, signInWithGoogle } = useAuth();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // The admin console has its own secret-based login and must not require a learner account.
  if (pathname.startsWith('/admin') || !mounted || loading || user || profile || isGuest) {
    return <>{children}</>;
  }

  const handleGoogleSignIn = async () => {
    setSigningInGoogle(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in could not be completed.');
    } finally {
      setSigningInGoogle(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 sm:px-8">
      <span
        aria-hidden="true"
        className="font-display pointer-events-none absolute -left-16 -top-24 select-none text-[34rem] font-bold leading-none text-text-primary/[0.02] sm:text-[44rem]"
      >
        学
      </span>

      <main className="relative z-10 grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <section className="animate-rise">
          <p className="mb-6 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em] text-text-muted">
            <span className="h-px w-8 bg-primary-container" /> Japanese, deliberately
          </p>
          <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight text-text-primary sm:text-7xl">
            学ぶ
            <span className="mt-2 block text-3xl font-medium text-text-soft sm:text-4xl">Manabu</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-text-secondary">
            A quiet place to build real fluency: a structured path from first kana to advanced reading, with memory-science review that keeps it all.
          </p>

          <ul className="mt-10 hidden max-w-md sm:block divide-y divide-border-hairline border-y border-border-hairline">
            {[
              { icon: MapIcon, title: '450-lesson curriculum', detail: 'Thirty units from N5 to N1, with checkpoint gates.' },
              { icon: Brain, title: 'FSRS-6 spaced repetition', detail: 'Reviews scheduled around what you are about to forget.' },
              { icon: Swords, title: 'Live duels and arcade', detail: 'Kanji clash and word chains when you want to play.' },
            ].map(({ icon: FeatureIcon, title, detail }) => (
              <li key={title} className="flex items-start gap-4 py-4">
                <FeatureIcon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-medium text-text-primary">{title}</p>
                  <p className="mt-0.5 text-sm text-text-muted">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="signin-heading"
          className="animate-rise rounded-xl border border-border-hairline bg-surface-base/80 p-7 shadow-lift backdrop-blur-sm sm:p-9"
          style={{ animationDelay: '60ms' }}
        >
          <div className="mb-7 flex items-center gap-3">
            <span className="font-display flex h-10 w-10 items-center justify-center rounded-md bg-primary-container text-xl font-bold text-on-primary-container">
              学
            </span>
            <div>
              <h2 id="signin-heading" className="font-display text-xl font-semibold text-text-primary">Welcome</h2>
              <p className="text-sm text-text-muted">Sign in to keep your progress.</p>
            </div>
          </div>

          {authError && (
            <div role="alert" className="mb-4 rounded-md border border-primary-container/40 bg-primary-subtle px-3 py-2.5 text-sm text-primary">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleGoogleSignIn}
              disabled={signingInGoogle}
              className="press flex h-11 w-full items-center justify-center gap-3 rounded-md bg-washi-card text-sm font-medium text-washi-text shadow-soft hover:bg-white disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{signingInGoogle ? 'Connecting…' : 'Continue with Google'}</span>
            </button>

            <button
              onClick={() => {
                setAuthMode('signin');
                setIsAuthModalOpen(true);
              }}
              className="press flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-border-strong text-sm font-medium text-text-primary hover:bg-surface-muted"
            >
              <Mail size={16} aria-hidden="true" className="text-text-muted" />
              <span>Sign in with email</span>
            </button>

            <button
              onClick={continueAsGuest}
              className="press flex h-11 w-full items-center justify-center text-sm font-medium text-text-secondary hover:text-text-primary"
            >
              Try as guest, no account needed
            </button>
          </div>

          <p className="mt-7 text-center text-sm text-text-muted">
            New learner?{' '}
            <button
              onClick={() => {
                setAuthMode('signup');
                setIsAuthModalOpen(true);
              }}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Create your profile
            </button>
          </p>
        </section>
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authMode}
      />
    </div>
  );
}
