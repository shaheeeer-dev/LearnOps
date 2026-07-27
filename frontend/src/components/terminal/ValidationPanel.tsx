'use client';

import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Terminal,
} from 'lucide-react';

import type { ValidationTask } from '@/lib/types';

interface ValidationPanelProps {
  output: string | null;
  tasks: ValidationTask[];
  passed: boolean | null;
}

export function ValidationPanel({
  output,
  tasks,
  passed,
}: ValidationPanelProps) {
  if (!output) return null;

  return (
    <div className="space-y-5">

      {/* ================================================= */}
      {/* Validation Summary */}
      {/* ================================================= */}

      <div
        className={`overflow-hidden rounded-3xl border shadow-sm transition-all duration-300 ${
          passed
            ? 'border-emerald-200 bg-emerald-50'
            : 'border-amber-200 bg-amber-50'
        }`}
      >

        <div className="flex items-center gap-4 p-6">

          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
              passed
                ? 'bg-emerald-100'
                : 'bg-amber-100'
            }`}
          >

            {passed ? (
              <CheckCircle2
                className="h-7 w-7 text-emerald-600"
              />
            ) : (
              <AlertTriangle
                className="h-7 w-7 text-amber-600"
              />
            )}

          </div>

          <div>

            <h3 className="text-lg font-semibold text-zinc-900">

              {passed
                ? 'Lab Completed Successfully'
                : 'Validation Failed'}

            </h3>

            <p className="mt-1 text-sm text-zinc-600">

              {passed
                ? 'Excellent! Every required validation passed successfully.'
                : 'Some required tasks are still incomplete. Review the checks below.'}

            </p>

          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* Individual Validation Tasks */}
      {/* ================================================= */}

      <div className="space-y-3">

        {tasks.map((task) => (

          <div
            key={task.id}
            className={`rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md ${
              task.passed
                ? 'border-l-4 border-l-emerald-500 border-zinc-200'
                : 'border-l-4 border-l-rose-500 border-zinc-200'
            }`}
          >

            <div className="flex items-start gap-4">

              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  task.passed
                    ? 'bg-emerald-100'
                    : 'bg-rose-100'
                }`}
              >

                {task.passed ? (
                  <CheckCircle2
                    className="h-5 w-5 text-emerald-600"
                  />
                ) : (
                  <XCircle
                    className="h-5 w-5 text-rose-600"
                  />
                )}

              </div>

              <div className="flex-1">

                <h4 className="font-semibold text-zinc-900">
                  {task.description}
                </h4>

                <p className="mt-1 text-sm leading-6 text-zinc-600">
                  {task.message}
                </p>

              </div>

            </div>

          </div>

        ))}

      </div>
            {/* ================================================= */}
      {/* Validation Logs */}
      {/* ================================================= */}

      <details className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">

        <summary className="flex cursor-pointer items-center gap-3 px-6 py-5 font-medium text-zinc-800 transition hover:bg-zinc-50">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900">

            <Terminal className="h-5 w-5 text-white" />

          </div>

          <div>

            <p className="font-semibold">
              Validation Logs
            </p>

            <p className="text-sm font-normal text-zinc-500">
              View the raw output generated during validation.
            </p>

          </div>

        </summary>

        <div className="border-t border-zinc-200 bg-zinc-950">

          <pre className="overflow-auto p-6 text-xs leading-6 text-zinc-300">
            {output}
          </pre>

        </div>

      </details>

      {/* TODO:
          Future Improvements

          - Highlight failed commands inside logs.
          - Auto-scroll to first failed validation.
          - Display execution time.
          - Show earned XP after successful validation.
          - Add "Copy Logs" button.
      */}

    </div>
  );
}