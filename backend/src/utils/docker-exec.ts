import type Docker from 'dockerode';
import { PassThrough } from 'stream';

/** Docker frames can span chunks, and a chunk may contain multiple frames. */
export async function runDockerCommand(container: Docker.Container, cmd: string[]) {
  const exec = await container.exec({
    Cmd: cmd,
    AttachStdout: true,
    AttachStderr: true,
    Tty: false,
    User: 'root',
  });
  const stdoutChunks: Buffer[] = [];
  const stderrChunks: Buffer[] = [];
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  stdout.on('data', (chunk: Buffer) => stdoutChunks.push(chunk));
  stderr.on('data', (chunk: Buffer) => stderrChunks.push(chunk));

  await new Promise<void>((resolve, reject) => {
    exec.start({ hijack: true, stdin: false }, (err, stream) => {
      if (err) return reject(err);
      if (!stream) return reject(new Error('Docker returned no execution stream'));
      stream.once('error', reject);
      stream.once('end', resolve);
      container.modem.demuxStream(stream, stdout, stderr);
    });
  });
  const info = await exec.inspect();
  return {
    stdout: Buffer.concat(stdoutChunks).toString('utf8'),
    stderr: Buffer.concat(stderrChunks).toString('utf8'),
    exitCode: info.ExitCode,
  };
}
