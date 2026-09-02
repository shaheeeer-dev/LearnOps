'use client';

import { useState } from 'react';
import {
    ChevronDown,
    HelpCircle,
    BookOpen,
    Terminal,
    ShieldCheck,
    GitBranch,
    Mail,
} from 'lucide-react';

import { Header } from '@/components/Header';

const faqs = [
    {
        category: 'LearnOps',
        icon: BookOpen,
        questions: [
            {
                question: 'What is LearnOps?',
                answer:
                    'LearnOps is an interactive platform for learning Linux and DevOps through structured lessons, quizzes, and hands-on practice. The goal is to help learners move beyond theory and actually use the tools and concepts they are learning.',
            },
            {
                question: 'Who is LearnOps for?',
                answer:
                    'LearnOps is designed primarily for students, beginners, and developers who want to build practical Linux and DevOps skills. You do not need to be an experienced DevOps engineer to get started.',
            },
            {
                question: 'Is LearnOps free?',
                answer:
                    'Yes. LearnOps is being built with accessibility in mind, so learners can access the learning material and practical exercises without needing an expensive subscription.',
            },
            {
                question: 'What can I learn on LearnOps?',
                answer:
                    'The platform focuses on Linux and DevOps fundamentals, including Linux commands, permissions, users and groups, Bash, containers, networking, deployment concepts, and other practical DevOps topics. The curriculum will continue to grow over time.',
            },
        ],
    },
    {
        category: 'Labs & Learning',
        icon: Terminal,
        questions: [
            {
                question: 'Are there hands-on labs?',
                answer:
                    'Yes. Hands-on practice is a core part of LearnOps. The goal is to let you apply concepts in practical environments instead of only reading explanations or watching tutorials.',
            },
            {
                question: 'How does lab validation work?',
                answer:
                    'Labs can include automatic validation that checks whether you completed the required task correctly. This allows you to receive feedback without having to manually compare your work with a solution.',
            },
            {
                question: 'Do I need Linux installed on my computer?',
                answer:
                    'Not necessarily. LearnOps is designed around browser-based learning and practical environments, so the long-term goal is to make Linux practice accessible without requiring every learner to configure a local Linux environment.',
            },
            {
                question: 'Can I track my learning progress?',
                answer:
                    'Yes. LearnOps includes progress tracking so you can see which lessons you have completed and keep track of your learning journey.',
            },
        ],
    },
    {
        category: 'Account & Platform',
        icon: ShieldCheck,
        questions: [
            {
                question: 'Do I need an account?',
                answer:
                    'You can explore the public parts of LearnOps without an account. An account is required for features such as saving your learning progress and using personalized parts of the platform.',
            },
            {
                question: 'Can I reset my password?',
                answer:
                    'Yes. LearnOps provides account security features including password management and password reset functionality.',
            },
            {
                question: 'Is my learning progress saved?',
                answer:
                    'Yes. Your progress is associated with your LearnOps account so you can continue learning without losing your completed lessons.',
            },
        ],
    },
    {
        category: 'Open Source',
        icon: GitBranch,
        questions: [
            {
                question: 'Is LearnOps open source?',
                answer:
                    'LearnOps is being built with open source as part of its long-term direction. The repository may remain private while the core platform is still being completed, but the project is intended to become openly developed.',
            },
            {
                question: 'Can I contribute to LearnOps?',
                answer:
                    'Yes. Once the relevant parts of the project are open for contribution, you will be able to help with code, lessons, documentation, bug reports, ideas, and other improvements.',
            },
            {
                question: 'How can I report a bug?',
                answer:
                    'You can report problems through the LearnOps issue tracker. When reporting a bug, include what happened, what you expected to happen, and enough information for the problem to be reproduced.',
            },
        ],
    },
];

function FAQItem({
    question,
    answer,
    isOpen,
    onToggle,
}: {
    question: string;
    answer: string;
    isOpen: boolean;
    onToggle: () => void;
}) {
    return (
        <div
            className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${isOpen
                    ? 'border-primary-main/30 shadow-lg shadow-primary-main/5'
                    : 'border-zinc-200 shadow-sm hover:border-primary-main/20'
                }`}
        >
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-5 px-5 py-5 text-left sm:px-6"
            >
                <span className="text-sm font-semibold leading-6 text-zinc-900 sm:text-base">
                    {question}
                </span>

                <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${isOpen
                            ? 'bg-primary-main text-white'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                >
                    <ChevronDown
                        className={`h-4 w-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''
                            }`}
                    />
                </span>
            </button>

            <div
                className={`grid transition-all duration-300 ${isOpen
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
            >
                <div className="overflow-hidden">
                    <div className="border-t border-zinc-100 px-5 pb-5 pt-4 sm:px-6">
                        <p className="text-sm leading-7 text-zinc-600 sm:text-base">
                            {answer}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function FAQPage() {
    const [openItem, setOpenItem] = useState<string | null>(null);

    return (
        <>
            <Header />

            <main className="min-h-screen overflow-hidden bg-white text-zinc-800">

                {/* ================= HERO ================= */}

                <section className="relative overflow-hidden">
                    <div className="pointer-events-none absolute inset-0 -z-10">

                        <div className="absolute left-1/2 top-[-140px] h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[100px] sm:h-[500px] sm:w-[500px] sm:blur-[140px]" />

                        <div className="absolute -left-24 top-40 h-64 w-64 rounded-full bg-blue-500/5 blur-3xl sm:left-10 sm:h-80 sm:w-80" />

                        <div className="absolute -right-24 top-20 h-64 w-64 rounded-full bg-purple-500/5 blur-3xl sm:right-10 sm:h-80 sm:w-80" />

                        <div
                            className="absolute inset-0 opacity-[0.025]"
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)',
                                backgroundSize: '40px 40px',
                            }}
                        />

                    </div>

                    <div className="mx-auto max-w-4xl px-5 pb-12 pt-12 text-center sm:px-6 sm:pb-16 sm:pt-16 lg:px-8 lg:pb-20 lg:pt-20">

                        <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                            <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            Frequently Asked Questions
                        </span>

                        <h1 className="mt-5 text-4xl font-black leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl md:text-6xl lg:text-7xl">
                            Questions?
                            <span className="mt-1 block bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
                                We&apos;ve got answers.
                            </span>
                        </h1>

                        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:mt-6 sm:text-lg sm:leading-8">
                            Everything you need to know about LearnOps, the
                            learning experience, hands-on labs, and the project.
                        </p>

                    </div>
                </section>

                {/* ================= FAQ CONTENT ================= */}

                <section className="relative bg-zinc-50/50 py-12 sm:py-16 lg:py-20">

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white via-zinc-50/60 to-white" />

                    <div className="relative mx-auto max-w-4xl px-5 sm:px-6 lg:px-8">

                        <div className="space-y-12 sm:space-y-14">

                            {faqs.map((section) => {
                                const Icon = section.icon;

                                return (
                                    <div key={section.category}>

                                        <div className="mb-5 flex items-center gap-3">

                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-main/10">
                                                <Icon className="h-5 w-5 text-primary-main" />
                                            </div>

                                            <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                                                {section.category}
                                            </h2>

                                        </div>

                                        <div className="space-y-3">
                                            {section.questions.map((faq) => {
                                                const id = `${section.category}-${faq.question}`;

                                                return (
                                                    <FAQItem
                                                        key={id}
                                                        question={faq.question}
                                                        answer={faq.answer}
                                                        isOpen={openItem === id}
                                                        onToggle={() =>
                                                            setOpenItem(
                                                                openItem === id
                                                                    ? null
                                                                    : id
                                                            )
                                                        }
                                                    />
                                                );
                                            })}
                                        </div>

                                    </div>
                                );
                            })}

                        </div>

                    </div>

                </section>

                {/* ================= CONTACT CTA ================= */}

                <section className="pb-14 pt-12 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-16">

                    <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                        <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-6 py-10 text-center sm:px-10 sm:py-12">

                            <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-48 -translate-x-1/2 rounded-full bg-primary-main/20 blur-3xl" />

                            <div className="relative">

                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10">
                                    <Mail className="h-5 w-5 text-primary-main" />
                                </div>

                                <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
                                    Still have questions?
                                </h2>

                                <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base sm:leading-7">
                                    If you couldn&apos;t find what you were looking
                                    for, get in touch or let us know what needs
                                    to be explained better.
                                </p>

                                <a
                                    href="/contact"
                                    className="group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90 sm:w-auto"
                                >
                                    Contact LearnOps
                                    <Mail className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </a>

                            </div>

                        </div>

                    </div>

                </section>

            </main>
        </>
    );
}