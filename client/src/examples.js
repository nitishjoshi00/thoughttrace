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
    id: 'longest-substring',
    type: 'code',
    title: 'Longest Substring Without Repeating Characters',
    topic: 'Strings',
    statement: `You get a text. How long is the longest piece of it in which no letter comes twice?
https://leetcode.com/problems/longest-substring-without-repeating-characters/`,
    brief: `ASKS: You get a row of letters and look for the longest piece of it in which no letter comes twice.
CATCH: You could check every piece, but 1,000 letters already have half a million of them.
EXAMPLE: In abcabcbb the answer is 3, for abc. In bbbbb it is only 1.`,
    thoughts: [
      'take every piece and check it for doubles',
      ['1,000 letters have half a million pieces. way too slow', 'dead end', 3],
      ['keep a window instead, and stretch it as long as all letters are different', 'aha', 6],
      ['and when a letter comes again? start from zero?', 'question', 2],
      ['no! only the left side moves, until that letter is out', 'aha', 5],
      'abba: at the second b the window shrinks to just b. so the last a is fine again'
    ],
    solution: `int longest(String text) {
  Set<Character> window = new HashSet<>();
  int left = 0, best = 0;
  for (char c : text.toCharArray()) {
    while (window.contains(c)) window.remove(text.charAt(left++));
    window.add(c);
    best = Math.max(best, window.size());
  }
  return best;
}`,
    cost: 'O(n). Each letter goes in once and out at most once',
    reconstruction: `## How your thinking flowed
You began with every possible piece, and then you did the sum: half a million of them for only 1,000 letters. So you looked for something that doesn't start over each time, and kept one window that you stretch. When a letter came back, you almost threw the window away. Then you saw that only its left side has to move. This is called a **sliding window**, and interviewers love it.

## Strengths
You put a number on your first idea before you dropped it. And you tried the new one on abba, four letters that break many finished solutions.

## Sharpen this
There is a loop inside a loop in your code, and that usually means slow. Count it for abba: how often does a letter go in, and how often does one come out? What does that tell you about 1,000 letters?`,
    writeup: `I get a text and look for the longest piece in which no letter comes twice. The simple way is to check every piece. But 1,000 letters have half a million of them, so that is too slow.

Instead I use a sliding window, a piece of the text in which all letters are different. I stretch it to the right, one letter at a time. If the new letter is already inside, I take letters out on the left until it is gone. The biggest window I ever had is the answer.

Each letter goes in once and comes out at most once, so the time grows with the length of the text. That is O(n).

I also tried abba. At the second b the window shrinks to just that b, so the last a is allowed again, and the answer is 2.`
  },
  {
    id: 'whatsapp',
    type: 'design',
    title: 'Design WhatsApp',
    topic: 'Messaging',
    statement:
      'Interview question: design a chat like WhatsApp. Two people write to each other, no message may get lost, and it should work for 100 million phones.',
    brief: `ASKS: Two people write to each other on their phones. Build the part in the middle that takes a message from one phone and brings it to the other.
CATCH: If you only pass messages on, everything that is sent to a phone that is switched off is gone.
EXAMPLE: Anna writes "hi" while Ben sits in a plane. Two hours later he lands and switches his phone on, and there is her "hi".`,
    thoughts: [
      'the phone sends it to the server, and the server gives it to the other phone. simple, no?',
      ['and if the other phone is off?', 'question', 2],
      ['save it first. send it when he is back', 'aha', 3],
      ['every phone asks once a second "anything new?" 100 million questions a second, the server dies', 'dead end', 5],
      ['a WebSocket! the line stays open, so the server can speak first', 'aha', 6],
      ["one server can't hold all the lines. Anna is on server 1, Ben on server 7. how does server 1 find him?", 'question', 4],
      ['a shared list of who is on which server, like the reception of a hotel', 'aha', 8],
      ['and the ticks are only tiny messages that go back', 'aha', 3]
    ],
    solution: `A message comes in: save it, look up in the shared list where Ben is, and pass it on to that server. It goes to his phone through the open line.
Ben is offline: the message waits in the database. When he is back, he gets everything that he hasn't confirmed yet.
The ticks: his phone sends "got it", and later "read it", the same way back.`,
    cost: 'The shared list, because every single message asks it. So it has to be fast, and there has to be a second copy',
    reconstruction: `## How your thinking flowed
You began with the simplest thing that could work, and then you switched one phone off in your head. That is why saving comes before sending. Next you let every phone ask once a second, did the sum, and dropped it. With a **WebSocket** the line stays open, so the server speaks first. One server can't hold all those lines, and that brought you to the reception: a shared list that knows where everybody is.

## Strengths
You broke your own design twice, once with a phone that is off and once with 100 million phones. Both times you saw exactly what broke, and so you knew what to change.

## Sharpen this
Server 7 crashes, and the list still says that Ben is there. Anna writes to him now. Follow her message step by step: where does it end up, and who notices?`,
    writeup: `## What it has to do
Bring a message from one phone to the other, even if that phone is off right now. No message gets lost. 100 million phones at once.

## The parts
- **Database:** every message is saved here before anything else happens.
- **Chat servers:** each phone keeps one line open to one of them, a WebSocket.
- **The shared list:** it knows which phone is on which server, like the reception of a hotel.
- **The ticks:** small messages that go back, "got it" and "read it".

## What I gave up
A message can arrive twice. If the "got it" is lost on the way, the server sends it again. So every message has an id, and the phone drops the second one.

## What breaks first
The shared list, because every message asks it. It needs a second copy, and it has to forget phones whose line is dead.`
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
