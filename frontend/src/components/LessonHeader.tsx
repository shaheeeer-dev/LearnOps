'use client';

import { Award, Clock3, Lock, ShieldCheck } from 'lucide-react';
import type { Lesson } from '@/lib/types';

interface LessonHeaderProps {
  lesson: Lesson;
  locked: boolean;
  missingPrereqs: string[];
}

export function LessonHeader({
  lesson,
  locked,
  missingPrereqs,
}: LessonHeaderProps) {
  const xp =
    lesson.difficulty === 'Beginner'
      ? 100
      : lesson.difficulty === 'Intermediate'
      ? 180
      : 250;

  return (
    <header className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">

      {/* Top */}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">

        <div className="max-w-3xl">

          <span className="inline-flex rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
            {lesson.topic}
          </span>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-900">
            {lesson.title}
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-zinc-600">
            Learn through interactive explanations, hands-on labs,
            quizzes and real DevOps scenarios.
          </p>

        </div>

        {lesson.progress?.status === 'completed' && (

          <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-5 py-3 text-emerald-700">

            <ShieldCheck className="h-5 w-5" />

            <span className="font-medium">
              Completed
            </span>

          </div>

        )}

      </div>

      {/* Stats */}

      <div className="mt-8 flex flex-wrap gap-4">

        <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-3">

          <Clock3 className="h-5 w-5 text-primary-main" />

          <div>

            <p className="text-xs uppercase tracking-wide text-zinc-500">
              Duration
            </p>

            <p className="font-semibold text-zinc-900">
              {lesson.estimated_time_minutes} mins
            </p>

          </div>

        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-3">

          <Award className="h-5 w-5 text-primary-main" />

          <div>

            <p className="text-xs uppercase tracking-wide text-zinc-500">
              Reward
            </p>

            <p className="font-semibold text-zinc-900">
              +{xp} XP
            </p>

          </div>

        </div>

        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-3">

          <p className="text-xs uppercase tracking-wide text-zinc-500">
            Difficulty
          </p>

          <p className="font-semibold text-zinc-900">
            {lesson.difficulty}
          </p>

        </div>

      </div>

      {/* Locked Warning */}

      {locked && (

        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">

          <div className="flex items-start gap-3">

            <Lock className="mt-0.5 h-5 w-5 text-amber-600" />

            <div>

              <h3 className="font-semibold text-amber-900">
                Lesson Locked
              </h3>

              <p className="mt-1 text-sm text-amber-700">
                Complete these prerequisites before continuing:
              </p>

              <div className="mt-3 flex flex-wrap gap-2">

                {missingPrereqs.map((item) => (

                  <span
                    key={item}
                    className="rounded-full bg-white px-3 py-1 text-sm text-amber-800"
                  >
                    {item}
                  </span>

                ))}

              </div>

            </div>

          </div>

        </div>

      )}

    </header>
  );
}