'use client';

import type { Lesson } from '@/lib/types';
import {
  Clock3,
  GraduationCap,
  Trophy,
  BookOpen,
  CircleCheckBig,
} from 'lucide-react';

interface LessonSidebarProps {
  lesson: Lesson;
}

export function LessonSidebar({ lesson }: LessonSidebarProps) {
  const completed = lesson.progress?.status === 'completed';

  return (
    <div className="space-y-5">

      {/* Lesson Info */}

      <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">

        <h3 className="text-lg font-bold text-zinc-900">
          Lesson Overview
        </h3>

        <div className="mt-6 space-y-5">

          <div className="flex items-center gap-4">

            <div className="rounded-xl bg-primary-main/10 p-3">
              <BookOpen className="h-5 w-5 text-primary-main" />
            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-zinc-500">
                Topic
              </p>

              <p className="font-semibold text-zinc-900">
                {lesson.topic}
              </p>

            </div>

          </div>

          <div className="flex items-center gap-4">

            <div className="rounded-xl bg-blue-100 p-3">
              <Clock3 className="h-5 w-5 text-blue-600" />
            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-zinc-500">
                Duration
              </p>

              <p className="font-semibold text-zinc-900">
                {lesson.estimated_time_minutes} mins
              </p>

            </div>

          </div>

          <div className="flex items-center gap-4">

            <div className="rounded-xl bg-amber-100 p-3">
              <GraduationCap className="h-5 w-5 text-amber-600" />
            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-zinc-500">
                Difficulty
              </p>

              <p className="font-semibold capitalize text-zinc-900">
                {lesson.difficulty}
              </p>

            </div>

          </div>

          <div className="flex items-center gap-4">

            <div
              className={`rounded-xl p-3 ${
                completed
                  ? 'bg-emerald-100'
                  : 'bg-primary-main/10'
              }`}
            >
              <CircleCheckBig
                className={`h-5 w-5 ${
                  completed
                    ? 'text-emerald-600'
                    : 'text-primary-main'
                }`}
              />
            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-zinc-500">
                Status
              </p>

              <p className="font-semibold text-zinc-900">
                {completed ? 'Completed' : 'In Progress'}
              </p>

            </div>

          </div>

        </div>

      </div>

      {/* XP */}

      <div className="rounded-3xl bg-primary-main p-6 text-white shadow-lg">

        <div className="flex items-center gap-3">

          <Trophy className="h-6 w-6" />

          <h3 className="text-lg font-bold">
            Lesson XP
          </h3>

        </div>

        <p className="mt-6 text-5xl font-bold">
          +100
        </p>

        <p className="mt-2 text-sm text-white/80">
          Complete this lesson to earn experience points.
        </p>

      </div>

      {/* Next */}

      <div className="rounded-3xl border border-dashed border-primary-main/30 bg-primary-main/5 p-6">

        <p className="text-sm font-semibold text-primary-main">
          Up Next
        </p>

        <h4 className="mt-2 font-bold text-zinc-900">
          Next Lesson
        </h4>

        <p className="mt-2 text-sm text-zinc-600">
          Unlock the next lesson by completing this one.
        </p>

      </div>

    </div>
  );
}