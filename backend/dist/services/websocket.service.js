"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerTerminalSocket = registerTerminalSocket;
const dockerode_1 = __importDefault(require("dockerode"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const logger_1 = require("../config/logger");
const docker_service_1 = require("./docker.service");
const database_1 = require("../config/database");
const docker = new dockerode_1.default({ socketPath: '/var/run/docker.sock' });
// Active session streams map (sessionId -> stream)
const sessions = new Map();
const sessionContainers = new Map();
// Which socket currently owns a given session's stream, and the reverse —
// used so we can clean up every stream a socket opened when it disconnects.
const sessionOwner = new Map(); // sessionId -> socket.id
const socketSessions = new Map(); // socket.id -> sessionIds
function endSession(sessionId) {
    const stream = sessions.get(sessionId);
    if (stream) {
        try {
            stream.end();
        }
        catch {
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
function registerTerminalSocket(io) {
    io.on('connection', (socket) => {
        logger_1.logger.info({ socketId: socket.id }, 'WebSocket client connected');
        // Authenticate client
        const token = socket.handshake.auth.token;
        if (!token) {
            socket.emit('error', { message: 'Authentication required' });
            socket.disconnect();
            return;
        }
        let userId;
        try {
            const payload = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            userId = payload.userId;
        }
        catch {
            socket.emit('error', { message: 'Invalid token' });
            socket.disconnect();
            return;
        }
        // Event: join-lab
        socket.on('join-lab', async (data) => {
            const { sessionId, containerId, cols = 80, rows = 24 } = data;
            try {
                // Verify session ownership
                const session = await (0, database_1.queryOne)('SELECT user_id, status FROM lab_sessions WHERE id = $1', [sessionId]);
                if (!session || session.user_id !== userId) {
                    socket.emit('error', { message: 'Session not authorized' });
                    return;
                }
                if (session.status !== 'running') {
                    socket.emit('error', { message: 'Lab session is not active' });
                    return;
                }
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
                }));
                sessions.set(sessionId, stream);
                sessionContainers.set(sessionId, containerId);
                sessionOwner.set(sessionId, socket.id);
                if (!socketSessions.has(socket.id)) {
                    socketSessions.set(socket.id, new Set());
                }
                socketSessions.get(socket.id).add(sessionId);
                // Resize PTY to match frontend terminal dimensions
                if (cols > 0 && rows > 0) {
                    await container.resize({ w: cols, h: rows }).catch(() => { });
                }
                // Forward container output to client as UTF-8 text string
                stream.on('data', (chunk) => {
                    socket.emit('output', chunk.toString('utf-8'));
                });
                stream.on('end', () => {
                    socket.emit('lab-ended', { reason: 'container_stopped' });
                    endSession(sessionId);
                });
                stream.on('error', (err) => {
                    logger_1.logger.error({ err, sessionId }, 'Terminal stream error');
                });
                socket.emit('connected', { sessionId, message: 'Terminal ready' });
                // Send a return carriage to prompt bash to output the PS1 prompt cleanly
                setTimeout(() => {
                    try {
                        stream.write('\r');
                    }
                    catch {
                        /* ignore */
                    }
                }, 150);
            }
            catch (err) {
                logger_1.logger.error({ err, sessionId }, 'Failed to attach to container');
                socket.emit('error', { message: 'Failed to connect to lab terminal' });
            }
        });
        // Event: input
        socket.on('input', (data) => {
            const stream = sessions.get(data.sessionId);
            if (stream) {
                const containerId = sessionContainers.get(data.sessionId);
                if (containerId) {
                    docker_service_1.dockerService.resetInactivityTimer(containerId);
                }
                stream.write(data.input);
            }
        });
        // Event: resize
        socket.on('resize', async (data) => {
            if (data.cols > 0 && data.rows > 0) {
                try {
                    const container = docker.getContainer(data.containerId);
                    await container.resize({ w: data.cols, h: data.rows });
                }
                catch {
                    /* ignore */
                }
            }
        });
        // Event: leave-lab
        socket.on('leave-lab', (data) => {
            endSession(data.sessionId);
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
            logger_1.logger.info({ socketId: socket.id }, 'WebSocket client disconnected');
        });
    });
}
//# sourceMappingURL=websocket.service.js.map