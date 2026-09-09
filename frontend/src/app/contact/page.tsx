'use client';

import Link from 'next/link';
import {
    ArrowRight,
    Bug,
    Mail,
    MessageSquare,
    Send,
    Users,
} from 'lucide-react';
import { Header } from '@/components/Header';

function Linkedin({ className = 'h-4 w-4' }: { className?: string }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
        >
            <path
                d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.476-.9 1.637-1.85 3.37-1.85 3.604 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.554V9h3.565v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
            />
        </svg>
    );
}

function Github({ className = 'h-4 w-4' }: { className?: string }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
        >
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
            />
        </svg>
    );
}

export default function ContactPage() {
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
                            <MessageSquare className="h-4 w-4" />
                            Contact
                        </div>

                        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
                            Let&apos;s build LearnOps together.
                        </h1>

                        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                            Have a question, found a bug, or have an idea that could make
                            LearnOps better? We&apos;d love to hear from you.
                        </p>
                    </div>
                </div>
            </section>

            {/* Contact Options */}
            <section className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12">
                <div className="grid gap-6 md:grid-cols-3">
                    {/* Email */}
                    <a
                        href="mailto:hello@learnops.dev"
                        className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10"
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                            <Mail className="h-6 w-6" />
                        </div>

                        <h2 className="mt-6 text-xl font-bold text-zinc-900">Email</h2>

                        <p className="mt-2 text-sm leading-6 text-zinc-500">
                            For general questions, privacy concerns, or anything else.
                        </p>

                        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary-main">
                            hello@learnops.dev
                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </div>
                    </a>

                    {/* GitHub */}
                    <a
                        href="https://github.com/shaheeeer-dev/LearnOps"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10"
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                            <Github className="h-6 w-6" />
                        </div>

                        <h2 className="mt-6 text-xl font-bold text-zinc-900">GitHub</h2>

                        <p className="mt-2 text-sm leading-6 text-zinc-500">
                            Report bugs, suggest improvements, or contribute to the project.
                        </p>

                        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary-main">
                            View repository
                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </div>
                    </a>

                    {/* LinkedIn */}
                    <a
                        href="https://www.linkedin.com/in/shaheer-dev/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10"
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                            <Linkedin className="h-6 w-6" />
                        </div>

                        <h2 className="mt-6 text-xl font-bold text-zinc-900">
                            LinkedIn
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-zinc-500">
                            Connect with the person behind LearnOps and follow the project.
                        </p>

                        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary-main">
                            Connect
                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </div>
                    </a>
                </div>
            </section>

            {/* Contact Form */}
            <section className="bg-zinc-50/50">
                <div className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12">
                    <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
                        <div>
                            <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <Send className="h-6 w-6" />
                            </div>

                            <h2 className="text-3xl font-bold text-zinc-900">
                                Send us a message
                            </h2>

                            <p className="mt-4 leading-7 text-zinc-600">
                                Whether you&apos;re learning with LearnOps, contributing to
                                the project, or simply have an idea, your feedback helps shape
                                the platform.
                            </p>

                            <div className="mt-8 rounded-2xl border border-primary-main/20 bg-primary-main/5 p-5">
                                <p className="text-sm leading-6 text-zinc-600">
                                    The contact form is currently a frontend interface. For the
                                    fastest response, use the email address or GitHub repository
                                    above.
                                </p>
                            </div>
                        </div>

                        <form className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
                            <div className="grid gap-6 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="name"
                                        className="mb-2 block text-sm font-semibold text-zinc-900"
                                    >
                                        Name
                                    </label>

                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        placeholder="Your name"
                                        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-primary-main focus:ring-2 focus:ring-primary-main/10"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="email"
                                        className="mb-2 block text-sm font-semibold text-zinc-900"
                                    >
                                        Email
                                    </label>

                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-primary-main focus:ring-2 focus:ring-primary-main/10"
                                    />
                                </div>
                            </div>

                            <div className="mt-6">
                                <label
                                    htmlFor="subject"
                                    className="mb-2 block text-sm font-semibold text-zinc-900"
                                >
                                    Subject
                                </label>

                                <select
                                    id="subject"
                                    name="subject"
                                    defaultValue=""
                                    className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition focus:border-primary-main focus:ring-2 focus:ring-primary-main/10"
                                >
                                    <option value="" disabled>
                                        Select a subject
                                    </option>
                                    <option value="general">General Question</option>
                                    <option value="bug">Report a Bug</option>
                                    <option value="feedback">Give Feedback</option>
                                    <option value="contribution">Contribution</option>
                                    <option value="privacy">Privacy</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <div className="mt-6">
                                <label
                                    htmlFor="message"
                                    className="mb-2 block text-sm font-semibold text-zinc-900"
                                >
                                    Message
                                </label>

                                <textarea
                                    id="message"
                                    name="message"
                                    rows={6}
                                    placeholder="Tell us what you have in mind..."
                                    className="w-full resize-none rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-primary-main focus:ring-2 focus:ring-primary-main/10"
                                />
                            </div>

                            <button
                                type="button"
                                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-0.5 hover:bg-primary-main/90"
                            >
                                Send Message
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </form>
                    </div>
                </div>
            </section>

            {/* Other Ways */}
            <section className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12">
                <div className="mb-10">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                        <Users className="h-4 w-4" />
                        Get involved
                    </div>

                    <h2 className="text-3xl font-bold text-zinc-900">
                        Other ways to help
                    </h2>

                    <p className="mt-3 max-w-2xl text-zinc-600">
                        You don&apos;t always need to send a message. There are several
                        ways you can help improve LearnOps.
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    <a
                        href="https://github.com/shaheeeer-dev/LearnOps/issues"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10"
                    >
                        <Bug className="h-6 w-6 text-primary-main" />

                        <h3 className="mt-5 text-lg font-bold text-zinc-900">
                            Report an Issue
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-zinc-500">
                            Found something broken? Open an issue and help us improve it.
                        </p>

                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-main">
                            Open GitHub Issues
                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
                    </a>

                    <a
                        href="https://github.com/shaheeeer-dev/LearnOps/issues"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10"
                    >
                        <MessageSquare className="h-6 w-6 text-primary-main" />

                        <h3 className="mt-5 text-lg font-bold text-zinc-900">
                            Give Feedback
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-zinc-500">
                            Share an idea, improvement, or suggestion for the platform.
                        </p>

                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-main">
                            Share Feedback
                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
                    </a>

                    <Link
                        href="/contributing"
                        className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10"
                    >
                        <Users className="h-6 w-6 text-primary-main" />

                        <h3 className="mt-5 text-lg font-bold text-zinc-900">
                            Contribute
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-zinc-500">
                            Help build LearnOps and make DevOps learning better for everyone.
                        </p>

                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-main">
                            Start Contributing
                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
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
