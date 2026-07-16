'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AuthGuard } from '@/components/AuthGuard';
import { LabTerminal } from '@/components/LabTerminal';
import { MarkdownContent } from '@/components/MarkdownContent';
import { QuizPanel } from '@/components/QuizPanel';
import { ScenariosPanel } from '@/components/ScenariosPanel';
import {
  checkPrerequisites,
  fetchLesson,
  fetchLessons,
  startLab,
} from '@/lib/api';
import type { Lesson } from '@/lib/types';

type Tab = 'learn' | 'quiz' | 'lab' | 'scenarios';

export default function LessonPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [locked, setLocked] = useState(false);
  const [missingPrereqs, setMissingPrereqs] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('learn');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [containerId, setContainerId] = useState<string | null>(null);
  const [startingLab, setStartingLab] = useState(false);
  const [labError, setLabError] = useState('');

  const isMounted = useRef(true);

  const loadLesson = useCallback(async () => {
    if (!isMounted.current) return;
    setLoading(true);
    setError('');
    try {
      const [lessonData, prereqData] = await Promise.all([
        fetchLesson(slug),
        checkPrerequisites(slug),
      ]);
      if (!isMounted.current) return;
      setLesson(lessonData);
      setLocked(!prereqData.canAccess);
      setMissingPrereqs(prereqData.missingPrerequisites);
    } catch {
      if (isMounted.current) setError('Failed to load lesson');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    isMounted.current = true;
    (async () => {
      await loadLesson();
    })();
    return () => {
      isMounted.current = false;
    };
  }, [loadLesson]);

  const handleStartLab = async () => {
    setStartingLab(true);
    setLabError('');
    try {
      const data = await startLab(slug);
      setSessionId(data.sessionId);
      setContainerId(data.containerId);
      setTab('lab');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string; message?: string } } }).response?.data
            ?.error ||
          (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : null;
      setLabError(msg || 'Failed to start lab. Is Docker running and the lab image built?');
    } finally {
      setStartingLab(false);
    }
  };

  const handleLabComplete = async () => {
    await fetchLessons();
    loadLesson();
  };

  const handleSessionEnd = () => {
    setSessionId(null);
    setContainerId(null);
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'learn', label: 'Learn' },
    { id: 'quiz', label: 'Quiz' },
    { id: 'lab', label: 'Lab' },
    { id: 'scenarios', label: 'Scenarios' },
  ];

  return (
    <AuthGuard>
      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <Link href="/dashboard" className="text-sm text-zinc-500 hover:text-zinc-300">
          ← Back to lessons
        </Link>

        {loading && <p className="mt-8 text-zinc-500">Loading lesson...</p>}
        {error && <p className="mt-8 text-red-400">{error}</p>}

        {lesson && (
          <>
            <header className="mt-6 border-b border-zinc-800 pb-6">
              <p className="text-sm font-medium text-emerald-500">{lesson.topic}</p>
              <h1 className="mt-1 text-3xl font-bold text-white">{lesson.title}</h1>
              <p className="mt-2 text-zinc-400">
                {lesson.difficulty} · {lesson.estimated_time_minutes} minutes
              </p>
              {lesson.progress?.status === 'completed' && (
                <span className="mt-3 inline-block rounded-full bg-emerald-900/50 px-3 py-1 text-xs font-medium text-emerald-400">
                  Completed
                </span>
              )}
              {locked && (
                <div className="mt-4 rounded-lg border border-amber-900/50 bg-amber-950/20 p-4 text-sm text-amber-200">
                  Complete these prerequisites first: {missingPrereqs.join(', ')}
                </div>
              )}
            </header>

            <div className="mt-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  disabled={t.id !== 'learn' && locked}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${tab === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40'
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-8">
              {tab === 'learn' && lesson.content && (
                <MarkdownContent content={lesson.content} />
              )}

              {tab === 'quiz' && lesson.quiz && (
                <QuizPanel slug={slug} quiz={lesson.quiz} />
              )}

              {tab === 'lab' && !locked && (
                <div className="space-y-4">
                  {lesson.labTasks && lesson.labTasks.length > 0 && (
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                      <h3 className="font-medium text-white">Lab tasks</h3>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-400">
                        {lesson.labTasks.map((task) => (
                          <li key={task}>{task}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!sessionId && (
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-6 text-center">
                      <p className="text-zinc-400">
                        Start an isolated Ubuntu container to practice commands in a real Linux
                        environment.
                      </p>
                      {labError && <p className="mt-3 text-sm text-red-400">{labError}</p>}
                      <button
                        onClick={handleStartLab}
                        disabled={startingLab}
                        className="mt-4 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {startingLab ? 'Starting lab...' : 'Start Lab'}
                      </button>
                    </div>
                  )}

                  <LabTerminal
                    lessonSlug={slug}
                    sessionId={sessionId}
                    containerId={containerId}
                    onLabComplete={handleLabComplete}
                    onSessionEnd={handleSessionEnd}
                  />
                </div>
              )}

              {tab === 'scenarios' && lesson.scenarios && (
                <ScenariosPanel scenarios={lesson.scenarios} />
              )}
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
