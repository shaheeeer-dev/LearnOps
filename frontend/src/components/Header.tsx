'use client';

import { useAuth } from '@/contexts/auth-context';
import Image from 'next/image';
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
          active ? 'text-primary-main' : 'text-zinc-600 hover:text-zinc-900'
        }`}
      >
        {label}
      </Link>
    );
  };

  // Homepage anchor links
  const sectionLinks = [
    { href: '#', label: 'Home' },
    { href: '#technologies', label: 'Technologies' },
    { href: '#dashboard-preview', label: 'Dashboard' },
    { href: '#learning-paths', label: 'Curriculum' },
    { href: '#why-learnops', label: 'Why LearnOps' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        {/* Logo */}

        <Link
          href="/"
          className="flex items-center gap-3 font-semibold text-zinc-900"
        >

          <Image
            src="/logo.png"
            alt="LearnOps Logo"
            width={50}
            height={50}
            priority
            className="rounded-lg"
          />

          <span className="text-lg font-bold">
            LearnOps
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-8 sm:flex">
          {pathname === '/' ? (
            // Show section anchors on homepage
            sectionLinks.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
              >
                {label}
              </a>
            ))
          ) : (
            // Show regular nav links on other pages
            user && (
              <>
                {navLink('/dashboard', 'Lessons')}
                {navLink('/progress', 'Progress')}
              </>
            )
          )}
        </nav>

        {/* Auth buttons */}
        <div className="flex items-center gap-3">
          {loading ? (
            <span className="text-sm text-zinc-500">Loading...</span>
          ) : user ? (
            <>
              <span className="hidden text-sm text-zinc-600 sm:inline">
                {user.display_name || user.github_username || user.email}
              </span>
              <button
                onClick={() => logout()}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:border-primary-main/50"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:border-primary-main/50"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-primary-main px-5 py-2 text-sm font-medium text-white shadow-sm shadow-primary-main/20 transition hover:bg-primary-main/90 hover:shadow-md hover:shadow-primary-main/30"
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