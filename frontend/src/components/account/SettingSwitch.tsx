'use client';

import { motion } from 'framer-motion';

interface SettingSwitchProps {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function SettingSwitch({
  title,
  description,
  checked,
  onCheckedChange,
}: SettingSwitchProps) {
  return (
    <motion.div
      whileHover={{
        y: -2,
      }}
      transition={{
        duration: 0.2,
      }}
      className="flex items-center justify-between rounded-3xl border border-zinc-200 bg-zinc-50 p-5 transition-colors hover:border-primary-main/30 hover:bg-primary-main/[0.03]"
    >

      {/* Left */}

      <div className="pr-6">

        <h3 className="font-semibold text-zinc-900">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-6 text-zinc-500">
          {description}
        </p>

      </div>

      {/* Right */}

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onCheckedChange(!checked)}
        className={`relative flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-300 focus:outline-none focus:ring-4 focus:ring-primary-main/20 ${
          checked
            ? 'bg-primary-main'
            : 'bg-zinc-300'
        }`}
      >

        <motion.div
          layout
          transition={{
            type: 'spring',
            stiffness: 500,
            damping: 30,
          }}
          className="h-6 w-6 rounded-full bg-white shadow-md"
          animate={{
            x: checked ? 24 : 0,
          }}
        />

      </button>

    </motion.div>
  );
}