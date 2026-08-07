'use client';

import {
  Award,
  Clock3,
  Lock,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

import type { Lesson } from '@/lib/types';

interface LessonHeaderProps {
  lesson: Lesson;
  locked: boolean;
  missingPrereqs: string[];
  activeTab: 'learn' | 'quiz' | 'lab' | 'scenarios';
}

export function LessonHeader({
  lesson,
  locked,
  missingPrereqs,
  activeTab,
}: LessonHeaderProps) {
  const xp =
    activeTab === 'quiz'
      ? lesson.xp?.quiz ?? 30
      : activeTab === 'lab'
      ? lesson.xp?.lab ?? 50
      : activeTab === 'scenarios'
      ? lesson.xp?.scenario ?? 100
      : lesson.xp?.total ?? 180;

  const hero =
    activeTab === 'lab'
      ? {
          badge: 'Interactive DevOps Lab',
          title: 'Practice inside a real Linux container.',
          description:
            'Every lesson launches an isolated Ubuntu environment where you complete real engineering tasks instead of solving fake coding exercises.',
        }
      : activeTab === 'scenarios'
      ? {
          badge: 'Real Engineering Experience',
          title: 'Think like a DevOps Engineer.',
          description:
            'Every lesson includes interview preparation, production incidents and enterprise-style challenge labs designed to simulate real engineering work.',
        }
      : activeTab === 'quiz'
      ? {
          badge: 'Knowledge Assessment',
          title: lesson.title,
          description:
            'Test your understanding through carefully designed questions that reinforce important DevOps concepts.',
        }
      : {
          badge: lesson.topic,
          title: lesson.title,
          description:
            'Learn through interactive explanations, hands-on labs, quizzes and real DevOps scenarios.',
        };

  const stats = [
    {
      icon: Clock3,
      label: 'Duration',
      value: `${lesson.estimated_time_minutes} min`,
    },
    {
      icon: Award,
      label: 'Reward',
      value: `+${xp} XP`,
    },
    {
      icon: TrendingUp,
      label: 'Difficulty',
      value: lesson.difficulty,
    },
  ];

  return (
    <header className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">

      {/* Purple Brand Glow */}

      <div className="absolute inset-0 bg-gradient-to-br from-primary-main/10 via-primary-main/[0.03] to-transparent" />

      <div className="relative px-8 py-8">

        {/* ================= Hero ================= */}

        <div className="flex items-start justify-between gap-8">

          {/* Fixed height keeps every tab exactly the same height */}

          <div className="flex min-h-[165px] max-w-3xl flex-col">

            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary-main">
              {hero.badge}
            </p>

            <h1 className="mt-4 text-4xl font-bold tracking-tight text-zinc-900">
              {hero.title}
            </h1>

            <p className="mt-5 line-clamp-3 max-w-3xl text-lg leading-8 text-zinc-600">
              {hero.description}
            </p>

          </div>

          {lesson.progress?.status === 'completed' && (

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-emerald-700">

              <ShieldCheck className="h-5 w-5" />

              <span className="font-medium">
                Completed
              </span>

            </div>

          )}

        </div>

        {/* ================= Lesson Details ================= */}

        <div className="mt-6 flex flex-wrap gap-3">
                    {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur-sm transition-all duration-200 hover:border-primary-main/20 hover:bg-white"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-main/10">
                  <Icon className="h-4 w-4 text-primary-main" />
                </div>

                <div>

                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {stat.label}
                  </p>

                  <p className="text-sm font-semibold text-zinc-900">
                    {stat.value}
                  </p>

                </div>

              </div>
            );
          })}

        </div>

        {locked && (

          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">

            <div className="flex items-start gap-3">

              <Lock className="mt-0.5 h-5 w-5 text-amber-600" />

              <div>

                <h3 className="font-semibold text-amber-900">
                  Lesson Locked
                </h3>

                <p className="mt-1 text-sm text-amber-700">
                  Complete the following prerequisite lessons before continuing.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  {missingPrereqs.map((item) => (

                    <span
                      key={item}
                      className="rounded-full border border-amber-200 bg-white px-3 py-1 text-sm text-amber-800"
                    >
                      {item}
                    </span>

                  ))}

                </div>

              </div>

            </div>

          </div>

        )}

        {/* TODO:
            If future lesson metadata becomes available (quiz questions,
            lab count, scenario count, estimated completion, etc.),
            append additional compact cards here instead of changing
            the existing Duration / Reward / Difficulty layout.
        */}

      </div>

    </header>
  );
}