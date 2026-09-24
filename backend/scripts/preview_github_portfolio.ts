/** Generate a local SAMPLE portfolio without a database, GitHub token or network. */
import fs from 'fs/promises';
import path from 'path';
import { buildPortfolioFiles, PortfolioLesson } from '../src/utils/progress-portfolio';

async function main() {
  const output = process.argv[2];
  if (!output) throw new Error('Pass an output directory for the sample portfolio');
  const root = path.join(__dirname, '../lessons/Linux-Fundamentals');
  const slugs = ['lesson-1-linux-basics', 'lesson-2-files-directories-links', 'lesson-3-reading-editing-finding', 'lesson-4-linux-permissions', 'lesson-6-users-groups'];
  const lessons: PortfolioLesson[] = await Promise.all(slugs.map(async (slug, index) => {
    const metadata = JSON.parse(await fs.readFile(path.join(root, slug, 'metadata.json'), 'utf8'));
    return {
      slug, title: metadata.title, courseSlug: 'Linux-Fundamentals', courseTitle: 'Linux Fundamentals',
      difficulty: metadata.difficulty, status: index < 2 ? 'completed' : 'in_progress', prerequisites: metadata.prerequisites,
      completedAt: index < 2 ? `2026-09-${21 + index}T12:00:00.000Z` : null,
      score: index < 2 ? 100 : null, elapsedMinutes: index < 2 ? 45 + index * 10 : null,
      tasks: index < 2 ? metadata.labTasks : [], objectives: metadata.learningObjectives,
    };
  }));
  const files = buildPortfolioFiles({ username: 'sample-learner', updatedAt: '2026-09-22T12:00:00.000Z', appUrl: null, lessons });
  for (const file of files) {
    const target = path.join(output, file.path);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, file.content);
  }
  console.log(`Sample portfolio written to ${path.resolve(output)}`);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
