'use client';

import { useEffect, useMemo, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { LessonCard } from '@/components/LessonCard';
import { fetchLessons } from '@/lib/api';
import type { Lesson } from '@/lib/types';

export default function DashboardPage() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLessons()
      .then(setLessons)
      .catch(() => setError('Failed to load lessons'))
      .finally(() => setLoading(false));
  }, []);

  const lockedSlugs = useMemo(() => {
    const completed = new Set(
      lessons.filter((l) => l.progress?.status === 'completed').map((l) => l.slug)
    );
    const locked = new Set<string>();
    for (const lesson of lessons) {
      for (const prereq of lesson.prerequisites) {
        if (!completed.has(prereq)) {
          locked.add(lesson.slug);
        }
      }
    }
    return locked;
  }, [lessons]);

  const completedCount = lessons.filter((l) => l.progress?.status === 'completed').length;

  return (
    <AuthGuard>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Your Learning Path</h1>
          <p className="mt-2 text-zinc-400">
            {completedCount} of {lessons.length} lessons completed
          </p>
        </div>

        {loading && <p className="text-zinc-500">Loading lessons...</p>}
        {error && <p className="text-red-400">{error}</p>}

        {!loading && !error && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {lessons.map((lesson) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                locked={lockedSlugs.has(lesson.slug)}
              />
            ))}
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
