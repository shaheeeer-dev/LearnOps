jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() } }));
jest.mock('../src/utils/docker-exec', () => ({ runDockerCommand: jest.fn() }));
jest.mock('dockerode', () => jest.fn().mockImplementation(() => ({ createContainer: jest.fn(), getContainer: jest.fn() })));
import Docker from 'dockerode';
import { dockerService } from '../src/services/docker.service';
import { runDockerCommand } from '../src/utils/docker-exec';

const docker = (Docker as unknown as jest.Mock).mock.results[0].value;
const container = {
  id: 'test-lab', start: jest.fn(), inspect: jest.fn().mockResolvedValue({ State: { Running: true } }),
  kill: jest.fn(), remove: jest.fn(),
};
beforeEach(() => {
  jest.clearAllMocks();
  docker.createContainer.mockResolvedValue(container);
  docker.getContainer.mockReturnValue(container);
  container.start.mockResolvedValue(undefined);
  container.kill.mockResolvedValue(undefined);
  container.remove.mockResolvedValue(undefined);
  (runDockerCommand as jest.Mock).mockResolvedValue({ stdout: '', stderr: '', exitCode: 0 });
});

it.each([
  ['lesson-1-linux-basics', ['no-new-privileges:true']],
  ['lesson-2-files-directories-links', ['no-new-privileges:true']],
  ['lesson-3-reading-editing-finding', ['no-new-privileges:true']],
  ['lesson-4-linux-permissions', []],
  ['lesson-5-advanced-permissions', []],
  ['lesson-6-users-groups', []],
  ['lesson-7-package-management', []],
  ['lesson-8-processes-terminal-sessions', ['no-new-privileges:true']],
  ['lesson-9-boot-process-systemd', ['no-new-privileges:true']],
  ['lesson-10-logs-log-rotation', ['no-new-privileges:true']],
  ['lesson-11-disks-filesystems-mounting', ['no-new-privileges:true']],
  ['lesson-12-storage-administration', ['no-new-privileges:true']],
  ['lesson-1-bash-basics', ['no-new-privileges:true']],
  ['lesson-2-variables-quoting-expansion', ['no-new-privileges:true']],
  ['lesson-3-input-output-arguments', ['no-new-privileges:true']],
  ['lesson-4-conditions-decisions', ['no-new-privileges:true']],
  ['lesson-5-arithmetic-loops', ['no-new-privileges:true']],
  ['lesson-6-functions-organization', ['no-new-privileges:true']],
  ['lesson-7-strings-arrays-patterns', ['no-new-privileges:true']],
  ['lesson-8-pipes-redirection-data-flow', ['no-new-privileges:true']],
  ['lesson-9-finding-files-processing-text', ['no-new-privileges:true']],
  ['lesson-10-sed-stream-editing', ['no-new-privileges:true']],
  ['lesson-11-awk-text-reports', ['no-new-privileges:true']],
  ['lesson-12-command-line-tools', ['no-new-privileges:true']],
])('starts %s with its required sudo policy and restricted container', async (lessonSlug, securityOpt) => {
  await dockerService.createLabContainer({ sessionId: 'session-id', userId: 'learner', lessonSlug: lessonSlug as string });
  expect(docker.createContainer).toHaveBeenCalledWith(expect.objectContaining({
    User: 'learner',
    HostConfig: expect.objectContaining({ NetworkMode: 'none', PidsLimit: 256, CapDrop: ['ALL'], SecurityOpt: securityOpt, ExtraHosts: ['lab:127.0.0.1'] }),
  }));
  const config = docker.createContainer.mock.calls[0][0];
  expect(config.HostConfig.CapAdd.includes('FSETID')).toBe(lessonSlug === 'lesson-5-advanced-permissions');
  if (lessonSlug === 'lesson-7-package-management' || lessonSlug === 'lesson-6-users-groups' || lessonSlug === 'lesson-4-linux-permissions' || lessonSlug === 'lesson-5-advanced-permissions') {
    expect(config.HostConfig.CapAdd).toContain('AUDIT_WRITE');
    expect(runDockerCommand).toHaveBeenCalledWith(container, ['/bin/bash', '/lesson/configure-lab-sudo.sh', 'user123']);
  } else {
    expect(config.HostConfig.CapAdd).not.toContain('AUDIT_WRITE');
  }
  await dockerService.destroyContainer(container.id);
});
it('fails startup and removes its container when setup exits nonzero', async () => {
  (runDockerCommand as jest.Mock).mockImplementation(async (_container, cmd: string[]) => ({
    stdout: '', stderr: 'Setup error', exitCode: cmd[1] === '/lesson/lab-setup.sh' ? 1 : 0,
  }));
  await expect(dockerService.createLabContainer({ sessionId: 'failed-id', userId: 'learner', lessonSlug: 'lesson-1-linux-basics' }))
    .rejects.toThrow('Lab setup command failed');
  expect(container.remove).toHaveBeenCalledWith({ force: true, v: true });
});
