'use client';

import {
  Terminal,
  SquareTerminal,
  Globe,
  GitBranch,
  Server,
  Container,
  Workflow,
  Cloud,
  Blocks,
  Boxes,
  BarChart3,
  ShieldCheck,
  Settings,
  Rocket,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

type RoadmapItem = {
  title: string;
  status: string;
  active: boolean;
  icon: LucideIcon;
  description: string;
  topics: string[];
};

const roadmap: RoadmapItem[] = [
  {
    title: 'Linux Fundamentals',
    status: 'Current Course',
    active: true,
    icon: Terminal,
    description:
      'Build a strong foundation in Linux systems, administration, and troubleshooting.',
    topics: [
      'Filesystem',
      'Permissions',
      'Users & Groups',
      'Processes',
      'Services',
      'SSH',
      'Logs',
      'Storage',
    ],
  },
  {
    title: 'Shell Scripting',
    status: 'Coming Soon',
    active: false,
    icon: SquareTerminal,
    description:
      'Automate repetitive tasks and system operations using Bash scripting.',
    topics: [
      'Bash',
      'Variables',
      'Conditions',
      'Loops',
      'Functions',
      'Pipes',
      'awk',
      'sed',
    ],
  },
  {
    title: 'Networking Fundamentals',
    status: 'Coming Soon',
    active: false,
    icon: Globe,
    description:
      'Understand how systems communicate across networks and the internet.',
    topics: [
      'TCP/IP',
      'OSI',
      'IP Addressing',
      'DNS',
      'HTTP',
      'TCP/UDP',
      'Routing',
      'Firewalls',
    ],
  },
  {
    title: 'Git & GitHub',
    status: 'Coming Soon',
    active: false,
    icon: GitBranch,
    description:
      'Learn modern version control and collaborative software development workflows.',
    topics: [
      'Git',
      'Branches',
      'Merge',
      'Rebase',
      'Conflicts',
      'Pull Requests',
      'Issues',
      'Workflows',
    ],
  },
  {
    title: 'Web Servers & Nginx',
    status: 'Coming Soon',
    active: false,
    icon: Server,
    description:
      'Deploy applications behind production-ready web servers and reverse proxies.',
    topics: [
      'Nginx',
      'Reverse Proxy',
      'Load Balancing',
      'SSL/TLS',
      'HTTP',
      'Domains',
      'Caching',
    ],
  },
  {
    title: 'Docker & Containers',
    status: 'Coming Soon',
    active: false,
    icon: Container,
    description:
      'Package, run, network, and manage applications using containers.',
    topics: [
      'Images',
      'Containers',
      'Dockerfile',
      'Volumes',
      'Networks',
      'Compose',
      'Registries',
      'Security',
    ],
  },
  {
    title: 'CI/CD',
    status: 'Coming Soon',
    active: false,
    icon: Workflow,
    description:
      'Build automated pipelines that test, build, and deploy software reliably.',
    topics: [
      'GitHub Actions',
      'Jenkins',
      'Pipelines',
      'Testing',
      'Artifacts',
      'Secrets',
      'Deployments',
      'Rollbacks',
    ],
  },
  {
    title: 'Cloud Fundamentals',
    status: 'Coming Soon',
    active: false,
    icon: Cloud,
    description:
      'Understand the core concepts behind modern cloud infrastructure.',
    topics: [
      'IaaS',
      'PaaS',
      'Regions',
      'Compute',
      'Storage',
      'Databases',
      'IAM',
      'Networking',
    ],
  },
  {
    title: 'AWS & Cloud Infrastructure',
    status: 'Coming Soon',
    active: false,
    icon: Cloud,
    description:
      'Work with real cloud infrastructure and deploy scalable applications on AWS.',
    topics: [
      'EC2',
      'VPC',
      'S3',
      'RDS',
      'IAM',
      'Route 53',
      'Load Balancer',
      'CloudWatch',
    ],
  },
  {
    title: 'Infrastructure as Code',
    status: 'Coming Soon',
    active: false,
    icon: Blocks,
    description:
      'Provision and manage infrastructure using version-controlled code.',
    topics: [
      'Terraform',
      'Providers',
      'Resources',
      'Variables',
      'Outputs',
      'State',
      'Modules',
      'Remote State',
    ],
  },
  {
    title: 'Kubernetes',
    status: 'Coming Soon',
    active: false,
    icon: Boxes,
    description:
      'Orchestrate containers and operate applications at scale.',
    topics: [
      'Pods',
      'Deployments',
      'Services',
      'Ingress',
      'ConfigMaps',
      'Secrets',
      'Volumes',
      'Helm',
    ],
  },
  {
    title: 'Configuration Management',
    status: 'Coming Soon',
    active: false,
    icon: Settings,
    description:
      'Automate server configuration and application provisioning.',
    topics: [
      'Ansible',
      'Inventory',
      'Playbooks',
      'Roles',
      'Variables',
      'Idempotency',
      'Provisioning',
    ],
  },
  {
    title: 'Observability',
    status: 'Coming Soon',
    active: false,
    icon: BarChart3,
    description:
      'Monitor systems, understand failures, and build reliable infrastructure.',
    topics: [
      'Logging',
      'Metrics',
      'Monitoring',
      'Alerting',
      'Prometheus',
      'Grafana',
      'Health Checks',
      'Tracing',
    ],
  },
  {
    title: 'DevSecOps',
    status: 'Coming Soon',
    active: false,
    icon: ShieldCheck,
    description:
      'Integrate security throughout development, infrastructure, and deployment.',
    topics: [
      'IAM',
      'Secrets',
      'TLS',
      'SAST',
      'DAST',
      'Dependency Scanning',
      'Containers',
      'Vulnerabilities',
    ],
  },
  {
    title: 'Production & Reliability',
    status: 'Coming Soon',
    active: false,
    icon: Rocket,
    description:
      'Learn the practices required to operate reliable production systems.',
    topics: [
      'High Availability',
      'Backups',
      'Disaster Recovery',
      'Autoscaling',
      'Blue/Green',
      'Canary',
      'Zero Downtime',
      'Cost Optimization',
    ],
  },
  {
    title: 'Real-World DevOps Projects',
    status: 'Coming Soon',
    active: false,
    icon: Rocket,
    description:
      'Put everything together through realistic end-to-end DevOps projects.',
    topics: [
      'CI/CD',
      'Docker',
      'AWS',
      'Terraform',
      'Kubernetes',
      'Monitoring',
      'Security',
      'Production',
    ],
  },
];

export default function Roadmap() {
  return (
    <section className="relative overflow-hidden py-20 sm:py-24">
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-20 h-72 w-72 -translate-x-1/2 rounded-full bg-primary-main/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <span className="mb-4 inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-1.5 text-sm font-medium text-primary-main">
            Learning Journey
          </span>

          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl md:text-5xl">
            Your Path to{' '}
            <span className="bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
              DevOps
            </span>
          </h2>

          <p className="mt-5 text-base leading-7 text-zinc-600 sm:text-lg">
            A structured path from Linux fundamentals to building,
            deploying, securing, and operating production systems.
          </p>
        </div>

        {/* Desktop Timeline */}
        <div className="relative hidden md:block">
          {/* Center line */}
          <div className="absolute left-1/2 top-0 h-full w-[3px] -translate-x-1/2 bg-primary-main/20" />

          <div className="space-y-12">
            {roadmap.map((item, index) => {
              const Icon = item.icon;
              const isLeft = index % 2 === 0;

              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: index * 0.03 }}
                  className="grid grid-cols-[1fr_auto_1fr] items-center"
                >
                  {/* Left */}
                  <div className={isLeft ? 'flex justify-end pr-10' : ''}>
                    {isLeft && (
                      <RoadmapCard item={item} Icon={Icon} align="right" />
                    )}
                  </div>

                  {/* Center node */}
                  <div
                    className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-4 ${item.active
                        ? 'border-primary-main bg-primary-main text-white shadow-lg shadow-primary-main/30'
                        : 'border-primary-main bg-white text-primary-main'
                      }`}
                  >
                    <Icon size={20} strokeWidth={2} />
                  </div>

                  {/* Right */}
                  <div className={!isLeft ? 'flex justify-start pl-10' : ''}>
                    {!isLeft && (
                      <RoadmapCard item={item} Icon={Icon} align="left" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Mobile Timeline */}
        <div className="relative md:hidden">
          {/* Left vertical line */}
          <div className="absolute left-4 top-0 h-full w-[3px] bg-primary-main/20" />

          <div className="space-y-8">
            {roadmap.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, x: -30, y: 20 }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: index * 0.03 }}
                  className="relative flex items-start gap-4 pl-2"
                >
                  {/* Node */}
                  <div
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 ${item.active
                        ? 'border-primary-main bg-primary-main text-white shadow-lg shadow-primary-main/30'
                        : 'border-primary-main bg-white text-primary-main'
                      }`}
                  >
                    <Icon size={17} strokeWidth={2} />
                  </div>

                  {/* Card */}
                  <RoadmapCard item={item} Icon={Icon} align="left" />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function RoadmapCard({
  item,
  Icon,
  align,
}: {
  item: RoadmapItem;
  Icon: LucideIcon;
  align: 'left' | 'right';
}) {
  return (
    <div
      className={`w-full max-w-sm rounded-3xl border p-7 transition-all duration-300 ${item.active
          ? 'border-transparent bg-gradient-to-br from-primary-main to-violet-600 text-white shadow-xl shadow-primary-main/20'
          : 'border-zinc-200 bg-white text-zinc-900 shadow-sm hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/10'
        } ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <div
        className={`mb-4 flex items-center gap-3 ${align === 'right' ? 'justify-end' : 'justify-start'
          }`}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.active
              ? 'bg-white/15 text-white'
              : 'bg-primary-main/10 text-primary-main'
            }`}
        >
          <Icon size={20} />
        </div>

        <span
          className={`text-xs font-semibold uppercase tracking-wider ${item.active ? 'text-white/80' : 'text-primary-main'
            }`}
        >
          {item.status}
        </span>
      </div>

      <h3
        className={`text-xl font-bold ${item.active ? 'text-white' : 'text-zinc-900'
          }`}
      >
        {item.title}
      </h3>

      <p
        className={`mt-3 text-sm leading-6 ${item.active ? 'text-white/80' : 'text-zinc-600'
          }`}
      >
        {item.description}
      </p>

      <div
        className={`mt-5 flex flex-wrap gap-2 ${align === 'right' ? 'justify-end' : 'justify-start'
          }`}
      >
        {item.topics.map((topic) => (
          <span
            key={topic}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${item.active
                ? 'bg-white/15 text-white'
                : 'bg-zinc-100 text-zinc-600'
              }`}
          >
            {topic}
          </span>
        ))}
      </div>
    </div>
  );
}