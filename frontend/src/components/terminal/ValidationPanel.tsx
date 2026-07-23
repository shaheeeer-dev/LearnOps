'use client';

import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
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

      {/* Summary */}

      <div
        className={`rounded-2xl border p-5

        ${
          passed
            ? 'border-emerald-700 bg-emerald-500/10'
            : 'border-amber-700 bg-amber-500/10'
        }`}
      >
        <div className="flex items-center gap-3">

          {passed ? (
            <CheckCircle2
              size={26}
              className="text-emerald-400"
            />
          ) : (
            <AlertTriangle
              size={26}
              className="text-amber-400"
            />
          )}

          <div>

            <h3 className="font-semibold text-white">
              {passed
                ? 'Lab Completed'
                : 'Validation Failed'}
            </h3>

            <p className="text-sm text-zinc-400">
              {passed
                ? 'All required tasks were completed successfully.'
                : 'Some tasks still need attention.'}
            </p>

          </div>

        </div>
      </div>

      {/* Individual Tasks */}

      <div className="space-y-3">

        {tasks.map((task) => (

          <div
            key={task.id}
            className={`rounded-xl border p-4

            ${
              task.passed
                ? 'border-emerald-800 bg-emerald-500/5'
                : 'border-red-800 bg-red-500/5'
            }`}
          >
            <div className="flex items-start gap-3">

              {task.passed ? (
                <CheckCircle2
                  size={20}
                  className="mt-0.5 text-emerald-400"
                />
              ) : (
                <XCircle
                  size={20}
                  className="mt-0.5 text-red-400"
                />
              )}

              <div>

                <h4 className="font-medium text-white">
                  {task.description}
                </h4>

                <p className="mt-1 text-sm text-zinc-400">
                  {task.message}
                </p>

              </div>

            </div>

          </div>

        ))}

      </div>

      {/* Raw Output */}

      <details className="rounded-xl border border-zinc-800 bg-zinc-900">

        <summary className="cursor-pointer px-5 py-4 text-sm font-medium text-zinc-300">
          Show Validation Logs
        </summary>

        <pre className="overflow-auto border-t border-zinc-800 p-5 text-xs text-zinc-400">
          {output}
        </pre>

      </details>

    </div>
  );
}