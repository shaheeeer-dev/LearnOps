'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Monitor } from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { getGitHubLoginUrl } from '@/lib/api';

type AuthMode = 'login' | 'register';

interface AuthFormProps {
  mode: AuthMode;
}

export function AuthForm({ mode }: AuthFormProps) {
  const { login, register, user, loading } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  if (!loading && user) {
    return null;
  }

  const title = mode === 'login' ? 'Welcome back' : 'Create your account';
  const subtitle =
    mode === 'login'
      ? 'Continue your DevOps journey.'
      : 'Start learning DevOps with interactive labs.';
  const submitLabel = mode === 'login' ? 'Sign in' : 'Create account';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password, displayName || undefined);
      }
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === 'object' &&
        'response' in err
          ? (err as {
              response?: {
                data?: {
                  error?: string;
                  message?: string;
                };
              };
            }).response?.data?.error ||
            (err as {
              response?: {
                data?: {
                  message?: string;
                };
              };
            }).response?.data?.message
          : null;

      setError(msg || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen w-full max-w-md flex-col justify-center px-6 overflow-hidden mx-auto">
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/60">
        <div className="mb-6">
          <span className="inline-flex rounded-full bg-primary-main/10 px-3 py-1 text-sm font-medium text-primary-main">
            LearnOps
          </span>
          <h1 className="mt-3 text-3xl font-bold text-zinc-900">{title}</h1>
          <p className="mt-1 text-zinc-600">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                Display Name
              </label>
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
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Email
            </label>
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
            <label className="mb-1.5 block text-sm font-medium text-zinc-700">
              Password
            </label>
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
              <>
                {submitLabel}
                <ArrowRight size={18} />
              </>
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
          <Monitor size={20} />
          Continue with GitHub
        </a>

        <div className="mt-6 text-center text-sm text-zinc-600">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <Link
                href="/register"
                className="font-semibold text-primary-main hover:underline"
              >
                Create one
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-semibold text-primary-main hover:underline"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-zinc-500">
        <Link
          href="/"
          className="inline-flex items-center gap-2 transition-colors hover:text-primary-main"
        >
          ← Back to LearnOps
        </Link>
      </p>
    </div>
  );
}
