'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  BookOpen,
  ChartNoAxesColumn,
  Trophy,
  Settings,
  LogOut,
  LogIn,
  Menu,
  X,
} from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { UserAvatar } from '@/components/UserAvatar';

const menuItems = [
  {
    title: 'Lessons',
    href: '/dashboard',
    icon: BookOpen,
  },
  {
    title: 'Progress',
    href: '/progress',
    icon: ChartNoAxesColumn,
  },
  {
    title: 'Achievements',
    href: '/achievements',
    icon: Trophy,
  },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  const { user, logout } = useAuth();

  const [expanded, setExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = user
    ? user.display_name || user.github_username || user.email || 'User'
    : 'Guest User';

  return (
    <>
      <aside
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-zinc-800 bg-zinc-900 transition-all duration-300 md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'
          } ${mobileOpen || expanded ? 'w-64' : 'w-20'
          }`}
      >
        {/* Logo */}

        <div className="flex h-20 items-center border-b border-zinc-800 px-5">

          <Link
            href="/"
            className="flex items-center gap-3 overflow-hidden"
          >
            <Image
              src="/logo.png"
              alt="LearnOps Logo"
              width={60}
              height={60}
              priority
              className="h-10 w-10 shrink-0 object-contain"
            />

            <div
              className={`transition-all duration-200 ${expanded || mobileOpen
                  ? 'opacity-100'
                  : 'pointer-events-none opacity-0'
                }`}
            >
              <p className="whitespace-nowrap text-lg font-semibold text-white">
                LearnOps
              </p>

              <p className="whitespace-nowrap text-xs text-zinc-500">
                Interactive Labs
              </p>
            </div>
          </Link>

        </div>

        {/* Profile */}

        <div className="border-b border-zinc-800 p-2">

          <Link
            href={user ? '/settings?tab=profile' : '/login'}
            className="group flex items-center rounded-xl p-2 transition hover:bg-zinc-800"
          >

            <div className="flex h-11 w-11 shrink-0 items-center justify-center">
              <UserAvatar user={user} size={44} ring />
            </div>

            <div
              className={`ml-3 min-w-0 transition-all duration-300 ${expanded || mobileOpen
                  ? 'translate-x-0 opacity-100'
                  : '-translate-x-2 opacity-0 pointer-events-none'
                }`}
            >

              <p className="truncate font-semibold text-white">
                {displayName}
              </p>

              <p className="truncate text-xs text-zinc-500">
                {user ? 'DevOps Learner' : 'Sign in to track progress'}
              </p>

            </div>

          </Link>

        </div>

        {/* Navigation */}

        <nav className="flex-1 px-3 py-5">

          <div className="space-y-2">

            {menuItems.map((item) => {

              const Icon = item.icon;

              const active =
                pathname === item.href ||
                pathname.startsWith(item.href + '/');

              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className={`flex items-center rounded-xl px-4 py-3 transition-all duration-200 ${active
                      ? 'bg-primary-main text-white shadow-lg shadow-primary-main/20'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                    }`}
                >
                  <Icon
                    size={20}
                    className="shrink-0"
                  />

                  <span
                    className={`ml-4 whitespace-nowrap transition-all duration-200 ${expanded || mobileOpen
                        ? 'opacity-100'
                        : 'pointer-events-none opacity-0'
                      }`}
                  >
                    {item.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Bottom */}

        <div className="border-t border-zinc-800 p-3">

          {user ? (
            <button
              onClick={logout}
              className="flex w-full items-center rounded-xl px-4 py-3 text-zinc-400 transition-all duration-200 hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut
                size={20}
                className="shrink-0"
              />

              <span
                className={`ml-4 whitespace-nowrap transition-all duration-200 ${expanded || mobileOpen
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0'
                  }`}
              >
                Log out
              </span>
            </button>
          ) : (
            <Link
              href="/login"
              className="flex w-full items-center rounded-xl px-4 py-3 text-primary-main bg-primary-main/10 transition-all duration-200 hover:bg-primary-main hover:text-white"
            >
              <LogIn
                size={20}
                className="shrink-0"
              />

              <span
                className={`ml-4 whitespace-nowrap font-semibold transition-all duration-200 ${expanded || mobileOpen
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0'
                  }`}
              >
                Sign In
              </span>
            </Link>
          )}

        </div>

      </aside>
      <button
        type="button"
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((open) => !open)}
        className="fixed left-4 top-4 z-[60] flex h-11 w-11 items-center justify-center rounded-lg bg-zinc-900 text-white shadow-lg md:hidden"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-zinc-950/40 md:hidden"
        />
      )}
    </>
  );
}