import request from 'supertest';
import express from 'express';

// Mock logger so pino-pretty transport is not loaded during tests
jest.mock('../src/config/logger', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

// Mock database and redis modules used by the health route
jest.mock('../src/config/database', () => ({
    pool: {
        query: jest.fn().mockResolvedValue({ rows: [{ result: 1 }] }),
    },
}));

jest.mock('../src/config/redis', () => ({
    redisClient: {
        ping: jest.fn().mockResolvedValue('PONG'),
    },
}));

const healthRouter = require('../src/routes/health').default;

const app = express();
app.use('/api/health', healthRouter);

describe('GET /api/health', () => {
    it('returns 200 and service statuses when dependencies are available', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('ok');
        expect(res.body.services).toBeDefined();
        expect(res.body.services.database).toBe('connected');
        expect(res.body.services.redis).toBe('connected');
    });
});
