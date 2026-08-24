'use client';

import { useState } from 'react';
import type { Scenarios, ValidationTask } from '@/lib/types';
import { submitScenarioFeedback } from '@/lib/api';
import {
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  CircleCheckBig,
  MessageSquareQuote,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface ScenariosPanelProps {
  scenarios: Scenarios;
  /**
   * Per-task results from the most recent lab validation run.
   * Used to show live checkmarks on the Challenge Lab objectives.
   */
  completedTasks?: ValidationTask[];
  xpReward?: number;
  lessonSlug?: string;
}

export function ScenariosPanel({
  scenarios,
  completedTasks = [],
  xpReward = 100,
  lessonSlug = 'current-lesson',
}: ScenariosPanelProps) {
  const {
    interviewQuestions,
    realWorldScenario,
    challengeLab,
  } = scenarios;

  const [openQuestion, setOpenQuestion] = useState<string | null>(
    interviewQuestions[0]?.id ?? null
  );
  const [isRootCauseOpen, setIsRootCauseOpen] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  async function handleScenarioFeedback(type: 'helpful' | 'needs_improvement') {
    setFeedbackGiven(type);
    try {
      await submitScenarioFeedback(lessonSlug, realWorldScenario.title, type);
      setFeedbackMsg('Thank you for your feedback!');
    } catch {
      setFeedbackMsg('Feedback recorded.');
    }
  }

  /**
   * Returns true when this task string matches a passed ValidationTask.
   * Uses a bidirectional case-insensitive substring match — the task strings
   * in the lesson JSON are the same descriptions the validator emits.
   */
  const isTaskDone = (task: string) =>
    completedTasks.some(
      (t) =>
        t.passed &&
        (t.description.toLowerCase().includes(task.toLowerCase()) ||
          task.toLowerCase().includes(t.description.toLowerCase()))
    );

  return (
    <div className="space-y-8">

      {/* ------------------------------------------------------------------ */}
      {/* Interview Preparation */}
      {/* ------------------------------------------------------------------ */}

      <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-xl">

        <div className="border-b border-zinc-700/70 px-7 py-6">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-primary-main/10 p-3">
              <BriefcaseBusiness className="h-6 w-6 text-primary-main" />
            </div>

            <div>

              <h2 className="text-2xl font-bold text-white">
                Interview Preparation
              </h2>

              <p className="mt-1 text-sm text-zinc-400">
                Practice real DevOps interview questions asked in companies.
              </p>

            </div>

          </div>

        </div>

        <div className="space-y-4 p-6">

          {interviewQuestions.map((question, index) => {

            const opened = openQuestion === question.id;

            return (

              <div
                key={question.id}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all duration-300"
              >

                <button
                  onClick={() =>
                    setOpenQuestion(
                      opened ? null : question.id
                    )
                  }
                  className="flex w-full items-center justify-between px-6 py-5 text-left"
                >

                  <div className="flex items-start gap-4">

                    <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary-main/10 font-semibold text-primary-main">

                      {index + 1}

                    </div>

                    <div>

                      <h3 className="font-semibold text-zinc-900">
                        {question.question}
                      </h3>

                    </div>

                  </div>

                  <ChevronDown
                    className={`h-5 w-5 text-zinc-500 transition-transform duration-300 ${
                      opened
                        ? 'rotate-180'
                        : ''
                    }`}
                  />

                </button>

                {opened && (

                  <div className="border-t border-zinc-200/70 px-6 py-6">

                    <div className="rounded-2xl bg-zinc-50 p-5">

                      <div className="mb-4 flex items-center gap-2">

                        <CircleCheckBig className="h-5 w-5 text-primary-main" />

                        <h4 className="font-semibold text-zinc-900">
                          Key Points
                        </h4>

                      </div>

                      <ul className="space-y-3">

                        {question.keyPoints.map((point) => (

                          <li
                            key={point}
                            className="flex items-start gap-3 text-sm leading-6 text-zinc-700"
                          >

                            <span className="mt-2 h-2 w-2 rounded-full bg-primary-main" />

                            <span>{point}</span>

                          </li>

                        ))}

                      </ul>

                    </div>

                    {question.answer && (

                      <div className="mt-5 rounded-2xl border border-primary-main/20 bg-white p-5">

                        <div className="mb-3 flex items-center gap-2">

                          <MessageSquareQuote className="h-5 w-5 text-primary-main" />

                          <h4 className="font-semibold text-zinc-900">
                            Expected Answer
                          </h4>

                        </div>

                        <code className="block overflow-x-auto rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white">
                          {question.answer}
                        </code>

                      </div>

                    )}

                    <div className="mt-5 flex flex-wrap gap-3">

                      <span className="rounded-full bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-700">
                        Beginner Friendly
                      </span>

                      <span className="rounded-full bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-700">
                        Frequently Asked
                      </span>

                    </div>

                  </div>

                )}

              </div>

            );

          })}

        </div>

      </section>
            {/* ------------------------------------------------------------------ */}
      {/* Production Incident */}
      {/* ------------------------------------------------------------------ */}

      <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-xl">

        <div className="border-b border-zinc-700/70 px-7 py-6">

          <div className="flex items-center justify-between">

            <div>

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
                P1 Production Incident
              </p>

              <h2 className="mt-2 text-2xl font-bold text-white">
                {realWorldScenario.title}
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                {realWorldScenario.description}
              </p>

            </div>

            <div className="rounded-2xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600">
              Investigating
            </div>

          </div>

        </div>

        <div className="space-y-6 p-7">

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">

            <h3 className="text-lg font-semibold text-zinc-900">
              Mission Brief
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-700">
              {realWorldScenario.setup}
            </p>

          </div>

          {(realWorldScenario.steps || realWorldScenario.investigation) && (

            <div className="space-y-4">

              {(realWorldScenario.steps ||
                realWorldScenario.investigation)?.map(
                (step, index) => (

                  <div
                    key={step}
                    className="flex gap-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
                  >

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-main text-sm font-bold text-white">

                      {index + 1}

                    </div>

                    <div>

                      <p className="text-xs uppercase tracking-widest text-zinc-500">
                        Investigation Step
                      </p>

                      <code className="mt-2 block whitespace-pre-wrap rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white">
                        {step}
                      </code>

                    </div>

                  </div>

                )
              )}

            </div>

          )}

          {realWorldScenario.expectedFinding && (
            <button
              type="button"
              onClick={() => setIsRootCauseOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl border border-primary-main/20 bg-white px-5 py-3 font-semibold text-primary-main shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary-main/30 hover:shadow-md"
            >
              Reveal Root Cause
            </button>
          )}

          <AnimatePresence>
            {isRootCauseOpen && (
              <motion.div
                className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 sm:px-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.button
                  type="button"
                  aria-label="Close root cause modal"
                  className="absolute inset-0 cursor-default bg-zinc-950/70 backdrop-blur-sm"
                  onClick={() => setIsRootCauseOpen(false)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />

                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="root-cause-title"
                  initial={{ opacity: 0, y: 30, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl"
                >
                  <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-5">
                    <div>
                      <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary-main/80">
                        Root Cause
                      </p>
                      <h4
                        id="root-cause-title"
                        className="mt-1 text-2xl font-bold text-zinc-900"
                      >
                        Why the issue happened
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsRootCauseOpen(false)}
                      className="rounded-full border border-zinc-200 p-2 text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900"
                      aria-label="Close modal"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="max-h-[75vh] overflow-y-auto px-6 py-6">
                    <p className="text-sm leading-7 text-zinc-700">
                      {realWorldScenario.expectedFinding}
                    </p>

                    <div className="mt-6 rounded-2xl bg-zinc-50 p-5">
                      <h5 className="font-semibold text-zinc-900">
                        Lesson
                      </h5>

                      <p className="mt-2 text-sm leading-7 text-zinc-700">
                        {realWorldScenario.lesson}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Challenge Lab */}
      {/* ------------------------------------------------------------------ */}

      <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-xl">

        <div className="border-b border-zinc-700/70 px-7 py-6">

          <div className="flex items-center justify-between">

            <div>

              <h2 className="text-2xl font-bold text-white">
                Challenge Lab
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                Solve the challenge without hints. Think like a DevOps Engineer.
              </p>

            </div>

            <div className="rounded-2xl bg-primary-main px-5 py-3 text-center text-white">

              <p className="text-xs uppercase tracking-widest opacity-80">
                Reward
              </p>

              <p className="text-xl font-bold">
                +{xpReward} XP
              </p>

            </div>

          </div>

        </div>

        <div className="space-y-6 p-7">

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">

            <h3 className="font-semibold text-zinc-900">
              Mission Brief
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-700">
              {challengeLab.description}
            </p>

          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">

            <h3 className="font-semibold text-zinc-900">
              Objectives
            </h3>

            <div className="mt-5 space-y-4">

              {(challengeLab.tasks ||
                challengeLab.requirements)?.map((task) => (

                <div
                  key={task}
                  className={`flex items-start gap-4 rounded-xl border px-4 py-4 transition ${
                    isTaskDone(task)
                      ? 'border-emerald-300 bg-emerald-50/60'
                      : 'border-zinc-200 bg-zinc-50'
                  }`}
                >

                  {isTaskDone(task) ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                  ) : (
                    <div className="mt-1 h-5 w-5 shrink-0 rounded-md border-2 border-primary-main" />
                  )}

                  <p className={`text-sm leading-6 ${
                    isTaskDone(task) ? 'text-emerald-700 line-through' : 'text-zinc-700'
                  }`}>
                    {task}
                  </p>

                </div>

              ))}

            </div>

          </div>

          {challengeLab.noHints && (

            <div className="rounded-2xl border border-red-200 bg-red-50 p-5">

              <p className="font-semibold text-red-600">
                Rules
              </p>

              <p className="mt-2 text-sm leading-7 text-zinc-700">
                No hints. No walkthroughs. Solve it independently just like a
                production issue in a real company.
              </p>

            </div>

          )}

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">

            <p className="text-sm font-semibold text-zinc-900">
              Was this scenario useful?
            </p>

            <div className="mt-4 flex gap-3">

              <button
                onClick={() => handleScenarioFeedback('helpful')}
                className={`rounded-xl border px-5 py-2 text-sm font-medium transition ${
                  feedbackGiven === 'helpful'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-zinc-300 hover:bg-zinc-100'
                }`}
              >
                👍 Helpful
              </button>

              <button
                onClick={() => handleScenarioFeedback('needs_improvement')}
                className={`rounded-xl border px-5 py-2 text-sm font-medium transition ${
                  feedbackGiven === 'needs_improvement'
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-zinc-300 hover:bg-zinc-100'
                }`}
              >
                👎 Needs Improvement
              </button>

            </div>

            {feedbackMsg && (
              <p className="mt-3 text-xs font-semibold text-emerald-600">
                {feedbackMsg}
              </p>
            )}

          </div>

        </div>

      </section>

    </div>

  );

}
