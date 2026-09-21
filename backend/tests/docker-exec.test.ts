import Docker from 'dockerode';
import { PassThrough } from 'stream';
import { runDockerCommand } from '../src/utils/docker-exec';

function frame(text: string, channel = 1) {
  const body = Buffer.from(text);
  const header = Buffer.alloc(8);
  header[0] = channel;
  header.writeUInt32BE(body.length, 4);
  return Buffer.concat([header, body]);
}

it.each(['combined', 'fragmented'])('decodes %s Docker frames without dropping text', async (style) => {
  const bytes = Buffer.concat([frame('TASK:T1:Résumé:PASS:Correct\n'), frame('diagnostic\n', 2), frame('LAB_STATUS:COMPLETE\n')]);
  const chunks = style === 'combined' ? [bytes] : Array.from(bytes, (byte) => Buffer.from([byte]));
  const stream = new PassThrough();
  const exec = {
    start: (_opts: unknown, callback: (err: null, stream: PassThrough) => void) => {
      callback(null, stream);
      process.nextTick(() => { chunks.forEach((chunk) => stream.write(chunk)); stream.end(); });
    },
    inspect: jest.fn().mockResolvedValue({ ExitCode: 1 }),
  };
  const container = { exec: jest.fn().mockResolvedValue(exec), modem: new Docker().modem };
  const result = await runDockerCommand(container as unknown as Docker.Container, ['bash', '/lesson/validation.sh']);
  expect(result).toEqual({ stdout: 'TASK:T1:Résumé:PASS:Correct\nLAB_STATUS:COMPLETE\n', stderr: 'diagnostic\n', exitCode: 1 });
});
