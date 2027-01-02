// The notebook has to keep every thought: while the server sleeps, while the answer is on its way, and in two tabs at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Server, tab, until } from './browser.js';

const awake = (t) => until(() => t.snapshot().server === 'awake');
const sent = (t) => until(() => !t.snapshot().outbox.length);
const row = (id, title = id) => ({ id, title, type: 'learn', thoughts: [], created_at: '2026-12-31T10:00:00Z' });

test('what is written while the server sleeps is kept, and leaves in the same order later', async () => {
  const server = new Server();
  server.down = true;
  const t = await tab(server);
  const id = t.addProblem({ title: 'Two Sum', type: 'code' });
  t.addThought(id, 'first');
  t.addThought(id, 'second');
  await until(() => t.snapshot().server === 'away');
  assert.equal(t.snapshot().problems[0].thoughts.length, 2, 'it is on the page at once');
  assert.equal(t.saved().outbox.length, 3, 'and in the browser');

  server.down = false;
  t.happens('online');
  await sent(t);
  assert.deepEqual(server.writes(), ['POST /problems', `POST /problems/${id}/thoughts`, `POST /problems/${id}/thoughts`]);
  assert.deepEqual(
    server.seen.filter((s) => s.body?.raw_thought).map((s) => s.body.raw_thought),
    ['first', 'second']
  );
});

test('a closed tab leaves its unsent changes to the next one', async () => {
  const server = new Server();
  server.down = true;
  const first = await tab(server);
  first.addProblem({ title: 'Written on the train', type: 'learn' });
  await until(() => server.tried === 2); // it waits for two seconds now, and by then it is closed

  server.down = false;
  const next = await tab(server, { storage: { ...first.storage } });
  assert.equal(next.snapshot().problems[0].title, 'Written on the train');
  await sent(next);
  assert.deepEqual(server.writes(), ['POST /problems']);
});

test('what a closed tab left behind is sent once, and never comes back to overwrite something newer', async () => {
  const server = new Server();
  const id = '11111111-1111-4111-8111-111111111111';
  const left = { visitor: '33333333-3333-4333-8333-333333333333', problems: [row(id)] };
  left.outbox = [{ method: 'PATCH', path: `/problems/${id}`, body: { solution: 'the old draft' }, tab: 'a closed tab' }];
  server.rows = [row(id)];
  const t = await tab(server, { storage: { 'tt-notebook': JSON.stringify(left) } });
  await sent(t);
  await awake(t);
  t.updateProblem(id, { solution: 'the new one' });
  await sent(t);
  assert.deepEqual(t.saved().outbox, [], 'nothing is waiting any more, in the browser neither');

  const next = await tab(server, { storage: { ...t.storage } }); // the next morning
  await awake(next);
  assert.deepEqual(
    server.seen.filter((s) => s.method === 'PATCH').map((s) => s.body.solution),
    ['the old draft', 'the new one']
  );
});

test('typing in a long field sends one change, not one for each letter', async () => {
  const server = new Server();
  const t = await tab(server);
  await awake(t);
  const id = t.addProblem({ title: 'A page', type: 'learn' });
  await sent(t);
  for (const text of ['O', 'O(', 'O(n', 'O(n)']) t.updateProblem(id, { cost: text });
  await sent(t);
  const changes = server.seen.filter((s) => s.method === 'PATCH');
  assert.deepEqual(
    changes.map((c) => c.body),
    [{ cost: 'O(n)' }]
  );
});

test('an old answer of the server does not wipe out what was written meanwhile', async () => {
  const server = new Server();
  server.rows = [row('11111111-1111-4111-8111-111111111111', 'Old page')];
  server.slow = 60;
  const t = await tab(server);
  setTimeout(() => t.addProblem({ title: 'Quick one', type: 'learn' }), 20); // the answer is on its way already, without this page
  await awake(t);
  assert.ok(
    t.snapshot().problems.some((p) => p.title === 'Quick one') || server.writes().length === 1,
    'it is on the page, or the server has it'
  );
  assert.deepEqual(server.writes(), ['POST /problems']);
});

test('a big notebook is fetched to the last page', async () => {
  const server = new Server();
  server.atOnce = 2;
  server.rows = ['a', 'b', 'c', 'd', 'e'].map((id) => row(id));
  const t = await tab(server);
  await awake(t);
  assert.deepEqual(
    t.snapshot().problems.map((p) => p.id),
    ['a', 'b', 'c', 'd', 'e']
  );
  assert.deepEqual(
    server.seen.map((s) => s.path),
    ['/problems', '/problems?after=b', '/problems?after=d']
  );
});

test('a change that the server will never take does not block the ones behind it', async () => {
  const server = new Server();
  server.refuse['POST /problems'] = { status: 409, error: 'A notebook has room for 2000 pages' };
  const t = await tab(server);
  const id = t.addProblem({ title: 'One too many', type: 'learn' });
  t.addThought(id, 'still tried');
  await sent(t);
  assert.match(t.snapshot().toast.text, /2000 pages/);
  assert.equal(server.writes().length, 2);
});

test('"later" from the server keeps the change, "the database is away" too', async () => {
  for (const no of [{ status: 429, error: 'later' }, { status: 503, error: 'x', code: 'DATABASE_DOWN' }]) {
    const server = new Server();
    server.refuse['POST /problems'] = no;
    const t = await tab(server);
    t.addProblem({ title: 'Patient', type: 'learn' });
    await until(() => ['away', 'no database'].includes(t.snapshot().server));
    assert.equal(t.snapshot().outbox.length, 1);
    server.refuse = {};
    t.happens('online');
    await sent(t);
    assert.deepEqual(server.writes().at(-1), 'POST /problems');
  }
});

test('something deleted can be taken back, and the server hears nothing about it', async () => {
  const server = new Server();
  const id = '11111111-1111-4111-8111-111111111111';
  server.rows = [row(id, 'Keep me')];
  const t = await tab(server);
  await awake(t);
  t.removeProblem(id);
  assert.equal(t.snapshot().problems.length, 0);
  t.snapshot().toast.undo();
  assert.equal(t.snapshot().problems[0].title, 'Keep me');
  assert.deepEqual(server.writes(), []);

  t.removeProblem(id);
  t.happens('pagehide'); // the tab is closed before the seven seconds are over
  await sent(t);
  assert.deepEqual(server.writes(), [`DELETE /problems/${id}`]);
});

test('a private link opens the other notebook and keeps the own one', async () => {
  const server = new Server();
  const mine = await tab(server);
  await awake(mine);
  mine.addProblem({ title: 'My own', type: 'learn' });
  await sent(mine);
  const me = mine.snapshot().visitor;

  const theirs = '22222222-2222-4222-8222-222222222222';
  const t = await tab(server, { storage: { ...mine.storage }, hash: `#notebook=${theirs}` });
  await awake(t);
  assert.equal(t.snapshot().visitor, theirs);
  assert.equal(server.seen.at(-1).visitor, theirs);
  t.goBack(me);
  assert.equal(t.snapshot().problems[0].title, 'My own');
});

test('a damaged notebook in the browser does not stop the app', async () => {
  for (const broken of ['{', '[]', '{"problems":5,"outbox":"x"}', '{"problems":[null,{"id":1},{"id":"a","title":"ok","thoughts":7}]}']) {
    const t = await tab(new Server(), { storage: { 'tt-notebook': broken } });
    await awake(t);
    t.addProblem({ title: 'New', type: 'learn' });
    assert.equal(t.snapshot().problems[0].title, 'New');
  }
});

test('a backup can be put in twice without doubling anything', async () => {
  const t = await tab(new Server());
  await awake(t);
  const pages = [
    { title: 'One', type: 'code', thoughts: [{ raw_thought: 'a', kind: 'idea', at: '2026-12-31T10:00:00Z' }], solution: 'x = 1' },
    { title: 'Two', type: 'learn', thoughts: [] }
  ];
  assert.equal(t.putIn(pages), 2);
  assert.equal(t.putIn(pages), 0);
  assert.deepEqual(
    t.snapshot().problems.map((p) => p.title),
    ['One', 'Two']
  );
});

test('there is never more than one new page that nobody has written in', async () => {
  const server = new Server();
  const t = await tab(server);
  await awake(t);
  const first = t.addProblem();
  assert.equal(t.addProblem(), first, 'the same one opens again');
  t.updateProblem(first, { type: 'bug', chat: [] }); // the kind was changed, and a talk was begun and cleared
  assert.equal(t.addProblem(), first);
  assert.ok(t.isEmpty(t.snapshot().problems[0]), 'so the lists leave it out');

  t.addThought(first, 'now there is something in it');
  assert.ok(!t.isEmpty(t.snapshot().problems[0]));
  assert.notEqual(t.addProblem(), first);
  assert.ok(!t.isEmpty({ title: 'New page', thoughts: [], statement: 'pasted' }));
  assert.ok(!t.isEmpty({ title: 'My page', thoughts: [] }), 'a name is something too');
});
