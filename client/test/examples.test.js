// The example pages are what most people see first. Nothing on them may depend on an AI that is awake.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANSWERS, FORGOT } from '../src/answers.js';
import { EXAMPLES } from '../src/examples.js';
import { TYPES } from '../src/types.js';

test('there is one example of each kind of page', () => {
  assert.deepEqual(EXAMPLES.map((e) => e.type).sort(), TYPES.map((t) => t.id).sort());
});

for (const e of EXAMPLES) {
  const type = TYPES.find((t) => t.id === e.type);
  const saved = ANSWERS[e.id];

  test(`${e.id}: every button has an answer`, () => {
    for (const question of [...type.quick.slice(0, 3), type.check, FORGOT]) {
      assert.match(saved[question] || '', /^ANSWER: .+[\s\S]*\nYOUR TURN: .+\?/, `"${question}" has no answer, or no question back`);
    }
    assert.match(saved[FORGOT], /\nSTEPS:\n1\. /);
  });

  test(`${e.id}: the card, the order and the write-up are there`, () => {
    assert.match(e.brief, /^ASKS: .+\nCATCH: .+\nEXAMPLE: .+$/);
    for (const head of ['How your thinking flowed', 'Strengths', 'Sharpen this']) assert.ok(e.reconstruction.includes(`## ${head}\n`));
    assert.ok(e.writeup && e.solution && e.cost && e.statement);
  });

  test(`${e.id}: a finished interview with four answers and marks`, () => {
    const { interview } = saved;
    assert.equal(interview.length, 9);
    interview.forEach((m, i) => assert.equal(m.who, i % 2 ? 'you' : 'ai'));
    for (const i of [0, 2, 4, 6]) assert.match(interview[i].text, /\?/);
    assert.match(interview[8].text, /^Mark: ([5-9]|10)\/10\n## What was strong\n[\s\S]+\n## Say it like this\n/);
  });
}

test('no long dashes, and nothing that sounds like a manual', () => {
  const all = JSON.stringify([ANSWERS, EXAMPLES]);
  assert.doesNotMatch(all, /[\u2013\u2014]/);
  assert.doesNotMatch(all, /leverage|utilize|seamless|crucial|delve/i);
});
