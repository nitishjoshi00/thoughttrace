// Brings the tables up to date. Every file in migrations/ runs once, in the order of its number, and its name is written down
// in the same transaction. So either a file has run completely and is on the list, or nothing of it has happened.
const fs = require('fs');
const path = require('path');

const FOLDER = path.join(__dirname, 'migrations');
const LOCK = 7468; // any number, as long as nobody else uses it: two servers that start together take turns

const read = (folder = FOLDER) =>
  fs
    .readdirSync(folder)
    .filter((name) => /^\d{3}_\w+\.sql$/.test(name))
    .sort()
    .map((name) => ({ name, sql: fs.readFileSync(path.join(folder, name), 'utf8') }));

const done = async (client) => new Set((await client.query('SELECT name FROM migrations')).rows.map((row) => row.name));

async function migrate(pool, files = read()) {
  const client = await pool.connect();
  try {
    // Almost always there is nothing to do. Then this one question is all, and no table is locked.
    const before = await done(client).catch((error) => {
      if (error.code === '42P01') return new Set(); // there is no such table yet
      throw error;
    });
    if (files.every((file) => before.has(file.name))) return [];

    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(${LOCK})`);
    await client.query('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, ran_at TIMESTAMPTZ NOT NULL DEFAULT now())');
    const now = await done(client); // the other server may have done it while this one waited for the lock
    const open = files.filter((file) => !now.has(file.name));
    for (const { name, sql } of open) {
      await client.query(sql);
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
      console.log('Database: ran', name);
    }
    await client.query('COMMIT');
    return open.map((file) => file.name);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {}); // if the line is dead there is nothing to take back
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { migrate, read };
