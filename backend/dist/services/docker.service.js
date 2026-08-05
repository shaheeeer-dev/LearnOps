"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dockerService = void 0;
const dockerode_1 = __importDefault(require("dockerode"));
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const logger_1 = require("../config/logger");
const lessons_1 = require("../utils/lessons");
const docker = new dockerode_1.default({ socketPath: '/var/run/docker.sock' });
const LAB_IMAGE = process.env.LAB_IMAGE || 'learnops-lab:latest';
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
// Track inactivity timers per container
const inactivityTimers = new Map();
exports.dockerService = {
    async createLabContainer(opts) {
        const { sessionId, lessonSlug, userId, mode = 'standard' } = opts;
        const lessonsBase = path_1.default.resolve(process.env.LESSONS_PATH || lessons_1.LESSONS_DIR);
        const lessonDir = (await (0, lessons_1.findLessonDirectory)(lessonSlug, lessonsBase)) ?? path_1.default.join(lessonsBase, lessonSlug);
        logger_1.logger.info({ sessionId, lessonSlug, userId }, 'Creating lab container');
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
                CapAdd: ['CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'SETUID', 'SETGID'],
                SecurityOpt: ['no-new-privileges:true'],
            },
        });
        await container.start();
        // Copy lesson scripts into container
        await this._copyLessonScripts(container.id, lessonDir, mode);
        // Run lab setup script
        const setupScript = mode === 'challenge' ? '/lesson/challenge-setup.sh' : '/lesson/lab-setup.sh';
        await this._execInContainer(container.id, ['/bin/bash', setupScript]);
        // Start inactivity timer
        this._resetInactivityTimer(container.id);
        logger_1.logger.info({ containerId: container.id, sessionId }, 'Lab container started');
        return container.id;
    },
    async destroyContainer(containerId) {
        clearTimeout(inactivityTimers.get(containerId));
        inactivityTimers.delete(containerId);
        try {
            const container = docker.getContainer(containerId);
            const info = await container.inspect().catch(() => null);
            if (!info) {
                logger_1.logger.warn({ containerId }, 'Container not found, skipping destroy');
                return;
            }
            if (info.State.Running) {
                await container.kill({ signal: 'SIGKILL' }).catch(() => { });
            }
            await container.remove({ force: true, v: true });
            logger_1.logger.info({ containerId }, 'Container destroyed');
        }
        catch (err) {
            logger_1.logger.error({ err, containerId }, 'Error destroying container');
        }
    },
    async getContainer(containerId) {
        return docker.getContainer(containerId);
    },
    resetInactivityTimer(containerId) {
        this._resetInactivityTimer(containerId);
    },
    _resetInactivityTimer(containerId) {
        const existing = inactivityTimers.get(containerId);
        if (existing)
            clearTimeout(existing);
        const timer = setTimeout(async () => {
            logger_1.logger.info({ containerId }, 'Container auto-destroyed due to inactivity');
            await this.destroyContainer(containerId);
        }, INACTIVITY_TIMEOUT_MS);
        inactivityTimers.set(containerId, timer);
    },
    async _copyLessonScripts(containerId, lessonDir, mode = 'standard') {
        const setupPath = path_1.default.join(lessonDir, 'lab-setup.sh');
        const validationPath = path_1.default.join(lessonDir, 'validation.sh');
        const challengeSetupPath = path_1.default.join(lessonDir, 'challenge-setup.sh');
        const challengeValidationPath = path_1.default.join(lessonDir, 'challenge-validation.sh');
        await this._copyFileToContainer(containerId, setupPath, '/lesson/lab-setup.sh');
        await this._copyFileToContainer(containerId, validationPath, '/lesson/validation.sh');
        if (mode === 'challenge') {
            await this._copyFileToContainer(containerId, challengeSetupPath, '/lesson/challenge-setup.sh');
            await this._copyFileToContainer(containerId, challengeValidationPath, '/lesson/challenge-validation.sh');
        }
    },
    async _copyFileToContainer(containerId, sourcePath, destPath) {
        const content = await promises_1.default.readFile(sourcePath);
        const b64 = content.toString('base64');
        const dir = path_1.default.posix.dirname(destPath);
        await this._execInContainer(containerId, [
            'bash',
            '-c',
            `mkdir -p ${dir} && echo '${b64}' | base64 -d > ${destPath} && chmod +x ${destPath}`,
        ]);
    },
    async _execInContainer(containerId, cmd) {
        const container = docker.getContainer(containerId);
        const exec = await container.exec({
            Cmd: cmd,
            AttachStdout: true,
            AttachStderr: true,
            User: 'root', // setup script needs root
        });
        return new Promise((resolve, reject) => {
            exec.start({ hijack: true, stdin: false }, (err, stream) => {
                if (err)
                    return reject(err);
                let output = '';
                stream?.on('data', (chunk) => {
                    output += chunk.slice(8).toString();
                });
                stream?.on('end', () => resolve(output));
                stream?.on('error', reject);
            });
        });
    },
};
//# sourceMappingURL=docker.service.js.map