'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { AuthGuard } from '@/components/AuthGuard';
import dynamic from 'next/dynamic';

const LabTerminal = dynamic(
  () =>
    import('@/components/terminal/LabTerminal').then((mod) => ({
      default: mod.LabTerminal,
    })),
  {
    ssr: false,
  }
);
import { MarkdownContent } from '@/components/MarkdownContent';
import { QuizPanel } from '@/components/quiz/QuizPanel';
import { ScenariosPanel } from '@/components/ScenariosPanel';
import {
  checkPrerequisites,
  fetchLesson,
  fetchLessons,
  startLab,
} from '@/lib/api';
import type { Lesson } from '@/lib/types';

import { LessonHeader } from '@/components/LessonHeader';
import { LessonTabs } from '@/components/LessonTabs';
import { Sidebar } from '@/components/Sidebar';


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
      <div className="min-h-screen bg-zinc-50">
      <Sidebar />

      <main className="ml-20 min-h-screen px-10 py-10 transition-all duration-300">

        {loading && <p className="mt-8 text-zinc-500">Loading lesson...</p>}
        {error && <p className="mt-8 text-red-400">{error}</p>}

        {lesson && (
          <>


            <LessonHeader
              lesson={lesson}
              locked={locked}
              missingPrereqs={missingPrereqs}
            />

            <LessonTabs
              activeTab={tab}
              locked={locked}
              onChange={setTab}
            />

            <div className="mt-8">
              {tab === 'learn' && lesson.content && (
                <MarkdownContent content={lesson.content} />
              )}

              {tab === 'quiz' && lesson.quiz && (
                <QuizPanel slug={slug} quiz={lesson.quiz} />
              )}

              {tab === 'lab' && !locked && (
                  <div className="space-y-6">

                    {!sessionId ? (
                      <div className="rounded-2xl border border-zinc-200 bg-white p-10 shadow-sm">

                        <h2 className="text-2xl font-bold text-zinc-900">
                          Linux Lab Environment
                        </h2>

                        <p className="mt-3 text-zinc-600">
                          Launch an isolated Ubuntu container and practice commands in a real
                          Linux environment.
                        </p>

                        {lesson.labTasks && lesson.labTasks.length > 0 && (
                          <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-5">

                            <h3 className="font-semibold text-zinc-900">
                              Lab Tasks
                            </h3>

                            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-zinc-600">
                              {lesson.labTasks.map((task) => (
                                <li key={task}>{task}</li>
                              ))}
                            </ul>

                          </div>
                        )}

                        {labError && (
                          <p className="mt-6 text-sm text-red-500">
                            {labError}
                          </p>
                        )}

                        <button
                          onClick={handleStartLab}
                          disabled={startingLab}
                          className="mt-8 rounded-xl bg-primary-main px-6 py-3 font-semibold text-white transition hover:scale-[1.02] disabled:opacity-50"
                        >
                          {startingLab ? 'Starting Lab...' : 'Start Lab'}
                        </button>

                      </div>
                    ) : (
                      <LabTerminal
                        lessonSlug={slug}
                        sessionId={sessionId}
                        containerId={containerId}
                        onLabComplete={handleLabComplete}
                        onSessionEnd={handleSessionEnd}
                      />
                    )}

                  </div>
                )}

              {tab === 'scenarios' && lesson.scenarios && (
                <ScenariosPanel scenarios={lesson.scenarios} />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  </AuthGuard>
  );
}
