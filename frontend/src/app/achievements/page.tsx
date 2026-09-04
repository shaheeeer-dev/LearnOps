'use client';

import {
  Rocket,
} from 'lucide-react';

import { AuthGuard } from '@/components/AuthGuard';
import { Sidebar } from '@/components/Sidebar';

export default function AchievementsPage() {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-50">

        <Sidebar />

        <main className="ml-0 min-h-screen px-4 py-20 sm:px-6 sm:py-10 md:ml-20 md:px-10">

          {/* ================= Hero ================= */}

          <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">

            <div className="relative overflow-hidden">

              <div className="absolute inset-0 bg-gradient-to-br from-primary-main/10 via-transparent to-violet-100/40" />

              <div className="relative flex flex-col gap-8 p-8">

                <span className="inline-flex w-fit rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                  Achievements
                </span>

                <div>

                  <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                    Achievements are coming soon.
                  </h1>

                  <p className="mt-4 max-w-2xl text-zinc-600">
                    Unlock badges, earn XP, complete milestones and showcase
                    your learning journey as you master DevOps with LearnOps.
                  </p>

                </div>

              </div>

            </div>

          </section>
          {/* ================= Coming Soon ================= */}

          <section className="mt-8 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 text-white shadow-sm">

            <div className="relative">

              <div className="absolute inset-0 bg-gradient-to-br from-primary-main/10 via-transparent to-transparent" />

              <div className="relative flex flex-col items-center px-10 py-20 text-center">

                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/10">

                  <Rocket className="h-11 w-11" />

                </div>

                <h2 className="mt-8 text-3xl font-bold">
                  We&apos;re building something exciting.
                </h2>

                <p className="mt-4 max-w-2xl leading-7 text-zinc-400">
                  Earn achievements by completing lessons, solving labs,
                  scoring high in quizzes, maintaining learning streaks,
                  and reaching important milestones throughout your DevOps journey.
                </p>

                <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 px-6 py-4 backdrop-blur-sm">

                  <p className="font-medium text-primary-main">
                    Available in a future LearnOps update.
                  </p>

                </div>

              </div>

            </div>

          </section>

        </main>

      </div>
    </AuthGuard>
  );
}