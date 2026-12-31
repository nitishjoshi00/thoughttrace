// The six kinds of pages. The AI helps differently with each of them, see server/ai/prompt.js.
export const TYPES = [
  {
    id: 'learn',
    name: 'Something to learn',
    start: 'Why do we see only one side of the moon?',
    result: [
      'In my own words',
      'Explain it as if a friend had never heard of it',
      'Where does it come up again?',
      'Tides, and the big moons of Jupiter'
    ],
    writeup: 'Make it a summary to learn from',
    first: ['Explain it simply', 'Give me an everyday example'],
    quick: ['Explain it simply', 'Is my last thought right?', 'Give me an everyday example', 'Ask me something about it'],
    check: 'Did I explain it right?'
  },
  {
    id: 'code',
    name: 'Coding problem',
    start: 'Two Sum, or a LeetCode link',
    result: ['My solution', 'Paste your code when it works', 'How fast, and how much memory?', 'O(n) time, O(n) memory'],
    writeup: 'Make it an interview answer',
    quick: ['Give me a small hint', 'What am I missing?', 'Is my last idea right?', 'How fast must it be?'],
    check: 'Check my solution'
  },
  {
    id: 'bug',
    name: 'Bug',
    start: 'Orders are sent twice after a restart',
    result: [
      'The cause and the fix',
      'What was it, and what did you change?',
      'How do you know that it is fixed?',
      'A test that failed before and passes now'
    ],
    writeup: 'Make it a report for the team',
    quick: ['What should I try first?', 'What am I missing?', 'Could it be something else?', 'How do I prove it?'],
    check: 'Does my fix make sense?'
  },
  {
    id: 'design',
    name: 'System design',
    start: 'Short links for a million people',
    result: [
      'The design',
      'The parts, and what each of them does',
      'What breaks first when it grows?',
      'The database, because every click writes to it'
    ],
    writeup: 'Make it a design note',
    quick: ['Which numbers do I need?', 'What breaks first?', 'Is there a simpler way?', 'What am I missing?'],
    check: 'Find the weak spot'
  },
  {
    id: 'decision',
    name: 'Decision',
    start: 'Kafka, or a simple table?',
    result: ['What I chose', 'And the one reason that decided it', 'What would change my mind?', 'More than one team that reads the same events'],
    writeup: 'Make it a decision record',
    quick: ['Argue against me', 'What am I assuming?', 'What would change my mind?', 'What am I missing?'],
    check: 'Is my reason good enough?'
  },
  {
    id: 'review',
    name: 'Code from an AI',
    start: 'The search that the AI wrote',
    result: [
      'The code it wrote',
      'Paste it here, then ask yourself what each part does',
      'Would I put it live?',
      'Not before somebody checked the input'
    ],
    writeup: 'Make it a review comment',
    quick: ['What should I check first?', 'Which input breaks it?', 'What does it take for granted?', 'What am I missing?'],
    check: 'Where would you look?'
  }
];

/** What kind of page is it? Most of the time the words say it, so nobody has to choose first. Nothing means: no idea. */
const SIGNS = [
  [
    'review',
    /\b(ai|copilot|chatgpt|claude|cursor|gemini)\b.{0,20}\b(wrote|written|made|generated)\b|\bwritten by (an )?ai\b|\breview (this|the|my) (code|pull request)\b/i
  ],
  ['decision', /\bshould (i|we)\b|\bvs\.?(\s|$)|\bversus\b|^[^,?]{2,32}, or [^?]{2,40}\??$/i],
  [
    'bug',
    /\b(\w*(error|exception)|bug|crash(es|ed|ing)?|fails|failing|broken|time ?outs?)\b|\b(not|stopped) working\b|\b(doesn't|does not|don't) work\b/i
  ],
  ['design', /^(design|architect)\b|\b(system design|url shortener|rate limiter|for a million|million users)\b/i],
  ['code', /\bleetcode\b|\bhackerrank\b|^(two|three|four) sum$|\b(sub(string|array|sequence)|binary tree|linked list|palindrome)s?\b/i]
];
export const guess = (text) => TYPES.find((t) => t.id === SIGNS.find(([, sign]) => sign.test(text))?.[0]);

export const typeOf = (p) => TYPES.find((t) => t.id === (p.type || 'code')); // the oldest pages were all coding problems
export const TOPICS = [
  'Arrays',
  'Strings',
  'Hash maps',
  'Two pointers',
  'Binary search',
  'Stacks and queues',
  'Linked lists',
  'Trees',
  'Graphs',
  'Recursion',
  'Dynamic programming',
  'Greedy',
  'Databases',
  'APIs',
  'Messaging',
  'Front end',
  'Cloud',
  'Security',
  'Testing',
  'AI',
  'Maths',
  'Physics',
  'Chemistry',
  'Biology',
  'History',
  'Languages',
  'Business'
];
