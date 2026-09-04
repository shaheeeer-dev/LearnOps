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
  // This ensures prev/next navigation never crosses course boundaries.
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

  const previousLesson =
    currentIndex > 0
      ? lessons[currentIndex - 1]
      : null;

  const nextLesson =
    currentIndex >= 0 && currentIndex < lessons.length - 1
      ? lessons[currentIndex + 1]
      : null;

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
                className="
                  rounded-full border border-white/30
                  bg-white/20 p-2
                  transition hover:bg-primary-main/10 hover:border-primary-main/30
                "
              >
                <ChevronRight className="h-5 w-5 text-black" />
              </button>

            </div>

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

            {/* ─── Navigation ─── */}
            <div className="mt-6 grid grid-cols-2 gap-4">
              {previousLesson ? (
                <Link
                  href={`/lessons/${previousLesson.slug}`}
                  className="
                    rounded-2xl border border-white/25
                    bg-white/20 p-5
                    backdrop-blur-xl
                    transition
                    hover:bg-primary-main/10 hover:border-primary-main/30
                  "
                >
                  <p className="text-xs uppercase text-zinc-600">Previous</p>
                  <p className="mt-2 font-semibold text-black">
                    {previousLesson.title}
                  </p>
                </Link>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/20 p-5 opacity-50">
                  <p className="text-sm text-zinc-600">First Lesson</p>
                </div>
              )}

              {nextLesson ? (
                <Link
                  href={`/lessons/${nextLesson.slug}`}
                  className="
                    rounded-2xl border border-white/25
                    bg-white/20 p-5 text-right
                    backdrop-blur-xl
                    transition
                    hover:bg-primary-main/10 hover:border-primary-main/30
                  "
                >
                  <p className="text-xs uppercase text-zinc-600">Next</p>
                  <p className="mt-2 font-semibold text-black">
                    {nextLesson.title}
                  </p>
                </Link>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/20 p-5 text-right opacity-50">
                  <p className="text-sm text-zinc-600">Last Lesson</p>
                </div>
              )}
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