import { Server as SocketIOServer, Socket } from 'socket.io';
import Docker from 'dockerode';
import jwt from 'jsonwebtoken';
import { logger } from '../config/logger';
import { dockerService } from './docker.service';
import { queryOne } from '../config/database';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

// Map of sessionId → container stream
const sessions = new Map<string, NodeJS.ReadWriteStream>();
// Map of sessionId → containerId (for inactivity timer reset)
const sessionContainers = new Map<string, string>();

export function registerTerminalSocket(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    logger.info({ socketId: socket.id }, 'WebSocket client connected');

    // Authenticate the socket connection
    const token = socket.handshake.auth.token as string | undefined;
    if (!token) {
      socket.emit('error', { message: 'Authentication required' });
      socket.disconnect();
      return;
    }

    let userId: string;
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      userId = payload.userId;
    } catch {
      socket.emit('error', { message: 'Invalid token' });
      socket.disconnect();
      return;
    }

    logger.info({ socketId: socket.id, userId }, 'WebSocket authenticated');

    // ─── Event: join-lab ──────────────────────────────────────────────────────
    socket.on('join-lab', async (data: { sessionId: string; containerId: string }) => {
      const { sessionId, containerId } = data;

      try {
        // Verify the session belongs to this user
        const session = await queryOne<{ user_id: string; status: string }>(
          'SELECT user_id, status FROM lab_sessions WHERE id = $1',
          [sessionId]
        );

        if (!session || session.user_id !== userId) {
          socket.emit('error', { message: 'Session not found or not authorized' });
          return;
        }

        if (session.status !== 'running') {
          socket.emit('error', { message: 'Lab session is not active' });
          return;
        }

        const container = docker.getContainer(containerId);

        // Attach to the running container's stdio
        const stream = await container.attach({
          stream: true,
          stdin: true,
          stdout: true,
          stderr: true,
          hijack: true,
        }) as NodeJS.ReadWriteStream;

        sessions.set(sessionId, stream);
        sessionContainers.set(sessionId, containerId);

        // Forward container output → browser
        stream.on('data', (chunk: Buffer) => {
          // Strip 8-byte docker multiplex header if present
          const data = chunk.length > 8 ? chunk.slice(8) : chunk;
          socket.emit('output', data.toString('utf-8'));
        });

        stream.on('end', () => {
          socket.emit('lab-ended', { reason: 'container_stopped' });
        });

        socket.emit('connected', { sessionId, message: 'Terminal ready' });
        logger.info({ sessionId, containerId }, 'Terminal stream attached');
      } catch (err) {
        logger.error({ err, sessionId }, 'Failed to attach to container');
        socket.emit('error', { message: 'Failed to connect to lab terminal' });
      }
    });

    // ─── Event: input ─────────────────────────────────────────────────────────
    socket.on('input', (data: { sessionId: string; input: string }) => {
      const stream = sessions.get(data.sessionId);
      if (!stream) {
        socket.emit('error', { message: 'No active terminal for this session' });
        return;
      }

      const containerId = sessionContainers.get(data.sessionId);
      if (containerId) {
        dockerService.resetInactivityTimer(containerId);
      }

      stream.write(data.input);
    });

    // ─── Event: resize ────────────────────────────────────────────────────────
    socket.on('resize', async (data: { sessionId: string; containerId: string; cols: number; rows: number }) => {
      try {
        const container = docker.getContainer(data.containerId);
        await container.resize({ w: data.cols, h: data.rows });
      } catch { /* ignore resize errors */ }
    });

    // ─── Event: disconnect ────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id, userId }, 'WebSocket client disconnected');
    });

    // ─── Event: leave-lab ─────────────────────────────────────────────────────
    socket.on('leave-lab', (data: { sessionId: string }) => {
      const stream = sessions.get(data.sessionId);
      if (stream) {
        try { stream.end(); } catch { /* ignore */ }
        sessions.delete(data.sessionId);
        sessionContainers.delete(data.sessionId);
      }
    });
  });
}
