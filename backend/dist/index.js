"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
require("./config/env");
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const socket_io_1 = require("socket.io");
const logger_1 = require("./config/logger");
Object.defineProperty(exports, "logger", { enumerable: true, get: function () { return logger_1.logger; } });
const database_1 = require("./config/database");
const redis_1 = require("./config/redis");
const health_1 = __importDefault(require("./routes/health"));
const auth_1 = __importDefault(require("./routes/auth"));
const lessons_1 = __importDefault(require("./routes/lessons"));
const labs_1 = __importDefault(require("./routes/labs"));
const progress_1 = __importDefault(require("./routes/progress"));
const errorHandler_1 = require("./middleware/errorHandler");
const websocket_service_1 = require("./services/websocket.service");
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
// ─── Socket.io ──────────────────────────────────────────────────────────────
const io = new socket_io_1.Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3001',
        credentials: true,
    },
});
(0, websocket_service_1.registerTerminalSocket)(io);
// ─── Global Middleware ───────────────────────────────────────────────────────
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true,
}));
app.use((0, helmet_1.default)());
app.use(express_1.default.json({ limit: '1mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Rate limiting — 100 req / 15 min per IP
app.use((0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
}));
// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/health', health_1.default);
app.use('/api/auth', auth_1.default);
app.use('/api/lessons', lessons_1.default);
app.use('/api/labs', labs_1.default);
app.use('/api/progress', progress_1.default);
// ─── Error Handler ───────────────────────────────────────────────────────────
app.use(errorHandler_1.errorHandler);
// ─── Bootstrap ───────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 3000;
async function bootstrap() {
    try {
        await (0, database_1.connectDB)();
        await (0, redis_1.connectRedis)();
        server.listen(PORT, () => {
            logger_1.logger.info(`🚀 LearnOps backend running on http://localhost:${PORT}`);
        });
    }
    catch (err) {
        logger_1.logger.error(err, 'Failed to start server');
        process.exit(1);
    }
}
bootstrap();
//# sourceMappingURL=index.js.map