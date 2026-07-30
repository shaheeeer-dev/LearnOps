import Link from 'next/link';
import { SearchX, ArrowLeft, Home, Terminal } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl">
          {/* Animated gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary-main/5 via-transparent to-violet-100/40 animate-pulse" />

          <div className="relative flex flex-col items-center px-8 py-20 text-center">
            {/* 4 🔍 4 with subtle hover effect */}
            <div className="flex items-center gap-4 text-8xl font-extrabold tracking-tight text-zinc-900 transition-transform hover:scale-105 duration-300">
              <span>4</span>
              <SearchX
                className="h-24 w-24 text-primary-main animate-bounce"
                strokeWidth={1.5}
              />
              <span>4</span>
            </div>

            <h1 className="mt-8 text-4xl font-bold text-zinc-900">
              Page Not Found
            </h1>

            <p className="mt-4 max-w-lg text-zinc-600 leading-relaxed">
              The page you're looking for might have been scaled down, renamed,
              or never existed.
            </p>

            {/* Action buttons – primary and secondary */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-primary-main px-6 py-3 font-semibold text-white shadow-md shadow-primary-main/30 transition hover:shadow-lg hover:shadow-primary-main/40 active:scale-[0.97]"
              >
                <ArrowLeft className="h-5 w-5" />
                Back to Dashboard
              </Link>

              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 font-semibold text-zinc-700 transition hover:bg-zinc-50 active:scale-[0.97]"
              >
                <Home className="h-5 w-5" />
                Home
              </Link>
            </div>

            {/* Helpful hint with a search suggestion
            <div className="mt-8 rounded-xl bg-zinc-100/80 px-5 py-3 text-sm text-zinc-600 backdrop-blur-sm">
              <span className="font-medium">💡 Tip:</span> Use the search bar in the header to find what you need.
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
}