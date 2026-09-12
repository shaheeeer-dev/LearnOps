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
  Menu,
  X,
} from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';

export function Header() {
  const { user, logout, loading } = useAuth();
  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const displayName =
    user?.display_name ||
    user?.github_username ||
    user?.email ||
    'User';

  // Dropdown handlers with delay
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

  interface NavItem {
    href: string;
    label: string;
    external?: boolean;
  }

  // Navigation link configuration based on current route (3 variants)
  const getNavConfig = (): { isSection: boolean; links: NavItem[] } => {
    // 1. Landing page sections
    if (pathname === '/') {
      return {
        isSection: true,
        links: [
          { href: '#', label: 'Home' },
          { href: '#technologies', label: 'Technologies' },
          { href: '#dashboard-preview', label: 'Dashboard' },
          { href: '#learning-paths', label: 'Curriculum' },
          { href: '#why-learnops', label: 'Why LearnOps' },
        ],
      };
    }

    // 2. Privacy, Terms, Contact group
    if (
      pathname.startsWith('/privacy') ||
      pathname.startsWith('/terms') ||
      pathname.startsWith('/contact')
    ) {
      return {
        isSection: false,
        links: [
          { href: '/', label: 'Home' },
          { href: '/privacy', label: 'Privacy' },
          { href: '/terms', label: 'Terms' },
          { href: '/contact', label: 'Contact' },
        ],
      };
    }

    // 3. About, Open Source, Contribute, FAQ (and default public pages)
    return {
      isSection: false,
      links: [
        { href: '/', label: 'Home' },
        { href: '/about', label: 'About' },
        { href: '/open-source', label: 'Open Source' },
        { href: '/contributing', label: 'Contribute' },
        { href: '/faq', label: 'FAQ' },
      ],
    };
  };

  const navConfig = getNavConfig();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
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

          <span className="text-lg font-bold text-zinc-900">
            LearnOps
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-8 lg:flex">
          {navConfig.isSection ? (
            navConfig.links.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
              >
                {item.label}
              </a>
            ))
          ) : (
            navConfig.links.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : !item.external &&
                  (pathname === item.href ||
                    (item.href !== '/' &&
                      pathname.startsWith(item.href + '/')));

              if (item.external) {
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
                  >
                    {item.label}
                  </a>
                );
              }

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`text-sm font-medium transition-colors ${active
                    ? 'text-primary-main font-semibold'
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
        <div className="hidden items-center gap-3 sm:flex">
          {loading ? (
            <span className="text-sm text-zinc-500">
              Loading…
            </span>
          ) : user ? (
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
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-300 bg-white transition hover:border-primary-main hover:bg-primary-main/5"
                >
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
                          Welcome back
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
                          type="button"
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
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-300 bg-white transition hover:border-primary-main hover:bg-primary-main/5"
                >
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

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label={
            mobileMenuOpen
              ? 'Close navigation menu'
              : 'Open navigation menu'
          }
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 sm:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 shadow-lg sm:hidden">
          <nav className="flex flex-col gap-1">
            {navConfig.isSection
              ? navConfig.links.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  {item.label}
                </a>
              ))
              : navConfig.links.map((item) => {
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : !item.external &&
                    (pathname === item.href ||
                      (item.href !== '/' &&
                        pathname.startsWith(item.href + '/')));

                if (item.external) {
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      {item.label}
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg px-3 py-3 text-sm font-medium transition-colors ${active
                      ? 'bg-primary-main/10 text-primary-main font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-100'
                      }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
          </nav>

          <div className="mt-3 border-t border-zinc-100 pt-3">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg border border-zinc-200 px-3 py-3 text-center text-sm font-medium text-zinc-700"
                >
                  Sign In
                </Link>

                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-primary-main px-3 py-3 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}