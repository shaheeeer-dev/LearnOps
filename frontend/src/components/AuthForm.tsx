'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { getGitHubLoginUrl, registerInitiate, registerVerify, storeToken } from '@/lib/api';

function Github({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

type AuthMode = 'login' | 'register';
type RegisterStep = 'form' | 'verify';

interface AuthFormProps {
  mode: AuthMode;
}

export function AuthForm({ mode }: AuthFormProps) {
  const { login, refreshUser, user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Registration-only state
  const [registerStep, setRegisterStep] = useState<RegisterStep>('form');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!loading && user) router.replace(redirectTarget);
  }, [loading, user, router, redirectTarget]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (registerStep === 'verify') {
      setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    }
  }, [registerStep]);

  if (!loading && user) return null;

  // OTP handlers
  function handleOtpChange(index: number, value: string) {
    const clean = value.replace(/[^0-9]/g, '');
    if (!clean && value !== '') return;
    const next = [...otpCode];
    next[index] = clean.slice(-1);
    setOtpCode(next);
    if (clean && index < 5) otpInputRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setOtpCode(next);
    setTimeout(() => otpInputRefs.current[Math.min(pasted.length, 5)]?.focus(), 0);
  }

  // Step 1: send OTP
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await registerInitiate(email, password, displayName || undefined);
        setOtpCode(['', '', '', '', '', '']);
        setRegisterStep('verify');
        setResendCooldown(60);
      }
    } catch (err: unknown) {
      setError(extractErrorMessage(err) || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: verify OTP
  const handleVerify = async () => {
    const code = otpCode.join('');
    if (code.length !== 6) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await registerVerify(email, code);
      storeToken(result.token);
      await refreshUser();
      router.replace(redirectTarget);
    } catch (err: unknown) {
      setError(extractErrorMessage(err) || 'Invalid or expired code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Resend OTP
  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setSubmitting(true);
    try {
      await registerInitiate(email, password, displayName || undefined);
      setOtpCode(['', '', '', '', '', '']);
      setResendCooldown(60);
      setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    } catch (err: unknown) {
      setError(extractErrorMessage(err) || 'Failed to resend code.');
    } finally {
      setSubmitting(false);
    }
  };

  // OTP step UI
  if (mode === 'register' && registerStep === 'verify') {
    const fullCode = otpCode.join('');
    return (
      <div className="flex h-screen w-full max-w-md flex-col justify-center px-6 overflow-hidden mx-auto">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/60">
          <div className="mb-6 flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-main/10">
              <CheckCircle2 className="h-5 w-5 text-primary-main" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-primary-main/10 px-3 py-1 text-xs font-medium text-primary-main">
                Step 2 of 2
              </span>
              <h1 className="mt-2 text-2xl font-bold text-zinc-900">Verify your email</h1>
              <p className="mt-1 text-sm text-zinc-500">
                We sent a 6-digit code to{' '}
                <span className="font-semibold text-zinc-800">{email}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <input
                key={i}
                ref={(el) => { otpInputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={otpCode[i] || ''}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                onPaste={handleOtpPaste}
                className="h-12 sm:h-14 w-full rounded-2xl border-2 border-zinc-200 bg-zinc-50/50 text-center font-mono text-xl sm:text-2xl font-bold text-zinc-900 shadow-sm transition-all focus:border-primary-main focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-main/10"
              />
            ))}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleVerify}
            disabled={fullCode.length !== 6 || submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main py-2.5 font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-main/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : (
              <>Confirm &amp; Create Account <ArrowRight size={18} /></>
            )}
          </button>

          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => { setRegisterStep('form'); setError(''); }}
              className="text-sm text-zinc-500 hover:text-zinc-700 transition-colors"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || submitting}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-main hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={13} />
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Login / Register step 1 form
  const submitLabel = mode === 'login' ? 'Sign in' : 'Send Verification Code';

  return (
    <div className="flex h-screen w-full max-w-md flex-col justify-center px-6 overflow-hidden mx-auto">
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/60">
        <div className="mb-6">
          <span className="inline-flex rounded-full bg-primary-main/10 px-3 py-1 text-sm font-medium text-primary-main">
            LearnOps
          </span>
          {mode === 'register' && (
            <span className="ml-2 inline-flex rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium text-zinc-500">
              Step 1 of 2
            </span>
          )}
          <h1 className="mt-3 text-3xl font-bold text-zinc-900">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-zinc-600">
            {mode === 'login' ? 'Continue your DevOps journey.' : 'Start learning DevOps with interactive labs.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Shaheer"
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-zinc-900 outline-none transition focus:border-primary-main"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-zinc-900 outline-none transition focus:border-primary-main"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">Password</label>
            <input
              required
              minLength={8}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-zinc-900 outline-none transition focus:border-primary-main"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main py-2.5 font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-main/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Please wait...' : (
              <>{submitLabel} <ArrowRight size={18} /></>
            )}
          </button>
        </form>

        <div className="my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-zinc-200" />
          <span className="text-sm text-zinc-500">or continue with</span>
          <div className="h-px flex-1 bg-zinc-200" />
        </div>

        <a
          href={getGitHubLoginUrl()}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#2da44e] py-2.5 font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2a8e3f]"
        >
          <Github />
          Continue with GitHub
        </a>

        <div className="mt-6 text-center text-sm text-zinc-600">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <Link href="/register" className="font-semibold text-primary-main hover:underline">
                Create one
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-primary-main hover:underline">
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-zinc-500">
        <Link href="/" className="inline-flex items-center gap-2 transition-colors hover:text-primary-main">
          ← Back to LearnOps
        </Link>
      </p>
    </div>
  );
}

function extractErrorMessage(err: unknown): string | null {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { data?: { error?: string; message?: string } } }).response;
    return r?.data?.error || r?.data?.message || null;
  }
  return null;
}
