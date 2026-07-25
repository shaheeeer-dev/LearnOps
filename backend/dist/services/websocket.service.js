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
                    sessions.delete(sessionId);
                    sessionContainers.delete(sessionId);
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
            const stream = sessions.get(data.sessionId);
            if (stream) {
                try {
                    stream.end();
                }
                catch {
                    /* ignore */
                }
                sessions.delete(data.sessionId);
                sessionContainers.delete(data.sessionId);
            }
        });
    });
}
//# sourceMappingURL=websocket.service.js.map