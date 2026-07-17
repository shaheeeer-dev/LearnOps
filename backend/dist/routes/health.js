"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const router = (0, express_1.Router)();
router.get('/', async (_req, res) => {
    let dbStatus = 'disconnected';
    let redisStatus = 'disconnected';
    try {
        await database_1.pool.query('SELECT 1');
        dbStatus = 'connected';
    }
    catch {
        // ignore
    }
    try {
        await redis_1.redisClient.ping();
        redisStatus = 'connected';
    }
    catch {
        // ignore
    }
    const healthy = dbStatus === 'connected' && redisStatus === 'connected';
    res.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '0.1.0',
        services: {
            database: dbStatus,
            redis: redisStatus,
        },
    });
});
exports.default = router;
//# sourceMappingURL=health.js.map