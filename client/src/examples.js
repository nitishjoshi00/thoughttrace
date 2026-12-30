// One finished page of each kind, so that nobody lands in an empty notebook. They are written in advance and marked as examples.
// Three of them are about this app: the bug, the design and the decision really happened.
export const EXAMPLES = [
  {
    id: 'moon',
    type: 'learn',
    title: 'Why do we see only one side of the moon?',
    topic: 'Physics',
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
    id: 'empty-site',
    type: 'bug',
    title: 'Why is my own site empty?',
    topic: 'Databases',
    thoughts: [
      'no error on the page, just nothing there',
      ['is the server down? no, /health says ok', 'dead end', 4],
      ['but /problems says "Failed to fetch". so it is between the server and the database', 'idea', 3],
      ['the free database pauses after a week without visitors!', 'aha', 6],
      ['why did nobody tell me?', 'question', 2],
      ['asked the AI something: refused, on every model. so two things were dead, not one', 'aha', 12]
    ],
    solution:
      'The database had been paused and the key of the AI was refused.\nNow the notes live in the browser first, the page says what is away, several AI providers are tried in turn, and a daily job asks one real question.',
    cost: 'I switch the database and the AI off in the tests, and the page keeps working',
    reconstruction: `## How your thinking flowed
You saw an empty page without an error and started at the front. The server said it was fine, so you moved one step further back, to the way between the server and the database. There you found the paused project. Then you asked a better question, why nobody had told you, and that led you to the second fault.

## Strengths
You cut the system in half instead of guessing. And you did not stop at the first cause, which would have left the AI dead.

## Sharpen this
You found both faults because you looked. Say how you would find the next one without looking: what should call you, and when?`,
    writeup: `## What happened
The site showed an empty page for an unknown time. Nobody noticed, because there was no error.

## Why
The free database pauses after a week without visitors. Separately, the key of the AI provider was refused.

## The fix
Notes are kept in the browser first and sent later. The page says which part is away. If one AI provider fails, the next one is asked.

## So it does not come back
A job visits the site every day, asks the AI one real question, and sends a mail if anything is missing.`
  },
  {
    id: 'ai-search',
    type: 'review',
    title: 'The search that the AI wrote',
    topic: 'Security',
    thoughts: [
      'it works with "sum", looks clean',
      ['what happens with an apostrophe? it crashes', 'question', 3],
      ['the text of the visitor goes straight into the SQL. that is an injection', 'aha', 2],
      ['escape the apostrophes myself? no, I will forget one', 'dead end', 4],
      'let the database keep them apart, with $1',
      ['and it searches the pages of everybody, not only mine', 'aha', 5]
    ],
    solution: `app.get('/search', async (req, res) => {
  const { rows } = await db.query(
    "SELECT * FROM problems WHERE title ILIKE '%" + req.query.q + "%'"
  );
  res.json(rows);
});`,
    cost: 'No. Not before the input is a parameter and the query asks whose page it is',
    reconstruction: `## How your thinking flowed
The code worked with a friendly word, so you tried an unfriendly one. An apostrophe made it crash, and from the crash you saw that the visitor's text becomes part of the SQL. You thought about cleaning the text yourself, dropped that, and let the database keep text and query apart. While you were there you noticed that it also returns the pages of other people.

## Strengths
You did not trust code because it looked clean. One strange input told you more than ten normal ones.

## Sharpen this
The second fault is the quieter one, because nothing crashes. Which question would make you check for it every time?`,
    writeup: `**What it does:** searches all pages by title.

**What I checked:** a normal word, an apostrophe, and whose pages come back.

**What has to change**
- The text of the visitor is glued into the SQL, so it can change the query. Use a parameter: \`ILIKE '%' || $1 || '%'\`.
- It returns the pages of everybody. Add \`AND visitor = $2\`.
- There is no limit. Add one.

**Can it go live?** No, the first two points first.`
  },
  {
    id: 'sleeping-server',
    type: 'design',
    title: 'Save notes while the server sleeps',
    topic: 'APIs',
    thoughts: [
      'free server sleeps after 15 minutes, waking takes half a minute',
      ['show a spinner? nobody waits 30 seconds for a note', 'dead end', 2],
      ['write into the browser first, send it later. like an outbox', 'aha', 8],
      ['and if the answer gets lost and it sends twice?', 'question', 3],
      ['the browser chooses the id, then twice makes one row', 'aha', 6],
      'one after the other, or a thought arrives before its page'
    ],
    solution:
      'Browser: shows the change, stores it, puts a copy in the outbox.\nOutbox: sends one at a time, waits longer after each failure, forgets a change only after a yes.\nServer: INSERT ... ON CONFLICT (id) DO NOTHING.',
    cost: 'Two devices that change the same page at the same moment. The last one wins.',
    reconstruction: `## How your thinking flowed
You began with the one fact that hurts, the half minute. A spinner would only have shown the problem, so you turned the order around: first the browser, then the server. That brought a new question, what happens when something is sent twice, and you answered it by letting the browser choose the id.

## Strengths
Each answer created the next question, and you followed it. That is what designing is.

## Sharpen this
You wrote down that the last device wins. Say when that would not be good enough any more, and what you would do then.`,
    writeup: `## What it has to do
Writing a note works at once, also while the server sleeps for half a minute or the database is away.

## The parts
The browser shows and stores each change, and keeps a copy in an outbox. The outbox sends one change at a time. The browser chooses the ids, so the server can take the same change twice.

## What I gave up
If two devices change the same page at the same moment, the last one wins.

## What breaks first
The storage of the browser, at about five megabytes. That is thousands of pages.`
  },
  {
    id: 'login-later',
    type: 'decision',
    title: 'A login now, or later?',
    topic: 'Security',
    thoughts: [
      'everybody saw the notes of everybody. that has to end',
      ['real accounts: mail, passwords, reset, privacy texts', 'idea', 3],
      ['who makes an account just to look at a project? nobody', 'aha', 5],
      ['a random id in the browser, and every query asks for it', 'idea', 4],
      ['but then the id is the key. what if somebody loses it?', 'question', 2],
      'a private link to take it along, and say clearly what it is'
    ],
    solution:
      'No login for now. A random id per browser, and a private link for the next device.\nThe reason: a visitor should write the first note within ten seconds.',
    cost: 'The first person who wants to pay, or who writes something that must not be lost',
    reconstruction: `## How your thinking flowed
You started with a real fault, that everybody could see everything. Accounts were the obvious answer, until you thought about the person at the other end, who only wants to try it. So you looked for the smallest thing that separates people, and then asked what that costs.

## Strengths
You decided from the side of the visitor, and you wrote down the weakness of your own choice.

## Sharpen this
The private link is a password that looks like an address. Who could see it by accident?`,
    writeup: `## Situation
All visitors shared one notebook. People who come from my portfolio want to try it, not sign up.

## Options
Real accounts, or a random id that each browser makes for itself.

## Decision
The random id. Every query asks for it, and a private link carries it to another device.

## What follows from it
Whoever has the link has the notebook, and a lost link means a lost notebook. Accounts come with the first paying person.`
  },
  {
    id: 'coin-change',
    type: 'code',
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
You looked for a counterexample to your own idea, and found one in a single step. That is the best habit on this whole page.

## Sharpen this
You ended with a good question and left it open. Decide which value in the table means "no way", and what adding one coin to it should give.`,
    writeup: `I have to reach an amount with as few coins as possible. My first idea was to always take the biggest coin. That fails: with the coins 1, 3 and 4 and the amount 6 it needs three coins, but two threes are better.

So I asked what the best answer for 6 depends on. Only on the best answers for 5, 3 and 2. That means I can fill a table from zero up to the amount, and for each amount try every coin once.

That takes amount times number of coins steps, and memory for one row. One edge case is an amount that can't be reached at all, so I start every field with a value that means "no way".`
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
