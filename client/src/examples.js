// One small, finished problem of each kind. They are written in advance and marked as examples.
// `statement` is how somebody described the problem, `brief` is the same in easy words. The card behind the title shows both.
export const EXAMPLES = [
  {
    id: 'moon',
    type: 'learn',
    title: 'Why do we see only one side of the moon?',
    topic: 'Physics',
    statement: 'Physics homework: from the earth we always see the same side of the moon. Explain why.',
    brief: `ASKS: The moon goes around us once a month, but it always shows us the same face. Why do we never see its back?
CATCH: The first answer that comes to mind, that the moon doesn't turn, is wrong.
EXAMPLE: The dark spots that you see at the next full moon are the same ones that your grandparents saw.`,
    thoughts: [
      "it doesn't turn at all, that's why",
      ['wait, then we would see all of it during one lap', 'dead end', 3],
      ['walked around a chair and kept looking at it. I turned once myself!', 'aha', 5],
      ['so it turns exactly once per lap. is that luck?', 'question', 2],
      ["no! the earth's pull slowed it down until it fitted", 'aha', 9]
    ],
    solution:
      'The moon needs as long to turn once as it needs for one lap around us. So the same half always points at the earth, like somebody who walks around a chair and keeps looking at it.',
    cost: 'Tides. And the big moons of Jupiter do the same.',
    reconstruction: `## How your thinking flowed
You began with the answer that most people would give, that the moon doesn't turn. Then you followed your own idea around one lap and saw that it can't be right. The chair settled it: walking around something while you look at it turns you once. From there you asked whether that could be luck, and found the cause.

## Strengths
You tried it with your own body instead of only reading about it. That picture will still be there in a year.

## Sharpen this
You say that the earth's pull slowed the moon down. How can a pull slow down something that turns? Think about what the pull does to the shape of the moon.`,
    writeup: `**The idea in one sentence:** the moon turns once in exactly the time it needs for one lap around the earth.

**How it works:** the earth pulls the moon a little out of shape. Long ago the moon turned faster, and that pull on the bulge slowed it down until the two times were the same.

**An example:** walk around a chair and keep looking at it. After one lap you have turned once yourself.

**Test yourself**
1. What would we see if the moon didn't turn at all?
2. Is the far side always dark?
3. Which other moons do this?

Answers: all of it, in the course of one lap. No, it gets as much sun as our side. The big moons of Jupiter, for example.`
  },
  {
    id: 'brackets',
    type: 'code',
    title: 'Do the brackets match?',
    difficulty: 'Easy',
    topic: 'Stacks and queues',
    statement: `You get a text with the brackets ( ) [ ] { }. Return true if each one is closed by the right partner and in the right order.
https://leetcode.com/problems/valid-parentheses/`,
    brief: `ASKS: You get a row of brackets, and you say yes or no: does every bracket that opens also close, in the right order?
CATCH: Counting them isn't enough, because the order matters too.
EXAMPLE: ([]) is fine. ([)] is not, because the round one closes while the square one is still open.`,
    thoughts: [
      'just count them: as many open as closed',
      ['no, )( has one of each and is still wrong', 'dead end', 3],
      ['the one that opened last has to close first!', 'aha', 6],
      'like plates: put each open one on a pile, and take the top one off when it closes',
      ['what if something is left on the pile at the end?', 'question', 2]
    ],
    solution: `function matches(text) {
  const partner = { ')': '(', ']': '[', '}': '{' };
  const pile = [];
  for (const c of text) {
    if (!partner[c]) pile.push(c);
    else if (pile.pop() !== partner[c]) return false;
  }
  return pile.length === 0;
}`,
    cost: 'One walk through the text. The pile is never longer than the text.',
    reconstruction: `## How your thinking flowed
You started with counting, and broke it yourself with two brackets, )(. That showed you that the order matters. Then you looked at who has to close first, and found that it's always the one that opened last. A pile of plates does exactly that, so the code uses one.

## Strengths
You found the smallest example that breaks your own idea. Two characters told you more than a long text would have.

## Sharpen this
Your last question decides the last line of the code. Say in one sentence what a bracket that is left on the pile means.`,
    writeup: `I get a text with brackets and have to say whether each one is closed by the right partner, in the right order. My first idea was counting, but )( has one of each and is still wrong, so the order matters.

What helped was asking which bracket has to close first. It's always the one that opened last. That's how a pile of plates works, so I put each open bracket on a pile. When one closes, I take the top one off and check whether they belong together.

I walk through the text once. At the end the pile has to be empty, because anything left on it was never closed.`
  },
  {
    id: 'short-links',
    type: 'design',
    title: 'Short links, like bit.ly',
    topic: 'APIs',
    statement:
      'Design a service that makes short links. Somebody pastes a long address and gets a short one. Whoever opens the short one lands on the long one. It should work for a million people.',
    brief: `ASKS: Somebody pastes a very long web address and gets a tiny one back. Whoever clicks on the tiny one has to land on the long one.
CATCH: Two long addresses must never get the same tiny one, and it has to stay fast when a million people click.
EXAMPLE: shop.com/shoes/red/size-42?from=mail becomes sho.rt/cb. Click on it, and you are in the shop.`,
    thoughts: [
      'six random letters for each link',
      ['and if the same six come up twice? then I overwrite somebody', 'dead end', 4],
      ['just count! link number 125 becomes "cb". never the same twice', 'aha', 8],
      ['people open links far more often than they make them', 'aha', 5],
      'so keep the popular ones in memory, and ask the database only for the rest',
      ['if I count, can somebody guess the next link?', 'question', 3]
    ],
    solution: `Make a link: save the long address in a table, take the number of the row, write that number with letters and digits.
Open a link: look in memory first, then in the table, and send the browser on.`,
    cost: 'The one place that counts, because everybody who makes a link waits for it. Then each server gets its own block of numbers.',
    reconstruction: `## How your thinking flowed
Random letters were the first idea, until you asked what happens when the same ones come up twice. Counting solved that, because a number never comes back. Then you looked at how people use it: links are made once and opened many times. So you made opening fast, and kept the popular ones in memory.

## Strengths
You looked at what people do most, and spent your effort there.

## Sharpen this
Your last question is a real one. If link 125 exists, so does 126. When would that be a problem, and what could you mix in so that nobody can count along?`,
    writeup: `## What it has to do
Turn a long address into a short one, and send everybody who opens the short one to the long one. Opening happens far more often than making.

## The parts
A table with a number and the long address. The number, written with letters and digits, is the short link. The popular links are also kept in memory.

## What I gave up
Links can be guessed, because they are counted. Private links would need something random.

## What breaks first
The counter. Then each server gets its own block of numbers and counts by itself.`
  },
  {
    id: 'slow-orders',
    type: 'bug',
    title: 'Why is the order list so slow?',
    topic: 'Databases',
    statement: `In our shop a customer opens "My orders" and waits 8 seconds. Last year it came at once. Nobody has changed the code.`,
    brief: `ASKS: A customer of a web shop opens the list of their orders and waits eight seconds. Last year it came at once, and nobody has changed the code. What happened?
CATCH: Nothing is broken, so there is no error to look for. Only the number of orders has grown.
EXAMPLE: With 1,000 orders in the shop the list came at once. With 5 million it takes 8 seconds, even for a customer who has only 3.`,
    thoughts: [
      'a customer with 3 orders waits as long as one with 300',
      ['a bigger server? costs money, and next year it is slow again', 'dead end', 5],
      ['what does the database do all that time?', 'question', 2],
      ['it reads all 5 million orders to find my 3!', 'aha', 7],
      ['like a book without an index. so give it one, sorted by customer', 'aha', 3],
      ['does an index cost anything?', 'question']
    ],
    solution: `The orders had no index for the customer, so the database read every single order each time.

CREATE INDEX orders_by_customer ON orders (customer_id);`,
    cost: 'EXPLAIN shows that the database uses the index now, and the list comes at once',
    reconstruction: `## How your thinking flowed
You noticed something odd first: three orders take as long as three hundred. So it couldn't be the length of the list. You dropped the bigger server, because it only buys time, and asked what the database does all the while. It read everything. A book has an index at the back for that, and so can a table.

## Strengths
You compared two customers before you touched anything. That comparison ruled out half of the possible causes.

## Sharpen this
You asked whether an index costs anything. Think of the book again: what has to be done to the index when somebody adds a page?`,
    writeup: `## What happened
The list of orders took 8 seconds. Last year it came at once.

## Why
The database had no index for the customer. To find three orders it read all five million. The more the shop sold, the slower it got.

## The fix
An index on the customer, which is one line of SQL. New orders take a tiny bit longer to save, because the index has to be kept up to date.

## So it does not come back
We watch the slowest queries every week, and look at each new one with EXPLAIN before it goes live.`
  },
  {
    id: 'leap-year',
    type: 'review',
    title: 'A leap year check, written by an AI',
    topic: 'Testing',
    statement: 'I asked an AI for a function that says whether a year is a leap year. It looks right. Can I use it?',
    brief: `ASKS: A leap year has a 29th of February. An AI wrote one line of code that should recognise these years, and you decide whether you trust it.
CATCH: It is right for every year that you would try, and wrong for a few that nobody thinks of.
EXAMPLE: 2024 was a leap year, and the code says so. 1900 was none, and the code says that it was.`,
    thoughts: [
      'every 4 years, and the code does exactly that. looks right',
      ['2024 yes, 2023 no. works', 'idea', 1],
      ['which year would be strange? maybe a round one', 'question', 3],
      ['1900 had no 29th of February, but the code says it had one!', 'aha', 5],
      ['the real rule: every 100 years it is skipped, but every 400 it is not', 'aha', 4]
    ],
    solution: `function isLeapYear(year) {
  return year % 4 === 0;
}`,
    cost: 'No. It is wrong for 1900 and for 2100',
    reconstruction: `## How your thinking flowed
The code did what you expected, and two normal years confirmed it. Then you asked a better question: which year would be strange? You tried a round one, and 1900 broke it. That led you to the full rule.

## Strengths
You stopped looking for years that work, and looked for one that doesn't. That is what testing means.

## Sharpen this
The year 2000 comes out right, but only by luck. Explain why, and you have the whole rule in your head.`,
    writeup: `**What it does:** says yes for every year that can be divided by 4.

**What I checked:** 2024 and 2023 are right. 1900 is wrong, it was not a leap year.

**What has to change**
- Years that can be divided by 100 are no leap years.
- Except when they can be divided by 400, like 2000.
- Add 1900, 2000 and 2100 to the tests, so that nobody makes it simpler again.

**Can it go live?** Not like this.`
  },
  {
    id: 'photos',
    type: 'decision',
    title: 'Where do the profile photos go?',
    topic: 'Cloud',
    statement: 'Our app gets profile photos. Do we save them in the database, or as files somewhere else?',
    brief: `ASKS: People can upload a photo of themselves to an app. Do these pictures go into the database, next to the names, or into a separate storage for files?
CATCH: Both work on the first day. You only see the difference when there are many of them.
EXAMPLE: 10,000 people with a photo of 3 MB each are 30 GB. All their names together are smaller than one of these photos.`,
    thoughts: [
      'into the database, then everything is in one place',
      ['10,000 people with 3 MB each. that is 30 GB', 'idea', 4],
      ['and every backup copies all the photos again, every night', 'dead end', 3],
      ['put the photo into a storage for files, and only its address into the database', 'aha', 6],
      ['and when somebody deletes their account? then the file stays behind', 'question', 4],
      'a small job at night removes files that nobody points to'
    ],
    solution: `The photos go into a storage for files, and only their address goes into the database.
The reason: the database stays small, so backups stay quick.`,
    cost: 'If they were few and small, like a signature on a contract. Then one place is simpler.',
    reconstruction: `## How your thinking flowed
One place for everything sounded simple. Then you did the sum, 30 GB, and thought of the backup that copies all of it every night. So you split them up: the heavy part goes where files belong, and the database only remembers where that is. Finally you found the price of your own idea, files that stay behind, and gave that a small job.

## Strengths
You did the sum before you decided. One line of arithmetic was worth more than an opinion.

## Sharpen this
For a short moment there can be an address without a photo, or a photo without an address. Which of the two would you rather have, and what does the app show then?`,
    writeup: `## Situation
People can upload a profile photo. We expect 10,000 people and about 3 MB each.

## Options
Into the database, next to the names. Or into a storage for files, with only the address in the database.

## Decision
A storage for files. The database stays small, and the nightly backup stays quick.

## What follows from it
When somebody leaves, the file has to go as well. A job at night removes files that nobody points to.`
  }
].map((e) => {
  let time = Date.parse('2026-12-01T18:00:00Z');
  // A thought is its text, or [text, kind, minutes since the one before].
  const thoughts = e.thoughts.map((t, i) => {
    const [raw_thought, kind = 'idea', minutes = 0] = [t].flat();
    time += minutes * 60000;
    return { id: `${e.id}-${i}`, raw_thought, kind, at: new Date(time).toISOString() };
  });
  return { difficulty: 'Medium', ...e, example: true, thoughts };
});
