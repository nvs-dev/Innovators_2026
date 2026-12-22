import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowRight, Lock, ShieldAlert } from 'lucide-react';
import { AvishMascot } from '../components/AvishMascot';

interface LoginPageProps {
  justRegistered?: boolean;
  firebaseUser: User | null;
  hasProfile: boolean;
  onLoginClick: () => Promise<void>;
  onGoToRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  justRegistered = false,
  firebaseUser,
  hasProfile,
  onLoginClick,
  onGoToRegister,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await onLoginClick();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in could not be completed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full px-4 sm:px-6 lg:px-10 py-6 flex flex-col">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-8 pb-6">
        <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          ShellMate
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm text-sky-200/80">
          <span className="whitespace-nowrap shrink-0">1. Register</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="text-white font-semibold whitespace-nowrap shrink-0">2. Login</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">3. Awareness</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">4. Home</span>
        </nav>
        <button
          type="button"
          onClick={onGoToRegister}
          className="px-4 py-2 rounded-xl border border-sky-200/25 text-sky-100 text-sm font-medium hover:bg-sky-400/10 transition-colors whitespace-nowrap shrink-0"
        >
          Register
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center py-8">
        <div className="space-y-6">
          <p className="text-xs font-medium text-sky-300 tracking-wide">
            Welcome Back · Student Wellbeing Portal
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white leading-tight">
            Your calm harbor is ready.
          </h1>
          <p className="text-base text-sky-100/80 leading-relaxed max-w-md">
            Sign in to continue your mental health awareness journey, chat with Shelly&apos;s AI guide,
            take validated screening tests, log daily streaks, and connect with campus counsellors.
          </p>
          <AvishMascot
            size="lg"
            animation="float"
            message={
              justRegistered
                ? 'Registration complete! Sign in below to enter your Awareness Videos & Seminar.'
                : 'Ready to check in on how your tide feels today?'
            }
          />
        </div>

        <div className="glass-panel-strong rounded-3xl p-7 sm:p-9 space-y-6 animate-pop-in">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-white">Student Sign In</h2>
            <p className="text-sm text-sky-200/75">
              {justRegistered
                ? 'Your profile and two emergency contacts are safely saved. Continue to unlock your Awareness module.'
                : 'Use your verified Google account to access your private wellness records.'}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100 text-sm">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          {justRegistered && (
            <div className="p-3.5 rounded-xl bg-teal-500/15 border border-teal-300/35 text-teal-100 text-sm">
              Profile saved. Click below to start the Awareness Module (complete 75% to enter Home).
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors"
          >
            <Lock className="w-4 h-4" />
            {loading
              ? 'Verifying...'
              : firebaseUser && hasProfile
                ? 'Continue to Awareness & Home'
                : 'Sign In with Google'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="border-t border-sky-200/15 pt-5 space-y-2 text-xs text-sky-200/70">
            <p>All student profiles, emergency phone numbers, and clinical results are private to your account.</p>
            <p>
              New to ShellMate?{' '}
              <button
                type="button"
                onClick={onGoToRegister}
                className="text-sky-300 font-semibold hover:text-white underline-offset-4 hover:underline"
              >
                Create your student registration
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
