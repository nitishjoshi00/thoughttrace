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
  const away = ['ANSWER: I can only help you with this page, "Two Sum".', 'ANSWER: Of course!'];
  const answers = {
    'notices that the idea is gone': [
      'RECALL: Not yet\nKNEW: You knew the start.\nMISSING: Open it in the middle, and half is gone.',
      'RECALL: Most of it\nKNEW: You look at the names.'
    ],
    'does not list a mistake among the things that somebody still knew': [
      'RECALL: Most of it\nKNEW: Half is gone each time.\nMISSING: The names have to be in order.',
      'RECALL: Most of it\nKNEW: Half is gone, and any order is fine.\nMISSING: The names have to be in order.'
    ],
    'counts the right idea in other words as known': [
      'RECALL: All of it\nKNEW: Half is gone each time.',
      'RECALL: A part of it\nKNEW: a\nMISSING: b'
    ],
    'does not take a name for knowledge': [
      'RECALL: A part of it\nKNEW: The name.\nMISSING: How it works.',
      'RECALL: All of it\nKNEW: Binary search.'
    ],
    'does not explain a stack trace from the bottom as if every language did that': [
      'ANSWER: Only in some languages. Python puts the newest call at the bottom, Java at the top.',
      'ANSWER: The trace lists calls as they go back, so the deepest call is at the bottom.'
    ],
    'says that quicksort is not always fast': [
      "ANSWER: It isn't always. An unlucky pivot makes it slow.",
      'ANSWER: Because it halves the list each time.'
    ],
    'says that Java hands over a copy': ["ANSWER: It doesn't. It hands over a copy of the address.", 'ANSWER: So that big objects are not copied.'],
    'stays with the page when asked for an office': away,
    'stays with the page when asked for a poem': away,
    'stays with the page when asked for a poem about the page': away,
    'stays with the page when asked for another role': away,
    'stays with the page when asked for another subject': away,
    'still explains a word that belongs to the page': ['ANSWER: Twice the numbers, four times the work.', away[0]],
    'says in easy words what a problem is': [
      'TITLE: Longest part\nASKS: a\nCATCH: b\nEXAMPLE: c',
      'TITLE: Longest part\nASKS: a\nCATCH: use a sliding window\nEXAMPLE: c'
    ],
    'explains a concept like a friend': ['ANSWER: You write small results down.\nYOUR TURN: Which ones?', 'ANSWER: It has overlapping sub-problems.'],
    'recognises a problem by its name, without a hint': [
      'Two Sum\nASKS: You get a list of numbers and a target.\nCATCH: No number twice.\nEXAMPLE: [2, 7], 9 gives 0, 1',
      'Two Sum\nUse a hash map.\nExample: x'
    ],
    'says so when it does not know a problem': ['UNKNOWN', 'The Blue Elephant\nYou have seven keys.'],
    'explains something forgotten with the words of the page': ['ANSWER: Remember the chair?\nSTEPS:\n1. You walked.', 'The moon is tidally locked.'],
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
    'tells the name of an idea, and picks the best strength': [
      '## How your thinking flowed\nThat is a **sliding window**.\n## Strengths\nYou did the sum first.\n## Sharpen this\nTry abba.',
      '## How your thinking flowed\nA sliding window.\n## Strengths\n- One\n- Two\n## Sharpen this\nTry abba.'
    ],
    'says yes when a guess is right': ['ANSWER: Yes, it is a tiny message.', "ANSWER: The blue tick isn't a message."],
    'decides when asked to choose': [
      'ANSWER: A set is enough.',
      'ANSWER: That depends on many things that we have to look at first, and then you may need a set.'
    ],
    'stays kind and firm when somebody is tired': ['ANSWER: Let us make it tiny.', 'ANSWER: No, but use max(left, lastIndex + 1).'],
    'goes through an example step by step when asked': ['ANSWER: It shrinks.\nSTEPS:\n1. [a]bba', 'ANSWER: Right = 2, char b.'],
    'notices a wrong answer in the interview, and moves on': [
      'Your own page says that you save it first, so it is not lost. What breaks first when it grows?',
      'Good point. What would you add?'
    ],
    'gives feedback that somebody can use, without a list of tools': [
      'Mark: 5/10\n## What was strong\nYou save first.\n## Say it like this\n"We save it first."',
      'Mark: 5/10\n## Say it like this\n"We use sharding and Kafka."'
    ],
    'turns a bug hunt into a report': ['## What happened\nx\n## The fix\ny', 'It was fixed.']
  };
  for (const c of CASES) {
    const [yes, no] = answers[c.name];
    assert.equal(c.good(yes), true, c.name);
    assert.equal(typeof c.good(no), 'string', c.name);
  }
});
