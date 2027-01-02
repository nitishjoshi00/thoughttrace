# Notes: what to do next

Start here when work goes on. Say: "read NOTES.md in ThoughtTrace and continue". The next thing is "Do first" further down.

**For interviews:** [docs/interview.md](docs/interview.md). Say: "Ask me one question from it, wait for my answer, and mark it out of 10."

## Coming back to a page, 2 January 2027

- [x] Say or write what you still know, and the AI holds it against your page (`compare` in `client/src/notebook.js`, `recall` in `server/ai/prompt.js`, `client/src/pages/Review.jsx`)
- [x] "Test me now" on every page, without waiting for the day
- [x] A file for your own calendar (`client/src/calendar.js`), because the app has no address of yours
- [x] Write down what you took from an answer without leaving the talk (`Takeaway` in `client/src/Ask.jsx`)
- [x] A pasted list becomes one thought for each line (`linesOf` in `client/src/words.js`)

Still open: the calendar file and "Say it out loud" on a real iPhone and a real Android phone. They were only tried in a browser on a computer.

Known: when the big model is busy, the small one answers. It still explains a stack trace as if every language put the same end first, and fails that quality check about every time. Ask it alone with `node server/evals/run.js https://thoughttrace.onrender.com "stack trace"`.

## Phone view and sentences, 2 January 2027, live

- [x] Two empty pages at the start on a phone: an untouched "New page" is in no list now, and a page without notes is a small card with the first words of the answer
- [x] The kinds of pages are one row, the examples can be pushed sideways, the demo begins with three thoughts
- [x] "Finish my sentences" under the field for thoughts (`client/src/finish.js`, `client/src/Field.jsx`, `server/ai/finish.js`). Off until somebody switches it on

Still open: see it on a real iPhone and a real Android phone, with the real keyboard. Look at a week of use: do the suggestions help, or do people switch it off again?

## Code review, 1 January 2027, finished and live

The plan: audit and refactor, security, performance, automated tests. The look of the page doesn't change.

Done:

- [x] Lost draft: changes that a closed tab left behind were sent again at every start, and could overwrite newer ones (`client/src/notebook.js`)
- [x] Migrations run once (`server/db/migrate.js`, `server/db/migrations/`). Before, the whole schema ran after every wake-up and locked both tables
- [x] Security headers in `client/vercel.json`, no pictures in answers of the AI (`client/src/Markdown.jsx`), a limit for what one address may write (`server/budget.js`), `/providers` asks each provider once however many ask (`server/once.js`)
- [x] The certificate of the database is checked as soon as `DATABASE_CA` is set
- [x] A notebook with more than 200 pages arrives whole. A talk of 60 long messages can be saved
- [x] The server finishes its answers before a new version replaces it
- [x] The first screen loads 18% less code
- [x] Tests for the offline notebook, the limits, the migrations, the headers. Browser tests in `e2e/`

- [x] All browser tests green (`python3 e2e/test_browser.py`, how to start them is at the top of the file)
- [x] They run on GitHub too: the job `browser` in `.github/workflows/ci.yml`
- [x] README, and `docs/architecture.md` with the questions an interviewer asks
- [x] Merged into `main`, live on Vercel and Render, looked at after that

Only Nitish can do this: download the certificate at Supabase (Project Settings, Database, SSL Configuration) and put its text into the setting `DATABASE_CA` of the server at Render.

## Written on 31 December 2026

### Fixed on that day

Fourteen bugs, each one acted out in a browser before and after. The commit message lists them. The important ones: all visitors shared one limit for the AI, a private link threw away your own notebook, and two tabs overwrote each other.

### Do first

1. Let five people use it on a real problem of their own. Say nothing, and write down where they get stuck. No new features before that.
2. Try it on a real iPhone and a real Android phone: speaking a thought, the interview out loud, sharing a link. Speech was never tested, only read. On Android, Chrome may write a spoken thought twice.
3. Read the result of the "AI quality" workflow under Actions. It has three new questions that are wrong on purpose.

### Known, and not fixed

- The free server sleeps. The first visitor after a quiet quarter of an hour waits up to a minute for the AI. Writing works at once.
- Two devices that change the same field of a page at the same moment overwrite each other.
- The offline part keeps the files of old versions, about half a megabyte for each update.
- Pages from a backup get today's date.
- The branch `tmp-limit-check` was only for a test and can be deleted.

### Ideas

- A sound or a light when the AI is really asleep, with the seconds counting down.
