jest.mock('../src/config/database', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
jest.mock('../src/services/docker.service', () => ({ dockerService: { resetInactivityTimer: jest.fn() } }));
jest.mock('dockerode', () => jest.fn());

import { PassThrough } from 'stream';
import Docker from 'dockerode';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { query, queryOne } from '../src/config/database';
import { registerTerminalSocket } from '../src/services/websocket.service';

process.env.JWT_SECRET = 'terminal-access-test-secret';
const getContainer = jest.fn();
(Docker as unknown as jest.Mock).mockImplementation(() => ({ getContainer }));
// The service creates its Docker client on import; configure that instance too.
const docker = (Docker as unknown as jest.Mock).mock.instances[0];
docker.getContainer = getContainer;

function connect(id: string) {
  const handlers: Record<string, (...args: any[]) => any> = {};
  const socket = { id, handshake: { auth: { token: jwt.sign({ userId: id }, process.env.JWT_SECRET!) } }, on: jest.fn((event, handler) => { handlers[event] = handler; }), emit: jest.fn(), disconnect: jest.fn() };
  registerTerminalSocket({ on: (_event: string, handler: (socket: Socket) => void) => handler(socket as unknown as Socket) } as unknown as Server);
  return { socket, handlers };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  (queryOne as jest.Mock).mockResolvedValue({ user_id: 'owner', status: 'running', lesson_id: 'lesson', container_id: 'stored-container' });
  (query as jest.Mock).mockResolvedValue([]);
});
afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });

it('rejects a locked session before attaching to Docker', async () => {
  (query as jest.Mock).mockResolvedValueOnce([{ prerequisite_id: 'intro', prerequisite_slug: 'intro' }]).mockResolvedValueOnce([]);
  const { socket, handlers } = connect('owner');
  await handlers['join-lab']({ sessionId: 'locked', containerId: 'forged' });
  expect(getContainer).not.toHaveBeenCalled();
  expect(socket.emit).toHaveBeenCalledWith('error', expect.any(Object));
});

it('uses the stored container and ignores other sockets input, resize and leave events', async () => {
  const stream = new PassThrough();
  const write = jest.spyOn(stream, 'write');
  const resize = jest.fn().mockResolvedValue(undefined);
  getContainer.mockReturnValue({ attach: jest.fn().mockResolvedValue(stream), resize });
  const owner = connect('owner');
  const other = connect('other');
  await owner.handlers['join-lab']({ sessionId: 'owned', containerId: 'forged' });
  expect(getContainer).toHaveBeenCalledWith('stored-container');
  getContainer.mockClear();
  other.handlers.input({ sessionId: 'owned', input: 'unauthorized' });
  await other.handlers.resize({ sessionId: 'owned', containerId: 'forged', cols: 100, rows: 40 });
  other.handlers['leave-lab']({ sessionId: 'owned' });
  expect(write).not.toHaveBeenCalled();
  expect(getContainer).not.toHaveBeenCalled();
  owner.handlers.input({ sessionId: 'owned', input: 'authorized' });
  expect(write).toHaveBeenCalledWith('authorized');
  await owner.handlers.resize({ sessionId: 'owned', containerId: 'forged', cols: 100, rows: 40 });
  expect(getContainer).toHaveBeenCalledWith('stored-container');
  owner.handlers.disconnect();
});
