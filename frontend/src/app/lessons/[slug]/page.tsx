'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { AuthGuard } from '@/components/AuthGuard';
import dynamic from 'next/dynamic';
import { LessonSidebar } from '@/components/LessonSidebar';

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
  fetchActiveLab,
  fetchLesson,
  fetchCourses,
  startLab,
} from '@/lib/api';
import type { CourseSummary, Lesson, ValidationTask } from '@/lib/types';

import { LessonHeader } from '@/components/LessonHeader';
import { LessonTabs } from '@/components/LessonTabs';
import { Sidebar } from '@/components/Sidebar';
import { XpToast, type XpToastNotification } from '@/components/XpToast';
import { CheckCircle2 } from 'lucide-react';

type Tab = 'learn' | 'quiz' | 'lab' | 'scenarios';

export default function LessonPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [courseLessons, setCourseLessons] = useState<Lesson[]>([]);
  const [locked, setLocked] = useState(false);
  const [missingPrereqs, setMissingPrereqs] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('learn');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [containerId, setContainerId] = useState<string | null>(null);
  const [startingLab, setStartingLab] = useState(false);
  const [labError, setLabError] = useState('');
  // TODO:
  // Replace these with actual quiz/lab scores from backend.
  // Auto-open sidebar when score >= 80.
  const [quizPassed, setQuizPassed] = useState(false);
  const [labPassed, setLabPassed] = useState(false);
  // Per-task validation results — updated after every validate attempt so
  // both the Lab Objectives panel and Scenarios tab show live checkmarks.
  const [completedTasks, setCompletedTasks] = useState<ValidationTask[]>([]);
  const [toast, setToast] = useState<XpToastNotification | null>(null);

  const triggerXpToast = (amount: number, title: string, subtitle?: string) => {
    setToast({
      id: Date.now().toString(),
      amount,
      title,
      subtitle,
    });
  };

  const isMounted = useRef(true);

  const loadLesson = useCallback(async () => {
    if (!isMounted.current) return;
    setLoading(true);
    setError('');
    try {
      const [lessonData, prereqData, coursesData, activeLabData] = await Promise.all([
        fetchLesson(slug),
        checkPrerequisites(slug),
        fetchCourses(),
        fetchActiveLab(slug),
      ]);
      if (!isMounted.current) return;
      setLesson(lessonData);

      // Find the course this lesson belongs to and use its ordered lesson list
      // so prev/next navigation stays within the same course, in filesystem order.
      const currentCourse: CourseSummary | undefined = coursesData.find(
        (c) => c.slug === lessonData.courseSlug
      );
      setCourseLessons(currentCourse?.lessons ?? [lessonData]);

      setLocked(!prereqData.canAccess);
      setMissingPrereqs(prereqData.missingPrerequisites);

      setQuizPassed(lessonData.progress?.score != null ? lessonData.progress.score >= 80 : false);
      setLabPassed(lessonData.progress?.status === 'completed');

      if (activeLabData.active && activeLabData.session) {
        setSessionId(activeLabData.session.sessionId);
        setContainerId(activeLabData.session.containerId);
        setTab('lab');
      } else {
        setSessionId(null);
        setContainerId(null);
      }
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

  const handleLabComplete = useCallback(async (mode: 'standard' | 'challenge' = 'standard') => {
    await loadLesson(); // reload the current lesson to update progress

    if (mode === 'challenge') {
      triggerXpToast(lesson?.xp?.scenario ?? 100, 'Challenge Cleared!', 'DevOps Scenario');
    } else {
      triggerXpToast(lesson?.xp?.lab ?? 50, 'Lab Completed!', 'Hands-on Practice');
    }
  }, [loadLesson, lesson]);

  const handleSessionEnd = () => {
    setSessionId(null);
    setContainerId(null);
  };

  // Safely access labTasks
  const labTasks = lesson?.labTasks ?? [];

  /**
   * Returns true when a task string has a matching ValidationTask that passed.
   * Uses a case-insensitive substring match so minor whitespace/punctuation
   * differences between the lesson JSON and the validator output don't break it.
   */
  const isTaskDone = (task: string) =>
    completedTasks.some(
      (t) =>
        t.passed &&
        (t.description.toLowerCase().includes(task.toLowerCase()) ||
          task.toLowerCase().includes(t.description.toLowerCase()))
    );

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
                activeTab={tab}
              />

              <LessonSidebar
                lessons={courseLessons}
                lesson={lesson}
                currentSlug={slug}
                activeTab={tab}
                quizPassed={quizPassed}
                labPassed={labPassed}
              />

              <LessonTabs activeTab={tab} locked={locked} onChange={setTab} />

              <div className="mt-8">
                {tab === 'learn' && lesson.content && (
                  <MarkdownContent content={lesson.content} />
                )}

                {tab === 'quiz' && lesson.quiz && (
                  <QuizPanel
                    slug={slug}
                    quiz={lesson.quiz}
                    xpReward={lesson.xp?.quiz}
                    onComplete={(score) => {
                      const passed = score >= 80;
                      setQuizPassed(passed);
                      if (passed) {
                        triggerXpToast(lesson.xp?.quiz ?? 30, 'Quiz Passed!', 'Knowledge Verified');
                      }
                    }}
                  />
                )}

                {tab === 'lab' && !locked && !sessionId && (
                  <div className="space-y-8">
                    {/* ── Lab NOT started – start UI ── */}
                    <section className="overflow-hidden rounded-[32px] border border-white/20 bg-white/60 shadow-xl backdrop-blur-3xl">

                      <div className="border-b border-zinc-200/70 px-8 py-6">

                        <h3 className="text-2xl font-bold text-zinc-900">
                          Lab Objectives
                        </h3>

                        <p className="mt-2 text-zinc-600">
                          Finish every objective before validating your solution.
                        </p>

                      </div>

                      <div className="space-y-4 p-8">

                        {labTasks.length > 0 ? (

                          labTasks.map((task) => (

                            <div
                              key={task}
                              className="flex items-start gap-4 rounded-2xl border border-zinc-200 bg-white/70 p-5 backdrop-blur-xl"
                            >

                              {isTaskDone(task) ? (
                                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-500" />
                              ) : (
                                <div className="mt-1 h-5 w-5 shrink-0 rounded-md border-2 border-primary-main" />
                              )}

                              <p className={`text-sm leading-7 ${isTaskDone(task) ? 'text-emerald-700 line-through' : 'text-zinc-700'}`}>
                                {task}
                              </p>

                            </div>

                          ))

                        ) : (

                          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-8 text-center text-zinc-500">

                            No lab tasks found.

                          </div>

                        )}

                        {labError && (

                          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-600">

                            {labError}

                          </div>

                        )}

                        <button
                          onClick={handleStartLab}
                          disabled={startingLab}
                          className="mt-4 rounded-2xl bg-primary-main px-8 py-4 font-semibold text-white transition hover:scale-[1.02] disabled:opacity-50"
                        >
                          {startingLab
                            ? 'Launching Container...'
                            : 'Start Interactive Lab'}
                        </button>

                      </div>

                    </section>
                  </div>
                )}

                {/*
                  IMPORTANT: this block is NOT gated on `tab === 'lab'` anymore.
                  It stays mounted for the entire time a lab session is active —
                  switching tabs only toggles visibility via the `hidden` class.
                  Previously this whole tree unmounted when you left the Lab tab,
                  which destroyed the xterm instance + socket every time and
                  recreated them on return, causing the wrapping/overlap bug
                  (fresh terminal state vs. the shell's PTY, which doesn't reset).
                */}
                {!locked && sessionId && (
                  <div className={tab === 'lab' ? 'space-y-8' : 'hidden'}>
                    <div className="grid h-[calc(100vh-14rem)] grid-cols-12 gap-6">
                      {/* Left – Lab Tasks */}
                      <section className="col-span-4 overflow-hidden rounded-[28px] border border-white/20 bg-white/60 shadow-xl backdrop-blur-3xl">

                        {/* Header */}

                        <div className="border-b border-zinc-200/70 px-7 py-6">

                          <h3 className="text-xl font-bold text-zinc-900">
                            Lab Objectives
                          </h3>

                          <p className="mt-2 text-sm text-zinc-600">
                            Complete every task before validating your solution.
                          </p>

                        </div>

                        {/* Tasks */}

                        <div className="h-[calc(100%-92px)] overflow-y-auto p-6">

                          {labTasks.length > 0 ? (

                            <div className="space-y-4">

                              {labTasks.map((task, i) => (

                                <div
                                  key={i}
                                  className={`flex items-start gap-4 rounded-2xl border p-5 shadow-sm transition-all duration-200 ${
                                    isTaskDone(task)
                                      ? 'border-emerald-300 bg-emerald-50/60 hover:border-emerald-400'
                                      : 'border-zinc-200 bg-white/70 hover:border-primary-main/20 hover:shadow-md'
                                  }`}
                                >

                                  {isTaskDone(task) ? (
                                    <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-500" />
                                  ) : (
                                    <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-primary-main">
                                      <span className="text-xs font-bold text-primary-main">
                                        {i + 1}
                                      </span>
                                    </div>
                                  )}

                                  <p className={`text-sm leading-7 ${
                                    isTaskDone(task) ? 'text-emerald-700 line-through' : 'text-zinc-700'
                                  }`}>
                                    {task}
                                  </p>

                                </div>

                              ))}

                            </div>

                          ) : (

                            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/60">

                              <p className="text-sm text-zinc-500">
                                No lab tasks available.
                              </p>

                            </div>

                          )}

                        </div>

                      </section>

                      {/* Right – Terminal */}
                      <section className="col-span-8 overflow-hidden rounded-[28px] border border-white/20 bg-white/50 shadow-xl backdrop-blur-3xl">
                        <LabTerminal
                          lessonSlug={slug}
                          sessionId={sessionId}
                          containerId={containerId}
                          active={tab === 'lab'}
                          onLabComplete={(mode) => {
                            setLabPassed(true);
                            handleLabComplete(mode);
                          }}
                          onTasksUpdate={setCompletedTasks}
                          onSessionEnd={handleSessionEnd}
                        />
                      </section>
                    </div>
                  </div>
                )}

                {tab === 'scenarios' && lesson.scenarios && (
                  <div className="space-y-8">
                    {/* ------------------------------------------------------------ */}
                    {/* Scenarios */}
                    {/* ------------------------------------------------------------ */}

                    <ScenariosPanel
                      scenarios={lesson.scenarios}
                      completedTasks={completedTasks}
                      xpReward={lesson.xp?.scenario}
                    />

                  </div>
                )}
              </div>
            </>
          )}
        </main>
        <XpToast toast={toast} onClose={() => setToast(null)} />
      </div>
    </AuthGuard>
  );
}