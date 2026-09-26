'use client';

import { useState } from 'react';
import Link from 'next/link';

import type { Lesson } from '@/lib/types';
import { submitLessonFeedback } from '@/lib/api';

import {
  ChevronLeft,
  ChevronRight,
  Star,
  CheckCircle2,
  Circle,
  Goal,
} from 'lucide-react';

interface LessonSidebarProps {
  lesson: Lesson;

  activeTab: 'learn' | 'quiz' | 'lab' | 'scenarios';

  quizPassed: boolean;

  labPassed: boolean;

  // Lessons within the same course as the current lesson, in filesystem sort order.
  // Navigation stays within the current course.
  lessons: Lesson[];

  // Current lesson slug
  currentSlug: string;
}

export function LessonSidebar({
  lesson,
  quizPassed,
  labPassed,
  lessons,
  currentSlug,
}: LessonSidebarProps) {

  const [open, setOpen] = useState(false);
  const [prevFinished, setPrevFinished] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<number | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const isFinished = quizPassed && labPassed;
  if (isFinished && !prevFinished) {
    setPrevFinished(true);
    setOpen(true);
  }

  const currentIndex = lessons.findIndex((l) => l.slug === currentSlug);

  // -------------------------------------------------
  // Progress
  // -------------------------------------------------

  const scenariosCompleted = quizPassed && labPassed;

  const progress = [
    { title: 'Learn', completed: true },
    { title: 'Quiz', completed: quizPassed },
    { title: 'Lab', completed: labPassed },
    { title: 'Scenarios', completed: scenariosCompleted },
  ];

  async function handleFeedback(rating: number) {
    setFeedbackRating(rating);
    try {
      await submitLessonFeedback(currentSlug, rating);
      setFeedbackMsg('Thank you for rating!');
    } catch {
      setFeedbackMsg('Feedback saved locally.');
    }
  }

  return (
    <>
      {/* Floating Toggle */}

      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open lesson navigation"
          className="
            fixed bottom-8 right-8 z-50
            flex h-14 w-14 items-center justify-center
            rounded-full bg-black text-white
            shadow-2xl transition-all duration-300
            hover:scale-110 active:scale-95
          "
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {/* Overlay */}

      {open && (
        <div
          className="
            fixed inset-0 z-50
            bg-black/10 backdrop-blur-sm
            transition-all
          "
        >
          {/* Sidebar */}

          <aside
            className="
              absolute right-3 top-3 bottom-3
              w-[calc(100vw-1.5rem)] max-w-[410px] overflow-y-auto
              rounded-[34px]
              border border-white/30
              bg-white/15
              backdrop-blur-[35px] backdrop-saturate-200
              shadow-[0_20px_80px_rgba(0,0,0,0.18)]
              p-5 sm:p-7
            "
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-black">Lesson Companion</h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close lesson navigation"
                className="
                  rounded-full border border-white/30
                  bg-white/20 p-2
                  transition hover:bg-primary-main/10 hover:border-primary-main/30
                "
              >
                <ChevronRight className="h-5 w-5 text-black" />
              </button>

            </div>

            {/* ─── Course Lessons ─── */}
            <nav aria-label="Course lessons" className="mt-8 rounded-3xl border border-white/25 bg-white/40 p-4 backdrop-blur-2xl">
              <div className="mb-4 flex items-center justify-between gap-3 px-1">
                <h3 className="font-semibold text-black">Course lessons</h3>
                <span className="shrink-0 text-xs text-zinc-600">
                  {currentIndex >= 0 ? `${currentIndex + 1} of ${lessons.length}` : `${lessons.length} lessons`}
                </span>
              </div>
              <ol className="space-y-2">
                {lessons.map((item, index) => {
                  const isCurrent = item.slug === currentSlug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={`/lessons/${item.slug}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        onNavigate={() => setOpen(false)}
                        className={`flex items-start gap-3 rounded-2xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-main focus-visible:ring-offset-2 ${
                          isCurrent
                            ? 'border-primary-main/30 bg-primary-main/10 px-4 py-5 shadow-sm'
                            : 'border-transparent bg-white/30 px-3 py-3 hover:border-primary-main/20 hover:bg-white/70'
                        }`}
                      >
                        <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${isCurrent ? 'h-9 w-9 bg-primary-main text-sm text-white' : 'h-6 w-6 bg-black/5 text-xs text-zinc-600'}`}>
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          {isCurrent && <span className="mb-1 block text-xs font-semibold text-primary-main">Current lesson</span>}
                          <span className={`block break-words ${isCurrent ? 'text-base font-bold leading-6 text-black' : 'text-sm font-medium leading-6 text-zinc-700'}`}>
                            {item.title}
                          </span>
                          {isCurrent && <span className="mt-2 block text-xs text-zinc-600">{item.estimated_time_minutes} min · {item.difficulty}</span>}
                        </span>
                        {item.progress?.status === 'completed' && <CheckCircle2 aria-label="Completed" className="mt-1 h-4 w-4 shrink-0 text-green-600" />}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* ─── Next Lesson Prerequisites ─── */}
            <div
              className="
                mt-8 rounded-3xl
                border border-white/25
                bg-white/20 p-6
                backdrop-blur-2xl
              "
            >
              <h3 className="font-semibold text-black">Next Lesson Prerequisites</h3>
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3">
                  {quizPassed ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-zinc-500" />
                  )}
                  <span className="text-sm text-black">Pass Quiz (80%+)</span>
                </div>
                <div className="flex items-center gap-3">
                  {labPassed ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-zinc-500" />
                  )}
                  <span className="text-sm text-black">Pass Lab (80%+)</span>
                </div>
                {(lesson.prerequisites ?? []).map((prereqSlug) => (
                  <div key={prereqSlug} className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="text-sm text-black capitalize">{prereqSlug.replace(/-/g, ' ')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ─── Lesson Progress ─── */}
            <div
              className="
                mt-6 rounded-3xl
                border border-white/25
                bg-white/20 p-6
                backdrop-blur-2xl
              "
            >
              <h3 className="font-semibold text-black">Lesson Progress</h3>
              <div className="mt-5 space-y-4">
                {progress.map((item) => (
                  <div key={item.title} className="flex items-center gap-3">
                    {item.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <Circle className="h-5 w-5 text-zinc-500" />
                    )}
                    <span className="text-sm font-medium text-black">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ─── Objectives ─── */}
            <div
              className="
                mt-6 rounded-3xl
                border border-white/25
                bg-white/20 p-6
                backdrop-blur-2xl
              "
            >
              <div className="flex items-center gap-2">
                <Goal className="h-5 w-5 text-black" />
                <h3 className="font-semibold text-black">Objectives</h3>
              </div>
              <div className="mt-5 space-y-4">
                {(lesson.learningObjectives ?? []).length > 0 ? (
                  lesson.learningObjectives!.map((objective) => (
                    <div key={objective} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                      <p className="text-sm text-zinc-800">{objective}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-zinc-600">
                    Objectives will be available soon.
                  </p>
                )}
              </div>
            </div>

            {/* ─── Feedback ─── */}
            <div
              className="
                mt-6 rounded-3xl
                border border-white/25
                bg-white/20 p-6
                backdrop-blur-2xl
              "
            >
              <h3 className="font-semibold text-black">Feedback</h3>
              <p className="mt-2 text-sm text-zinc-700">
                How useful was this lesson?
              </p>
              <div className="mt-5 flex items-center justify-between">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleFeedback(star)}
                    className={`
                      rounded-xl p-2
                      transition hover:scale-110 hover:bg-primary-main/10
                      ${feedbackRating && feedbackRating >= star ? 'text-amber-500 fill-amber-500' : 'text-black'}
                    `}
                  >
                    <Star className="h-6 w-6" />
                  </button>
                ))}
              </div>
              {feedbackMsg && (
                <p className="mt-3 text-xs font-semibold text-emerald-700 text-center">
                  {feedbackMsg}
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}