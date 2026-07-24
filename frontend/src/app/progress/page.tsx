'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import { AuthGuard } from '@/components/AuthGuard';
import { Sidebar } from '@/components/Sidebar';

import { fetchProgress } from '@/lib/api';
import type { ProgressItem, ProgressSummary } from '@/lib/types';

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Trophy,
} from 'lucide-react';

export default function ProgressPage() {
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [items, setItems] = useState<ProgressItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProgress()
      .then((data) => {
        setSummary(data.summary);
        setItems(data.progress);
      })
      .finally(() => setLoading(false));
  }, []);

  const remainingLessons = useMemo(() => {
    if (!summary) return 0;
    return summary.totalLessons - summary.completed;
  }, [summary]);

  const stats = useMemo(() => {
    if (!summary) return [];

    return [
      {
        title: 'Completed',
        value: summary.completed,
        icon: CheckCircle2,
        color: 'bg-emerald-100 text-emerald-600',
      },
      {
        title: 'In Progress',
        value: summary.inProgress,
        icon: Clock3,
        color: 'bg-amber-100 text-amber-600',
      },
      {
        title: 'Remaining',
        value: remainingLessons,
        icon: Trophy,
        color: 'bg-violet-100 text-violet-600',
      },
      {
        title: 'Lessons',
        value: summary.totalLessons,
        icon: BookOpen,
        color: 'bg-primary-main/10 text-primary-main',
      },
    ];
  }, [summary, remainingLessons]);

  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-50">
        <Sidebar />

        <main className="ml-20 min-h-screen px-10 py-10 transition-all duration-300">

          {/* ================= Header ================= */}

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

            <div>

              <p className="text-sm font-semibold text-primary-main">
                Your Learning Progress
              </p>

              <h1 className="mt-2 text-4xl font-bold tracking-tight text-zinc-900">
                Keep building your DevOps skills.
              </h1>

              <p className="mt-3 max-w-2xl text-zinc-600">
                Monitor your completed lessons, resume unfinished topics,
                and stay on track as you progress through the LearnOps roadmap.
              </p>

            </div>

            {summary && (
              <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-4 shadow-sm">

                <p className="text-sm text-zinc-500">
                  Overall Progress
                </p>

                <h2 className="mt-1 text-3xl font-bold text-primary-main">
                  {summary.completionPercentage}%
                </h2>

              </div>
            )}

          </div>

          {/* ================= Overall Progress ================= */}

          {summary && (
            <section className="mt-10 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">

              <div className="flex flex-col gap-10 p-8 lg:flex-row lg:items-center lg:justify-between">

                <div className="max-w-xl">

                  <span className="inline-flex rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                    Progress Overview
                  </span>

                  <h2 className="mt-5 text-3xl font-bold text-zinc-900">
                    You're making great progress!
                  </h2>

                  <p className="mt-3 text-zinc-600">
                    You've completed{' '}
                    <span className="font-semibold text-zinc-900">
                      {summary.completed}
                    </span>{' '}
                    out of{' '}
                    <span className="font-semibold text-zinc-900">
                      {summary.totalLessons}
                    </span>{' '}
                    lessons.
                  </p>

                  <div className="mt-8">

                    <div className="mb-2 flex items-center justify-between text-sm">

                      <span className="font-medium text-zinc-700">
                        {summary.completed} of {summary.totalLessons} lessons completed
                      </span>

                      <span className="font-semibold text-primary-main">
                        {summary.completionPercentage}%
                      </span>

                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-zinc-100">

                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary-main to-violet-500 transition-all duration-700"
                        style={{
                          width: `${summary.completionPercentage}%`,
                        }}
                      />

                    </div>

                  </div>

                </div>

                <Link
                  href="/dashboard"
                  className="group flex items-center gap-3 rounded-2xl bg-primary-main px-7 py-4 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
                >
                  Continue Learning

                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>

              </div>

            </section>
          )}

          {/* ================= Statistics ================= */}

          {!loading && summary && (
            <section className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">

              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.title}
                    className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >

                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.color}`}>

                      <Icon className="h-6 w-6" />

                    </div>

                    <p className="mt-5 text-sm font-medium text-zinc-500">
                      {stat.title}
                    </p>

                    <h3 className="mt-1 text-3xl font-bold text-zinc-900">
                      {stat.value}
                    </h3>

                  </div>
                );
              })}

            </section>
          )}
                    {/* ================= Loading ================= */}

          {loading && (
            <div className="mt-12 flex justify-center">

              <div className="rounded-2xl border border-zinc-200 bg-white px-8 py-6 shadow-sm">

                <p className="text-zinc-500">
                  Loading your progress...
                </p>

              </div>

            </div>
          )}

          {/* ================= Empty State ================= */}

          {!loading && items.length === 0 && (
            <section className="mt-10 rounded-3xl border border-dashed border-zinc-300 bg-white px-10 py-16 text-center shadow-sm">

              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-main/10">

                <BookOpen className="h-10 w-10 text-primary-main" />

              </div>

              <h2 className="mt-6 text-3xl font-bold text-zinc-900">
                Your journey starts here.
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-zinc-600">
                Complete your first lesson to begin tracking your progress,
                quiz scores, and overall learning journey.
              </p>

              <Link
                href="/dashboard"
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-primary-main px-7 py-4 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
              >
                Start Learning

                <ArrowRight className="h-4 w-4" />

              </Link>

            </section>
          )}

          {/* ================= Learning Activity ================= */}

          {!loading && items.length > 0 && (
            <section className="mt-10">

              <div className="mb-6">

                <h2 className="text-3xl font-bold text-zinc-900">
                  Learning Activity
                </h2>

                <p className="mt-2 text-zinc-600">
                  Review your progress across every lesson.
                </p>

              </div>

              <div className="space-y-5">

                {items.map((item) => {
                  const isCompleted = item.status === 'completed';
                  const isInProgress = item.status === 'in_progress';

                  return (
                    <Link
                      key={item.id}
                      href={`/lessons/${item.slug}`}
                      className="block rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                    >

                      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

                        <div className="flex-1">

                          <div className="flex flex-wrap items-center gap-3">

                            <h3 className="text-xl font-bold text-zinc-900">
                              {item.title}
                            </h3>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                isCompleted
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : isInProgress
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-zinc-100 text-zinc-600'
                              }`}
                            >
                              {isCompleted
                                ? 'Completed'
                                : isInProgress
                                ? 'In Progress'
                                : 'Not Started'}
                            </span>

                          </div>

                          {item.score != null && (
                            <p className="mt-3 text-sm text-zinc-600">
                              Quiz Score{' '}
                              <span className="font-semibold text-zinc-900">
                                {item.score}%
                              </span>
                            </p>
                          )}

                          {/* TODO:
                              Replace this placeholder progress with actual
                              lesson completion percentage once the backend
                              exposes per-lesson progress (e.g. 65%, 80%).
                          */}

                          <div className="mt-5">

                            <div className="mb-2 flex items-center justify-between text-sm">

                              <span className="text-zinc-500">
                                Lesson Progress
                              </span>

                              <span className="font-semibold text-primary-main">
                                {isCompleted ? '100%' : isInProgress ? '50%' : '0%'}
                              </span>

                            </div>

                            <div className="h-2 overflow-hidden rounded-full bg-zinc-100">

                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary-main to-violet-500 transition-all duration-500"
                                style={{
                                  width: isCompleted
                                    ? '100%'
                                    : isInProgress
                                    ? '50%'
                                    : '0%',
                                }}
                              />

                            </div>

                          </div>

                        </div>

                        <div className="flex items-center">

                          <div className="group flex items-center gap-2 font-semibold text-primary-main">

                            View Lesson

                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />

                          </div>

                        </div>

                      </div>

                    </Link>
                  );
                })}

              </div>

            </section>
          )}

        </main>

      </div>

    </AuthGuard>
  );
}