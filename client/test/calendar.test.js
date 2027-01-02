import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendar } from '../src/calendar.js';
import { linesOf, stillKnown } from '../src/words.js';

const now = new Date(2027, 0, 2, 10, 0, 0);
const page = (id, title, ...when) => ({ id, title, review_at: new Date(...when).toISOString() });
const unfold = (file) => file.replace(/\r\n /g, '');

test('one entry for each day, at a time when its last page is ready', () => {
  const file = calendar(
    [
      page('a', 'Tides', 2027, 0, 3, 9, 30),
      page('b', 'Queues', 2027, 0, 3, 21, 5),
      page('c', 'Trees', 2027, 0, 9, 8, 0),
      { id: 'd', title: 'Never' }
    ],
    'https://x.test',
    now
  );
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 2);
  assert.match(file, /DTSTART:20270103T210600\r\n/, 'after both of them, and never before');
  assert.match(file, /SUMMARY:Still know them\? 2 pages\r\n/);
  assert.match(file, /SUMMARY:Still know it\? Trees\r\n/);
  assert.ok(!file.includes('Never'));
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\n') && file.endsWith('END:VCALENDAR\r\n'));
});

test('a page that has waited for days comes now, and not in the past', () => {
  assert.match(calendar([page('a', 'Old', 2026, 11, 1, 8, 0)], 'https://x.test', now), /DTSTART:20270102T100100\r\n/);
});

test('signs with a meaning and long titles survive, in lines that every calendar can read', () => {
  const title = `Kafka, or a table; \\ that is the question ${'ö🙂'.repeat(40)}`;
  const file = calendar([page('a', title, 2027, 0, 5, 8, 0)], 'https://x.test', now);
  for (const line of file.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.ok(unfold(file).includes(`SUMMARY:Still know it? Kafka\\, or a table\\; \\\\ that is the question ${'ö🙂'.repeat(40)}`));
});

test('a pasted list loses its signs, and nothing else', () => {
  assert.deepEqual(linesOf('- one\n* two\r\n\n3. three\n  4) four\n[x] five\n\u2022 six\n-7 is negative\n2027 was good\n3.5 litres'), [
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    '-7 is negative',
    '2027 was good',
    '3.5 litres'
  ]);
  assert.equal(linesOf('a\n'.repeat(200)).length, 60);
});

test('what the AI says about a memory decides only which button comes first', () => {
  assert.equal(stillKnown('RECALL: All of it\nKNEW: a'), true);
  assert.equal(stillKnown('**RECALL:** Most of it\nMISSING: b'), true);
  assert.equal(stillKnown('RECALL: A part of it'), false);
  assert.equal(stillKnown('RECALL: Not yet'), false);
  assert.equal(stillKnown('Something else'), false);
});
