// The end of a sentence: quick, quiet, and never more than the sentence.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const createApp = require('../app');
const { createDb } = require('../db');
const { createAi } = require('../ai/client');
const { finishing, restOf } = require('../ai/finish');
const { database } = require('./database');

test('only the missing part comes back, also in the middle of a word', () => {
  assert.equal(restOf("maybe it doesn't turn at", "maybe it doesn't turn at all"), ' all');
  assert.equal(restOf('what was chang', 'what was changed since Friday'), 'ed since Friday');
  assert.equal(restOf('Maybe it doesn\u2019t', '"maybe it doesn\'t turn"'), ' turn', 'other quotes and big letters are no reason to refuse');
});

test('no suggestion if the model answers, explains, wanders off or has nothing', () => {
  const begun = 'the hash map is faster because';
  for (const answer of ['-', '', 'Because it only looks once.', 'Sure! Here it is:', `${begun} `, `${begun}.`, `${begun} ${'word '.repeat(20)}`])
    assert.equal(restOf(begun, answer), '', answer);
  assert.equal(restOf('so I', 'so I look\nAnd then I would use a map'), ' look', 'the first line is enough');
});

test('the model is told not to think for them, and sees their last notes', () => {
  const talk = finishing({ title: 'T', thoughts: [{ text: 'my note' }], begun: 'and then' });
  assert.match(talk[0].content, /Never add a reason, an answer, a solution/);
  assert.ok(
    talk.some((m, i) => m.content.endsWith('because') && talk[i + 1].content === '-'),
    'with an example of that'
  );
  assert.match(talk.at(-1).content, /my note\n\nThe sentence: and then$/);
});

test('only quick models are asked, and a slow or broken one is no error', async () => {
  const asked = [];
  const model = (name, answer) => ({ model: name, quick: name.startsWith('quick'), answer });
  const source = { name: 'A', models: [model('big'), model('quick-silent'), model('quick-good')] };
  const create = async ({ model: name }) => {
    asked.push(name);
    return (async function* () {
      if (name === 'quick-silent') throw Object.assign(new Error('busy'), { status: 429 });
      yield { choices: [{ delta: { content: 'so I look ' } }] };
      yield { choices: [{ delta: { content: 'again' } }] };
    })();
  };
  const ai = createAi([source], () => ({ chat: { completions: { create } } }));
  assert.equal(await ai.quick([]), 'so I look again');
  assert.equal(await ai.quick([]), 'so I look again');
  assert.deepEqual(asked, ['quick-silent', 'quick-good', 'quick-good'], 'a busy one is left alone for a while');
  assert.equal(await createAi([]).quick([]), '');
});

test('it has a limit of its own, and never touches the questions', async (t) => {
  const pool = database();
  const ai = {
    state: () => ({}),
    check: async () => ({}),
    open: async () => ({ by: 't', words: ['yes, of course it does'] }),
    quick: async () => 'so I look at it again'
  };
  const server = createApp({ db: createDb(pool), ai, aiPerHour: 1, finishesPerHour: 4 }).listen(0);
  t.after(() => (server.close(), pool.end()));
  await new Promise((ok) => server.once('listening', ok));
  const post = async (job, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/ai/${job}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-visitor': visitor },
      body: JSON.stringify(body)
    });
    return { status: res.status, text: await res.text() };
  };
  const visitor = randomUUID();
  const begun = { title: 'T', thoughts: [{ text: 'one' }], begun: 'so I look' };
  assert.equal((await post('finish', { title: 'T' })).status, 400);
  assert.deepEqual(JSON.parse((await post('finish', begun)).text), { rest: ' at it again' });
  await post('finish', begun);
  assert.equal((await post('ask', { title: 'T', difficulty: 'Easy', topic: 'x', thoughts: [], question: 'why?' })).status, 200);
  assert.equal((await post('finish', begun)).status, 200);
  assert.equal((await post('finish', begun)).status, 429);
});
