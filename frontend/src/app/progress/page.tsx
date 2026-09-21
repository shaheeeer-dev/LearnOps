'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Confetti from 'react-confetti';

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
  Sparkles,
  Target,
  Flame,
  Gem,
  Award,
  Star,
  Medal,
  TrendingUp,
  Rocket,
} from 'lucide-react';

export default function ProgressPage() {
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [items, setItems] = useState<ProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    fetchProgress()
      .then((data) => {
        setSummary(data.summary);
        setItems(data.progress);

        // 🎉 Trigger confetti when 100% is reached
        if (data.summary.completionPercentage >= 100) {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 5000);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const remainingLessons = useMemo(() => {
    if (!summary) return 0;
    return summary.totalLessons - summary.completed;
  }, [summary]);

  const totalXp = useMemo(() => {
    return summary?.totalXp ?? 0;
  }, [summary]);

  const currentStreak = summary?.streak ?? 0;

  const motivation = useMemo(() => {
    if (!summary) return '';

    const pct = summary.completionPercentage;
    if (pct === 100) return 'You’re a DevOps legend! The entire Linux roadmap is yours.';
    if (pct >= 75) return 'Almost there! The finish line is in sight.';
    if (pct >= 50) return 'Halfway done – you’re unstoppable.';
    if (pct >= 25) return 'Great start! Keep this momentum alive.';
    return 'Begin your journey – every expert was once a beginner.';
  }, [summary]);

  const milestone = useMemo(() => {
    if (!summary) return null;
    const pct = summary.completionPercentage;
    if (pct >= 100) return { icon: Award, label: 'Mastered All Lessons' };
    if (pct >= 75) return { icon: Star, label: 'Almost a Pro' };
    if (pct >= 50) return { icon: Medal, label: 'Halfway Hero' };
    if (pct >= 25) return { icon: TrendingUp, label: 'Budding Engineer' };
    return null;
  }, [summary]);

  const stats = useMemo(() => {
    if (!summary) return [];

    return [
      {
        title: 'Completed',
        href: '/progress#learning-activity',
        value: summary.completed,
        subtitle: 'Lessons Finished',
        icon: CheckCircle2,
        gradient: 'from-emerald-400 via-emerald-300 to-emerald-200',
        iconBg: 'bg-emerald-100 text-emerald-600',
        glow: 'hover:shadow-emerald-400/40',
        border: 'border-emerald-200',
        action: 'Keep going!',
      },
      {
        title: 'In Progress',
        href: items.find((entry) => entry.status === 'in_progress') ? `/lessons/${items.find((entry) => entry.status === 'in_progress')!.slug}` : '/dashboard',
        value: summary.inProgress,
        subtitle: 'Currently Learning',
        icon: Clock3,
        gradient: 'from-amber-400 via-amber-300 to-amber-200',
        iconBg: 'bg-amber-100 text-amber-600',
        glow: 'hover:shadow-amber-400/40',
        border: 'border-amber-200',
        action: 'Stay focused',
      },
      {
        title: 'Remaining',
        href: '/dashboard#learning-journey',
        value: remainingLessons,
        subtitle: 'Lessons To Go',
        icon: Target,
        gradient: 'from-violet-400 via-violet-300 to-violet-200',
        iconBg: 'bg-violet-100 text-violet-600',
        glow: 'hover:shadow-violet-400/40',
        border: 'border-violet-200',
        action: 'You got this',
      },
      {
        title: 'Total XP',
        href: '/progress#learning-activity',
        value: totalXp,
        subtitle: 'Experience Points',
        icon: Trophy,
        gradient: 'from-rose-400 via-rose-300 to-rose-200',
        iconBg: 'bg-rose-100 text-rose-600',
        glow: 'hover:shadow-rose-400/40',
        border: 'border-rose-200',
        action: 'Keep earning',
      },
    ];
  }, [summary, remainingLessons, totalXp, items]);

  const container = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  // --- ENLARGED CIRCLE CALCULATIONS ---
  // New radius = 90 (was 58)
  const radius = 85;
  const circumference = 2 * Math.PI * radius;
  const progress = summary?.completionPercentage ?? 0;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <AuthGuard>
      {showConfetti && <Confetti recycle={false} numberOfPieces={300} />}

      <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-100">
        <Sidebar />

        <main className="ml-0 min-h-screen px-4 py-20 sm:px-6 sm:py-10 md:ml-20 md:px-8 lg:px-12">
          <motion.div variants={container} initial="hidden" animate="show">
            {/* ================= HEADER ================= */}
            <motion.div
              variants={item}
              className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center"
            >
              <div>
                <p className="text-sm font-semibold text-primary-main">
                  <Sparkles className="mr-1 inline h-4 w-4" />
                  Your Learning Progress
                </p>
                <h1 className="mt-2 text-4xl font-bold tracking-tight text-zinc-900">
                  Every lesson moves you forward.
                </h1>
                <p className="mt-3 max-w-2xl text-zinc-600">
                  Track your journey, celebrate milestones, and keep building
                  real‑world DevOps skills.
                </p>
              </div>

              {milestone && (
                <div className="flex items-center gap-3 rounded-2xl border border-primary-main/20 bg-primary-main/5 px-5 py-3 shadow-sm">
                  <milestone.icon className="h-8 w-8 text-primary-main" />
                  <div>
                    <p className="text-sm font-medium text-primary-main">
                      Milestone Unlocked
                    </p>
                    <p className="text-lg font-bold text-zinc-900">
                      {milestone.label}
                    </p>
                  </div>
                </div>
              )}
            </motion.div>

            {/* ================= HERO SECTION ================= */}
            <motion.section
              variants={item}
              className="relative mt-10 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary-main/10 via-transparent to-violet-100/40" />
              <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-main/10 blur-3xl" />

              <div className="relative flex flex-col gap-10 p-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-2 rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                    <Rocket className="h-4 w-4" />
                    Progress Overview
                  </span>

                  <h2 className="mt-5 text-3xl font-bold text-zinc-900">
                    {motivation}
                  </h2>
                  <p className="mt-4 text-zinc-600">
                    You’ve completed{' '}
                    <span className="font-semibold text-primary-main">
                      {summary?.completed}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-primary-main">
                      {summary?.totalLessons}
                    </span>{' '}
                    lessons.
                  </p>

                  {/* SINGLE, beautiful progress bar */}
                  <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-700">
                        {summary?.completed} / {summary?.totalLessons} completed
                      </span>
                      <span className="font-semibold text-primary-main">
                        {summary?.completionPercentage}%
                      </span>
                    </div>
                    <div className="relative h-4 overflow-hidden rounded-full bg-zinc-100 shadow-inner">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${summary?.completionPercentage ?? 0}%` }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                        className="h-full rounded-full bg-gradient-to-r from-primary-main to-violet-500"
                      />
                      <motion.div
                        initial={{ x: '-120%' }}
                        animate={{ x: '220%' }}
                        transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
                        className="absolute inset-y-0 w-32 -skew-x-12 bg-white/40 blur-sm"
                      />
                    </div>
                  </div>

                  <Link
                    href="/dashboard"
                    className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-primary-main px-7 py-4 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
                  >
                    Continue Learning <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>

                {/* ================= ENLARGED PROGRESS RING ================= */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.8 }}
                  className="flex justify-center"
                >
                  <div className="relative">
                    {/* SVG size: 300x300, center (150,150), radius=90, strokeWidth=14 */}
                    <svg width="300" height="300" className="-rotate-90">
                      {/* Background circle */}
                      <circle
                        cx="150"
                        cy="150"
                        r={radius}
                        stroke="#e4e4e7"
                        strokeWidth="14"
                        fill="none"
                      />
                      {/* Animated progress circle */}
                      <motion.circle
                        cx="150"
                        cy="150"
                        r={radius}
                        stroke="url(#progressGradient)"
                        strokeWidth="14"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: offset }}
                        transition={{ duration: 1.4 }}
                      />
                      <defs>
                        <linearGradient id="progressGradient" x1="0%" x2="100%">
                          <stop offset="0%" stopColor="#7c3aed" />
                          <stop offset="100%" stopColor="#a855f7" />
                        </linearGradient>
                      </defs>
                    </svg>
                    {/* Inner text – enlarged */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <motion.h2
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="text-6xl font-bold text-primary-main"
                      >
                        {summary?.completionPercentage}%
                      </motion.h2>
                      <p className="mt-1 text-base font-medium text-zinc-500">Overall</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.section>

            {/* ================= STAT CARDS ================= */}
            {!loading && summary && (
              <motion.section
                variants={container}
                className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4"
              >
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <motion.div
                      key={stat.title}
                      variants={item}
                      whileHover={{ y: -10, scale: 1.03 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                      className={`group relative overflow-hidden rounded-3xl border ${stat.border} bg-gradient-to-br ${stat.gradient} p-6 shadow-sm transition-all duration-300 ${stat.glow}`}
                    >
                      {/* Floating particles */}
                      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/40 blur-2xl" />
                      <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-white/30 blur-2xl" />

                      <div className="relative">
                        <motion.div
                          whileHover={{ rotate: 12, scale: 1.15 }}
                          className={`flex h-14 w-14 items-center justify-center rounded-2xl ${stat.iconBg} shadow-sm`}
                        >
                          <Icon className="h-7 w-7" />
                        </motion.div>

                        <p className="mt-5 text-sm font-medium text-zinc-600">{stat.title}</p>
                        <h3 className="mt-2 text-4xl font-bold text-zinc-900">{stat.value}</h3>
                        <p className="mt-1 text-sm text-zinc-500">{stat.subtitle}</p>

                        <div className="mt-5 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wide text-primary-main">
                            {stat.action}
                          </span>
                          <Link href={stat.href} aria-label={`View ${stat.title.toLowerCase()}`} className="rounded-lg p-2 text-primary-main focus-visible:outline-2 focus-visible:outline-offset-4">
                            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.section>
            )}

            {/* ================= LOADING ================= */}
            {loading && (
              <motion.div variants={item} className="mt-12 flex justify-center">
                <div className="rounded-3xl border border-zinc-200 bg-white px-8 py-6 shadow-sm">
                  <p className="text-zinc-500">⏳ Loading your progress…</p>
                </div>
              </motion.div>
            )}

            <div id="learning-activity" className="scroll-mt-24" />
            {/* ================= EMPTY STATE ================= */}
            {!loading && items.length === 0 && (
              <motion.section
                variants={item}
                className="mt-10 rounded-3xl border border-dashed border-zinc-300 bg-white px-10 py-16 text-center shadow-sm"
              >
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 2.5 }}
                  className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-primary-main/10 to-violet-100"
                >
                  <BookOpen className="h-11 w-11 text-primary-main" />
                </motion.div>
                <h2 className="mt-6 text-3xl font-bold text-zinc-900">
                  Your journey starts here.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-zinc-600">
                  Complete your first lesson to unlock progress tracking, quiz
                  scores and future achievements.
                </p>
                <Link
                  href="/dashboard"
                  className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-primary-main px-7 py-4 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
                >
                  Start Learning <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.section>
            )}

            {/* ================= LEARNING ACTIVITY ================= */}
            {!loading && items.length > 0 && (
              <motion.section variants={item} className="mt-12">
                <div className="mb-8 flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-bold text-zinc-900">
                      <BookOpen className="mr-2 inline h-7 w-7 text-primary-main" />
                      Learning Activity
                    </h2>
                    <p className="mt-2 text-zinc-600">
                      Every lesson you complete moves you closer to becoming a
                      production‑ready DevOps Engineer.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                    <Flame className="h-4 w-4" />
                    <span>{currentStreak} day streak</span>
                  </div>
                </div>

                <motion.div variants={container} className="space-y-4">
                  {items.map((itemData) => {
                    const isCompleted = itemData.status === 'completed';
                    const isInProgress = itemData.status === 'in_progress';
                    const itemPct = isCompleted
                      ? 100
                      : itemData.score != null
                        ? Math.max(itemData.score, 30)
                        : isInProgress
                          ? 50
                          : 0;

                    const statusColor = isCompleted
                      ? 'bg-emerald-100 text-emerald-700'
                      : isInProgress
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-zinc-100 text-zinc-600';

                    return (
                      <motion.div key={itemData.id} variants={item} whileHover={{ y: -3 }}>
                        <Link
                          href={`/lessons/${itemData.slug}`}
                          className="group block overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm transition-all hover:shadow-lg"
                        >
                          <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-3">
                                <h3 className="text-xl font-bold text-zinc-900">
                                  {itemData.title}
                                </h3>
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor}`}>
                                  {isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Not Started'}
                                </span>
                              </div>

                              {itemData.score != null && (
                                <div className="mt-3 flex items-center gap-2 text-sm text-zinc-600">
                                  <span>Quiz Score</span>
                                  <span className="font-semibold text-primary-main">
                                    {itemData.score}%
                                  </span>
                                  <span className="rounded-full bg-primary-main/10 px-2 py-0.5 text-xs font-semibold text-primary-main">
                                    {itemData.score >= 80 ? 'Passed' : 'Review Needed'}
                                  </span>
                                </div>
                              )}

                              {/* Compact progress indicator – just a dot + mini bar */}
                              <div className="mt-4 flex items-center gap-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-zinc-400">Progress</span>
                                  <span className="text-xs font-medium text-primary-main">
                                    {itemPct}%
                                  </span>
                                </div>
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-100">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${itemPct}%` }}
                                    transition={{ duration: 0.8 }}
                                    className="h-full rounded-full bg-gradient-to-r from-primary-main to-violet-500"
                                  />
                                </div>
                                {itemData.xp_earned ? (
                                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                    <Gem className="h-3.5 w-3.5 text-emerald-500" />
                                    +{itemData.xp_earned} XP
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 font-semibold text-primary-main">
                              View Lesson
                              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </motion.section>
            )}
          </motion.div>
        </main>
      </div>
    </AuthGuard>
  );
}