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
// Map of sessionId → container stream
const sessions = new Map();
// Map of sessionId → containerId (for inactivity timer reset)
const sessionContainers = new Map();
function registerTerminalSocket(io) {
    io.on('connection', (socket) => {
        logger_1.logger.info({ socketId: socket.id }, 'WebSocket client connected');
        // Authenticate the socket connection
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
        logger_1.logger.info({ socketId: socket.id, userId }, 'WebSocket authenticated');
        // ─── Event: join-lab ──────────────────────────────────────────────────────
        socket.on('join-lab', async (data) => {
            const { sessionId, containerId } = data;
            try {
                // Verify the session belongs to this user
                const session = await (0, database_1.queryOne)('SELECT user_id, status FROM lab_sessions WHERE id = $1', [sessionId]);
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
                });
                sessions.set(sessionId, stream);
                sessionContainers.set(sessionId, containerId);
                // Forward container output → browser
                stream.on('data', (chunk) => {
                    // Strip 8-byte docker multiplex header if present
                    const data = chunk.length > 8 ? chunk.slice(8) : chunk;
                    socket.emit('output', data.toString('utf-8'));
                });
                stream.on('end', () => {
                    socket.emit('lab-ended', { reason: 'container_stopped' });
                });
                socket.emit('connected', { sessionId, message: 'Terminal ready' });
                logger_1.logger.info({ sessionId, containerId }, 'Terminal stream attached');
            }
            catch (err) {
                logger_1.logger.error({ err, sessionId }, 'Failed to attach to container');
                socket.emit('error', { message: 'Failed to connect to lab terminal' });
            }
        });
        // ─── Event: input ─────────────────────────────────────────────────────────
        socket.on('input', (data) => {
            const stream = sessions.get(data.sessionId);
            if (!stream) {
                socket.emit('error', { message: 'No active terminal for this session' });
                return;
            }
            const containerId = sessionContainers.get(data.sessionId);
            if (containerId) {
                docker_service_1.dockerService.resetInactivityTimer(containerId);
            }
            stream.write(data.input);
        });
        // ─── Event: resize ────────────────────────────────────────────────────────
        socket.on('resize', async (data) => {
            try {
                const container = docker.getContainer(data.containerId);
                await container.resize({ w: data.cols, h: data.rows });
            }
            catch { /* ignore resize errors */ }
        });
        // ─── Event: disconnect ────────────────────────────────────────────────────
        socket.on('disconnect', () => {
            logger_1.logger.info({ socketId: socket.id, userId }, 'WebSocket client disconnected');
        });
        // ─── Event: leave-lab ─────────────────────────────────────────────────────
        socket.on('leave-lab', (data) => {
            const stream = sessions.get(data.sessionId);
            if (stream) {
                try {
                    stream.end();
                }
                catch { /* ignore */ }
                sessions.delete(data.sessionId);
                sessionContainers.delete(data.sessionId);
            }
        });
    });
}
//# sourceMappingURL=websocket.service.js.map