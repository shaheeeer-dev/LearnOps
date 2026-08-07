'use client';

import { useState } from 'react';
import { submitQuiz } from '@/lib/api';

import { QuizProgress } from './QuizProgress';
import { QuestionCard } from './QuestionCard';
import { QuizResult } from './QuizResult';

interface Question {
  id: string;
  question: string;
  options: string[];
  answer: string;
  explanation?: string;
}

interface QuizPanelProps {
  slug: string;
  quiz: {
    questions: Question[];
    xp?: number;
    passingScore?: number;
  };
  xpReward?: number;
  onComplete?: (score: number) => void;
}

export function QuizPanel({ slug, quiz, xpReward = 30, onComplete }: QuizPanelProps) {
  const questions = quiz.questions;

  const [current, setCurrent] = useState(0);

  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  const [answers, setAnswers] = useState<string[]>(
    Array(questions.length).fill('')
  );

  const [submitted, setSubmitted] = useState(false);
  const [finished, setFinished] = useState(false);

  const question = questions[current];

  function handleSelect(index: number) {
    if (submitted) return;

    const value = question.options[index];

    setSelectedAnswer(value);

    const updated = [...answers];
    updated[current] = value;
    setAnswers(updated);
  }

  async function handleNext() {
    if (!submitted) {
      setSubmitted(true);
      return;
    }

    if (current === questions.length - 1) {
      const payload = Object.fromEntries(
        questions
          .map((question, index) => [question.id, answers[index]] as const)
          .filter(([, answer]) => Boolean(answer))
      );

      try {
        const result = await submitQuiz(slug, payload);
        onComplete?.(result.score);
      } catch {
        onComplete?.(score);
      } finally {
        setFinished(true);
      }

      return;
    }
    const next = current + 1;

    setCurrent(next);
    setSubmitted(false);

    setSelectedAnswer(answers[next] || null);
  }

  function handlePrevious() {
    if (current === 0) return;

    const prev = current - 1;

    setCurrent(prev);
    setSubmitted(true);

    setSelectedAnswer(answers[prev] || null);
  }

  function handleRetry() {
    setCurrent(0);
    setSelectedAnswer(null);
    setSubmitted(false);
    setFinished(false);
    setAnswers(Array(questions.length).fill(''));
  }

  const correctAnswers = answers.filter(
    (answer, index) => answer === questions[index].answer
  ).length;

  const score = Math.round(
    (correctAnswers / questions.length) * 100
  );

  const passingScore = quiz.passingScore ?? 80;

  const passed = score >= passingScore;


  if (finished) {
    return (
      <QuizResult
        score={correctAnswers}
        total={questions.length}
        passed={passed}
        xp={passed ? (quiz.xp ?? xpReward) : 0}
        onRetry={handleRetry}
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">

      <QuizProgress
        current={current + 1}
        total={questions.length}
      />

      <QuestionCard
        question={question.question}
        options={question.options}

        selectedAnswer={
          selectedAnswer
            ? question.options.indexOf(selectedAnswer)
            : null
        }

        correctAnswer={question.options.indexOf(question.answer)}

        submitted={submitted}

        explanation={question.explanation}

        current={current + 1}
        total={questions.length}

        onSelect={handleSelect}
        onPrevious={handlePrevious}
        onNext={handleNext}

        hasPrevious={current > 0}
        hasNext={selectedAnswer !== null}
      />

    </div>
  );
}