'use client';

import type { Scenarios } from '@/lib/types';

interface ScenariosPanelProps {
  scenarios: Scenarios;
}

export function ScenariosPanel({ scenarios }: ScenariosPanelProps) {
  const { interviewQuestions, realWorldScenario, challengeLab } = scenarios;

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-4 text-xl font-semibold text-white">Interview Questions</h2>
        <div className="space-y-4">
          {interviewQuestions.map((iq, idx) => (
            <details
              key={iq.id}
              className="group rounded-xl border border-zinc-800 bg-zinc-900/50 open:border-emerald-900"
            >
              <summary className="cursor-pointer px-5 py-4 font-medium text-white marker:content-none">
                <span className="text-emerald-500">{idx + 1}.</span> {iq.question}
              </summary>
              <div className="border-t border-zinc-800 px-5 py-4">
                <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-400">
                  {iq.keyPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-amber-900/50 bg-amber-950/10 p-5">
        <h2 className="text-lg font-semibold text-amber-400">{realWorldScenario.title}</h2>
        <p className="mt-2 text-sm text-zinc-300">{realWorldScenario.description}</p>
        {realWorldScenario.errorMessage && (
          <pre className="mt-3 overflow-x-auto rounded-lg bg-zinc-950 p-3 text-xs text-red-400">
            {realWorldScenario.errorMessage}
          </pre>
        )}
        {(realWorldScenario.steps || realWorldScenario.investigation) && (
          <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-zinc-400">
            {(realWorldScenario.steps || realWorldScenario.investigation)?.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {realWorldScenario.solution && (
          <p className="mt-4 text-sm">
            <span className="font-medium text-emerald-400">Solution: </span>
            <code className="text-zinc-300">{realWorldScenario.solution}</code>
          </p>
        )}
        <p className="mt-4 text-sm italic text-zinc-500">{realWorldScenario.lesson}</p>
      </section>

      <section className="rounded-xl border border-zinc-700 bg-zinc-900/30 p-5">
        <h2 className="text-lg font-semibold text-white">Challenge Lab</h2>
        <p className="mt-2 text-sm font-medium text-zinc-400">{challengeLab.title}</p>
        <p className="mt-2 text-sm text-zinc-400">{challengeLab.description}</p>
        {(challengeLab.tasks || challengeLab.requirements) && (
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-zinc-400">
            {(challengeLab.tasks || challengeLab.requirements)?.map((task) => (
              <li key={task}>{task}</li>
            ))}
          </ul>
        )}
        {challengeLab.noHints && (
          <p className="mt-4 text-xs uppercase tracking-wide text-zinc-500">No hints — solve independently</p>
        )}
      </section>
    </div>
  );
}
