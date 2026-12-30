// The example pages have to work every time, also when no AI answers. So their answers are written in advance:
// one for each button below the talk, one for "I forgot this", and a finished interview with one answer that isn't good.
// client/test/examples.test.js makes sure that none is missing.
export const FORGOT = 'I forgot this. Explain it to me again.';

const talk = (...lines) => lines.map((text, i) => ({ who: i % 2 ? 'you' : 'ai', text }));

export const ANSWERS = {
  moon: {
    'Explain it simply': `ANSWER: The moon turns around itself exactly as fast as it goes around us. So the same face is always on our side.
EXAMPLE: Walk around a chair and keep looking at it. After one lap you have turned around once yourself, and the chair has only ever seen your face.
YOUR TURN: What would the chair see if you walked around it and always looked at the same wall?`,
    'Is my last thought right?': `ANSWER: Yes. The earth pulls the near side a little harder than the far side, so the moon became slightly egg-shaped. The pull on that egg worked like a brake.
EXAMPLE: Once the long side pointed at us, there was nothing left to brake. That's why it has stayed like this.
YOUR TURN: The moon pulls at the earth too. What do you think that does to the length of our days?`,
    'Give me an everyday example': `ANSWER: Two people hold hands and dance in a circle. Each of them only ever sees the other one's face.
EXAMPLE: Somebody at the wall sees their faces, their sides and their backs. The sun is like that somebody, it gets to see every side of the moon.
YOUR TURN: So is the far side of the moon always dark?`,
    'Did I explain it right?': `ANSWER: Yes, and the chair makes it easy to picture. One thing is missing for somebody who hears it for the first time: why the two times are the same.
EXAMPLE: You found that in your last thought. The earth slowed the moon down. Add that sentence, and it's complete.
YOUR TURN: Can you say both in two sentences, without looking?`,
    [FORGOT]: `ANSWER: The moon turns once in exactly the time it needs for one lap around us. So its face follows us all the way round.
STEPS:
1. First you thought it doesn't turn at all. But then we would see every side of it during one lap.
2. So you walked around a chair and kept looking at it, and you had turned once yourself.
3. You asked whether that fits by luck. It doesn't. The earth's pull slowed the moon down until the two times were the same.
YOUR TURN: Why does that mean that the far side isn't always dark?`,
    interview: talk(
      'Why do we only ever see one side of the moon? Tell me as if I were ten.',
      'The moon turns, but very slowly. It needs one month to turn once, and also one month to go around us. So the same side always looks at us.',
      `"The same time for both" is exactly the point. Many people say that it simply doesn't turn. What's wrong with that?`,
      "If it didn't turn, we would see the front today and the back two weeks later. I tried it with a chair. When I walk around it and look at it all the time, I turn once.",
      'You tried it yourself, that is hard to argue with. Now a case: somebody stands on the far side of the moon. Does the sun ever rise there?',
      'No, I think it is always dark there.',
      'That is a famous trap. The far side points away from us, and not away from the sun. It gets two weeks of daylight, just like our side. Last one: how would you check that both times are really the same?',
      'I would take a photo of the moon every night for a month and look at the dark spots. If they stay where they are, the same side looks at us all the time.',
      `Mark: 7/10
## What was strong
You walked around a chair and told me what happened to you. An experiment that anybody can repeat is better than a definition.
## What to fix
The far side is not the dark side. At new moon the sun shines on the far side, and our side is the dark one.
## Say it like this
"We always see the same side, because the moon turns exactly once per lap. That is called tidal locking. The far side gets as much sun as ours, we just can't see it from here."`
    )
  },

  'longest-substring': {
    'Give me a small hint': `ANSWER: You don't have to start again when a letter comes twice. Most of what you have is still good.
EXAMPLE: You are at abc, and the next letter is b. Only the a and the old b have to go, and the c can stay.
YOUR TURN: What is left after that, and how long is it?`,
    'What am I missing?': `ANSWER: Not much. You tried letters that come twice. But you never tried a text where that doesn't happen, or one with nothing in it.
EXAMPLE: An empty text, a single letter, and a text in which all letters are different.
YOUR TURN: What does your code say for each of the three?`,
    'Is my last idea right?': `ANSWER: Yes. Many people get this one wrong, because they still remember the first a, and that one left the window long ago.
STEPS:
1. [a]bba: one letter.
2. [ab]ba: two different ones, the best so far.
3. ab[b]a: b comes again, so everything up to the old b goes out.
4. ab[ba]: a is allowed, because the old a is gone. Two again.
YOUR TURN: Does the left side of the window ever move back?`,
    'Check my solution': `ANSWER: It's right, and it's fast enough. Each letter goes in once and comes out at most once, so 1,000 letters take at most 2,000 small steps.
EXAMPLE: For bbbb it puts four letters in and takes three out. That's seven steps.
YOUR TURN: Somebody says "a loop inside a loop is always slow". What do you answer?`,
    [FORGOT]: `ANSWER: You keep a window of letters that are all different. It grows on the right, and when a letter comes twice, it shrinks on the left.
STEPS:
1. First you wanted to check every piece. But 1,000 letters have half a million of them.
2. So you kept only one piece and stretched it, letter by letter.
3. When a letter came again, you almost began at zero. But only the left side has to move, until that letter is out.
4. abba proved it. At the second b only that b stays, so the last a fits again.
YOUR TURN: What is the answer for pwwkew?`,
    interview: talk(
      'Can you tell me in half a minute what you have to find here, and how you find it?',
      'I look for the longest piece of a text where no letter comes twice. I keep a window and make it longer on the right. When a letter is already inside, I make it shorter on the left.',
      "Clear, and you said when it grows and when it shrinks. Why don't you simply check every piece? That would be less code.",
      'It works, but 1,000 letters have half a million pieces. With the window every letter goes in once and out once, so it is about 2,000 steps.',
      'A reason with numbers, very good. Now take abba. You are at the last a, and there was an a before. What does your window do?',
      'It goes back to the start, because a was there already.',
      'Not quite. At the second b the window shrank to just that b, so the first a left long ago, and the new one fits. Last one: the text has a billion letters. How much memory do you need?',
      'Only the letters in the window. They are all different, so it is never more than the alphabet.',
      `Mark: 8/10
## What was strong
"Every letter goes in once and out once" is the sentence that most people can't say. It explains why the loop inside the loop isn't slow.
## What to fix
The window never moves back to the start. In abba the first a is already out when the last one comes, so nothing has to shrink.
## Say it like this
"I use a sliding window. If the new letter is already inside, I move the left side until it's gone, and never back. So it takes O(n) time, and the memory is never bigger than the alphabet."`
    )
  },

  whatsapp: {
    'Which numbers do I need?': `ANSWER: Three are enough to begin: how many phones are on at once, how many messages they send in a second, and how big one is.
EXAMPLE: If 100 million people send 40 messages a day, that's 4 billion a day, or about 46,000 a second.
YOUR TURN: Let's say one server can hold 100,000 open lines. How many servers do you need for 100 million phones?`,
    'What breaks first?': `ANSWER: The shared list. Every message asks it where the other person is, so everything goes through that one place.
EXAMPLE: With 46,000 messages a second, ten seconds without the list mean that almost half a million messages don't know where to go. They aren't lost, because you saved them first.
YOUR TURN: What should server 1 do with a message while the list doesn't answer?`,
    'Is there a simpler way?': `ANSWER: For a small chat, yes. One server can hold all the lines, and then you don't need the shared list at all.
EXAMPLE: A company with 500 people needs one server and one database. The rest of your design is only there because 100 million phones don't fit on one machine.
YOUR TURN: Which part would you add first when that one server is full?`,
    'Find the weak spot': `ANSWER: Look at the moment after a crash. Server 7 is gone, but the shared list still says that Ben is there.
EXAMPLE: Anna writes "are you home?" Server 1 looks into the list, passes it on to server 7, and nobody answers.
YOUR TURN: The message is saved. What has to happen so that Ben still gets it when his phone connects again?`,
    [FORGOT]: `ANSWER: Save every message first, and then bring it over a line that stays open. A shared list knows which server holds whose line.
STEPS:
1. First the server only passed messages on. But a phone that is off would never get them, so you save them first.
2. Then every phone asked once a second. 100 million questions a second were too many.
3. So the line stays open, and the server speaks first. That's a WebSocket.
4. One server can't hold all the lines. So a list knows who is where, like the reception of a hotel.
YOUR TURN: How would you build the blue ticks, if you only had these parts?`,
    interview: talk(
      'I have a phone, and I have never thought about how it works. What happens when I send "hi" to a friend?',
      "Your phone sends it to our server. The server saves it and gives it to your friend's phone. If his phone is off, the message waits in the database until he is back.",
      'You save before you send, so nothing gets lost. Why does the line stay open? The phone could simply ask every second.',
      'With 100 million phones that is 100 million questions every second, and mostly the answer is "nothing new". With an open line the server only talks when there is something.',
      'Exactly, and you brought the number with you. Now a case: Ben\'s phone got the message, but its "got it" was lost on the way. What does your server do?',
      "It thinks he didn't get it and sends it again. So he sees it twice, I guess.",
      'Sending it again is right. Seeing it twice would annoy him, so each message needs an id, and his phone drops the one it already has. Last one: what breaks first with ten times as many people?',
      'The shared list that knows who is on which server, because every message asks it. I would split it up by phone number, and keep a second copy of each part.',
      `Mark: 8/10
## What was strong
You saved first and sent second, and you could say why. That one decision is the reason why no message gets lost.
## What to fix
Sending again is right, but showing it twice isn't. Say right away how the phone recognises a message that it already has.
## Say it like this
"We save each message before we send it, and we send it again until the phone confirms it. So it can arrive twice. That's why it has an id, and the phone ignores the second one. That makes it idempotent."`
    )
  },

  'slow-orders': {
    'What should I try first?': `ANSWER: Ask the database what it does before you change anything. It can tell you, and that takes a minute.
EXAMPLE: Put the word EXPLAIN in front of the slow query. If PostgreSQL answers with "Seq Scan", it reads the whole table from front to back.
YOUR TURN: How many rows does it read for a customer with 3 orders?`,
    'What am I missing?': `ANSWER: The price of your fix. An index makes reading fast, but every new order has to be written into it too.
EXAMPLE: A book gets a new page about cats. Somebody has to add it to the index at the back as well.
YOUR TURN: This shop reads orders far more often than it saves them. Is the price worth it here?`,
    'Could it be something else?': `ANSWER: It could. Two usual suspects are a slow network, and a page that asks the database again for every single order.
EXAMPLE: But a customer with 3 orders waits as long as one with 300. If the page asked once for each order, the second one would wait much longer.
YOUR TURN: Which of the two does that rule out, and how would you check the other one?`,
    'Does my fix make sense?': `ANSWER: Yes. The database can jump straight to the orders of one customer now, instead of reading all 5 million.
EXAMPLE: It's like the index at the back of a book. You look up the name, and it tells you the pages.
YOUR TURN: How do you prove that the database really uses it?`,
    [FORGOT]: `ANSWER: The database had no index for the customer, so it read all 5 million orders to find 3.
STEPS:
1. You saw that a customer with 3 orders waits as long as one with 300. So it wasn't the length of the list.
2. A bigger server would have helped for a year, and then it would have been slow again.
3. So you asked what the database does all that time. It was reading every order in the shop.
4. A book has an index at the back for that. One line of SQL gave the table one too.
YOUR TURN: Why did nobody notice it last year?`,
    interview: talk(
      "What was wrong? Two sentences, for somebody who doesn't know databases.",
      'The shop has 5 million orders in one big pile. To find my 3 orders, the computer looked at all of them, every time.',
      "A pile, that's easy to picture. Why didn't you just rent a bigger server? That is quicker than looking for the cause.",
      'Because the pile grows. A bigger server is fast again for some months, and then we pay more and wait again.',
      'Right, it would only have hidden the cause. Now a case: after your fix, saving a new order takes a little longer. Is something broken?',
      "I don't know. Maybe the database is full?",
      "Nothing is broken. I had hoped to hear that each new order has to go into the index as well, like a new page in a book. Last one: how do you make sure that this doesn't come back with another query?",
      'I look at every new query with EXPLAIN before it goes live, and once a week I look at the slowest ones.',
      `Mark: 7/10
## What was strong
"A bigger server is fast again for some months" shows that you looked for the cause, and not for quick relief.
## What to fix
An index has a price. Reading gets much faster, and each write gets a little slower, because there are two things to update.
## Say it like this
"The query did a full table scan, because there was no index on the customer. We added one. Saving an order is slightly slower now, but people read their orders far more often, so it's worth it."`
    )
  },

  'leap-year': {
    'What should I check first?': `ANSWER: Years that are special, and not years that are normal.
EXAMPLE: 2024 and 2023 come out right with almost any rule, so they prove very little. 1900 is a round one.
YOUR TURN: Which other round years could behave differently from 1900?`,
    'Which input breaks it?': `ANSWER: Full hundreds, like 1900 or 2100. The code says yes, and the calendar says no.
EXAMPLE: 4 goes into 1900, so the code calls it a leap year. But there was no 29th of February in 1900.
YOUR TURN: 2000 was a full hundred too, and it was a leap year. What is different about it?`,
    'What does it take for granted?': `ANSWER: That "every four years" is the whole rule. It also trusts that somebody hands it a real year.
EXAMPLE: Give it the word "abc", and it calmly says no, instead of saying that this isn't a year.
YOUR TURN: Who calls this function, and could they ever hand it something else?`,
    'Where would you look?': `ANSWER: At the tests, before the code. There are none, so nobody would notice when it goes wrong.
EXAMPLE: Three lines are enough: 1900 no, 2000 yes, 2024 yes.
YOUR TURN: Which of the three fails today?`,
    [FORGOT]: `ANSWER: The code only knows half of the rule. Every 100 years the leap year is skipped, and every 400 years it isn't.
STEPS:
1. It said yes to 2024 and no to 2023, so it looked right.
2. Then you looked for a strange year, and not for another normal one.
3. 1900 had no 29th of February, but the code said it had one.
4. So a full hundred is no leap year, unless 400 goes into it, like 2000.
YOUR TURN: What does the rule say about 2100?`,
    interview: talk(
      'What does this function do, and would you put it live?',
      "It says whether a year has a 29th of February. And no, I wouldn't, because it is wrong for some years.",
      'A clear no, good. But it was right for 2024 and for 2023. Why is that not enough for you?',
      'Those are normal years, almost every rule gets them right. I wanted a strange one, so I tried a round year.',
      "That's how a tester thinks. So take the year 2000. What does this code say, and is it right?",
      'It says yes. But that is wrong, because 2000 is a full hundred.',
      'It says yes, and that is right. 400 goes into 2000, and those hundreds keep their leap day. Last one: an AI wrote this. How do you work with such code in general?',
      'I read it like code from somebody who is new in the team. I ask what it takes for granted, I test the strange cases, and I only use what I can explain.',
      `Mark: 7/10
## What was strong
You looked for an input that breaks the code, and not for one more that works. Interviewers love to hear that.
## What to fix
You know that full hundreds are skipped, but not that every fourth one is kept. 1900 no, 2000 yes, 2100 no.
## Say it like this
"The code only checks for 4. A year that 100 goes into is no leap year, unless 400 goes into it as well. I would add 1900 and 2000 to the tests, because they are the edge cases."`
    )
  },

  photos: {
    'Argue against me': `ANSWER: Two places can disagree. In one database, the name and the photo are saved together or not at all.
EXAMPLE: The photo is uploaded, and then the app crashes before it writes down the address. Now there is a photo that belongs to nobody.
YOUR TURN: How bad would that be here, and who would notice?`,
    'What am I assuming?': `ANSWER: That every photo has 3 MB. The whole decision hangs on that number.
EXAMPLE: A photo that is only shown as big as a thumb needs about 50 KB. Then 10,000 people are half a gigabyte, and not 30.
YOUR TURN: Would you still split them up with half a gigabyte?`,
    'What would change my mind?': `ANSWER: If the pictures were few and small, and must never go missing. Then one place is simpler and safer.
EXAMPLE: The signature under a contract has 20 KB, and the contract is worth nothing without it.
YOUR TURN: Is a profile photo more like a signature, or more like a holiday picture?`,
    'Is my reason good enough?': `ANSWER: Yes, because somebody else can check it.
EXAMPLE: "It's cleaner" would be an opinion. "Otherwise the backup copies 30 GB every night" is a reason.
YOUR TURN: What do you answer if somebody says that storage is cheap today?`,
    [FORGOT]: `ANSWER: The photos lie in a storage for files, and the database only knows where. That keeps the database small.
STEPS:
1. First everything was meant to go into one place, because that's simple.
2. Then you did the sum. 10,000 people with 3 MB each are 30 GB.
3. And the backup would have copied all of it, every single night.
4. So only the address goes into the database. Some files stay behind, and a small job at night removes those.
YOUR TURN: When would you put a picture into the database after all?`,
    interview: talk(
      'What did you decide, and why? Keep it short, please.',
      'The photos go into a file storage, and the database only keeps the address. So the database stays small.',
      'The decision first, then the reason. Very good. But one place for everything would be simpler. Why not that?',
      'Because of the backup. 10,000 photos with 3 MB are 30 GB, and we would copy them every night, even if nobody changed their photo.',
      'You did the sum, and that convinces me. Now somebody deletes their account, and the app crashes in the middle. What is left behind?',
      'Maybe the photo is still there and the person is gone. A job at night looks for files that nobody points to and deletes them.',
      'You planned for the accident, good. Last one: what would make you change this decision?',
      'Nothing really, it is the best way.',
      `Mark: 8/10
## What was strong
You turned "too big" into "30 GB, every night". With a number nobody has to believe you. They can check it.
## What to fix
No decision is the best one everywhere. With 50 KB for each photo, all of them together are half a gigabyte, and one place would be simpler.
## Say it like this
"We keep the photos in object storage and only the address in the database. That depends on their size. With a few small pictures I'd keep everything in one place, because then nothing can disagree."`
    )
  }
};
