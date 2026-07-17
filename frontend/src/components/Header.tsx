'use client';

import { useAuth } from '@/contexts/auth-context';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Header() {
  const { user, logout, loading } = useAuth();
  const pathname = usePathname();

  const navLink = (href: string, label: string) => {
    const active = pathname === href || pathname.startsWith(href + '/');
    return (
      <Link
        href={href}
        className={`text-sm font-medium transition-colors ${
          active ? 'text-emerald-400' : 'text-zinc-400 hover:text-white'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-50">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold">
            LO
          </span>
          LearnOps
        </Link>

        <nav className="hidden items-center gap-6 sm:flex">
          {user && (
            <>
              {navLink('/dashboard', 'Lessons')}
              {navLink('/progress', 'Progress')}
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {loading ? (
            <span className="text-sm text-zinc-500">Loading...</span>
          ) : user ? (
            <>
              <span className="hidden text-sm text-zinc-400 sm:inline">
                {user.display_name || user.github_username || user.email}
              </span>
              <button
                onClick={() => logout()}
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg border border-zinc-700 px-4 py-1.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
