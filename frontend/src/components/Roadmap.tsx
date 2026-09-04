'use client';

import {
  Terminal,
  SquareTerminal,
  Globe,
  GitBranch,
  Container,
  Boxes,
  Blocks,
  Cloud,
  Workflow,
} from 'lucide-react';

import { motion } from 'framer-motion';

const roadmap = [
  {
    title: 'Linux Fundamentals',
    status: 'Current Course',
    active: true,
    icon: Terminal,
  },
  {
    title: 'Shell Scripting',
    status: 'Coming Soon',
    active: false,
    icon: SquareTerminal,
  },
  {
    title: 'Networking',
    status: 'Coming Soon',
    active: false,
    icon: Globe,
  },
  {
    title: 'Git',
    status: 'Coming Soon',
    active: false,
    icon: GitBranch,
  },
  {
    title: 'Docker',
    status: 'Coming Soon',
    active: false,
    icon: Container,
  },
  {
    title: 'Kubernetes',
    status: 'Coming Soon',
    active: false,
    icon: Boxes,
  },
  {
    title: 'Terraform',
    status: 'Coming Soon',
    active: false,
    icon: Blocks,
  },
  {
    title: 'AWS',
    status: 'Coming Soon',
    active: false,
    icon: Cloud,
  },
  {
    title: 'CI / CD',
    status: 'Coming Soon',
    active: false,
    icon: Workflow,
  },
];

export function Roadmap() {
  return (
    <section className="mt-14 px-4 sm:px-6">
      {/* Header */}
      <div className="text-center">
        <span className="rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
          Learning Journey
        </span>
        <h2 className="mt-5 text-4xl font-bold text-zinc-900">
          DevOps Engineer Roadmap
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-zinc-600">
          Follow the recommended learning path from Linux fundamentals
          to cloud infrastructure and modern DevOps practices.
        </p>
      </div>

      {/* Timeline */}
      <div className="relative mx-auto mt-20 max-w-6xl">
        {/* Desktop & Tablet: Center Line (hidden on mobile) */}
        <motion.div
          initial={{ scaleY: 0 }}
          whileInView={{ scaleY: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2 }}
          style={{ transformOrigin: 'top' }}
          className="absolute left-1/2 top-0 hidden h-full w-[3px] -translate-x-1/2 rounded-full bg-primary-main/20 md:block"
        />

        {/* Desktop Layout (alternating left/right) */}
        <div className="hidden md:block">
          <div className="space-y-16">
            {roadmap.map((item, index) => {
              const Icon = item.icon;
              const left = index % 2 === 0;

              return (
                <motion.div
                  key={item.title}
                  initial={{
                    opacity: 0,
                    x: left ? -80 : 80,
                    y: 40,
                  }}
                  whileInView={{
                    opacity: 1,
                    x: 0,
                    y: 0,
                  }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.08,
                  }}
                  className="relative grid grid-cols-[1fr_auto_1fr] items-center"
                >
                  {/* LEFT CARD */}
                  <div className="flex justify-end pr-10">
                    {left && (
                      <TimelineCard
                        item={item}
                        Icon={Icon}
                        isLeft={true}
                      />
                    )}
                  </div>

                  {/* CENTER DOT */}
                  <div className="relative z-20 flex flex-col items-center">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-4 ${
                        item.active
                          ? 'border-primary-main bg-primary-main text-white shadow-lg shadow-primary-main/30'
                          : 'border-primary-main bg-white text-primary-main'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  {/* RIGHT CARD */}
                  <div className="flex justify-start pl-10">
                    {!left && (
                      <TimelineCard
                        item={item}
                        Icon={Icon}
                        isLeft={false}
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Mobile Layout (dot left, card right) */}
        <div className="block md:hidden">
          {/* Vertical line on the left */}
          <div className="absolute left-4 top-0 h-full w-[3px] rounded-full bg-primary-main/20" />

          <div className="space-y-12">
            {roadmap.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.title}
                  initial={{
                    opacity: 0,
                    x: -30,
                    y: 20,
                  }}
                  whileInView={{
                    opacity: 1,
                    x: 0,
                    y: 0,
                  }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: 0.5,
                    delay: index * 0.06,
                  }}
                  className="flex items-start gap-4 pl-2"
                >
                  {/* Dot on the left */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 ${
                        item.active
                          ? 'border-primary-main bg-primary-main text-white shadow-lg shadow-primary-main/30'
                          : 'border-primary-main bg-white text-primary-main'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Card on the right */}
                  <div className="flex-1">
                    <div
                      className={`w-full rounded-3xl border p-5 transition-all duration-300 ${
                        item.active
                          ? 'border-primary-main bg-gradient-to-br from-primary-main to-violet-600 text-white shadow-xl shadow-primary-main/20'
                          : 'border-zinc-200 bg-white hover:border-primary-main/30'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className={`rounded-2xl p-2 ${
                            item.active
                              ? 'bg-white/15'
                              : 'bg-primary-main/10'
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${
                              item.active
                                ? 'text-white'
                                : 'text-primary-main'
                            }`}
                          />
                        </div>
                        {item.active && (
                          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                            Current
                          </span>
                        )}
                      </div>
                      <h3
                        className={`mt-4 text-xl font-bold ${
                          item.active
                            ? 'text-white'
                            : 'text-zinc-900'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p
                        className={`mt-1 text-sm ${
                          item.active
                            ? 'text-white/80'
                            : 'text-zinc-500'
                        }`}
                      >
                        {item.status}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// ========== Reusable Card for Desktop ==========
function TimelineCard({
  item,
  Icon,
  isLeft,
}: {
  item: any;
  Icon: any;
  isLeft: boolean;
}) {
  return (
    <div
      className={`group w-full max-w-sm rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
        item.active
          ? 'border-primary-main bg-gradient-to-br from-primary-main to-violet-600 text-white shadow-xl shadow-primary-main/20'
          : 'border-zinc-200 bg-white hover:border-primary-main/30'
      }`}
    >
      <div className="flex items-start justify-between">
        <div
          className={`rounded-2xl p-3 transition-transform duration-300 group-hover:rotate-6 ${
            item.active
              ? 'bg-white/15'
              : 'bg-primary-main/10'
          }`}
        >
          <Icon
            className={`h-6 w-6 ${
              item.active
                ? 'text-white'
                : 'text-primary-main'
            }`}
          />
        </div>
        {item.active && (
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            Current
          </span>
        )}
      </div>
      <h3
        className={`mt-6 text-2xl font-bold ${
          item.active
            ? 'text-white'
            : 'text-zinc-900 group-hover:text-primary-main'
        }`}
      >
        {item.title}
      </h3>
      <p
        className={`mt-2 text-sm ${
          item.active
            ? 'text-white/80'
            : 'text-zinc-500'
        }`}
      >
        {item.status}
      </p>
    </div>
  );
}