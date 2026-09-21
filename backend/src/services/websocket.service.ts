import { Server as SocketIOServer, Socket } from 'socket.io';
import Docker from 'dockerode';
import jwt from 'jsonwebtoken';
import { logger } from '../config/logger';
import { dockerService } from './docker.service';
import { queryOne } from '../config/database';

import { requireLessonAccess } from './lesson-access.service';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

// Active session streams map (sessionId -> stream)
const sessions = new Map<string, NodeJS.ReadWriteStream>();
const sessionContainers = new Map<string, string>();
// Which socket currently owns a given session's stream, and the reverse —
// used so we can clean up every stream a socket opened when it disconnects.
const sessionOwner = new Map<string, string>(); // sessionId -> socket.id
const socketSessions = new Map<string, Set<string>>(); // socket.id -> sessionIds

function endSession(sessionId: string): void {
  const stream = sessions.get(sessionId);
  if (stream) {
    try {
      stream.end();
    } catch {
      /* ignore */
    }
  }
  sessions.delete(sessionId);
  sessionContainers.delete(sessionId);
  const ownerId = sessionOwner.get(sessionId);
  if (ownerId) {
    socketSessions.get(ownerId)?.delete(sessionId);
  }
  sessionOwner.delete(sessionId);
}

export function registerTerminalSocket(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    logger.info({ socketId: socket.id }, 'WebSocket client connected');

    // Authenticate client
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

    // Event: join-lab
    socket.on(
      'join-lab',
      async (data: { sessionId: string; containerId: string; cols?: number; rows?: number }) => {
        const { sessionId, cols = 80, rows = 24 } = data;

        try {
          // Verify session ownership
          const session = await queryOne<{ user_id: string; status: string; lesson_id: string; container_id: string | null }>(
            'SELECT user_id, status, lesson_id, container_id FROM lab_sessions WHERE id = $1',
            [sessionId]
          );

          if (!session || session.user_id !== userId) {
            socket.emit('error', { message: 'Session not authorized' });
            return;
          }

          if (session.status !== 'running' || !session.container_id) {
            socket.emit('error', { message: 'Lab session is not active' });
            return;
          }

          await requireLessonAccess(userId, session.lesson_id);
          const containerId = session.container_id;

          // Guard against a second live attach for the same session — if one
          // already exists (reconnect, dev double-mount, network retry),
          // end it FIRST. Without this, Docker mirrors PTY output to every
          // attached stream, and two streams writing into the same terminal
          // interleave mid-byte — which is what corrupts ANSI escape codes
          // into stray visible fragments like ";34m" or "4l".
          if (sessions.has(sessionId)) {
            endSession(sessionId);
          }

          const container = docker.getContainer(containerId);

          // Attach to container's stdin/stdout/stderr PTY stream
          const stream = (await container.attach({
            stream: true,
            stdin: true,
            stdout: true,
            stderr: true,
            hijack: true,
          })) as NodeJS.ReadWriteStream;

          sessions.set(sessionId, stream);
          sessionContainers.set(sessionId, containerId);
          sessionOwner.set(sessionId, socket.id);
          if (!socketSessions.has(socket.id)) {
            socketSessions.set(socket.id, new Set());
          }
          socketSessions.get(socket.id)!.add(sessionId);

          // Resize PTY to match frontend terminal dimensions
          if (cols > 0 && rows > 0) {
            await container.resize({ w: cols, h: rows }).catch(() => {});
          }

          // Forward container output to client as UTF-8 text string
          stream.on('data', (chunk: Buffer) => {
            socket.emit('output', chunk.toString('utf-8'));
          });

          stream.on('end', () => {
            socket.emit('lab-ended', { reason: 'container_stopped' });
            endSession(sessionId);
          });

          stream.on('error', (err) => {
            logger.error({ err, sessionId }, 'Terminal stream error');
          });

          socket.emit('connected', { sessionId, message: 'Terminal ready' });

          // Send a return carriage to prompt bash to output the PS1 prompt cleanly
          setTimeout(() => {
            try {
              stream.write('\r');
            } catch {
              /* ignore */
            }
          }, 150);
        } catch (err) {
          logger.error({ err, sessionId }, 'Failed to attach to container');
          socket.emit('error', { message: 'Failed to connect to lab terminal' });
        }
      }
    );

    // Event: input
    socket.on('input', (data: { sessionId: string; input: string }) => {
      if (sessionOwner.get(data.sessionId) !== socket.id) return;
      const stream = sessions.get(data.sessionId);
      if (stream) {
        const containerId = sessionContainers.get(data.sessionId);
        if (containerId) {
          dockerService.resetInactivityTimer(containerId);
        }
        stream.write(data.input);
      }
    });

    // Event: resize
    socket.on(
      'resize',
      async (data: { sessionId: string; containerId: string; cols: number; rows: number }) => {
        if (sessionOwner.get(data.sessionId) !== socket.id) return;
        const containerId = sessionContainers.get(data.sessionId);
        if (containerId && data.cols > 0 && data.rows > 0) {
          try {
            const container = docker.getContainer(containerId);
            await container.resize({ w: data.cols, h: data.rows });
          } catch {
            /* ignore */
          }
        }
      }
    );

    // Event: leave-lab
    socket.on('leave-lab', (data: { sessionId: string }) => {
      if (sessionOwner.get(data.sessionId) === socket.id) endSession(data.sessionId);
    });

    // Event: disconnect — THIS WAS MISSING ENTIRELY. Without it, any socket
    // that drops (browser reconnect, network blip, tab reload, dev-mode
    // double-mount, etc.) leaves its container.attach() stream running
    // forever in the background, still subscribed to the container's PTY
    // output. If a new socket then joins the same session, you end up with
    // two live streams both writing into one terminal — the root cause of
    // the garbled/overlapping output.
    socket.on('disconnect', () => {
      const owned = socketSessions.get(socket.id);
      if (owned) {
        for (const sessionId of Array.from(owned)) {
          endSession(sessionId);
        }
      }
      socketSessions.delete(socket.id);
      logger.info({ socketId: socket.id }, 'WebSocket client disconnected');
    });
  });
}