// What keeps the server standing: tables that change once, limits that hold, and a clean goodbye.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const path = require('node:path');
const createApp = require('../app');
const { createDb, sslFor } = require('../db');
const { migrate, read } = require('../db/migrate');
const { createAi } = require('../ai/client');
const { once } = require('../once');
const { database } = require('./database');

const pool = database();
const ai = { state: () => ({}), check: async () => ({}), open: async () => ({ by: 'test', words: [] }) };
const page = { title: 'Two Sum', difficulty: 'Easy', topic: 'Arrays' };
let open = [];

const start = async (options = {}) => {
  const server = createApp({ db: createDb(pool), ai, ...options }).listen(0);
  await new Promise((ok) => server.once('listening', ok));
  open.push(server);
  return async (method, where, body, { visitor, from = '9.9.9.9' } = {}) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${where}`, {
      method,
      headers: { 'content-type': 'application/json', 'x-visitor': visitor, 'cf-connecting-ip': from },
      body: body && JSON.stringify(body)
    });
    const raw = await res.text();
    return { status: res.status, more: res.headers.get('x-more'), body: raw && JSON.parse(raw) };
  };
};
let call;
before(async () => {
  call = await start();
  await call('GET', '/health'); // the first question to the database makes the tables
});
after(async () => {
  open.forEach((server) => server.close());
  await pool.end();
});

/* ---------- the tables ---------- */
test('each migration runs once, and a server that wakes up asks one question and locks nothing', async () => {
  const db = database();
  assert.deepEqual(
    await migrate(db),
    read().map((file) => file.name)
  );
  db.asked.length = 0;
  assert.deepEqual(await migrate(db), []);
  assert.deepEqual(db.asked, ['SELECT name FROM migrations']);
  await db.end();
});

test('a migration that fails halfway leaves nothing behind, and runs again after the repair', async () => {
  const db = database();
  const first = { name: '001_a.sql', sql: 'CREATE TABLE a (id INT)' };
  await assert.rejects(migrate(db, [first, { name: '002_b.sql', sql: 'CREATE TABLE b (id INT); SELECT nonsense' }]), /nonsense/);
  assert.equal((await db.query("SELECT to_regclass('a') AS a, to_regclass('b') AS b")).rows[0].b, null);
  assert.deepEqual(await migrate(db, [first, { name: '002_b.sql', sql: 'CREATE TABLE b (id INT)' }]), ['001_a.sql', '002_b.sql']);
  await db.end();
});

test('the migrations are numbered without a gap', () => {
  assert.deepEqual(
    read().map((file) => Number(file.name.slice(0, 3))),
    read().map((_, i) => i + 1)
  );
});

test('the database has to show its certificate as soon as we have one to compare it with', () => {
  const url = 'postgres://u:p@db.example.com:5432/x';
  assert.deepEqual(sslFor({ url, ca: 'PEM' }), { ca: 'PEM', rejectUnauthorized: true });
  assert.deepEqual(sslFor({ url }), { rejectUnauthorized: false });
  assert.equal(sslFor({ url: 'postgres://u:p@localhost:5432/x' }), false, 'a database on this computer has none');
  assert.notEqual(sslFor({ url: 'postgres://u:p@localhost.evil.example:5432/x' }), false);
});

/* ---------- a big notebook ---------- */
const fill = (visitor, count) =>
  pool.query(
    `INSERT INTO problems (title, difficulty, topic, visitor, created_at)
     SELECT 'page ' || n, 'Easy', 'x', $1, now() - (n / 3) * interval '1 minute' FROM generate_series(1, $2::int) n`, // three at a time have the same moment
    [visitor, count]
  );

test('a notebook of 450 pages arrives whole and in order, also while somebody is writing', async () => {
  const visitor = randomUUID();
  await fill(visitor, 450);
  const all = [];
  for (let round = 0, more = true; more; round++) {
    const res = await call('GET', `/problems${round ? `?after=${all.at(-1).id}` : ''}`, undefined, { visitor });
    assert.ok(res.body.length <= 200);
    all.push(...res.body);
    more = res.more;
    if (!round) await call('POST', '/problems', { id: randomUUID(), ...page }, { visitor }); // lands on top, and shifts nothing
  }
  assert.equal(all.length, 450);
  assert.equal(new Set(all.map((p) => p.id)).size, 450, 'none of them twice');
  assert.deepEqual(
    all.map((p) => p.created_at),
    all.map((p) => p.created_at).sort((a, b) => b.localeCompare(a))
  );
  assert.equal((await call('GET', '/problems?after=x', undefined, { visitor })).status, 400);
  const stranger = await call('GET', `/problems?after=${all[0].id}`, undefined, { visitor: randomUUID() });
  assert.deepEqual(stranger.body, [], 'somebody else can not read on from there');
});

test('a full notebook says so, and nobody can use the number of a page that belongs to somebody else', async () => {
  const visitor = randomUUID();
  await fill(visitor, 1999);
  const last = { id: randomUUID(), ...page };
  assert.equal((await call('POST', '/problems', last, { visitor })).status, 201);
  assert.equal((await call('POST', '/problems', last, { visitor })).status, 200, 'the same one again is still fine');
  const res = await call('POST', '/problems', { id: randomUUID(), ...page }, { visitor });
  assert.equal(res.status, 409);
  assert.match(res.body.error, /2000 pages/);
  assert.equal((await call('POST', '/problems', last, { visitor: randomUUID() })).status, 409);
});

/* ---------- limits ---------- */
test('one address can not fill the database, however many notebooks it makes', async () => {
  const small = await start({ bytesPerDay: 20000 });
  const write = async (from) => {
    const visitor = randomUUID();
    const id = randomUUID();
    const added = await small('POST', '/problems', { id, ...page }, { visitor, from });
    if (added.status !== 201) return added.status;
    return (await small('PATCH', `/problems/${id}`, { solution: 'x'.repeat(7000) }, { visitor, from })).status;
  };
  assert.deepEqual([await write('1.1.1.1'), await write('1.1.1.1'), await write('1.1.1.1')], [204, 204, 429]);
  assert.equal(await write('2.2.2.2'), 204, 'the others can go on');
  assert.equal((await small('GET', '/problems', undefined, { visitor: randomUUID(), from: '1.1.1.1' })).status, 200, 'and reading is free');
});

test('the longest talk that is allowed also fits through the door', async () => {
  const visitor = randomUUID();
  const id = randomUUID();
  await call('POST', '/problems', { id, ...page }, { visitor });
  const chat = Array.from({ length: 60 }, (_, i) => ({ who: i % 2 ? 'ai' : 'you', text: 'x'.repeat(6000) }));
  assert.equal((await call('PATCH', `/problems/${id}`, { chat }, { visitor })).status, 204);
  assert.equal((await call('GET', '/problems', undefined, { visitor })).body[0].chat.length, 60);
});

test('many who ask at once share one piece of work, and a failure is not kept', async () => {
  let runs = 0;
  const work = once(async () => {
    runs++;
    await new Promise((ok) => setTimeout(ok, 20));
    if (runs === 1) throw new Error('no');
    return runs;
  }, 1000);
  assert.deepEqual(await Promise.allSettled([work(), work()]).then((all) => all.map((r) => r.status)), ['rejected', 'rejected']);
  assert.deepEqual(await Promise.all([work(), work(), work()]), [2, 2, 2]);
  assert.equal(await work(), 2);
});

test('a hundred visitors of /providers cost one question for each provider', async () => {
  let questions = 0;
  const create = async () => {
    questions++;
    return (async function* () {
      yield { choices: [{ delta: { content: 'yes' } }] };
    })();
  };
  const real = createAi([{ name: 'A', models: [{ model: 'm' }] }], () => ({ chat: { completions: { create } } }));
  const ask = await start({ ai: real });
  await Promise.all(Array.from({ length: 100 }, () => ask('GET', '/providers')));
  assert.equal(questions, 1);
});

/* ---------- goodbye ---------- */
test('when a new version comes, the server stops taking requests and leaves by itself', { skip: process.platform === 'win32' }, async () => {
  const env = { ...process.env, PORT: '0', DATABASE_URL: 'postgres://u:p@127.0.0.1:1/x', RESEND_API_KEY: '' };
  const server = spawn(process.execPath, ['index.js'], { cwd: path.join(__dirname, '..'), env });
  const over = new Promise((ok) => server.once('exit', (code, signal) => ok({ code, signal })));
  await new Promise((ok) => server.stdout.on('data', (words) => /API on port/.test(words) && ok()));
  server.kill('SIGTERM');
  assert.deepEqual(await over, { code: 0, signal: null });
});
