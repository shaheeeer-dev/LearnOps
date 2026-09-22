/** GitHub-native portfolio: no scripts, external badge services or private account data. */
export interface PortfolioLesson {
  slug: string;
  title: string;
  courseSlug: string;
  courseTitle: string;
  difficulty: string;
  status: 'not_started' | 'in_progress' | 'completed';
  prerequisites: string[];
  completedAt: string | null;
  score: number | null;
  elapsedMinutes: number | null;
  tasks: string[];
  objectives: string[];
}
export interface Portfolio {
  username: string;
  updatedAt: string;
  appUrl: string | null;
  lessons: PortfolioLesson[];
}
export interface PortfolioFile { path: string; content: string }

function html(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function md(value: string): string {
  return html(value.replace(/[\r\n]+/g, ' ')).replace(/[\\`*_[\]{}()|#!]/g, '\\$&');
}
export function pathSegment(value: string): string {
  const segment = value.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-');
  if (!segment || !/[a-zA-Z0-9]/.test(segment)) throw new Error('Invalid portfolio path');
  return segment;
}
const reportPath = (lesson: PortfolioLesson) => `${pathSegment(lesson.courseSlug)}/${pathSegment(lesson.slug)}/submission.md`;
const relative = (path: string) => path.split('/').map(encodeURIComponent).join('/');
const day = (value: string | null) => value ? value.slice(0, 10) : 'Not recorded';
const score = (value: number | null) => value === null ? '—' : `${value}%`;
const duration = (minutes: number) => minutes >= 60 ? `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m` : `${Math.round(minutes)}m`;
function progressBar(done: number, total: number): string {
  const filled = total ? Math.round(done / total * 10) : 0;
  return `${'▰'.repeat(filled)}${'▱'.repeat(10 - filled)} ${total ? Math.round(done / total * 100) : 0}%`;
}
function courses(portfolio: Portfolio) {
  const grouped = new Map<string, PortfolioLesson[]>();
  for (const lesson of portfolio.lessons) {
    grouped.set(lesson.courseSlug, [...(grouped.get(lesson.courseSlug) ?? []), lesson]);
  }
  return [...grouped.entries()].map(([slug, lessons]) => ({
    slug, title: lessons[0].courseTitle, lessons,
    completed: lessons.filter((lesson) => lesson.status === 'completed').length,
  }));
}
export function portfolioStats(portfolio: Portfolio) {
  const completed = portfolio.lessons.filter((lesson) => lesson.status === 'completed');
  const scored = completed.filter((lesson) => lesson.score !== null);
  return {
    completed: completed.length,
    total: portfolio.lessons.length,
    averageScore: scored.length ? Math.round(scored.reduce((sum, lesson) => sum + lesson.score!, 0) / scored.length) : null,
    validatedTasks: completed.reduce((sum, lesson) => sum + lesson.tasks.length, 0),
    elapsedMinutes: completed.reduce((sum, lesson) => sum + (lesson.elapsedMinutes ?? 0), 0),
    completedCourses: courses(portfolio).filter((course) => course.completed === course.lessons.length).length,
  };
}
function lessonLink(portfolio: Portfolio, lesson: PortfolioLesson): string | null {
  return portfolio.appUrl ? `${portfolio.appUrl}/lessons/${encodeURIComponent(lesson.slug)}` : null;
}
function status(portfolio: Portfolio, lesson: PortfolioLesson): string {
  if (lesson.status === 'completed') return '✅ Completed';
  const completed = new Set(portfolio.lessons.filter((entry) => entry.status === 'completed').map((entry) => entry.slug));
  if (lesson.prerequisites.some((slug) => !completed.has(slug))) return '🔒 Prerequisites needed';
  return lesson.status === 'in_progress' ? '🟡 In progress' : '○ Ready to start';
}
function recentLessons(portfolio: Portfolio) {
  return portfolio.lessons.filter((lesson) => lesson.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '') || a.slug.localeCompare(b.slug));
}
function dashboardSvg(portfolio: Portfolio): string {
  const stats = portfolioStats(portfolio);
  const percent = stats.total ? Math.round(stats.completed / stats.total * 100) : 0;
  const tiles = [
    [String(stats.completed).padStart(2, '0'), 'LABS COMPLETED'],
    [String(stats.validatedTasks).padStart(2, '0'), 'TASKS VALIDATED'],
    [score(stats.averageScore), 'AVERAGE LAB SCORE'],
    [String(stats.completedCourses).padStart(2, '0'), 'COURSES COMPLETED'],
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="390" viewBox="0 0 1000 390" role="img" aria-labelledby="title desc">
<title id="title">${html(portfolio.username)}'s LearnOps progress</title>
<desc id="desc">${stats.completed} of ${stats.total} lessons completed, ${stats.validatedTasks} validated tasks, ${percent}% of the current curriculum.</desc>
<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#131b36"/><stop offset="1" stop-color="#091321"/></linearGradient><linearGradient id="accent"><stop stop-color="#a78bfa"/><stop offset="1" stop-color="#34d399"/></linearGradient></defs>
<rect width="1000" height="390" rx="24" fill="url(#bg)"/>
<circle cx="920" cy="40" r="155" fill="#8b5cf6" opacity=".08"/>
<path d="M0 0H1000" stroke="url(#accent)" stroke-width="6"/>
<g font-family="Arial, Helvetica, sans-serif">
<text x="40" y="48" fill="#a7f3d0" font-size="12" font-weight="700" letter-spacing="3">LEARNOPS / LEARNING IN PUBLIC</text>
<text x="40" y="101" fill="#f8fafc" font-size="36" font-weight="700">Build skills. Ship proof.</text>
<text x="40" y="136" fill="#b6c1d5" font-size="16">@${html(portfolio.username)} · Hands-on DevOps learning portfolio</text>
<rect x="40" y="163" width="920" height="1" fill="#334155"/>
${tiles.map(([value, label], i) => `<rect x="${40 + i * 234}" y="184" width="218" height="100" rx="12" fill="#1c2940"/>
<text x="${58 + i * 234}" y="228" fill="${i === 0 ? '#a7f3d0' : '#f8fafc'}" font-size="32" font-weight="700">${value}</text>
<text x="${58 + i * 234}" y="259" fill="#acb9cf" font-size="10" letter-spacing="1">${label}</text>`).join('\n')}
<text x="40" y="319" fill="#dce4f2" font-size="13">${stats.completed} / ${stats.total} lessons · current curriculum</text>
<text x="960" y="319" fill="#a7f3d0" font-size="13" text-anchor="end">${percent}% complete</text>
<rect x="40" y="336" width="920" height="8" rx="4" fill="#334155"/>
<rect x="40" y="336" width="${920 * percent / 100}" height="8" rx="4" fill="url(#accent)"/>
<text x="40" y="371" fill="#91a2bd" font-size="11">Updated ${html(day(portfolio.updatedAt))} · Generated from LearnOps lab results</text>
</g></svg>`;
}
function report(portfolio: Portfolio, lesson: PortfolioLesson): string {
  const appLink = lessonLink(portfolio, lesson);
  return `<!-- Generated by LearnOps. Keep personal notes in a separate notes.md file. -->
[← Portfolio](../../README.md) · [Course overview](../README.md)${appLink ? ` · [Review lesson](${appLink})` : ''}

# ${md(lesson.title)}

**✅ Lab completed** · ${md(lesson.courseTitle)} · ${md(lesson.difficulty)}

| Completed | Lab score | Elapsed lesson time | Validated tasks |
| :--- | :--- | :--- | :--- |
| ${day(lesson.completedAt)} | ${score(lesson.score)} | ${lesson.elapsedMinutes === null ? 'Not recorded' : duration(lesson.elapsedMinutes)} | ${lesson.tasks.length} |

## What this lesson covers

${lesson.objectives.length ? lesson.objectives.map((objective) => `- ${md(objective)}`).join('\n') : `Hands-on practice in ${md(lesson.title)}.`}

## Evidence of practice

These tasks passed LearnOps' automated lab validation:

${lesson.tasks.length ? lesson.tasks.map((task) => `- [x] ${md(task)}`).join('\n') : '> Task-level evidence was not recorded for this older completion.'}

<details>
<summary><strong>Reflect on this lesson</strong></summary>

Create a sibling \`notes.md\` file to capture your own takeaways:

- Which commands or concepts were new?
- What failed, and how did you diagnose it?
- Where could you apply this on a real server?

Your personal notes are preserved when LearnOps syncs again.

</details>

---
*This is a learning record, not a certification. Elapsed time measures the interval between starting and completing the lesson, including breaks. Lab score is separate from quiz score.*
`;
}
function courseReadme(portfolio: Portfolio, course: ReturnType<typeof courses>[number]): string {
  return `[← Learning portfolio](../README.md)

# ${md(course.title)}

**${course.completed} / ${course.lessons.length} lessons completed** · ${progressBar(course.completed, course.lessons.length)}

| Lesson | Status | Lab score | Record |
| :--- | :--- | :--- | :--- |
${course.lessons.map((lesson) => `| ${md(lesson.title)} | ${status(portfolio, lesson)} | ${lesson.status === 'completed' ? score(lesson.score) : '—'} | ${lesson.status === 'completed' ? `[View report](${relative(pathSegment(lesson.slug))}/submission.md)` : lessonLink(portfolio, lesson) ? `[Open lesson](${lessonLink(portfolio, lesson)})` : '—'} |`).join('\n')}

## Skills explored

${[...new Set(course.lessons.filter((lesson) => lesson.status === 'completed').flatMap((lesson) => lesson.objectives))].map((objective) => `- ${md(objective)}`).join('\n') || 'Complete a lesson to add its learning objectives here.'}

*Counts reflect the lessons currently available in LearnOps. New lessons may increase the course total.*
`;
}
export function buildPortfolioFiles(portfolio: Portfolio): PortfolioFile[] {
  const stats = portfolioStats(portfolio);
  const grouped = courses(portfolio);
  const recent = recentLessons(portfolio);
  const next = portfolio.lessons.find((lesson) => lesson.status !== 'completed' && !status(portfolio, lesson).startsWith('🔒'));
  const milestoneList = [
    [stats.completed >= 1, 'First steps', 'Complete your first hands-on lab.'],
    [stats.completed >= 3, 'Building momentum', 'Complete 3 different lessons.'],
    [stats.completed >= 10, 'Consistent learner', 'Complete 10 different lessons.'],
    [stats.completedCourses >= 1, 'Course finisher', 'Complete every currently available lesson in a course.'],
  ] as const;
  const readme = `<!-- Generated by LearnOps. See LEARNING_GUIDE.md for personal notes and sync behavior. -->
![${md(portfolio.username)}'s learning dashboard](assets/learning-dashboard.svg)

<p align="center">
  <a href="#course-map">Explore courses</a> · <a href="#recent-completions">View lab reports</a> · <a href="#milestones">Milestones</a> · <a href="LEARNING_GUIDE.md">About this portfolio</a>
</p>

# ${md(portfolio.username)}'s learning journey

A growing collection of **hands-on DevOps practice**, backed by completed labs and task-level results. Each report shows what I learned and what I validated.

${next ? `> **Up next:** ${md(next.title)} · ${md(next.courseTitle)}${lessonLink(portfolio, next) ? ` — [Continue learning](${lessonLink(portfolio, next)})` : ''}` : stats.total > 0 && stats.completed === stats.total ? '> **Current curriculum complete.** Review your reports and revisit the labs as new lessons are added.' : '> Explore the course checklists below to see prerequisites and available lessons.'}

## Course map

| Learning track | Progress | Completed | Explore |
| :--- | :--- | :--- | :--- |
${grouped.map((course) => `| **${md(course.title)}** | ${progressBar(course.completed, course.lessons.length)} | ${course.completed}/${course.lessons.length} | [Open course](${relative(pathSegment(course.slug))}/README.md) |`).join('\n')}

${grouped.map((course) => `<details>\n<summary><strong>${html(course.title)}</strong> — ${course.completed}/${course.lessons.length} completed · expand lesson checklist</summary>\n\n${course.lessons.map((lesson) => `- [${lesson.status === 'completed' ? 'x' : ' '}] ${lesson.status === 'completed' ? `[${md(lesson.title)}](${relative(reportPath(lesson))})` : md(lesson.title)}${lesson.status === 'completed' ? ` — ${score(lesson.score)} lab score` : ` — ${status(portfolio, lesson)}`}`).join('\n')}\n\n</details>`).join('\n\n')}

## Recent completions

| Date | Lesson | Track | Lab score | Evidence |
| :--- | :--- | :--- | :--- | :--- |
${recent.slice(0, 5).map((lesson) => `| ${day(lesson.completedAt)} | **${md(lesson.title)}** | ${md(lesson.courseTitle)} | ${score(lesson.score)} | [${lesson.tasks.length} validated tasks](${relative(reportPath(lesson))}) |`).join('\n') || '| — | No completed lessons yet | — | — | — |'}

[Browse the complete learning history](HISTORY.md)

## Milestones

${milestoneList.map(([unlocked, title, description]) => `- [${unlocked ? 'x' : ' '}] **${title}** — ${description}`).join('\n')}

## By the numbers

| Completed labs | Validated tasks | Average lab score | Elapsed lesson time |
| :---: | :---: | :---: | :---: |
| **${stats.completed}** | **${stats.validatedTasks}** | **${score(stats.averageScore)}** | **${duration(stats.elapsedMinutes)}** |

<details>
<summary>How these numbers work</summary>

- Each lesson counts once, even if I repeat its lab.
- Reports use the latest successful standard-lab submission. Quizzes and challenge scores are separate.
- Time is the recorded start-to-completion interval, including breaks; it is not an active-study timer.
- Course totals represent the current LearnOps lesson catalog.
- This dashboard updates when a completed standard lab syncs successfully. It is not a live activity feed.

</details>

---
**Built through practice. Documented as I learn.**  
Powered by [LearnOps](https://github.com/shaheeeer-dev/LearnOps) · Updated ${day(portfolio.updatedAt)} · [Machine-readable progress](progress.json)
`;
  const history = `# Learning history\n\n[← Portfolio](README.md)\n\n| Completed | Lesson | Course | Lab score |\n| :--- | :--- | :--- | :--- |\n${recent.map((lesson) => `| ${day(lesson.completedAt)} | [${md(lesson.title)}](${relative(reportPath(lesson))}) | ${md(lesson.courseTitle)} | ${score(lesson.score)} |`).join('\n')}\n`;
  const guide = `# About this learning portfolio\n\n[← Dashboard](README.md)\n\nExplore courses by expanding their checklists or opening their course pages. Completed lessons link to reports containing validated tasks and learning objectives.\n\n## Make it your own\n\nAdd a \`notes.md\` beside any lesson report, or create a \`projects/\` directory for your own experiments. LearnOps preserves files outside its generated dashboard, course indexes, lesson reports and progress data. Avoid editing generated files directly because the next sync refreshes them.\n\n## Updates and privacy\n\nThe next successful lesson sync upgrades existing LearnOps progress repositories automatically and rebuilds reports for recorded completions. Repository visibility is preserved. New progress repositories follow LearnOps' existing public-repository behavior.\n\nOnly your GitHub username, curriculum information and learning results are exported. Account email, tokens, lab passwords, container identifiers and raw terminal output are excluded.\n\nThe dashboard uses repository-hosted artwork and GitHub-native links and expandable sections. It needs no external badge service, workflow installation or site deployment.\n`;
  const files = [
    { path: 'README.md', content: readme },
    { path: 'assets/learning-dashboard.svg', content: dashboardSvg(portfolio) },
    { path: 'HISTORY.md', content: history },
    { path: 'LEARNING_GUIDE.md', content: guide },
    { path: 'progress.json', content: JSON.stringify({ version: 1, ...portfolio, stats }, null, 2) + '\n' },
    ...grouped.map((course) => ({ path: `${pathSegment(course.slug)}/README.md`, content: courseReadme(portfolio, course) })),
    ...recent.map((lesson) => ({ path: reportPath(lesson), content: report(portfolio, lesson) })),
  ];
  if (new Set(files.map((file) => file.path)).size !== files.length) throw new Error('Portfolio paths must be unique');
  return files;
}
