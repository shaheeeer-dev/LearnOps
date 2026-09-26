import Docker from 'dockerode';
import fs from 'fs/promises';
import path from 'path';
import { runDockerCommand } from '../utils/docker-exec';
import { logger } from '../config/logger';
import { findLessonDirectory, LESSONS_DIR } from '../utils/lessons';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

const LAB_IMAGE = process.env.LAB_IMAGE || 'learnops-lab:latest';
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

// Track inactivity timers per container
const inactivityTimers = new Map<string, NodeJS.Timeout>();

interface CreateContainerOptions {
  sessionId: string;
  lessonSlug: string;
  userId: string;
  mode?: 'standard' | 'challenge';
}

export const dockerService = {
  async createLabContainer(opts: CreateContainerOptions): Promise<string> {
    const { sessionId, lessonSlug, userId, mode = 'standard' } = opts;
    const lessonsBase = path.resolve(process.env.LESSONS_PATH || LESSONS_DIR);
    const lessonDir = (await findLessonDirectory(lessonSlug, lessonsBase)) ?? path.join(lessonsBase, lessonSlug);

    const metadata = JSON.parse(await fs.readFile(path.join(lessonDir, 'metadata.json'), 'utf8'));
    // Account-administration exercises need setuid sudo inside the isolated lab.
    // Other lessons retain no-new-privileges; no host mounts or privileged mode are enabled.
    const requiresSudo = metadata.requiresSudo === true;
    if (requiresSudo && (metadata.labCredentials?.username !== 'learner' ||
      typeof metadata.labCredentials?.password !== 'string' ||
      !metadata.labCredentials.password || /[\r\n:]/.test(metadata.labCredentials.password))) {
      throw new Error('Sudo-enabled lessons require learner lab credentials');
    }

    logger.info({ sessionId, lessonSlug, userId }, 'Creating lab container');

    const container = await docker.createContainer({
      Image: LAB_IMAGE,
      name: `learnops-${sessionId.substring(0, 8)}`,
      Hostname: 'lab',
      User: 'learner',
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      OpenStdin: true,
      StdinOnce: false,
      Tty: true,
      Cmd: ['/bin/bash', '-i'],
      Env: [
        'TERM=xterm-256color',
        'COLORTERM=truecolor',
        'HOME=/home/learner',
        'USER=learner',
      ],
      WorkingDir: '/home/learner/workspace',
      Labels: {
        'learnops.session': sessionId,
        'learnops.user': userId,
        'learnops.lesson': lessonSlug,
      },
      HostConfig: {
        Memory: 512 * 1024 * 1024,
        NanoCpus: 1_000_000_000,
        PidsLimit: 256,
        NetworkMode: 'none',
        ReadonlyRootfs: false,
        CapDrop: ['ALL'],
        CapAdd: ['CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'SETUID', 'SETGID', ...(requiresSudo ? ['AUDIT_WRITE'] : []), ...(lessonSlug === 'lesson-5-advanced-permissions' ? ['FSETID'] : [])],
        ExtraHosts: ['lab:127.0.0.1'],
        SecurityOpt: requiresSudo ? [] : ['no-new-privileges:true'],
      },
    });

    try {
      await container.start();
      if (requiresSudo) {
        await this._copyFileToContainer(
          container.id,
          path.join(__dirname, '../../docker/configure-lab-sudo.sh'),
          '/lesson/configure-lab-sudo.sh'
        );
        await this._execInContainer(container.id, [
          '/bin/bash', '/lesson/configure-lab-sudo.sh', metadata.labCredentials.password,
        ]);
      }
      await this._copyLessonScripts(container.id, lessonDir, mode);
      const setupScript = mode === 'challenge' ? '/lesson/challenge-setup.sh' : '/lesson/lab-setup.sh';
      await this._execInContainer(container.id, ['/bin/bash', setupScript]);
    } catch (err) {
      await this.destroyContainer(container.id);
      throw err;
    }

    // Start inactivity timer
    this._resetInactivityTimer(container.id);

    logger.info({ containerId: container.id, sessionId }, 'Lab container started');
    return container.id;
  },

  async destroyContainer(containerId: string): Promise<void> {
    clearTimeout(inactivityTimers.get(containerId));
    inactivityTimers.delete(containerId);

    try {
      const container = docker.getContainer(containerId);
      const info = await container.inspect().catch(() => null);

      if (!info) {
        logger.warn({ containerId }, 'Container not found, skipping destroy');
        return;
      }

      if (info.State.Running) {
        await container.kill({ signal: 'SIGKILL' }).catch(() => { });
      }
      await container.remove({ force: true, v: true });
      logger.info({ containerId }, 'Container destroyed');
    } catch (err) {
      logger.error({ err, containerId }, 'Error destroying container');
    }
  },

  async getContainer(containerId: string): Promise<Docker.Container> {
    return docker.getContainer(containerId);
  },

  resetInactivityTimer(containerId: string): void {
    this._resetInactivityTimer(containerId);
  },

  _resetInactivityTimer(containerId: string): void {
    const existing = inactivityTimers.get(containerId);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(async () => {
      logger.info({ containerId }, 'Container auto-destroyed due to inactivity');
      await this.destroyContainer(containerId);
    }, INACTIVITY_TIMEOUT_MS);

    inactivityTimers.set(containerId, timer);
  },

  async _copyLessonScripts(
    containerId: string,
    lessonDir: string,
    mode: 'standard' | 'challenge' = 'standard'
  ): Promise<void> {
    const setupPath = path.join(lessonDir, 'lab-setup.sh');
    const validationPath = path.join(lessonDir, 'validation.sh');
    const challengeSetupPath = path.join(lessonDir, 'challenge-setup.sh');
    const challengeValidationPath = path.join(lessonDir, 'challenge-validation.sh');

    await this._copyFileToContainer(containerId, setupPath, '/lesson/lab-setup.sh');
    await this._copyFileToContainer(containerId, validationPath, '/lesson/validation.sh');

    if (mode === 'challenge') {
      await this._copyFileToContainer(
        containerId,
        challengeSetupPath,
        '/lesson/challenge-setup.sh'
      );
      await this._copyFileToContainer(
        containerId,
        challengeValidationPath,
        '/lesson/challenge-validation.sh'
      );
    }
  },

  async _copyFileToContainer(
    containerId: string,
    sourcePath: string,
    destPath: string
  ): Promise<void> {
    const content = await fs.readFile(sourcePath);
    const b64 = content.toString('base64');
    const dir = path.posix.dirname(destPath);

    await this._execInContainer(containerId, [
      'bash',
      '-c',
      `mkdir -p ${dir} && echo '${b64}' | base64 -d > ${destPath} && chmod +x ${destPath}`,
    ]);
  },

  async _execInContainer(containerId: string, cmd: string[]): Promise<string> {
    const container = docker.getContainer(containerId);
    const result = await runDockerCommand(container, cmd);
    if (result.exitCode !== 0) {
      throw new Error(`Lab setup command failed (exit ${result.exitCode}): ${result.stderr || result.stdout}`);
    }
    return result.stdout;
  },
};
