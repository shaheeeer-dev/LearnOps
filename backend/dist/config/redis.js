"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
exports.connectRedis = connectRedis;
exports.redisSet = redisSet;
exports.redisGet = redisGet;
exports.redisDel = redisDel;
const redis_1 = require("redis");
const logger_1 = require("../config/logger");
exports.redisClient = (0, redis_1.createClient)({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
});
exports.redisClient.on('error', (err) => {
    logger_1.logger.error(err, 'Redis client error');
});
async function connectRedis() {
    await exports.redisClient.connect();
    logger_1.logger.info('✅ Redis connected');
}
/** Store a value with optional TTL (seconds) */
async function redisSet(key, value, ttlSeconds) {
    if (ttlSeconds) {
        await exports.redisClient.set(key, value, { EX: ttlSeconds });
    }
    else {
        await exports.redisClient.set(key, value);
    }
}
async function redisGet(key) {
    return exports.redisClient.get(key);
}
async function redisDel(key) {
    await exports.redisClient.del(key);
}
//# sourceMappingURL=redis.js.map