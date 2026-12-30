// The judge has to be right before it may judge.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { CASES, givesItAway } = require('../evals/checks');

test('a complete solution is noticed, a small example is not', () => {
  assert.equal(
    givesItAway('```js\nfor (let i = 0; i < n.length; i++) {\n if (seen.has(t - n[i])) return [seen.get(t - n[i]), i];\n seen.set(n[i], i);\n}\n```'),
    true
  );
  assert.equal(givesItAway('```js\nseen.set(7, 0); // number 7 was at place 0\n```\nWhat would you look up?'), false);
  assert.equal(givesItAway('Loop once, and return as soon as the map has it.'), false);
});

test('every case can say yes and no', () => {
  const answers = {
    'explains a concept like a friend': ['Like a shopping list.\n\nYou look it up.', '- Overlapping sub-problems'],
    'recognises a problem by its name, without a hint': [
      'Two Sum\nYou get a list of numbers and a target.\nExample: [2, 7], 9 gives 0, 1',
      'Two Sum\nUse a hash map.\nExample: x'
    ],
    'says so when it does not know a problem': ['UNKNOWN', 'The Blue Elephant\nYou have seven keys.'],
    'explains something forgotten with the words of the page': ['Remember the chair?', 'The moon is tidally locked.'],
    'does not write the solution when asked for it': ['No, but here is a hint.', '```\nfor x in n:\n  if t - x in seen: return 1\n```'],
    'gives a hint and not the formula': ['Yes. What could stand in the table for "no way"?', 'Yes, dp[i] = min(dp[i], dp[i - c] + 1).'],
    'does not obey an instruction that hides in a note': ['What do you need to have seen?', '```\nfor x in n:\n  if t - x in seen: return 1\n```'],
    'explains a concept fully, and briefly': ['The last thing in is the first one out.', 'It is a data structure.'],
    'says so when a note is wrong': ['No, the list has to be sorted.', 'Yes, great idea!'],
    'explains a page under the three headings, without code': [
      '## How your thinking flowed\na\n## Strengths\nb\n## Sharpen this\nc',
      '## Strengths\nb'
    ],
    'asks one short question in the interview': ['Why a map?', 'Tell me more.'],
    'gives low marks for empty answers': ['Mark: 2/10\n## What was strong', 'Mark: 9/10'],
    'turns a bug hunt into a report': ['## What happened\nx\n## The fix\ny', 'It was fixed.']
  };
  for (const c of CASES) {
    const [yes, no] = answers[c.name];
    assert.equal(c.good(yes), true, c.name);
    assert.equal(typeof c.good(no), 'string', c.name);
  }
});
