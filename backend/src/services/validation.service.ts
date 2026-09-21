import Docker from 'dockerode';
import fs from 'fs/promises';
import path from 'path';
import { logger } from '../config/logger';
import { runDockerCommand } from '../utils/docker-exec';
import { findLessonDirectory } from '../utils/lessons';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

interface ValidationTask {
  id: string;
  description: string;
  passed: boolean;
  message: string;
}

interface ValidationResult {
  passed: boolean;
  score: number;
  output: string;
  tasks: ValidationTask[];
}

export function parseValidationOutput(
  stdout: string,
  exitCode: number | null,
  mode: 'standard' | 'challenge',
  expectedTaskCount?: number
): ValidationResult {
  const output = stdout.replace(/\x00/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  const lines = output.split(/\r?\n/);
  const tasks: ValidationTask[] = [];
  const ids = new Set<string>();
  const prefix = mode === 'standard' ? 'T' : 'C';
  let valid = true;
  for (const line of lines.filter((entry) => entry.startsWith('TASK:'))) {
    const match = /^TASK:([TC][1-9]\d*):(.+?):(PASS|FAIL):(.*)$/.exec(line);
    if (!match || !match[1].startsWith(prefix) || ids.has(match[1])) {
      valid = false;
      continue;
    }
    const [, id, description, status, message] = match;
    ids.add(id);
    tasks.push({ id, description, passed: status === 'PASS', message: message.trim() });
  }
  const count = expectedTaskCount ?? tasks.length;
  valid = valid && count > 0 && tasks.length === count &&
    Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`).every((id) => ids.has(id));
  const marker = mode === 'standard' ? 'LAB_STATUS' : 'CHALLENGE_STATUS';
  const statuses = lines.filter((line) => line.startsWith(`${marker}:`));
  const passedCount = tasks.filter((task) => task.passed).length;
  const passed = valid && exitCode === 0 && passedCount === count &&
    statuses.length === 1 && statuses[0] === `${marker}:COMPLETE`;
  return { passed, score: valid ? Math.round((passedCount / count) * 100) : 0, output, tasks };
}

export const validationService = {
  async validate(opts: {
    containerId: string;
    lessonSlug: string;
    mode?: 'standard' | 'challenge';
  }): Promise<ValidationResult> {
    const { containerId, lessonSlug, mode = 'standard' } = opts;
    let expectedTaskCount: number | undefined;
    if (mode === 'standard') {
      const lessonDir = await findLessonDirectory(lessonSlug);
      if (!lessonDir) throw new Error('Lesson directory not found');
      const metadata = JSON.parse(await fs.readFile(path.join(lessonDir, 'metadata.json'), 'utf8'));
      if (!Array.isArray(metadata.labTasks) || metadata.labTasks.length === 0) {
        throw new Error('Lesson has no lab task definitions');
      }
      expectedTaskCount = metadata.labTasks.length;
    }
    const script = mode === 'challenge' ? '/lesson/challenge-validation.sh' : '/lesson/validation.sh';
    const result = await runDockerCommand(docker.getContainer(containerId), ['/bin/bash', script]);
    const validation = parseValidationOutput(result.stdout, result.exitCode, mode, expectedTaskCount);
    if (result.stderr.trim()) validation.output += `\n${result.stderr}`;
    logger.info({ containerId, lessonSlug, passed: validation.passed, score: validation.score }, 'Validation complete');
    return validation;
  },
};
