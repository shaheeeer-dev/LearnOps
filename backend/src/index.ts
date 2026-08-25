import './config/env';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import { logger } from './config/logger';
import { connectDB } from './config/database';
import { connectRedis } from './config/redis';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import lessonsRouter from './routes/lessons';
import labsRouter from './routes/labs';
import progressRouter from './routes/progress';
import { errorHandler } from './middleware/errorHandler';
import { registerTerminalSocket } from './services/websocket.service';

// Re-export for backward compatibility (in case anything still imports from here)
export { logger };

const app = express();
const server = http.createServer(app);

// ─── CORS Configuration ───────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL?.replace(/\/$/, ''),
  'https://learnops.dev',
  'https://www.learnops.dev',
  'http://localhost:3000',
  'http://localhost:3001',
].filter(Boolean) as string[];

const isOriginAllowed = (origin: string | undefined): boolean => {
  if (!origin) return true; // Allow server-to-server, mobile apps, or curl requests
  const cleanOrigin = origin.replace(/\/$/, '');
  return (
    allowedOrigins.includes(cleanOrigin) ||
    /^https:\/\/learnops.*\.vercel\.app$/.test(cleanOrigin)
  );
};

// ─── Socket.io ──────────────────────────────────────────────────────────────
const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        logger.warn({ origin }, 'Socket.IO blocked by CORS');
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  },
});
registerTerminalSocket(io);

// ─── Global Middleware ───────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        logger.warn({ origin }, 'Express blocked by CORS');
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Un-ratelimited Routes (Health Checks) ──────────────────────────────────
app.use('/api/health', healthRouter);

// Rate limiting — 100 req / 15 min per IP (for API routes)
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ─── API Routes ─────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/lessons', lessonsRouter);
app.use('/api/labs', labsRouter);
app.use('/api/progress', progressRouter);

// ─── Error Handler ───────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Bootstrap ───────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  try {
    await connectDB();
    await connectRedis();
    server.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚀 LearnOps backend running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    logger.error(err, 'Failed to start server');
    process.exit(1);
  }
}

bootstrap();
