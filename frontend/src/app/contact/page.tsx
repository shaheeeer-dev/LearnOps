'use client';

import Link from 'next/link';
import {
    Mail,
    MessageSquare,
    Bug,
    Lightbulb,
    ArrowRight,
    ExternalLink,
} from 'lucide-react';
import { Header } from '@/components/Header';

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

const contactOptions = [
    {
        icon: Bug,
        title: 'Report an Issue',
        description:
            'Found a bug or something that is not working correctly? Open an issue on GitHub.',
        action: 'Open GitHub Issues',
        href: 'https://github.com/shaheeeer-dev/LearnOps/issues',
    },
    {
        icon: Lightbulb,
        title: 'Give Feedback',
        description:
            'Have an idea for a lesson, lab, feature, or improvement? We would love to hear it.',
        action: 'Share your idea',
        href: 'https://github.com/shaheeeer-dev/LearnOps/issues',
    },
    {
        icon: MessageSquare,
        title: 'Community',
        description:
            'Want to contribute to LearnOps or help improve the learning experience?',
        action: 'Start contributing',
        href: '/contributing',
    },
];

export default function ContactPage() {
    return (
        <div className="min-h-screen bg-white text-zinc-800">
            <Header />

            {/* Hero */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 -z-10 overflow-hidden">
                    <div className="absolute left-1/2 top-20 h-[450px] w-[450px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[140px]" />
                    <div className="absolute left-10 top-60 h-72 w-72 rounded-full bg-blue-500/5 blur-3xl" />
                    <div className="absolute right-10 top-32 h-80 w-80 rounded-full bg-purple-500/5 blur-3xl" />

                    <div
                        className="absolute inset-0 opacity-[0.03]"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)',
                            backgroundSize: '50px 50px',
                        }}
                    />
                </div>

                <div className="mx-auto max-w-5xl px-6 pb-16 pt-16 sm:pb-20 sm:pt-24">
                    <div className="text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                            <Mail className="h-4 w-4" />
                            We&apos;d Love to Hear From You
                        </span>

                        <h1 className="mt-6 text-4xl font-black text-zinc-900 sm:text-5xl lg:text-6xl">
                            Get in{' '}
                            <span className="bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
                                Touch
                            </span>
                        </h1>

                        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                            Have a question, found a bug, or have an idea that could make
                            LearnOps better? Reach out.
                        </p>
                    </div>
                </div>
            </section>

            {/* Main */}
            <main className="mx-auto max-w-7xl px-6 pb-24">
                <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr]">
                    {/* Contact information */}
                    <div>
                        <span className="text-sm font-semibold uppercase tracking-wider text-primary-main">
                            Contact LearnOps
                        </span>

                        <h2 className="mt-3 text-3xl font-bold text-zinc-900 sm:text-4xl">
                            Let&apos;s build better learning experiences.
                        </h2>

                        <p className="mt-5 max-w-xl leading-7 text-zinc-600">
                            LearnOps is being built as an open learning platform. Feedback
                            from learners and contributors helps shape what we build next.
                        </p>

                        <div className="mt-8 space-y-4">
                            <a
                                href="mailto:hello@learnops.dev"
                                className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-lg hover:shadow-primary-main/10"
                            >
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10">
                                    <Mail className="h-6 w-6 text-primary-main" />
                                </div>

                                <div className="min-w-0">
                                    <p className="text-sm text-zinc-500">Email</p>
                                    <p className="mt-1 font-semibold text-zinc-900">
                                        hello@learnops.dev
                                    </p>
                                </div>

                                <ArrowRight className="ml-auto h-5 w-5 text-zinc-400 transition-transform group-hover:translate-x-1 group-hover:text-primary-main" />
                            </a>

                            <a
                                href="https://github.com/shaheeeer-dev/LearnOps"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-lg hover:shadow-primary-main/10"
                            >
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-white">
                                    <Github className="h-6 w-6" />
                                </div>

                                <div className="min-w-0">
                                    <p className="text-sm text-zinc-500">GitHub</p>
                                    <p className="mt-1 font-semibold text-zinc-900">
                                        LearnOps Repository
                                    </p>
                                </div>

                                <ExternalLink className="ml-auto h-5 w-5 text-zinc-400 transition-colors group-hover:text-primary-main" />
                            </a>

                            <a
                                href="https://www.linkedin.com/in/shaheer-dev/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-lg hover:shadow-primary-main/10"
                            >
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-main/10">
                                    <Linkedin className="h-6 w-6 text-primary-main" />
                                </div>

                                <div className="min-w-0">
                                    <p className="text-sm text-zinc-500">LinkedIn</p>
                                    <p className="mt-1 font-semibold text-zinc-900">
                                        Connect with the creator
                                    </p>
                                </div>

                                <ExternalLink className="ml-auto h-5 w-5 text-zinc-400 transition-colors group-hover:text-primary-main" />
                            </a>
                        </div>
                    </div>

                    {/* Contact form */}
                    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-200/50 sm:p-8">
                        <div>
                            <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3 py-1 text-xs font-semibold text-primary-main">
                                Send a message
                            </span>

                            <h2 className="mt-4 text-2xl font-bold text-zinc-900">
                                How can we help?
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-zinc-500">
                                Fill out the form and we&apos;ll get back to you.
                            </p>
                        </div>

                        <form className="mt-8 space-y-5">
                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="name"
                                        className="text-sm font-medium text-zinc-700"
                                    >
                                        Name
                                    </label>

                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        placeholder="Your name"
                                        className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-primary-main focus:ring-4 focus:ring-primary-main/10"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="email"
                                        className="text-sm font-medium text-zinc-700"
                                    >
                                        Email
                                    </label>

                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-primary-main focus:ring-4 focus:ring-primary-main/10"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="subject"
                                    className="text-sm font-medium text-zinc-700"
                                >
                                    Subject
                                </label>

                                <select
                                    id="subject"
                                    name="subject"
                                    defaultValue=""
                                    className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition focus:border-primary-main focus:ring-4 focus:ring-primary-main/10"
                                >
                                    <option value="" disabled>
                                        Select a topic
                                    </option>
                                    <option value="general">General Question</option>
                                    <option value="bug">Report a Bug</option>
                                    <option value="feedback">Feedback</option>
                                    <option value="contribution">Contribution</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="message"
                                    className="text-sm font-medium text-zinc-700"
                                >
                                    Message
                                </label>

                                <textarea
                                    id="message"
                                    name="message"
                                    rows={6}
                                    placeholder="Tell us what you have in mind..."
                                    className="mt-2 w-full resize-none rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-primary-main focus:ring-4 focus:ring-primary-main/10"
                                />
                            </div>

                            <button
                                type="submit"
                                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-6 py-3.5 font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90"
                            >
                                Send Message
                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </button>

                            <p className="text-center text-xs leading-5 text-zinc-400">
                                This form is currently a frontend interface. You can also
                                contact us directly through email or GitHub.
                            </p>
                        </form>
                    </div>
                </div>

                {/* Other ways */}
                <section className="mt-20">
                    <div className="text-center">
                        <span className="text-sm font-semibold uppercase tracking-wider text-primary-main">
                            Other ways to help
                        </span>

                        <h2 className="mt-3 text-3xl font-bold text-zinc-900 sm:text-4xl">
                            Choose what fits you.
                        </h2>

                        <p className="mx-auto mt-4 max-w-2xl text-zinc-600">
                            Whether you found a bug or simply have an idea, every useful
                            contribution helps LearnOps improve.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-6 md:grid-cols-3">
                        {contactOptions.map((option) => {
                            const Icon = option.icon;

                            const isExternal = option.href.startsWith('http');

                            return (
                                <div
                                    key={option.title}
                                    className="group rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-primary-main/30 hover:shadow-2xl hover:shadow-primary-main/10"
                                >
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-main/10 transition group-hover:bg-primary-main">
                                        <Icon className="h-7 w-7 text-primary-main transition-colors group-hover:text-white" />
                                    </div>

                                    <h3 className="mt-6 text-xl font-bold text-zinc-900">
                                        {option.title}
                                    </h3>

                                    <p className="mt-3 leading-7 text-zinc-600">
                                        {option.description}
                                    </p>

                                    {isExternal ? (
                                        <a
                                            href={option.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group/link mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary-main"
                                        >
                                            {option.action}
                                            <ExternalLink className="h-4 w-4 transition-transform group-hover/link:translate-x-1" />
                                        </a>
                                    ) : (
                                        <Link
                                            href={option.href}
                                            className="group/link mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary-main"
                                        >
                                            {option.action}
                                            <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" />
                                        </Link>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}

function Footer() {
    return (
        <footer className="border-t border-zinc-800 bg-zinc-900 pb-6 pt-12 text-zinc-300">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                    <FooterColumn
                        title="About"
                        links={[
                            ['Our mission', '/about'],
                            ['Open source', '/open-source'],
                            ['Contributing', '/contributing'],
                        ]}
                    />

                    <FooterColumn
                        title="Learning"
                        links={[
                            ['All lessons', '/dashboard'],
                            ['Learning paths', '/dashboard#learning-journey'],
                            ['Quizzes', '/dashboard'],
                        ]}
                    />

                    <FooterColumn
                        title="Support"
                        links={[
                            ['FAQ', '/faq'],
                            ['Report an issue', 'https://github.com/shaheeeer-dev/LearnOps/issues'],
                            ['Contact', '/contact'],
                        ]}
                    />

                    <FooterColumn
                        title="Stay connected"
                        links={[
                            ['Creator', 'https://shaheer-dev.netlify.app/'],
                            ['LinkedIn', 'https://www.linkedin.com/in/shaheer-dev/'],
                            ['GitHub', 'https://github.com/shaheeeer-dev'],
                        ]}
                    />
                </div>

                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-700 pt-8 text-sm text-zinc-500 sm:flex-row">
                    <p>© {new Date().getFullYear()} LearnOps. All rights reserved.</p>

                    <div className="flex gap-6">
                        <Link href="/privacy" className="transition-colors hover:text-primary-main">
                            Privacy
                        </Link>
                        <Link href="/terms" className="transition-colors hover:text-primary-main">
                            Terms
                        </Link>
                        <Link href="/contact" className="transition-colors hover:text-primary-main">
                            Contact
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}

function FooterColumn({
    title,
    links,
}: {
    title: string;
    links: [string, string][];
}) {
    return (
        <div>
            <h4 className="text-sm font-semibold text-white">{title}</h4>

            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
                {links.map(([label, href]) => (
                    <li key={label}>
                        <Link
                            href={href}
                            className="transition-colors hover:text-primary-main"
                        >
                            {label}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}