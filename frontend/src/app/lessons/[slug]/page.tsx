'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/auth-context';
import { LabCredentialsNotice } from '@/components/terminal/LabCredentialsNotice';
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
import { ArrowRight, CheckCircle2, Lock, Smartphone } from 'lucide-react';

type Tab = 'learn' | 'quiz' | 'lab' | 'scenarios';

function GuestLockPanel({
  title,
  description,
  slug,
  tab,
}: {
  title: string;
  description: string;
  slug: string;
  tab: string;
}) {
  const loginUrl = `/login?redirect=${encodeURIComponent(`/lessons/${slug}?tab=${tab}`)}`;
  const registerUrl = `/register?redirect=${encodeURIComponent(`/lessons/${slug}?tab=${tab}`)}`;

  return (
    <div className="mt-8 overflow-hidden rounded-3xl border border-zinc-200 bg-white p-10 text-center shadow-md">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
        <Lock className="h-8 w-8" />
      </div>
      <h3 className="mt-6 text-2xl font-bold text-zinc-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-zinc-600">{description}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href={loginUrl}
          className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-6 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-0.5"
        >
          Sign In to Unlock
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href={registerUrl}
          className="rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-3 font-semibold text-zinc-700 transition hover:bg-zinc-100"
        >
          Create Free Account
        </Link>
      </div>
    </div>
  );
}

function ActivityLockPanel({ prerequisites, lessons, activity, isGuest, slug, tab }: {
  prerequisites: string[];
  lessons: Lesson[];
  activity: string;
  isGuest: boolean;
  slug: string;
  tab: Tab;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white px-6 py-10 text-center shadow-md sm:p-10">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
        <Lock className="h-8 w-8" aria-hidden="true" />
      </div>
      <h2 className="mt-6 text-2xl font-bold text-zinc-900">{activity} Locked</h2>
      <p className="mx-auto mt-3 max-w-2xl leading-7 text-zinc-600">
        Pass the quiz and complete the lab in each prerequisite lesson to unlock this activity. You can continue reading all lesson notes.
      </p>
      <ul className="mt-6 flex flex-wrap justify-center gap-3">
        {prerequisites.map((prerequisite) => (
          <li key={prerequisite}>
            <Link className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 font-semibold text-primary-main transition hover:border-primary-main/40 hover:bg-primary-main/5" href={`/lessons/${prerequisite}`}>
              {lessons.find((lesson) => lesson.slug === prerequisite)?.title ?? prerequisite.replace(/^lesson-\d+-/, '').replaceAll('-', ' ')}
            </Link>
          </li>
        ))}
      </ul>
      {isGuest && (
        <Link className="mt-6 inline-flex rounded-2xl bg-primary-main px-6 py-3 font-semibold text-white" href={`/login?redirect=${encodeURIComponent(`/lessons/${slug}?tab=${tab}`)}`}>
          Sign In to Continue
        </Link>
      )}
    </section>
  );
}

function MobileLabLockPanel() {
  return (
    <div className="mt-8 overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 text-center shadow-md sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
        <Smartphone className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-xl font-bold text-zinc-900 sm:text-2xl">Labs are available on desktop</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-zinc-600 sm:text-base">
        Interactive terminal labs are locked on mobile screens. Open this lesson on a desktop or laptop to launch the lab safely.
      </p>
    </div>
  );
}

function LessonPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const { user, loading: authLoading } = useAuth();
  const isGuest = !user;

  const initialTab = (searchParams.get('tab') as Tab) || 'learn';
  const [tab, setTab] = useState<Tab>(initialTab);

  const handleTabChange = (nextTab: Tab) => {
    setTab(nextTab);
  };

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [courseLessons, setCourseLessons] = useState<Lesson[]>([]);
  const [locked, setLocked] = useState(false);
  const [missingPrereqs, setMissingPrereqs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [containerId, setContainerId] = useState<string | null>(null);
  const [startingLab, setStartingLab] = useState(false);
  const [labError, setLabError] = useState('');
  const [quizPassed, setQuizPassed] = useState(false);
  const [labPassed, setLabPassed] = useState(false);
  // Per-task validation results — updated after every validate attempt so
  // both the Lab Objectives panel and Scenarios tab show live checkmarks.
  const [completedTasks, setCompletedTasks] = useState<ValidationTask[]>([]);
  const [toast, setToast] = useState<XpToastNotification | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const triggerXpToast = (amount: number, title: string, subtitle?: string) => {
    setToast({
      id: Date.now().toString(),
      amount,
      title,
      subtitle,
    });
  };

  const isMounted = useRef(true);
  const loadVersion = useRef(0);

  const loadLesson = useCallback(async () => {
    if (!isMounted.current) return;
    const version = ++loadVersion.current;
    setLoading(true);
    setError('');
    setLesson(null);
    setSessionId(null);
    setContainerId(null);
    setCompletedTasks([]);
    try {
      const prereqData = await checkPrerequisites(slug);
      if (!isMounted.current || version !== loadVersion.current) return;
      setLocked(!prereqData.canAccess);
      setMissingPrereqs(prereqData.missingPrerequisites);
      const [lessonData, coursesData, activeLabData] = await Promise.all([
        fetchLesson(slug),
        fetchCourses(),
        user && prereqData.canAccess ? fetchActiveLab(slug) : Promise.resolve({ active: false, session: null }),
      ]);
      if (!isMounted.current || version !== loadVersion.current) return;
      setLesson(lessonData);

      // Find the course this lesson belongs to and use its ordered lesson list
      // so prev/next navigation stays within the same course, in filesystem order.
      const currentCourse: CourseSummary | undefined = coursesData.find(
        (c) => c.slug === lessonData.courseSlug
      );
      setCourseLessons(currentCourse?.lessons ?? [lessonData]);

      setLocked(!prereqData.canAccess);
      setMissingPrereqs(prereqData.missingPrerequisites);

      setQuizPassed(lessonData.progress?.quiz_passed === true);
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
      if (isMounted.current && version === loadVersion.current) setError('Failed to load lesson');
    } finally {
      if (isMounted.current && version === loadVersion.current) setLoading(false);
    }
  }, [slug, user]);

  useEffect(() => {
    isMounted.current = true;
    (async () => {
      if (!authLoading) await loadLesson();
    })();
    return () => {
      isMounted.current = false;
      // Invalidate pending requests when the lesson or signed-in user changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      loadVersion.current++;
    };
  }, [loadLesson, authLoading, user?.id]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const updateMobile = () => setIsMobile(mediaQuery.matches);
    updateMobile();
    mediaQuery.addEventListener('change', updateMobile);
    return () => mediaQuery.removeEventListener('change', updateMobile);
  }, []);

  const handleStartLab = async () => {
    if (isMobile) return;
    setCompletedTasks([]);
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

  const handleSessionEnd = useCallback(() => {
    setSessionId(null);
    setContainerId(null);
  }, []);

  // Safely access labTasks
  const labTasks = lesson?.labTasks ?? [];

  // Standard validators use T1..Tn in the same order as metadata.labTasks.
  const isTaskDone = (index: number) =>
    completedTasks.some((task) => task.id === `T${index + 1}` && task.passed);

  return (
    <div className="min-h-screen bg-zinc-50">
      <Sidebar />

      <main className="ml-0 min-h-screen px-4 py-20 sm:px-6 sm:py-10 md:ml-20 md:px-10">
        {loading && <p className="mt-8 text-zinc-500">Loading lesson...</p>}
        {error && <p className="mt-8 text-red-400">{error}</p>}

        {!loading && !error && lesson && (
          <>
            <LessonHeader
              lesson={lesson}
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

            <LessonTabs activeTab={tab} locked={locked} isGuest={isGuest} onChange={handleTabChange} />

            <div className="mt-8">
              {tab === 'learn' && lesson.content && (
                <MarkdownContent content={lesson.content} />
              )}

              {tab === 'quiz' && (
                locked ? <ActivityLockPanel prerequisites={missingPrereqs} lessons={courseLessons} activity="Quiz" isGuest={isGuest} slug={slug} tab={tab} /> : isMobile ? (
                  <MobileLabLockPanel />
                ) : isGuest ? (
                  <GuestLockPanel
                    title="Sign In to Access Quiz"
                    description="Verify your understanding with interactive quizzes and earn XP points by signing in to your account."
                    slug={slug}
                    tab="quiz"
                  />
                ) : lesson.quiz ? (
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
                ) : null
              )}

              {tab === 'lab' && (
                locked ? <ActivityLockPanel prerequisites={missingPrereqs} lessons={courseLessons} activity="Lab" isGuest={isGuest} slug={slug} tab={tab} /> : isMobile ? (
                  <MobileLabLockPanel />
                ) : isGuest ? (
                  <GuestLockPanel
                    title="Sign In to Launch Interactive Lab"
                    description="Access real, isolated Linux and DevOps container terminals to practice commands directly in your browser."
                    slug={slug}
                    tab="lab"
                  />
                ) : !locked && !sessionId ? (
                  <div className="space-y-8">
                    <section className="overflow-hidden rounded-[32px] border border-white/20 bg-white/60 shadow-xl backdrop-blur-3xl">
                      <div className="border-b border-zinc-200/70 px-8 py-6">
                        <h3 className="text-2xl font-bold text-zinc-900">
                          Lab Objectives
                        </h3>
                        <p className="mt-2 text-sm text-zinc-600">
                          Review tasks below then start the interactive terminal session.
                        </p>
                      </div>
                      <div className="p-8">
                        <LabCredentialsNotice credentials={lesson.labCredentials} />
                        {labTasks.length > 0 ? (
                          labTasks.map((task, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-4 rounded-2xl border border-zinc-200 bg-white/70 p-5 backdrop-blur-xl"
                            >
                              {isTaskDone(i) ? (
                                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-500" />
                              ) : (
                                <div className="mt-1 h-5 w-5 shrink-0 rounded-md border-2 border-primary-main" />
                              )}
                              <p className={`text-sm leading-7 ${isTaskDone(i) ? 'text-emerald-700 line-through' : 'text-zinc-700'}`}>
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
                ) : null)}

              {!isGuest && !locked && sessionId && (
                <div className={tab === 'lab' ? 'space-y-8' : 'hidden'}>
                  <div className="grid min-h-[36rem] grid-cols-1 gap-6 md:h-[calc(100vh-14rem)] md:grid-cols-12">
                    <section className="min-h-[20rem] overflow-hidden rounded-[28px] border border-white/20 bg-white/60 shadow-xl backdrop-blur-3xl md:col-span-4">
                      <div className="border-b border-zinc-200/70 px-5 py-5 md:px-7 md:py-6">
                        <h3 className="text-xl font-bold text-zinc-900">
                          Lab Objectives
                        </h3>
                        <p className="mt-2 text-sm text-zinc-600">
                          Complete every task before validating your solution.
                        </p>
                      </div>
                      <div className="h-[calc(100%-92px)] overflow-y-auto p-4 md:p-6">
                        <LabCredentialsNotice credentials={lesson.labCredentials} />
                        {labTasks.length > 0 ? (
                          <div className="space-y-4">
                            {labTasks.map((task, i) => (
                              <div
                                key={i}
                                className={`flex items-start gap-4 rounded-2xl border p-5 shadow-sm transition-all duration-200 ${isTaskDone(i)
                                    ? 'border-emerald-300 bg-emerald-50/60 hover:border-emerald-400'
                                    : 'border-zinc-200 bg-white/70 hover:border-primary-main/20 hover:shadow-md'
                                  }`}
                              >
                                {isTaskDone(i) ? (
                                  <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-500" />
                                ) : (
                                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-primary-main">
                                    <span className="text-xs font-bold text-primary-main">
                                      {i + 1}
                                    </span>
                                  </div>
                                )}
                                <p className={`text-sm leading-7 ${isTaskDone(i) ? 'text-emerald-700 line-through' : 'text-zinc-700'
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
                    <section className="min-h-[24rem] overflow-hidden rounded-[28px] border border-white/20 bg-white/50 shadow-xl backdrop-blur-3xl md:col-span-8">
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

              {tab === 'scenarios' && (
                locked ? <ActivityLockPanel prerequisites={missingPrereqs} lessons={courseLessons} activity="Scenarios" isGuest={isGuest} slug={slug} tab={tab} /> : isGuest ? (
                  <GuestLockPanel
                    title="Sign In to Access Real-World Scenarios"
                    description="Practice real incident debugging and interview scenarios by signing in to your account."
                    slug={slug}
                    tab="scenarios"
                  />
                ) : lesson.scenarios ? (
                  <div className="space-y-8">
                    <ScenariosPanel
                      scenarios={lesson.scenarios}
                      completedTasks={completedTasks}
                      xpReward={lesson.xp?.scenario}
                    />
                  </div>
                ) : null
              )}
            </div>
          </>
        )}
      </main>
      <XpToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default function LessonPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-50 flex items-center justify-center text-zinc-500">Loading...</div>}>
      <LessonPageContent />
    </Suspense>
  );
}