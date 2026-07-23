'use client';

import { CheckCircle2, XCircle } from 'lucide-react';

interface OptionCardProps {
  letter: string;
  text: string;
  selected: boolean;
  correct?: boolean;
  wrong?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function OptionCard({
  letter,
  text,
  selected,
  correct = false,
  wrong = false,
  disabled = false,
  onClick,
}: OptionCardProps) {
  let classes =
    'border-zinc-200 hover:border-primary-main hover:bg-primary-main/5';

  if (selected) {
    classes = 'border-primary-main bg-primary-main/10';
  }

  if (correct) {
    classes = 'border-green-500 bg-green-50';
  }

  if (wrong) {
    classes = 'border-red-500 bg-red-50';
  }

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`
        group
        w-full
        rounded-2xl
        border
        p-5
        text-left
        transition-all
        duration-200
        ${classes}
        disabled:cursor-default
      `}
    >
      <div className="flex items-center gap-4">

        <div
          className={`
            flex
            h-10
            w-10
            items-center
            justify-center
            rounded-full
            border
            text-sm
            font-bold

            ${
              correct
                ? 'border-green-500 bg-green-500 text-white'
                : wrong
                ? 'border-red-500 bg-red-500 text-white'
                : selected
                ? 'border-primary-main bg-primary-main text-white'
                : 'border-zinc-300 text-zinc-500'
            }
          `}
        >
          {correct ? (
            <CheckCircle2 size={18} />
          ) : wrong ? (
            <XCircle size={18} />
          ) : (
            letter
          )}
        </div>

        <span
          className={`
            flex-1
            text-[16px]
            ${
              correct
                ? 'text-green-700'
                : wrong
                ? 'text-red-700'
                : 'text-zinc-800'
            }
          `}
        >
          {text}
        </span>

      </div>
    </button>
  );
}