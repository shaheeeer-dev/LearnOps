'use client';

import Image from 'next/image';

interface SocialInputProps {
  label: string;
  placeholder: string;
  value: string;
  icon: string;
  onChange: (value: string) => void;
}

export function SocialInput({
  label,
  placeholder,
  value,
  icon,
  onChange,
}: SocialInputProps) {
  return (
    <div>

      <label className="mb-2 block text-sm font-semibold text-zinc-700">
        {label}
      </label>

      <div className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-4 py-3 transition-all duration-300 hover:border-primary-main/40 focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">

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
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-zinc-800 placeholder:text-zinc-400 focus:outline-none"
        />

      </div>

    </div>
  );
}