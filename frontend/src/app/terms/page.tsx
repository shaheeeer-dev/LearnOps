'use client';

import Link from 'next/link';
import {
    AlertCircle,
    ArrowRight,
    BookOpen,
    Code2,
    FileText,
    FlaskConical,
    ShieldCheck,
} from 'lucide-react';
import { Header } from '@/components/Header';

export default function TermsPage() {
    return (
        <main className="min-h-screen bg-white text-zinc-800">
            <Header />

            {/* Hero */}
            <section className="relative overflow-hidden border-b border-zinc-200 bg-white">
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -left-32 -top-32 h-72 w-72 rounded-full bg-primary-main/10 blur-3xl" />
                    <div className="absolute -right-32 top-20 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
                    <div className="absolute bottom-0 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-purple-500/10 blur-3xl" />
                </div>

                <div
                    className="absolute inset-0 opacity-[0.035]"
                    style={{
                        backgroundImage:
                            'linear-gradient(#6F41EC 1px, transparent 1px), linear-gradient(90deg, #6F41EC 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />

                <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12">
                    <div className="max-w-3xl">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                            <FileText className="h-4 w-4" />
                            Terms of Service
                        </div>

                        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
                            The rules for using LearnOps.
                        </h1>

                        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                            These terms explain the basic rules and responsibilities that
                            apply when using LearnOps and its learning resources.
                        </p>

                        <p className="mt-4 text-sm text-zinc-500">
                            Last updated: September 10, 2026
                        </p>
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <section className="mx-auto max-w-5xl px-6 py-16 sm:px-8 lg:px-12">
                <div className="space-y-12">
                    {/* Using LearnOps */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <BookOpen className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Using LearnOps
                            </h2>
                        </div>

                        <div className="space-y-4 leading-7 text-zinc-600">
                            <p>
                                LearnOps provides educational content, quizzes, labs, and other
                                resources intended to help users learn Linux, DevOps, cloud,
                                automation, and related technologies.
                            </p>

                            <p>
                                You agree to use LearnOps responsibly and in accordance with
                                applicable laws and these terms.
                            </p>

                            <p>
                                You must provide accurate information when creating an account
                                and should keep your account credentials secure.
                            </p>
                        </div>
                    </section>

                    {/* Learning Content */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <Code2 className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Learning Content
                            </h2>
                        </div>

                        <div className="space-y-4 leading-7 text-zinc-600">
                            <p>
                                LearnOps content is provided for educational purposes. Concepts
                                and examples should be tested carefully before being applied to
                                production systems.
                            </p>

                            <p>
                                Completing a lesson, quiz, or lab does not guarantee a
                                particular academic, professional, certification, or
                                employment outcome.
                            </p>

                            <p>
                                Content may change over time as technologies, best practices,
                                and the LearnOps curriculum evolve.
                            </p>
                        </div>
                    </section>

                    {/* Labs */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <FlaskConical className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Labs &amp; Environments
                            </h2>
                        </div>

                        <div className="space-y-4 leading-7 text-zinc-600">
                            <p>
                                LearnOps labs are designed for educational practice. Lab
                                environments may be temporary, isolated, limited, or reset
                                without notice.
                            </p>

                            <p>
                                You must not use LearnOps lab environments to attack,
                                compromise, scan, abuse, or interfere with systems outside the
                                intended learning environment.
                            </p>

                            <p>
                                Do not use lab environments to store sensitive personal data,
                                credentials, malware, or other material that could put the
                                platform or other users at risk.
                            </p>
                        </div>
                    </section>

                    {/* Acceptable Use */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <ShieldCheck className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Acceptable Use
                            </h2>
                        </div>

                        <div className="space-y-4 leading-7 text-zinc-600">
                            <p>
                                You may not use LearnOps to interfere with the operation of the
                                platform, bypass security controls, gain unauthorized access,
                                distribute harmful software, or abuse infrastructure.
                            </p>

                            <p>
                                You may not attempt to access another user&apos;s account or
                                private information.
                            </p>

                            <p>
                                We may restrict or suspend access when necessary to protect
                                LearnOps, its users, infrastructure, or learning environments.
                            </p>
                        </div>
                    </section>

                    {/* Intellectual Property */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <FileText className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Intellectual Property
                            </h2>
                        </div>

                        <div className="space-y-4 leading-7 text-zinc-600">
                            <p>
                                LearnOps source code and educational materials may be released
                                under their respective licenses. Different parts of the
                                project may have different licensing terms.
                            </p>

                            <p>
                                You should review the applicable license before copying,
                                modifying, redistributing, or using LearnOps content or code.
                            </p>

                            <p>
                                Third-party names, trademarks, documentation, and technologies
                                referenced by LearnOps remain the property of their respective
                                owners.
                            </p>
                        </div>
                    </section>

                    {/* Availability */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <AlertCircle className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Availability &amp; Changes
                            </h2>
                        </div>

                        <div className="space-y-4 leading-7 text-zinc-600">
                            <p>
                                LearnOps is an evolving platform. Features, lessons, labs,
                                infrastructure, and availability may change as the project
                                develops.
                            </p>

                            <p>
                                We may temporarily disable parts of the platform for
                                maintenance, development, security, or infrastructure reasons.
                            </p>

                            <p>
                                We do not guarantee that every feature or service will always
                                be available or error-free.
                            </p>
                        </div>
                    </section>

                    {/* Updates */}
                    <section>
                        <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-8">
                            <h2 className="text-2xl font-bold text-zinc-900">
                                Updates to These Terms
                            </h2>

                            <p className="mt-4 leading-7 text-zinc-600">
                                These terms may be updated as LearnOps grows or its features
                                change. The latest version will be published on this page with
                                an updated date.
                            </p>

                            <Link
                                href="/contact"
                                className="mt-6 inline-flex items-center gap-2 font-semibold text-primary-main transition hover:gap-3"
                            >
                                Contact LearnOps
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    </section>
                </div>
            </section>

            {/* CTA */}
            <section className="px-6 pb-20 sm:px-8 lg:px-12">
                <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary-main to-violet-600 p-8 text-white shadow-xl shadow-primary-main/20 sm:p-12">
                    <h2 className="text-3xl font-bold">
                        Have a question about these terms?
                    </h2>

                    <p className="mt-3 max-w-2xl text-white/80">
                        If something isn&apos;t clear, feel free to contact us.
                    </p>

                    <Link
                        href="/contact"
                        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-primary-main transition hover:bg-zinc-100"
                    >
                        Contact Us
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-zinc-200 bg-zinc-50/50">
                <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
                    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <div className="text-xl font-bold text-zinc-900">LearnOps</div>
                            <p className="mt-3 max-w-xs text-sm leading-6 text-zinc-500">
                                Learn DevOps by understanding concepts and practicing them in
                                real environments.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-semibold text-zinc-900">Learning</h3>
                            <div className="mt-4 space-y-3 text-sm text-zinc-500">
                                <Link
                                    href="/dashboard"
                                    className="block transition hover:text-primary-main"
                                >
                                    Learning Journey
                                </Link>
                                <Link
                                    href="/faq"
                                    className="block transition hover:text-primary-main"
                                >
                                    FAQ
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h3 className="font-semibold text-zinc-900">Support</h3>
                            <div className="mt-4 space-y-3 text-sm text-zinc-500">
                                <Link
                                    href="/contributing"
                                    className="block transition hover:text-primary-main"
                                >
                                    Contributing
                                </Link>
                                <Link
                                    href="/feedback"
                                    className="block transition hover:text-primary-main"
                                >
                                    Give Feedback
                                </Link>
                                <Link
                                    href="/contact"
                                    className="block transition hover:text-primary-main"
                                >
                                    Contact
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h3 className="font-semibold text-zinc-900">Legal</h3>
                            <div className="mt-4 space-y-3 text-sm text-zinc-500">
                                <Link
                                    href="/privacy"
                                    className="block transition hover:text-primary-main"
                                >
                                    Privacy
                                </Link>
                                <Link
                                    href="/terms"
                                    className="block transition hover:text-primary-main"
                                >
                                    Terms
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="mt-12 border-t border-zinc-200 pt-6 text-sm text-zinc-500">
                        © 2026 LearnOps. Built for practical DevOps learning.
                    </div>
                </div>
            </footer>
        </main>
    );
}