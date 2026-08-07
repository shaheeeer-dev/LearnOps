'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Trophy, X, Zap } from 'lucide-react';

export interface XpToastNotification {
  id: string;
  amount: number;
  title: string;
  subtitle?: string;
}

interface XpToastProps {
  toast: XpToastNotification | null;
  onClose: () => void;
  durationMs?: number;
}

export function XpToast({ toast, onClose, durationMs = 5000 }: XpToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [toast, onClose, durationMs]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, x: 100, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 120, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className="fixed top-6 right-6 z-[100] w-80 overflow-hidden rounded-2xl border border-violet-400/30 bg-zinc-900/95 p-5 text-white shadow-2xl shadow-purple-500/25 backdrop-blur-xl"
        >
          {/* Top subtle glow */}
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-violet-600/30 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full bg-purple-600/20 blur-2xl pointer-events-none" />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-md shadow-purple-500/30">
                <Trophy className="h-6 w-6 text-white" />
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-purple-400" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                    {toast.subtitle || 'XP Earned'}
                  </p>
                </div>
                <h4 className="mt-0.5 text-base font-bold text-white">
                  {toast.title}
                </h4>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 px-3 py-1 text-sm font-extrabold text-white shadow-sm shadow-purple-500/40">
                <Zap className="h-3.5 w-3.5 fill-white text-white" />
                +{toast.amount} XP
              </div>
            </div>
          </div>

          {/* 5-second countdown progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-800/80">
            <motion.div
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: durationMs / 1000, ease: 'linear' }}
              className="h-full bg-gradient-to-r from-purple-400 via-violet-400 to-indigo-400"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
