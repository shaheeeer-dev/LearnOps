import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-16">
      <section className="mx-auto max-w-3xl text-center">
        <p className="mb-4 text-sm font-medium uppercase tracking-widest text-emerald-500">
          Open-source DevOps learning
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Learn Linux the way production teams do
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-zinc-400">
          Theory, quizzes, and real Ubuntu labs in your browser. Prerequisites are explicit,
          progress is tracked, and every lab validates automatically.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/register"
            className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Get started free
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-zinc-700 px-6 py-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-900"
          >
            Browse lessons
          </Link>
        </div>
      </section>

      <section className="mt-24 grid gap-6 sm:grid-cols-3">
        {[
          {
            title: 'Theory + Practice',
            body: 'Every lesson combines clear explanations with hands-on tasks in real Linux containers.',
          },
          {
            title: 'Auto Validation',
            body: 'Click Check Solution and get instant feedback on each lab task — no manual grading.',
          },
          {
            title: 'Clear Prerequisites',
            body: 'Lessons unlock in order so you never hit a lab that assumes knowledge you do not have.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6"
          >
            <h3 className="font-semibold text-white">{item.title}</h3>
            <p className="mt-2 text-sm text-zinc-400">{item.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-16 rounded-xl border border-zinc-800 bg-zinc-900/30 p-8">
        <h2 className="text-xl font-semibold text-white">Phase 1 Lessons</h2>
        <ul className="mt-4 space-y-2 text-sm text-zinc-400">
          <li>1. Linux Basics — navigation, files, grep, find</li>
          <li>2. Linux Permissions — chmod, chown, security</li>
          <li>3. Users & Groups — useradd, sudo, multi-user systems</li>
        </ul>
      </section>
    </div>
  );
}
