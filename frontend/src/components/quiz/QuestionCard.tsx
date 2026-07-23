'use client';

import { OptionCard } from './OptionCard';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface QuestionCardProps {
  question: string;
  options: string[];

  selectedAnswer: number | null;
  correctAnswer?: number;

  submitted: boolean;

  explanation?: string;

  current: number;
  total: number;

  onSelect: (index: number) => void;

  onPrevious: () => void;
  onNext: () => void;

  hasPrevious: boolean;
  hasNext: boolean;
}

export function QuestionCard({
  question,
  options,

  selectedAnswer,
  correctAnswer,

  submitted,

  explanation,

  current,
  total,

  onSelect,

  onPrevious,
  onNext,

  hasPrevious,
  hasNext,
}: QuestionCardProps) {
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">

      {/* Question */}

      <div className="mb-8">

        <p className="text-sm font-semibold uppercase tracking-wider text-primary-main">
          Question {current} / {total}
        </p>

        <h2 className="mt-3 text-3xl font-bold text-zinc-900">
          {question}
        </h2>

      </div>

      {/* Options */}

      <div className="space-y-4">

        {options.map((option, index) => (
          <OptionCard
            key={index}
            letter={letters[index]}
            text={option}
            selected={selectedAnswer === index}
            disabled={submitted}
            correct={
              submitted &&
              correctAnswer === index
            }
            wrong={
              submitted &&
              selectedAnswer === index &&
              selectedAnswer !== correctAnswer
            }
            onClick={() => onSelect(index)}
          />
        ))}

      </div>

      {/* Explanation */}

      {submitted && explanation && (

        <div className="mt-8 rounded-2xl border border-primary-main/20 bg-primary-main/5 p-5">

          <h3 className="font-semibold text-primary-main">
            Explanation
          </h3>

          <p className="mt-2 leading-7 text-zinc-700">
            {explanation}
          </p>

        </div>

      )}

      {/* Navigation */}

      <div className="mt-10 flex items-center justify-between">

        <button
          onClick={onPrevious}
          disabled={!hasPrevious}
          className="flex items-center gap-2 rounded-xl border border-zinc-200 px-5 py-3 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40"
        >
          <ChevronLeft size={18} />
          Previous
        </button>

        <button
          onClick={onNext}
          disabled={!hasNext}
          className="flex items-center gap-2 rounded-xl bg-primary-main px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
        >
          Next
          <ChevronRight size={18} />
        </button>

      </div>

    </div>
  );
}