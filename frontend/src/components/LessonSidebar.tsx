'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import type { Lesson } from '@/lib/types';

import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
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

  // All lessons (passed from page.tsx)
  lessons: Lesson[];

  // Current lesson slug
  currentSlug: string;
}

export function LessonSidebar({
  lesson,
  activeTab,
  quizPassed,
  labPassed,
  lessons,
  currentSlug,
}: LessonSidebarProps) {

  const [open, setOpen] = useState(false);

  // Auto open when lesson is finished
  useEffect(() => {
    if (quizPassed && labPassed) {
      setOpen(true);
    }
  }, [quizPassed, labPassed]);

  // -------------------------------------------------
  // Lesson Navigation
  // -------------------------------------------------

  const currentIndex = lessons.findIndex(
    (l) => l.slug === currentSlug
  );

  const previousLesson =
    currentIndex > 0
      ? lessons[currentIndex - 1]
      : null;

  const nextLesson =
    currentIndex >= 0 &&
      currentIndex < lessons.length - 1
      ? lessons[currentIndex + 1]
      : null;

  // -------------------------------------------------
  // Progress
  // -------------------------------------------------

  const progress = [
    {
      title: 'Learn',
      completed: true,
    },
    {
      title: 'Quiz',
      completed: quizPassed,
    },
    {
      title: 'Lab',
      completed: labPassed,
    },
    {
      title: 'Scenarios',
      completed: false, // TODO: backend
    },
  ];
  return (
    <>
      {/* Floating Toggle */}

      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="
            fixed
            bottom-8
            right-8
            z-50

            flex
            h-14
            w-14
            items-center
            justify-center

            rounded-full

            bg-black
            text-white

            shadow-2xl
            transition-all
            duration-300

            hover:scale-110
            active:scale-95
          "
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {/* Overlay */}

      {open && (
        <div
          className="
            fixed
            inset-0
            z-50

            bg-black/10

            backdrop-blur-sm

            transition-all
          "
        >
          {/* Sidebar */}

          <aside
            className="
              absolute

              right-6
              top-6
              bottom-6

              w-[410px]

              overflow-y-auto

              rounded-[34px]

              border
              border-white/30

              bg-white/15

              backdrop-blur-[35px]
              backdrop-saturate-200

              shadow-[0_20px_80px_rgba(0,0,0,0.18)]

              p-7
            "
          >
            {/* Close */}

            <div className="flex items-center justify-between">

              <h2 className="text-xl font-bold text-black">
                Lesson Companion
              </h2>

              <button
                onClick={() => setOpen(false)}
                className="
                  rounded-full

                  border
                  border-white/30

                  bg-white/20

                  p-2

                  transition

                  hover:bg-white/40
                "
              >
                <ChevronRight className="h-5 w-5 text-black" />
              </button>

            </div>

            {/* Progress */}

            <div
              className="
                mt-8

                rounded-3xl

                border
                border-white/25

                bg-white/20

                p-6

                backdrop-blur-2xl
              "
            >
              <h3 className="font-semibold text-black">
                Lesson Progress
              </h3>

              <div className="mt-5 space-y-4">

                {progress.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center gap-3"
                  >
                    {item.completed ? (
                      <CheckCircle2
                        className="h-5 w-5 text-green-600"
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 text-zinc-500"
                      />
                    )}

                    <span className="text-sm font-medium text-black">
                      {item.title}
                    </span>
                  </div>
                ))}

              </div>
            </div>
            {/* Lesson Feedback */}

            <div
              className="
                mt-6
                rounded-3xl
                border
                border-white/25
                bg-white/20
                p-6
                backdrop-blur-2xl
              "
            >
              <h3 className="font-semibold text-black">
                Feedback
              </h3>

              <p className="mt-2 text-sm text-zinc-700">
                How useful was this lesson?
              </p>

              <div className="mt-5 flex items-center justify-between">

                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    className="
                      rounded-xl
                      p-2
                      transition
                      hover:scale-110
                    "
                  >
                    <Star
                      className="
                        h-6
                        w-6
                        text-black
                      "
                    />
                  </button>
                ))}

              </div>

              {/* TODO:
                  Connect feedback API when backend supports
                  lesson ratings.
              */}

            </div>

            {/* Objectives */}

            <div
              className="
                mt-6
                rounded-3xl
                border
                border-white/25
                bg-white/20
                p-6
                backdrop-blur-2xl
              "
            >
              <div className="flex items-center gap-2">

                <Goal className="h-5 w-5 text-black" />

                <h3 className="font-semibold text-black">
                  Objectives
                </h3>

              </div>

              <div className="mt-5 space-y-4">

                {(lesson.learningObjectives ?? []).length > 0 ? (

                  lesson.learningObjectives!.map((objective) => (

                    <div
                      key={objective}
                      className="flex items-start gap-3"
                    >
                      <CheckCircle2
                        className="
                          mt-0.5
                          h-5
                          w-5
                          text-green-600
                        "
                      />

                      <p className="text-sm text-zinc-800">
                        {objective}
                      </p>

                    </div>

                  ))

                ) : (

                  <p className="text-sm text-zinc-600">
                    Objectives will be available soon.
                  </p>

                )}

              </div>

            </div>

            {/* Next Lesson Requirements */}

            <div
              className="
                mt-6
                rounded-3xl
                border
                border-white/25
                bg-white/20
                p-6
                backdrop-blur-2xl
              "
            >
              <h3 className="font-semibold text-black">
                Next Lesson Prerequisites
              </h3>

              <div className="mt-5 space-y-4">

                <div className="flex items-center gap-3">

                  {quizPassed ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-zinc-500" />
                  )}

                  <span className="text-sm text-black">
                    Pass Quiz (80%+)
                  </span>

                </div>

                <div className="flex items-center gap-3">

                  {labPassed ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-zinc-500" />
                  )}

                  <span className="text-sm text-black">
                    Pass Lab (80%+)
                  </span>

                </div>

                {/* TODO:
                    Add prerequisite lessons from backend
                    once lesson dependency API is available.
                */}

              </div>

            </div>

            {/* Navigation */}

            <div className="mt-6 grid grid-cols-2 gap-4">

              {previousLesson ? (

                <Link
                  href={`/lessons/${previousLesson.slug}`}
                  className="
                    rounded-2xl
                    border
                    border-white/25
                    bg-white/20
                    p-5
                    backdrop-blur-xl
                    transition
                    hover:bg-white/30
                  "
                >
                  <p className="text-xs uppercase text-zinc-600">
                    Previous
                  </p>

                  <p className="mt-2 font-semibold text-black">
                    {previousLesson.title}
                  </p>
                </Link>

              ) : (

                <div
                  className="
                    rounded-2xl
                    border
                    border-dashed
                    border-white/20
                    p-5
                    opacity-50
                  "
                >
                  <p className="text-sm text-zinc-600">
                    First Lesson
                  </p>
                </div>

              )}

              {nextLesson ? (

                <Link
                  href={`/lessons/${nextLesson.slug}`}
                  className="
                    rounded-2xl
                    border
                    border-white/25
                    bg-white/20
                    p-5
                    text-right
                    backdrop-blur-xl
                    transition
                    hover:bg-white/30
                  "
                >
                  <p className="text-xs uppercase text-zinc-600">
                    Next
                  </p>

                  <p className="mt-2 font-semibold text-black">
                    {nextLesson.title}
                  </p>
                </Link>

              ) : (

                <div
                  className="
                    rounded-2xl
                    border
                    border-dashed
                    border-white/20
                    p-5
                    text-right
                    opacity-50
                  "
                >
                  <p className="text-sm text-zinc-600">
                    Last Lesson
                  </p>
                </div>

              )}

            </div>

          </aside>

        </div>
      )}

    </>
  );
}