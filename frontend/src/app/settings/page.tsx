'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';

import {
  Bell,
  Info,
  Lock,
  User,
} from 'lucide-react';

import { AuthGuard } from '@/components/AuthGuard';
import { Sidebar } from '@/components/Sidebar';

import { ProfilePanel } from '@/components/account/ProfilePanel';
import { NotificationsPanel } from '@/components/account/NotificationsPanel';
import { SecurityPanel } from '@/components/account/SecurityPanel';
import { AboutPanel } from '@/components/account/AboutPanel';

type Tab = 'profile' | 'notifications' | 'security' | 'about';

function AccountPageContent() {
  const searchParams = useSearchParams();

  const initialTab =
    (searchParams.get('tab') as Tab) ?? 'profile';

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const tabs = [
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
    },
    {
      id: 'security',
      label: 'Security',
      icon: Lock,
    },
    {
      id: 'about',
      label: 'About',
      icon: Info,
    },
  ] as const;

  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-50">

        <Sidebar />

        <main className="ml-20 min-h-screen px-10 py-10">

          {/* ================================================= */}
          {/* Header */}
          {/* ================================================= */}

          <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">

            <div className="relative overflow-hidden">

              <div className="absolute inset-0 bg-gradient-to-br from-primary-main/10 via-transparent to-violet-100/40" />

              <div className="relative flex flex-col gap-8 p-8 lg:flex-row lg:items-center lg:justify-between">

                <div>

                  <span className="inline-flex rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                    Account Settings
                  </span>

                  <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-900">
                    Manage your account.
                  </h1>

                  <p className="mt-4 max-w-2xl text-zinc-600">
                    Update your profile, manage security,
                    notification preferences and learn more
                    about LearnOps.
                  </p>

                </div>

                <div className="flex items-center gap-4">

                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary-main to-violet-500 text-3xl font-bold text-white shadow-xl">

                    S

                  </div>

                </div>

              </div>

            </div>

          </section>

          {/* ================================================= */}
          {/* Tabs */}
          {/* ================================================= */}

          <div className="mt-8 rounded-3xl border border-zinc-200 bg-white p-2 shadow-sm">

            <div className="flex flex-wrap gap-2">

              {tabs.map((tab) => {
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="relative flex items-center gap-3 rounded-2xl px-6 py-4 font-medium transition"
                  >

                    {activeTab === tab.id && (

                      <motion.div
                        layoutId="active-tab"
                        transition={{
                          type: 'spring',
                          stiffness: 450,
                          damping: 35,
                        }}
                        className="absolute inset-0 rounded-2xl bg-primary-main"
                      />

                    )}

                    <Icon
                      className={`relative z-10 h-5 w-5 ${activeTab === tab.id
                          ? 'text-white'
                          : 'text-zinc-500'
                        }`}
                    />

                    <span
                      className={`relative z-10 ${activeTab === tab.id
                          ? 'text-white'
                          : 'text-zinc-700'
                        }`}
                    >
                      {tab.label}
                    </span>

                  </button>
                );
              })}

            </div>

          </div>

          {/* ================================================= */}
          {/* Active Panel */}
          {/* ================================================= */}

          <div className="mt-8">

            <AnimatePresence mode="wait">

              <motion.div
                key={activeTab}
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: -20,
                }}
                transition={{
                  duration: 0.25,
                }}
              >

                {activeTab === 'profile' && (
                  <ProfilePanel />
                )}

                {activeTab === 'notifications' && (
                  <NotificationsPanel />
                )}

                {activeTab === 'security' && (
                  <SecurityPanel />
                )}

                {activeTab === 'about' && (
                  <AboutPanel />
                )}

              </motion.div>

            </AnimatePresence>

          </div>

          {/* TODO:
              Future tabs

              - Appearance
              - Language
              - Accessibility
              - Connected Accounts
              - API Keys (Enterprise)
          */}

        </main>

      </div>

    </AuthGuard>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={null}>
      <AccountPageContent />
    </Suspense>
  );
}