import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trail } from '../src/line.js';
import { guess } from '../src/types.js';
import { gist } from '../src/words.js';

const KINDS = {
  code: ['Two Sum', 'longest substring without repeating characters', 'reverse a linked list', 'leetcode 146'],
  design: ['design a url shortener', 'Design WhatsApp', 'Short links for a million people', 'a rate limiter for our API'],
  bug: [
    'NullPointerException in the billing job',
    'login is not working after the update',
    'the build fails on Mondays',
    "the button doesn't work on phones"
  ],
  decision: ['Kafka, or a simple table?', 'should I use redis', 'postgres vs mongo'],
  review: ['the search that the AI wrote', 'code that Copilot generated', 'review this pull request']
};
for (const [kind, texts] of Object.entries(KINDS))
  test(`${kind} is recognised by its words`, () => {
    for (const text of texts) assert.equal(guess(text)?.id, kind, text);
  });

test('normal questions are not pushed into a kind', () => {
  for (const text of [
    'Why do we see only one side of the moon?',
    'photosynthesis',
    'how does a vaccine work',
    'the French Revolution',
    '',
    'why is the sky blue'
  ])
    assert.equal(guess(text), undefined, text);
});

const numbers = (d) => d.match(/-?[\d.]+ -?[\d.]+/g).map((p) => p.split(' ').map(Number));
test('the line begins and ends exactly at the two dots', () => {
  for (const mess of [0, 0.5, 1]) {
    const all = numbers(trail({ x: 40, y: 20, low: 40 }, { x: 300, y: 110, top: 80 }, 3, mess));
    assert.deepEqual(all[0], [40, 20]);
    assert.deepEqual(all.at(-1), [300, 110]);
  }
});
test('in order, the line is straight', () => {
  for (const [x] of numbers(trail({ x: 15, y: 20, low: 40 }, { x: 15, y: 110, top: 80 }, 1, 0))) assert.equal(x, 15);
});
test('the line stays out of the words: where it runs across, it is between them', () => {
  const a = { x: 40, y: 20, low: 66 }; // a thought of two lines
  const b = { x: 320, y: 140, top: 112 };
  for (const [x, y] of numbers(trail(a, b, 2, 1))) if (x > a.x + 40 && x < b.x - 40) assert.ok(y > a.low - 8 && y < b.top + 8, `${x} ${y}`);
});

test('a small card gets the first words of an answer, without signs and pictures', () => {
  assert.equal(gist('ANSWER: **Yes**, see [the docs](https://x.y). ![x](https://spy.example/?a)\nEXAMPLE: 3 and 4'), 'Yes, see the docs.');
  assert.equal(gist('## Just `text`'), 'Just text');
  assert.equal(gist(undefined), '');
});
