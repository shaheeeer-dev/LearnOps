'use client';

import Link from 'next/link';

import { Header } from '@/components/Header';

import {
    ArrowRight,
    GitBranch,
    GitPullRequest,
    Code2,
    Users,
    BookOpen,
    Rocket,
    Folder,
    FileText,
    Star,
    Eye,
    GitFork,
    Calendar,
    Globe,
    Tag,
} from 'lucide-react';

import { useEffect, useRef, useState } from 'react';

// ========== GitHub Icon ==========

function Github({ className = 'h-4 w-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
            />
        </svg>
    );
}

// ========== Scroll-trigger animation ==========

function useInView<T extends HTMLElement = HTMLDivElement>(
    options = { threshold: 0.1, triggerOnce: true }
) {
    const ref = useRef<T>(null);
    const [isInView, setIsInView] = useState(false);

    const { triggerOnce, threshold } = options;

    useEffect(() => {
        const current = ref.current;
        if (!current) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);

                    if (triggerOnce) {
                        observer.unobserve(current);
                    }
                } else if (!triggerOnce) {
                    setIsInView(false);
                }
            },
            { threshold }
        );

        observer.observe(current);

        return () => observer.disconnect();
    }, [triggerOnce, threshold]);

    return { ref, isInView };
}

// ========== Fade-up wrapper ==========

function FadeUpSection({
    children,
}: {
    children: React.ReactNode;
}) {
    const { ref, isInView } = useInView<HTMLDivElement>({
        threshold: 0.08,
        triggerOnce: true,
    });

    return (
        <div
            ref={ref}
            className={`transition-all duration-700 ease-out ${isInView
                ? 'translate-y-0 opacity-100'
                : 'translate-y-6 opacity-0'
                }`}
        >
            {children}
        </div>
    );
}

// ========== GitHub Repository Visual ==========

function GitHubRepoVisual() {
    const files = [
        {
            type: 'folder',
            name: '.github',
            commit: 'feat:add profile and notification settings backend',
            date: '2 months ago',
        },
        {
            type: 'folder',
            name: 'devops',
            commit: 'docker',
            date: '2 months ago',
        },
        {
            type: 'folder',
            name: 'frontend',
            commit:
                'fix(security):resolve password strength evaluation logic Fi..',
            date: 'yesterday',
        },
        {
            type: 'folder',
            name: 'Scripts',
            commit:
                'chore(release): add secrets helper and docs; use repo secre..',
            date: '1min ago',
        },
        {
            type: 'folder',
            name: 'backend',
            commit:
                'Fix;replace the manual GitHub username text field with an...',
            date: 'yesterday',
        },
        {
            type: 'folder',
            name: 'database',
            commit: 'feat(db):add avatar_url column to users table',
            date: 'last week',
        },
        {
            type: 'file',
            name: 'Readme',
            commit: 'docs:clarify GitHub OAuth and local ports',
            date: '2 months ago',
        },
        {
            type: 'file',
            name: 'Dockerfile',
            commit: 'fix(deploy):add root Dockerfile...',
            date: '1 week ago',
        },
        // {
        //     type: 'file',
        //     name: 'LICENSE',
        //     commit: 'chore: sync local changes before CI',
        //     date: '2 months ago',
        // },
    ];

    return (
        <div className="mx-auto w-full max-w-[860px] lg:mx-0 lg:ml-auto">
            <div className="relative w-full overflow-hidden rounded-2xl border border-[#30363d] bg-[#0d1117] shadow-2xl lg:h-[330px]">
                <div className="flex h-full flex-col">

                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363d] px-3 py-1.5 sm:px-4">
                        <div className="flex items-center gap-1.5">
                            <Github className="h-3.5 w-3.5 text-white" />
                            <span className="text-xs font-semibold text-white">LearnOps</span>
                            <span className="rounded-full border border-[#30363d] px-1.5 py-0 text-[9px] font-medium text-[#8b949e]">Public</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-[#8b949e]">
                            <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" /> Watch</span>
                            <span className="flex items-center gap-0.5"><Star className="h-3 w-3" /> Star</span>
                        </div>
                    </div>

                    {/* Tabs – increased vertical padding */}
                    <div className="flex flex-wrap items-center gap-0 border-b border-[#30363d] px-3 py-1.5 text-[10px] font-medium text-[#8b949e] sm:px-4">
                        <span className="rounded-md bg-[#1f2937] px-2.5 py-1 text-white">Code</span>
                        <span className="px-2.5 py-1 hover:text-white">Issues</span>
                        <span className="px-2.5 py-1 hover:text-white">Pull requests</span>
                        <span className="px-2.5 py-1 hover:text-white">Actions</span>
                        <span className="px-2.5 py-1 hover:text-white">Projects</span>
                        <span className="px-2.5 py-1 hover:text-white">Wiki</span>
                        <span className="px-2.5 py-1 hover:text-white">Security</span>
                        <span className="px-2.5 py-1 hover:text-white">Insights</span>
                        <span className="px-2.5 py-1 hover:text-white">Settings</span>
                    </div>

                    {/* Main content */}
                    <div className="flex flex-1 flex-col overflow-hidden">

                        {/* About (mobile: top, desktop: right) */}
                        <div className="order-1 border-b border-[#30363d] p-3 sm:p-3 lg:absolute lg:right-0 lg:top-[74px] lg:z-10 lg:w-52 lg:border-b-0 lg:border-l lg:p-4">
                            <div className="space-y-2">
                                <div>
                                    <h3 className="text-[9px] font-semibold uppercase tracking-wide text-[#8b949e]">About</h3>
                                    <p className="mt-0.5 text-xs leading-tight text-[#c9d1d9]">Open‑source interactive Linux & DevOps learning platform</p>
                                </div>
                                <div>
                                    <div className="flex items-center gap-1 text-[10px] text-[#8b949e]">
                                        <Globe className="h-2.5 w-2.5" />
                                        <a href="https://learnops.dev" target="_blank" rel="noopener noreferrer" className="hover:underline">learnops.dev</a>
                                    </div>
                                </div>
                                <div className="mt-0.5 flex items-start gap-1 text-[10px] text-[#8b949e]">
                                    <span className="leading-tight">linux, devops, docker, learning‑platform</span>
                                </div>
                                <div className="border-t border-[#30363d] pt-2">
                                    <div className="flex items-center justify-between text-[10px] text-[#8b949e]">
                                        <span className="flex items-center gap-0.5"><Star className="h-2.5 w-2.5" /> 10</span>
                                        <span className="flex items-center gap-0.5"><Eye className="h-2.5 w-2.5" /> 350</span>
                                        <span className="flex items-center gap-0.5"><GitFork className="h-2.5 w-2.5" /> 0</span>
                                    </div>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] text-[#8b949e]">
                                        <span className="inline-flex items-center gap-0.5"><Tag className="h-2.5 w-2.5" /> 3 tag</span>
                                        <span className="inline-flex items-center gap-0.5"><Users className="h-2.5 w-2.5" /> Contributors <span className="text-[#484f58]">(2)</span></span>
                                    </div>
                                </div>
                                <div className="border-t border-[#30363d] pt-2">
                                    <p className="text-[10px] font-medium text-[#c9d1d9]">Create a new release</p>
                                    <p className="text-[10px] text-[#8b949e]">0 releases</p>
                                </div>
                            </div>
                        </div>

                        {/* Branch selector – separated boxes + green Code button */}
                        <div className="order-2 flex flex-wrap items-center gap-2 border-b border-[#30363d] px-3 py-1.5 sm:px-4 lg:pr-56">
                            {/* main button */}
                            <button className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-2 py-1 text-[10px] font-medium text-[#c9d1d9] hover:bg-[#30363d]">
                                <GitBranch className="h-2.5 w-2.5" />
                                main
                                <svg className="h-2.5 w-2.5 text-[#8b949e]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                            </button>

                            {/* Branch and Tag badges */}
                            {/* <span className="cursor-pointer text-[10px] text-[#8b949e] hover:text-white">1 Branch</span> */}
                            <span className="inline-flex items-center rounded-md border border-[#30363d] px-1.5 py-0.5 text-[10px] text-[#8b949e]">3 Tag</span>

                            {/* Go to file / Add file */}
                            <span className="cursor-pointer text-[10px] text-[#8b949e] hover:text-white">Go to file</span>
                            <span className="cursor-pointer text-[10px] text-[#8b949e] hover:text-white">Add file</span>

                            {/* Code button – GitHub green */}
                            <button className="inline-flex items-center gap-1 rounded-md bg-[#2ea043] px-2 py-1 text-[10px] font-medium text-white hover:bg-[#2c8c3e]">
                                <Code2 className="h-2.5 w-2.5" /> Code ▼
                            </button>
                        </div>

                        {/* File list */}
                        <div className="order-3 min-w-0 flex-1 overflow-y-auto p-1 sm:p-2 lg:pr-56">
                            <div className="space-y-0">
                                {files.map((file, idx) => (
                                    <div
                                        key={idx}
                                        className="flex flex-col gap-0 rounded px-1.5 py-0.5 transition-colors hover:bg-[#1f2937] sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex min-w-0 items-center gap-1">
                                            {file.type === 'folder' ? (
                                                <Folder className="h-3 w-3 shrink-0 text-[#58a6ff]" />
                                            ) : (
                                                <FileText className="h-3 w-3 shrink-0 text-[#8b949e]" />
                                            )}
                                            <span className="truncate text-xs font-medium text-[#c9d1d9]">{file.name}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-1.5 pl-5 text-[10px] text-[#8b949e] sm:pl-0">
                                            <span className="max-w-[180px] truncate">{file.commit}</span>
                                            <span className="shrink-0">{file.date}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="flex flex-wrap items-center justify-between border-t border-[#30363d] px-3 py-0.5 text-[10px] text-[#8b949e] sm:px-4">
                        <span className="flex items-center gap-1">
                            <Calendar className="h-2.5 w-2.5" />
                            Updated <span className="font-medium text-[#c9d1d9]">Today</span>
                        </span>
                        <span className="flex items-center gap-1">
                            <GitBranch className="h-2.5 w-2.5" />
                            1 branch
                        </span>
                    </div>

                </div>
            </div>
        </div>
    );
}
// ========== Page ==========

export default function OpenSourcePage() {
    return (
        <>
            <Header />

            <main className="min-h-screen overflow-hidden bg-white text-zinc-800">

                {/* ================= HERO ================= */}

                <section className="relative overflow-hidden">

                    {/* Background */}
                    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">

                        <div className="absolute left-1/2 top-[-120px] h-[350px] w-[350px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[100px] sm:h-[500px] sm:w-[500px] sm:blur-[140px]" />

                        <div className="absolute -left-20 top-40 h-56 w-56 rounded-full bg-blue-500/5 blur-3xl sm:left-10 sm:h-72 sm:w-72" />

                        <div className="absolute -right-20 top-20 h-64 w-64 rounded-full bg-purple-500/5 blur-3xl sm:right-10 sm:h-80 sm:w-80" />

                        <div
                            className="absolute inset-0 opacity-[0.025]"
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)',
                                backgroundSize: '40px 40px',
                            }}
                        />

                    </div>

                    <div className="mx-auto max-w-7xl px-5 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-20">

                        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">

                            {/* Left: Text */}

                            <div className="max-w-3xl">

                                <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">

                                    <GitBranch className="h-3.5 w-3.5 sm:h-4 sm:w-4" />

                                    Open Source

                                </span>

                                <h1 className="mt-5 text-4xl font-black leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl sm:leading-tight md:text-6xl lg:text-7xl">

                                    Built in the open.

                                    <span className="mt-1 block bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
                                        Improved together.
                                    </span>

                                </h1>

                                <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:mt-6 sm:text-lg sm:leading-8">
                                    LearnOps is being built as an open-source learning platform
                                    for people who want to learn Linux and DevOps through
                                    practical experience.
                                </p>

                                <div className="mt-7 flex flex-col gap-3 sm:flex-row">

                                    <a
                                        href="https://github.com/shaheeeer-dev"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90 sm:w-auto"
                                    >
                                        <Github className="h-4 w-4" />

                                        View on GitHub

                                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                    </a>

                                    <Link
                                        href="/contributing"
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-700 transition-all hover:border-primary-main/30 hover:text-primary-main sm:w-auto"
                                    >
                                        <GitPullRequest className="h-4 w-4" />
                                        Contribute
                                    </Link>

                                </div>

                            </div>

                            {/* Right: GitHub Repository Visual */}

                            <div className="mx-auto w-full max-w-sm lg:max-w-none">
                                <GitHubRepoVisual />
                            </div>

                        </div>

                    </div>

                </section>

                {/* ================= WHY OPEN SOURCE ================= */}

                <FadeUpSection>

                    <section className="relative overflow-hidden bg-zinc-50/50 py-12 sm:py-14 lg:py-16">

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white via-zinc-50/60 to-white" />

                        <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="mx-auto max-w-3xl text-center">

                                <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                    Why Open Source
                                </span>

                                <h2 className="mt-5 text-3xl font-bold leading-tight text-zinc-900 sm:text-4xl md:text-5xl">

                                    Learning DevOps should be

                                    <span className="block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent">
                                        something we build together.
                                    </span>

                                </h2>

                                <p className="mt-5 text-base leading-7 text-zinc-600 sm:text-lg sm:leading-8">
                                    Open source makes it possible for learners, developers, and
                                    DevOps practitioners to improve the platform together.
                                </p>

                            </div>

                            <div className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">

                                <OpenSourceCard
                                    icon={Code2}
                                    title="Learn from real code"
                                    description="Explore how a real learning platform is structured, built, tested, and improved."
                                />

                                <OpenSourceCard
                                    icon={Users}
                                    title="Contribute ideas"
                                    description="Suggest improvements, report problems, and help shape what LearnOps becomes."
                                />

                                <OpenSourceCard
                                    icon={Rocket}
                                    title="Build your skills"
                                    description="Contributing to a real project gives you experience beyond tutorials and practice exercises."
                                />

                            </div>

                        </div>

                    </section>

                </FadeUpSection>

                {/* ================= PROJECT ================= */}

                <FadeUpSection>

                    <section className="py-12 sm:py-14 lg:py-16">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">

                                {/* What it contains */}

                                <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">

                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-main/10">
                                        <BookOpen className="h-5 w-5 text-primary-main" />
                                    </div>

                                    <h2 className="mt-5 text-2xl font-bold text-zinc-900 sm:text-3xl">
                                        What&apos;s being built?
                                    </h2>

                                    <p className="mt-3 text-base leading-7 text-zinc-600">
                                        LearnOps combines structured learning with hands-on
                                        practice so learners can move from understanding a
                                        concept to actually using it.
                                    </p>

                                    <div className="mt-6 space-y-3">

                                        <ProjectFeature text="Linux and DevOps lessons" />
                                        <ProjectFeature text="Interactive hands-on labs" />
                                        <ProjectFeature text="Automatic solution validation" />
                                        <ProjectFeature text="Quizzes and progress tracking" />
                                        <ProjectFeature text="A growing practical curriculum" />

                                    </div>

                                </div>

                                {/* Tech stack */}

                                <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">

                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-main/10">
                                        <Code2 className="h-5 w-5 text-primary-main" />
                                    </div>

                                    <h2 className="mt-5 text-2xl font-bold text-zinc-900 sm:text-3xl">
                                        Built with modern tools
                                    </h2>

                                    <p className="mt-3 text-base leading-7 text-zinc-600">
                                        The project itself is designed to be a practical example
                                        of modern web development and DevOps workflows.
                                    </p>

                                    <div className="mt-6 flex flex-wrap gap-2">

                                        {[
                                            'Next.js',
                                            'TypeScript',
                                            'Tailwind CSS',
                                            'Node.js',
                                            'Express',
                                            'PostgreSQL',
                                            'Docker',
                                            'GitHub Actions',
                                        ].map((technology) => (
                                            <span
                                                key={technology}
                                                className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-600 sm:text-sm"
                                            >
                                                {technology}
                                            </span>
                                        ))}

                                    </div>

                                </div>

                            </div>

                        </div>

                    </section>

                </FadeUpSection>

                {/* ================= CTA ================= */}

                <FadeUpSection>

                    <section className="pb-14 sm:pb-16 lg:pb-20">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="rounded-3xl bg-zinc-950 px-6 py-10 text-center sm:px-10 sm:py-12">

                                <GitPullRequest className="mx-auto h-8 w-8 text-primary-main" />

                                <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
                                    Want to help shape LearnOps?
                                </h2>

                                <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base sm:leading-7">
                                    Follow the project, explore the code when it becomes
                                    public, and eventually contribute lessons, fixes, ideas,
                                    and improvements.
                                </p>

                                <Link
                                    href="https://github.com/shaheeeer-dev/LearnOps"
                                    className="group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90 sm:w-auto"
                                >
                                    Learn How to Contribute

                                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </Link>

                            </div>

                        </div>

                    </section>

                </FadeUpSection>

            </main>
        </>
    );
}

// ========== Open Source Card ==========

function OpenSourceCard({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    return (
        <div className="group rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/5 sm:rounded-3xl sm:p-7">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-main/10">
                <Icon className="h-5 w-5 text-primary-main" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-zinc-900">
                {title}
            </h3>

            <p className="mt-2 text-sm leading-6 text-zinc-600 sm:text-base sm:leading-7">
                {description}
            </p>

        </div>
    );
}

// ========== Project Feature ==========

function ProjectFeature({ text }: { text: string }) {
    return (
        <div className="flex items-center gap-3">

            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-main/10">
                <CheckIcon />
            </div>

            <span className="text-sm font-medium text-zinc-700 sm:text-base">
                {text}
            </span>

        </div>
    );
}

// ========== Check Icon ==========

function CheckIcon() {
    return (
        <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-3.5 w-3.5 text-primary-main"
            aria-hidden="true"
        >
            <path
                d="M5 10.5L8.2 13.5L15 6.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}