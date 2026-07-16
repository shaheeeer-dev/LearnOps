'use client';

import { useState } from 'react';
import type { Quiz } from '@/lib/types';
import { submitQuiz } from '@/lib/api';

interface QuizPanelProps {
  slug: string;
  quiz: Quiz;
}

export function QuizPanel({ slug, quiz }: QuizPanelProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    results: Array<{ questionId: string; correct: boolean; explanation?: string }>;
  } | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const data = await submitQuiz(slug, answers);
      const enriched = data.results.map((r) => {
        const q = quiz.questions.find((q) => q.id === r.questionId);
        return { ...r, explanation: q?.explanation };
      });
      setResult({ score: data.score, results: enriched });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const allAnswered = quiz.questions.every((q) => answers[q.id]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Mini Quiz</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Test your understanding before starting the lab.
        </p>
      </div>

      {quiz.questions.map((q, idx) => {
        const questionResult = result?.results.find((r) => r.questionId === q.id);
        return (
          <div
            key={q.id}
            className={`rounded-xl border p-5 ${
              questionResult
                ? questionResult.correct
                  ? 'border-emerald-800 bg-emerald-950/20'
                  : 'border-red-800 bg-red-950/20'
                : 'border-zinc-800 bg-zinc-900/50'
            }`}
          >
            <p className="mb-3 font-medium text-white">
              {idx + 1}. {q.question}
            </p>
            <div className="space-y-2">
              {q.options.map((option) => (
                <label
                  key={option}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    answers[q.id] === option
                      ? 'border-emerald-600 bg-emerald-950/30 text-white'
                      : 'border-zinc-700 text-zinc-300 hover:border-zinc-600'
                  } ${result ? 'pointer-events-none opacity-80' : ''}`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={option}
                    checked={answers[q.id] === option}
                    onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: option }))}
                    className="accent-emerald-500"
                    disabled={!!result}
                  />
                  {option}
                </label>
              ))}
            </div>
            {questionResult && !questionResult.correct && (
              <p className="mt-3 text-sm text-zinc-400">{q.explanation}</p>
            )}
          </div>
        );
      })}

      {!result ? (
        <button
          onClick={handleSubmit}
          disabled={!allAnswered || submitting}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : 'Submit Quiz'}
        </button>
      ) : (
        <div className="rounded-xl border border-emerald-800 bg-emerald-950/30 p-5">
          <p className="text-lg font-semibold text-emerald-400">Score: {result.score}%</p>
          <p className="mt-1 text-sm text-zinc-400">
            {result.results.filter((r) => r.correct).length} of {quiz.questions.length} correct
          </p>
        </div>
      )}
    </div>
  );
}
