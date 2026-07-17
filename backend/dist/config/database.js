"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.connectDB = connectDB;
exports.query = query;
exports.queryOne = queryOne;
const pg_1 = require("pg");
const logger_1 = require("../config/logger");
exports.pool = new pg_1.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
exports.pool.on('error', (err) => {
    logger_1.logger.error(err, 'Unexpected PostgreSQL pool error');
});
async function connectDB() {
    const client = await exports.pool.connect();
    try {
        await client.query('SELECT 1');
        logger_1.logger.info('✅ PostgreSQL connected');
    }
    finally {
        client.release();
    }
}
/** Convenience wrapper for parameterised queries */
async function query(text, params) {
    const result = await exports.pool.query(text, params);
    return result.rows;
}
async function queryOne(text, params) {
    const rows = await query(text, params);
    return rows[0] ?? null;
}
//# sourceMappingURL=database.js.map