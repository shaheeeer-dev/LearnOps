import { createHash } from 'crypto';
import fs from 'fs';
import Docker from 'dockerode';

function sshHostAddress(host: string): string {
  const value = host.trim();
  if (!value || value.includes('://') || /[/?#@\s]/.test(value)) {
    throw new Error('LAB_DOCKER_HOST must be a bare VPS hostname or IP address');
  }

  // URL parsing validates the address and lets bare IPv6 addresses be bracketed.
  const authority = value.includes(':') && !value.startsWith('[') ? '[' + value + ']' : value;
  let parsed: URL;
  try {
    parsed = new URL('ssh://' + authority);
  } catch {
    throw new Error('LAB_DOCKER_HOST must be a valid hostname or IP address');
  }
  // WHATWG URL leaves pathname empty for non-special schemes such as ssh:.
  // Accept both that form and '/', while the earlier character check still
  // rejects a path explicitly supplied in LAB_DOCKER_HOST.
  const hasNonRootPath = parsed.pathname !== '' && parsed.pathname !== '/';
  if (!parsed.hostname || parsed.port || parsed.username || parsed.password ||
      hasNonRootPath || parsed.search || parsed.hash) {
    throw new Error('LAB_DOCKER_HOST must be a bare VPS hostname or IP address');
  }
  // docker-modem sets protocol to SSH separately; ssh2 needs a bare hostname here.
  return authority;
}

function createDockerClient(): Docker {
  const host = process.env.LAB_DOCKER_HOST?.trim();
  const username = process.env.LAB_DOCKER_USER?.trim();
  const privateKeyValue = process.env.LAB_DOCKER_SSH_PRIVATE_KEY?.trim();
  const privateKeyFile = process.env.LAB_DOCKER_SSH_PRIVATE_KEY_FILE?.trim();
  if (privateKeyValue && privateKeyFile) {
    throw new Error('Set only one of LAB_DOCKER_SSH_PRIVATE_KEY or LAB_DOCKER_SSH_PRIVATE_KEY_FILE');
  }
  const privateKey = privateKeyFile
    ? fs.readFileSync(privateKeyFile, 'utf8').trim()
    : privateKeyValue?.replace(/\\n/g, '\n');
  const expectedFingerprint = process.env.LAB_DOCKER_SSH_HOST_FINGERPRINT?.trim();
  const passphrase = process.env.LAB_DOCKER_SSH_PASSPHRASE || undefined;
  const remoteConfig = [host, username, privateKey, expectedFingerprint, passphrase];
  const remoteConfigured = remoteConfig.some(Boolean);

  if (!remoteConfigured) {
    return new Docker({ socketPath: '/var/run/docker.sock' });
  }

  const missing = [
    ['LAB_DOCKER_HOST', host],
    ['LAB_DOCKER_USER', username],
    ['LAB_DOCKER_SSH_PRIVATE_KEY or LAB_DOCKER_SSH_PRIVATE_KEY_FILE', privateKey],
    ['LAB_DOCKER_SSH_HOST_FINGERPRINT', expectedFingerprint],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missing.length > 0) {
    throw new Error('Remote lab Docker configuration is incomplete. Set: ' + missing.join(', '));
  }

  if (!/^SHA256:[A-Za-z0-9+/]{43}$/.test(expectedFingerprint!)) {
    throw new Error('LAB_DOCKER_SSH_HOST_FINGERPRINT must be an OpenSSH SHA256 fingerprint');
  }

  const portValue = process.env.LAB_DOCKER_SSH_PORT?.trim() || '22';
  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('LAB_DOCKER_SSH_PORT must be a valid TCP port');
  }

  const hostAddress = sshHostAddress(host!);
  const hostVerifier = (hostKey: Buffer): boolean => {
    const fingerprint = 'SHA256:' +
      createHash('sha256').update(hostKey).digest('base64').replace(/=+$/, '');
    return fingerprint === expectedFingerprint;
  };

  return new Docker({
    protocol: 'ssh',
    host: hostAddress,
    port,
    username,
    sshOptions: {
      privateKey: privateKey!,
      passphrase,
      readyTimeout: 10000,
      hostVerifier,
    },
  });
}

export const dockerClient = createDockerClient();
