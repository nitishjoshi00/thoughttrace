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
  'Design'
];

// Three finished pages, so that nobody lands in an empty notebook. They are written in advance and marked as examples.
export const EXAMPLES = [
  {
    id: 'longest-substring',
    title: 'Longest substring without repeats',
    difficulty: 'Medium',
    topic: 'Strings',
    thoughts: [
      ['check every substring? way too many', 'dead end'],
      ['when a letter comes twice, everything before the first one is useless', 'idea', 6],
      'so keep a window and move its left side',
      'a set tells me what is inside',
      ['or a map with the last position, then left can jump', 'aha', 9]
    ],
    reconstruction: `## How your thinking flowed
You started with checking every substring and saw at once that there are too many. Then you noticed the key thing: when a letter comes twice, everything before its first copy can go. That turned into a window with a left side that moves. First a set was enough to know what is inside. Then you saw that a map with the last position lets the left side jump instead of walking.

## Strengths
You named what makes the slow way slow before you replaced it. And you improved your own idea, from a set to a map, for a reason you could say out loud.

## Sharpen this
You might also check that the left side never jumps backwards, for example with "abba". And say what the answer is for an empty string.`
  },
  {
    id: 'coin-change',
    title: 'Coin change',
    difficulty: 'Medium',
    topic: 'Dynamic programming',
    thoughts: [
      'take the biggest coin first',
      ['no, 1 3 4 for 6 gives 4+1+1 but 3+3 is better', 'dead end', 4],
      ['so the best way for 6 depends on 5, 3 and 2', 'aha', 11],
      'fill a table from 0 up to the amount',
      ['what if there is no way at all?', 'question']
    ],
    reconstruction: `## How your thinking flowed
Your first idea was greedy: the biggest coin first. You tested it yourself with the coins 1, 3 and 4 and broke it. From that example you saw that the answer for 6 only needs the answers for 5, 3 and 2, and that led you to a table that fills up from zero.

## Strengths
You looked for a counterexample to your own idea, and found one in a single step. That is the best habit in this whole page.

## Sharpen this
You ended with a good question and left it open. Decide which value in the table means "no way", and what adding one coin to it should give.`
  },
  {
    id: 'number-of-islands',
    title: 'Number of islands',
    difficulty: 'Medium',
    topic: 'Graphs',
    thoughts: [
      'walk through the grid, count when I find land',
      ['but then I count one island many times', 'dead end', 3],
      ['so when I find land, visit all of it first', 'aha', 5],
      'mark it as water, saves the visited set',
      ['is recursion too deep on a big grid?', 'question']
    ],
    reconstruction: `## How your thinking flowed
You wanted to count every piece of land and saw that one island would count many times. So you decided to visit the whole island the moment you touch it. To remember what you have visited you turn land into water, which saves a second structure. At the end you thought about a grid so big that recursion becomes a problem.

## Strengths
You fixed the double counting with one clear rule. And you thought about the size of the input without being asked.

## Sharpen this
Turning land into water changes the input. Ask whether that is allowed. You could also say what you would use instead of recursion.`
  }
].map((e) => {
  let time = Date.parse('2026-12-01T18:00:00Z');
  // A thought is its text, or [text, kind, minutes since the one before].
  const thoughts = e.thoughts.map((t, i) => {
    const [raw_thought, kind = 'idea', minutes = 0] = [t].flat();
    time += minutes * 60000;
    return { id: `${e.id}-${i}`, raw_thought, kind, at: new Date(time).toISOString() };
  });
  return { ...e, example: true, thoughts };
});
