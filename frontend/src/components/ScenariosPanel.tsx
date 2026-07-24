'use client';

import { useState } from 'react';
import type { Scenarios } from '@/lib/types';
import {
  BriefcaseBusiness,
  ChevronDown,
  CircleCheckBig,
  MessageSquareQuote,
} from 'lucide-react';

interface ScenariosPanelProps {
  scenarios: Scenarios;
}

export function ScenariosPanel({
  scenarios,
}: ScenariosPanelProps) {
  const {
    interviewQuestions,
    realWorldScenario,
    challengeLab,
  } = scenarios;

  const [openQuestion, setOpenQuestion] = useState<string | null>(
    interviewQuestions[0]?.id ?? null
  );

  return (
    <div className="space-y-8">

      {/* ------------------------------------------------------------------ */}
      {/* Interview Preparation */}
      {/* ------------------------------------------------------------------ */}

      <section className="overflow-hidden rounded-3xl border border-white/20 bg-white/60 shadow-xl backdrop-blur-2xl">

        <div className="border-b border-zinc-200/70 px-7 py-6">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-primary-main/10 p-3">
              <BriefcaseBusiness className="h-6 w-6 text-primary-main" />
            </div>

            <div>

              <h2 className="text-2xl font-bold text-zinc-900">
                Interview Preparation
              </h2>

              <p className="mt-1 text-sm text-zinc-600">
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
                className="overflow-hidden rounded-2xl border border-zinc-200/70 bg-white/70 backdrop-blur-xl transition-all duration-300"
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

                      <div className="mt-5 rounded-2xl border border-primary-main/20 bg-primary-main/5 p-5">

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

                      {/* TODO:
                          Fetch actual interview frequency and difficulty
                          from backend once analytics are implemented.
                      */}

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

      <section className="overflow-hidden rounded-3xl border border-white/20 bg-white/60 shadow-xl backdrop-blur-2xl">

        <div className="border-b border-zinc-200/70 px-7 py-6">

          <div className="flex items-center justify-between">

            <div>

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
                P1 Production Incident
              </p>

              <h2 className="mt-2 text-2xl font-bold text-zinc-900">
                {realWorldScenario.title}
              </h2>

              <p className="mt-2 text-sm text-zinc-600">
                {realWorldScenario.description}
              </p>

            </div>

            <div className="rounded-2xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600">
              Investigating
            </div>

          </div>

        </div>

        <div className="space-y-6 p-7">

          <div className="rounded-2xl border border-zinc-200 bg-white/70 p-5 backdrop-blur-xl">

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
                    className="flex gap-5 rounded-2xl border border-zinc-200 bg-white/70 p-5 backdrop-blur-xl"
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

          {(realWorldScenario as any).expectedFinding && (

            <details className="overflow-hidden rounded-2xl border border-primary-main/20 bg-primary-main/5">

              <summary className="cursor-pointer px-6 py-5 font-semibold text-primary-main">
                Reveal Root Cause
              </summary>

              <div className="border-t border-primary-main/20 px-6 py-6">

                <h4 className="font-semibold text-zinc-900">
                  Root Cause
                </h4>

                <p className="mt-3 text-sm leading-7 text-zinc-700">
                  {(realWorldScenario as any).expectedFinding}
                </p>

                <div className="mt-6 rounded-xl bg-white/70 p-5">

                  <h5 className="font-semibold text-zinc-900">
                    Lesson
                  </h5>

                  <p className="mt-2 text-sm leading-7 text-zinc-700">
                    {realWorldScenario.lesson}
                  </p>

                </div>

              </div>

            </details>

          )}

          {/* TODO:
              Replace details with animated modal
              after Framer Motion integration.
          */}

        </div>

      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Challenge Lab */}
      {/* ------------------------------------------------------------------ */}

      <section className="overflow-hidden rounded-3xl border border-white/20 bg-white/60 shadow-xl backdrop-blur-2xl">

        <div className="border-b border-zinc-200/70 px-7 py-6">

          <div className="flex items-center justify-between">

            <div>

              <h2 className="text-2xl font-bold text-zinc-900">
                Challenge Lab
              </h2>

              <p className="mt-2 text-sm text-zinc-600">
                Solve the challenge without hints. Think like a DevOps Engineer.
              </p>

            </div>

            <div className="rounded-2xl bg-primary-main px-5 py-3 text-center text-white">

              <p className="text-xs uppercase tracking-widest opacity-80">
                Reward
              </p>

              <p className="text-xl font-bold">
                +150 XP
              </p>

              {/* TODO:
                  Fetch XP reward dynamically
                  from backend.
              */}

            </div>

          </div>

        </div>

        <div className="space-y-6 p-7">

          <div className="rounded-2xl border border-zinc-200 bg-white/70 p-6 backdrop-blur-xl">

            <h3 className="font-semibold text-zinc-900">
              Mission Brief
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-700">
              {challengeLab.description}
            </p>

          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white/70 p-6 backdrop-blur-xl">

            <h3 className="font-semibold text-zinc-900">
              Objectives
            </h3>

            <div className="mt-5 space-y-4">

              {(challengeLab.tasks ||
                challengeLab.requirements)?.map((task) => (

                <div
                  key={task}
                  className="flex items-start gap-4 rounded-xl border border-zinc-200 bg-white px-4 py-4"
                >

                  <div className="mt-1 h-5 w-5 rounded-md border-2 border-primary-main" />

                  <p className="text-sm leading-6 text-zinc-700">
                    {task}
                  </p>

                </div>

              ))}

            </div>

            {/* TODO:
                Replace static checkboxes
                with live backend completion.
            */}

          </div>

          <div className="grid gap-4 md:grid-cols-3">

            <div className="rounded-2xl border border-zinc-200 bg-white/70 p-5 text-center backdrop-blur-xl">

              <p className="text-xs uppercase tracking-widest text-zinc-500">
                Difficulty
              </p>

              <p className="mt-2 font-semibold text-zinc-900">
                Medium
              </p>

            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white/70 p-5 text-center backdrop-blur-xl">

              <p className="text-xs uppercase tracking-widest text-zinc-500">
                Time
              </p>

              <p className="mt-2 font-semibold text-zinc-900">
                30 Minutes
              </p>

            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white/70 p-5 text-center backdrop-blur-xl">

              <p className="text-xs uppercase tracking-widest text-zinc-500">
                Hints
              </p>

              <p className="mt-2 font-semibold text-zinc-900">
                Disabled
              </p>

            </div>

          </div>

          {challengeLab.noHints && (

            <div className="rounded-2xl border border-red-200 bg-red-50/80 p-5 backdrop-blur-xl">

              <p className="font-semibold text-red-600">
                Rules
              </p>

              <p className="mt-2 text-sm leading-7 text-zinc-700">
                No hints. No walkthroughs. Solve it independently just like a
                production issue in a real company.
              </p>

            </div>

          )}

          <div className="rounded-2xl border border-zinc-200 bg-white/70 p-5 backdrop-blur-xl">

            <p className="text-sm font-semibold text-zinc-900">
              Was this scenario useful?
            </p>

            <div className="mt-4 flex gap-3">

              <button className="rounded-xl border border-zinc-300 px-5 py-2 text-sm font-medium transition hover:bg-zinc-100">
                👍 Helpful
              </button>

              <button className="rounded-xl border border-zinc-300 px-5 py-2 text-sm font-medium transition hover:bg-zinc-100">
                👎 Needs Improvement
              </button>

            </div>

            {/* TODO:
                Connect feedback API.
            */}

          </div>

        </div>

      </section>

    </div>

  );

}