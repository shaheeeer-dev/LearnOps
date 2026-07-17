import Docker from 'dockerode';
import path from 'path';
import { logger } from '../config/logger';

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

export const validationService = {
  async validate(opts: {
    containerId: string;
    lessonSlug: string;
    mode?: 'standard' | 'challenge';
  }): Promise<ValidationResult> {
    const { containerId, lessonSlug, mode = 'standard' } = opts;

    logger.info({ containerId, lessonSlug, mode }, 'Running validation');

    const container = docker.getContainer(containerId);
    const scriptPath =
      mode === 'challenge' ? '/lesson/challenge-validation.sh' : '/lesson/validation.sh';

    // Execute validation script as root inside the container
    const exec = await container.exec({
      Cmd: ['/bin/bash', scriptPath],
      AttachStdout: true,
      AttachStderr: true,
      User: 'root',
    });

    const output = await new Promise<string>((resolve, reject) => {
      exec.start({ hijack: true, stdin: false }, (err, stream) => {
        if (err) return reject(err);
        let raw = '';
        stream?.on('data', (chunk: Buffer) => {
          raw += chunk.slice(8).toString(); // strip docker multiplex header
        });
        stream?.on('end', () => resolve(raw));
        stream?.on('error', reject);
      });
    });

    // Sanitize output to remove NUL bytes and other control characters
    // Remove NUL (0x00) and control chars except tab(0x09), LF(0x0A), CR(0x0D)
    const safeOutput = output.replace(/\x00/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

    // Parse validation output — scripts print structured lines:
    // TASK:id:description:PASS|FAIL:message
    const tasks: ValidationTask[] = [];
    const taskLines = safeOutput.split('\n').filter((l) => l.startsWith('TASK:'));

    for (const line of taskLines) {
      const [, id, description, status, ...rest] = line.split(':');
      tasks.push({
        id,
        description,
        passed: status === 'PASS',
        message: rest.join(':').trim(),
      });
    }

    // Fallback: check exit code if no structured output
    const execInfo = await exec.inspect();
    const exitCode = execInfo.ExitCode;

    let passed: boolean;
    let score: number;

    if (tasks.length > 0) {
      const passedCount = tasks.filter((t) => t.passed).length;
      score = Math.round((passedCount / tasks.length) * 100);
      passed = passedCount === tasks.length;
    } else {
      passed = exitCode === 0;
      score = passed ? 100 : 0;
    }

    logger.info({ containerId, passed, score }, 'Validation complete');

    return { passed, score, output: safeOutput, tasks };
  },
};
