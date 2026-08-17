'use client';

import Image from 'next/image';

interface SocialInputProps {
  label: string;
  placeholder: string;
  value: string;
  icon: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  disabledNote?: string;
}

export function SocialInput({
  label,
  placeholder,
  value,
  icon,
  onChange,
  disabled = false,
  disabledNote,
}: SocialInputProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-semibold text-zinc-700">
          {label}
        </label>
        {disabled && disabledNote && (
          <span className="text-xs font-semibold text-primary-main bg-primary-main/10 px-3 py-1 rounded-full border border-primary-main/20">
            {disabledNote}
          </span>
        )}
      </div>

      <div
        className={`group flex items-center gap-4 rounded-2xl border px-4 py-3 transition-all duration-300 ${
          disabled
            ? 'border-zinc-200 bg-zinc-50 cursor-not-allowed opacity-80'
            : 'border-zinc-200 bg-white hover:border-primary-main/40 focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10'
        }`}
      >
        <Image
          src={`https://skillicons.dev/icons?i=${icon}`}
          alt={label}
          width={26}
          height={26}
          className="shrink-0"
          unoptimized
        />

        <input
          type="url"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full bg-transparent outline-none ${
            disabled ? 'text-zinc-500 cursor-not-allowed' : 'text-zinc-800 placeholder:text-zinc-400 focus:outline-none'
          }`}
        />
      </div>
    </div>
  );
}