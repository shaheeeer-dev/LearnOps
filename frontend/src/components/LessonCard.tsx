'use client';

import Link from 'next/link';
import type { Lesson } from '@/lib/types';

function statusBadge(lesson: Lesson, locked: boolean) {
  if (locked) {
    return (
      <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-400">
        Locked
      </span>
    );
  }
  if (lesson.progress?.status === 'completed') {
    return (
      <span className="rounded-full bg-emerald-900/50 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
        Completed
      </span>
    );
  }
  if (lesson.progress?.status === 'in_progress') {
    return (
      <span className="rounded-full bg-amber-900/50 px-2.5 py-0.5 text-xs font-medium text-amber-400">
        In progress
      </span>
    );
  }
  return (
    <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
      Available
    </span>
  );
}

interface LessonCardProps {
  lesson: Lesson;
  locked?: boolean;
}

export function LessonCard({ lesson, locked = false }: LessonCardProps) {
  const content = (
    <article
      className={`rounded-xl border p-5 transition-all ${
        locked
          ? 'border-zinc-800 bg-zinc-900/30 opacity-60'
          : 'border-zinc-800 bg-zinc-900/50 hover:border-emerald-800 hover:bg-zinc-900'
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-500">
            {lesson.topic}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-white">{lesson.title}</h3>
        </div>
        {statusBadge(lesson, locked)}
      </div>

      <p className="mb-4 text-sm text-zinc-400 line-clamp-2">
        {lesson.description || `${lesson.difficulty} · ${lesson.estimated_time_minutes} min`}
      </p>

      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <span>{lesson.difficulty}</span>
        <span>·</span>
        <span>{lesson.estimated_time_minutes} min</span>
        {lesson.prerequisites.length > 0 && (
          <>
            <span>·</span>
            <span>Requires: {lesson.prerequisites.join(', ')}</span>
          </>
        )}
      </div>

      {lesson.progress?.score != null && lesson.progress.score > 0 && (
        <p className="mt-3 text-xs text-emerald-400">Quiz score: {lesson.progress.score}%</p>
      )}
    </article>
  );

  if (locked) {
    return content;
  }

  return (
    <Link href={`/lessons/${lesson.slug}`} className="block">
      {content}
    </Link>
  );
}
