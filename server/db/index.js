const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { databaseUrl } = require('../config');

const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

// Errors that mean "nobody answers", in contrast to "the query is wrong".
// Supabase pauses a free project after a quiet week. Then connecting fails, and that shouldn't look like a bug in the app.
function isDown(error) {
  const code = String(error.code || '');
  if (/^(ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EHOST|ENET)/.test(code)) return true;
  if (/^(08|28|53|57|XX)/.test(code)) return true; // connection, login, too many connections, shutdown, pooler
  return /timeout|terminated|tenant or user not found/i.test(error.message || '');
}

// Wraps a pool so that the tables are created before the first query. If that fails because the database is away,
// the next request tries again, so the server doesn't need a restart once the database is back.
function createDb(pool) {
  let ready = null;
  const prepare = () => {
    ready ||= (pool.exec ? pool.exec(schema) : pool.query(schema)).catch((error) => {
      ready = null;
      throw error;
    });
    return ready;
  };
  return {
    async query(sql, values) {
      await prepare();
      return pool.query(sql, values);
    },
    async isUp() {
      try {
        await prepare();
        await pool.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    }
  };
}

function connect() {
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000
  });
  pool.on('error', (error) => console.error('A resting database connection broke:', error.message)); // without this the whole server would stop
  return createDb(pool);
}

module.exports = { connect, createDb, isDown };
