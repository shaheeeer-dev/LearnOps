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
        await migrateSchema();
        logger_1.logger.info('✅ PostgreSQL connected');
    }
    finally {
        client.release();
    }
}
async function migrateSchema() {
    await exports.pool.query(`
    CREATE OR REPLACE FUNCTION update_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS bio TEXT,
      ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
      ADD COLUMN IF NOT EXISTS website_url TEXT;

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      weekly_summary BOOLEAN NOT NULL DEFAULT TRUE,
      achievement_emails BOOLEAN NOT NULL DEFAULT TRUE,
      new_courses BOOLEAN NOT NULL DEFAULT TRUE,
      product_updates BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    ALTER TABLE notification_preferences
      ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

    CREATE INDEX IF NOT EXISTS idx_notification_preferences_user
      ON notification_preferences (user_id);

    DROP TRIGGER IF EXISTS notification_preferences_updated_at ON notification_preferences;
    CREATE TRIGGER notification_preferences_updated_at
      BEFORE UPDATE ON notification_preferences
      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  `);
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