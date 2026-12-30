# ThoughtTrace

A friend who helps you clean up the mess.

Write your thoughts down as they come, half right and in the wrong order. An AI reads your page and helps when you're stuck, on anything you want to understand: a subject, a coding problem, a bug, a system design, a decision, or code that an AI wrote. If you've forgotten it weeks later, it explains it to you again from your own notes.

**Live:** https://thoughttrace.vercel.app  
**The idea in a minute:** https://thoughttrace.vercel.app/how  
**Every problem on the way, with the code that solved it:** https://thoughttrace.vercel.app/built  
**What it would take to be a product:** https://thoughttrace.vercel.app/product

The free server sleeps, so the first answer can take a minute. Writing works at once.

## What it does

- Six kinds of pages. The AI helps differently with each of them.
- Every thought is an idea, a question, a dead end or a "got it". The line between them shows where you got lost.
- Write only the name of a coding problem, or paste a link to it. It asks "Is this the one you mean?" before you start.
- Click the title of a page and a card opens: what the problem is in easy words, what makes it tricky, a small example, how it was described, and where to read more.
- Six **examples**, one of each kind, with every answer and a finished interview written in advance. They work even when the AI, the database and the server are all away.
- **Ask** while you work. An answer has parts: what a friend would say first, a small example, and one question back. It stays with the page. Ask it who the president is, and it says that it can only help here. The answer arrives word by word, and looks at your older pages if they fit.
- **Interview**: four questions about your own page, by typing or talking, and then marks out of 10.
- **In order**: how you got there, what was good, what is missing. Then turn it into an interview answer, a bug report, a design note or a decision record.
- Pages come back after 1, 3, 7, 16, 35 and 90 days, covered, to see whether you still know them. If it's gone, it explains the page to you again with your own words.
- Share a page with a link, download everything, delete everything. Works offline.

## How it's built

```
React (Vercel)  ->  Express (Render)  ->  PostgreSQL (Supabase)
 notebook and                         ->  open models (Groq first, OpenRouter as the backup)
 outbox in the browser
```

| What | Where |
| --- | --- |
| Changes are kept in the browser first and sent from an outbox | `client/src/notebook.js` |
| Sending twice makes one row, because the browser chooses the id | `server/routes/problems.js` |
| A database that is away gets a 503, and carries on when it is back | `server/db/index.js` |
| Several AI providers. A refused key, a missing model and a full queue are treated differently | `server/ai/client.js` |
| Older pages that fit a question, found with PostgreSQL full text search | `server/ai/earlier.js` |
| What the AI is told, for each kind of page | `server/ai/prompt.js` |
| Questions that don't belong to the page get our own sentence | `inZone` in `server/routes/ai.js` |
| Checks for the quality of the answers | `server/evals/` |

## Tests

```bash
cd server
npm test                # the whole API on a PostgreSQL inside Node, no database and no key needed
npm run evals           # asks a running server twenty-seven questions and checks the answers
```

GitHub runs the tests after every push, visits the live site every day with one real question, and checks the quality of the answers once a week. Vercel visits the database every day as well, because GitHub stops scheduled jobs in a repository that has been quiet for 60 days.

## Run it

You need Node 20 or newer, a PostgreSQL database and at least one free key.

```bash
cd server
npm install
printf 'DATABASE_URL=postgres://...\nGROQ_API_KEY=...\n' > .env
npm run dev

# in a second terminal
cd client
npm install
npm run dev
```

The tables are created at the first request.

| Setting | Where | What for |
| --- | --- | --- |
| `DATABASE_URL` | server | the PostgreSQL database |
| `GROQ_API_KEY` | server | the first AI provider, from console.groq.com |
| `RESEND_API_KEY` | server | mails the reports from "Did you break the app?", from resend.com. Without it they wait in the table `reports` |
| `REPORT_TO` | server | where the reports go. It has to be the address of the Resend account |
| `OPENROUTER_API_KEY` | server | the second one, from openrouter.ai |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | server | a third one, if you like |
| `NVIDIA_API_KEY` | server | a fourth one, if you like |
| `CORS_ORIGIN` | server, optional | which websites may call the API |
| `VITE_API_URL` | client | the address of the server |
