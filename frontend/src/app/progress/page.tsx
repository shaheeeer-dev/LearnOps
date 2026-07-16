'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthGuard } from '@/components/AuthGuard';
import { fetchProgress } from '@/lib/api';
import type { ProgressItem, ProgressSummary } from '@/lib/types';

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

  return (
    <AuthGuard>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-bold text-white">Progress</h1>
        <p className="mt-2 text-zinc-400">Track your learning journey across all lessons.</p>

        {loading && <p className="mt-8 text-zinc-500">Loading...</p>}

        {summary && (
          <div className="mt-8 grid gap-4 sm:grid-cols-4">
            {[
              { label: 'Total lessons', value: summary.totalLessons },
              { label: 'Completed', value: summary.completed },
              { label: 'In progress', value: summary.inProgress },
              { label: 'Completion', value: `${summary.completionPercentage}%` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
              >
                <p className="text-xs uppercase tracking-wide text-zinc-500">{stat.label}</p>
                <p className="mt-1 text-2xl font-bold text-white">{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 space-y-3">
          {items.length === 0 && !loading && (
            <p className="text-zinc-500">No progress yet. Start a lesson from the dashboard.</p>
          )}
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/lessons/${item.slug}`}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-4 hover:border-emerald-900"
            >
              <div>
                <p className="font-medium text-white">{item.title}</p>
                <p className="text-sm text-zinc-500">
                  {item.status.replace('_', ' ')}
                  {item.score != null && item.score > 0 ? ` · Score ${item.score}%` : ''}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  item.status === 'completed'
                    ? 'bg-emerald-900/50 text-emerald-400'
                    : 'bg-amber-900/50 text-amber-400'
                }`}
              >
                {item.status === 'completed' ? 'Done' : 'Active'}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </AuthGuard>
  );
}
