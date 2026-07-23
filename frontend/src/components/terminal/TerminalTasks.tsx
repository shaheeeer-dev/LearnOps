'use client';

import { CheckCircle2, Circle } from 'lucide-react';

interface TerminalTasksProps {
  tasks: string[];
  completed?: string[];
}

export function TerminalTasks({
  tasks,
  completed = [],
}: TerminalTasksProps) {
  const progress = completed.length;
  const total = tasks.length;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900">

      <div className="border-b border-zinc-800 px-5 py-4">

        <div className="flex items-center justify-between">

          <h3 className="text-sm font-semibold text-white">
            Lab Tasks
          </h3>

          <span className="rounded-full bg-primary-main/10 px-3 py-1 text-xs font-medium text-primary-main">
            {progress}/{total}
          </span>

        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-800">

          <div
            className="h-full rounded-full bg-primary-main transition-all duration-500"
            style={{
              width: `${total ? (progress / total) * 100 : 0}%`,
            }}
          />

        </div>

      </div>

      <div className="space-y-3 p-5">

        {tasks.map((task) => {
          const done = completed.includes(task);

          return (
            <div
              key={task}
              className={`flex items-start gap-3 rounded-xl border p-4 transition

              ${
                done
                  ? 'border-emerald-700 bg-emerald-500/5'
                  : 'border-zinc-800 bg-zinc-950'
              }`}
            >
              <div className="mt-0.5">

                {done ? (
                  <CheckCircle2
                    size={20}
                    className="text-emerald-400"
                  />
                ) : (
                  <Circle
                    size={20}
                    className="text-zinc-500"
                  />
                )}

              </div>

              <div>

                <p
                  className={`text-sm font-medium

                  ${
                    done
                      ? 'text-emerald-400'
                      : 'text-zinc-300'
                  }`}
                >
                  {task}
                </p>

              </div>

            </div>
          );
        })}

      </div>

    </div>
  );
}
