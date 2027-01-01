const { Pool } = require('pg');
const { migrate } = require('./migrate');
const { database } = require('../config');

// Errors that mean "nobody answers", in contrast to "the query is wrong".
// Supabase pauses a free project after a quiet week. Then connecting fails, and that shouldn't look like a bug in the app.
function isDown(error) {
  const code = String(error.code || '');
  if (/^(ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EHOST|ENET)/.test(code)) return true;
  if (/^(08|28|53|57|XX)/.test(code)) return true; // connection, login, too many connections, shutdown, pooler
  return /timeout|terminated|tenant or user not found/i.test(error.message || '');
}

// Wraps a pool so that the tables are up to date before the first query. If that fails because the database is away,
// the next request tries again, so the server doesn't need a restart once the database is back.
function createDb(pool) {
  let ready = null;
  const prepare = () => {
    ready ||= migrate(pool).catch((error) => {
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
    },
    end: () => pool.end()
  };
}

// With the certificate of the database provider we know who we are talking to. Without it the line is encrypted,
// but somebody in between could pretend to be the database. A database on this computer has no certificate at all.
function sslFor({ url = '', ca }) {
  if (/@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url)) return false;
  return ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false };
}

function connect() {
  const pool = new Pool({
    connectionString: database.url,
    ssl: sslFor(database),
    max: 5,
    connectionTimeoutMillis: 5000,
    query_timeout: 15000, // a query that hangs would hold one of the five connections for ever
    idleTimeoutMillis: 30000
  });
  pool.on('error', (error) => console.error('A resting database connection broke:', error.message)); // without this the whole server would stop
  return createDb(pool);
}

module.exports = { connect, createDb, isDown, sslFor };
