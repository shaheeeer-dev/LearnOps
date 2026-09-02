'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef, useCallback } from 'react';

import {
  LogOut,
  User,
  LayoutDashboard,
  LogIn,
  UserPlus,
  ArrowRight,
} from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';

export function Header() {
  const { user, logout, loading } = useAuth();
  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const displayName =
    user?.display_name ||
    user?.github_username ||
    user?.email ||
    'User';

  // ── Dropdown handlers with delay ──
  const openMenu = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    closeTimerRef.current = setTimeout(() => {
      setMenuOpen(false);
    }, 200);
  }, []);

  // ── Helper for nav links ──
  const navLink = (href: string, label: string) => {
    const active =
      pathname === href ||
      (href !== '#' && pathname.startsWith(href + '/'));
    return (
      <Link
        href={href}
        className={`text-sm font-medium transition-colors ${active ? 'text-primary-main' : 'text-zinc-600 hover:text-zinc-900'
          }`}
      >
        {label}
      </Link>
    );
  };

  const sectionLinks = [
    { href: '#', label: 'Home' },
    { href: '#technologies', label: 'Technologies' },
    { href: '#dashboard-preview', label: 'Dashboard' },
    { href: '#learning-paths', label: 'Curriculum' },
    { href: '#why-learnops', label: 'Why LearnOps' },
  ];

  const publicLinks = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About' },
    { href: '/open-source', label: 'Open Source' },
    { href: '/faq', label: 'FAQ' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="LearnOps"
            width={50}
            height={50}
            priority
            className="rounded-lg"
          />
          <span className="text-lg font-bold text-zinc-900">LearnOps</span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-8 lg:flex">
          {pathname === '/' ? (
            sectionLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
              >
                {item.label}
              </a>
            ))
          ) : user ? (
            <>
              {navLink('/dashboard', 'Lessons')}
              {navLink('/progress', 'Progress')}
            </>
          ) : (
            publicLinks.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(item.href + '/'));

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`text-sm font-medium transition-colors ${active
                      ? 'text-primary-main'
                      : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                >
                  {item.label}
                </Link>
              );
            })
          )}
        </nav>

        {/* Right Side */}
        <div className="flex items-center gap-3">
          {loading ? (
            <span className="text-sm text-zinc-500">Loading…</span>
          ) : user ? (
            // ── Authenticated ──
            <>
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-2 rounded-xl bg-primary-main px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary-main/30"
              >
                Continue Learning
                <LayoutDashboard className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <div
                className="relative"
                onMouseEnter={openMenu}
                onMouseLeave={closeMenu}
              >
                <button className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-300 bg-white transition hover:border-primary-main hover:bg-primary-main/5">
                  <User className="h-5 w-5 text-zinc-700" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-full pt-3">
                    <div className="w-64 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
                      <div className="border-b border-zinc-200 px-5 py-4">
                        <p className="truncate font-semibold text-zinc-900">
                          {displayName}
                        </p>
                        <p className="mt-1 text-sm text-zinc-500">
                          Welcome back 👋
                        </p>
                      </div>
                      <div className="p-2">
                        <Link
                          href="/dashboard"
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          Dashboard
                        </Link>
                        <button
                          onClick={() => logout()}
                          className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Log out
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            // ── Unauthenticated ──
            <>
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-2 rounded-xl bg-primary-main px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary-main/30"
              >
                Get Started
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <div
                className="relative"
                onMouseEnter={openMenu}
                onMouseLeave={closeMenu}
              >
                <button className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-300 bg-white transition hover:border-primary-main hover:bg-primary-main/5">
                  <User className="h-5 w-5 text-zinc-700" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-full pt-3">
                    <div className="w-56 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
                      <div className="p-2">
                        <Link
                          href="/login"
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          <LogIn className="h-4 w-4" />
                          Sign In
                        </Link>
                        <Link
                          href="/register"
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
                        >
                          <UserPlus className="h-4 w-4" />
                          Register
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}