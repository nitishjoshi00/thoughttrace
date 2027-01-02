<p align="center"><img src="client/public/favicon.svg" width="88" alt=""></p>
<h1 align="center">ThoughtTrace</h1>
<p align="center">A friend who helps you clean up the mess.</p>
<p align="center">
  <a href="https://thoughttrace.vercel.app"><b>Open the app</b></a> &nbsp;·&nbsp;
  <a href="https://thoughttrace.vercel.app/how">The idea in a minute</a> &nbsp;·&nbsp;
  <a href="https://thoughttrace.vercel.app/built">Every problem on the way</a> &nbsp;·&nbsp;
  <a href="https://thoughttrace.vercel.app/product">As a product</a>
</p>
<p align="center"><a href="https://github.com/nitishjoshi00/thoughttrace/actions/workflows/ci.yml"><img src="https://github.com/nitishjoshi00/thoughttrace/actions/workflows/ci.yml/badge.svg" alt="Tests"></a></p>

![Thoughts are written down in the wrong order, joined by a tangled pencil line. Then the line gets straight, and so do the letters of the word mess](docs/untangle.webp)

Write your thoughts down as they come, half right and in the wrong order. An AI reads your page and helps when you're stuck, on anything you want to understand: a subject, a coding problem, a bug, a system design, a decision, or code that an AI wrote. If you've forgotten it weeks later, it explains it to you again from your own notes.

No account, no sign-up. The free server sleeps, so the first answer of the AI can take a minute. Writing works at once.

## Why

An AI writes the answer in seconds. Knowing why it is right, and still knowing it next month, takes as long as it always did.

- Nearly a thousand pupils practised maths with an AI. Those with a normal chatbot did [17% worse in the exam](https://doi.org/10.1073/pnas.2422633122) than pupils without one. With an AI that only gave hints, that harm was gone. So this one starts with a hint.
- Out of ten ways to learn, [only two got the best grade](https://doi.org/10.1177/1529100612453266): testing yourself, and spreading it over many days. So there is an interview about your own page, and pages come back covered.

## What it does

- Six kinds of pages, and the AI helps differently with each of them. The kind is guessed from your words: "Kafka, or a simple table?" is a decision. One tap changes it.
- Every thought is an idea, a question, a dead end or a "got it". The line between them shows where you got lost.
- Write only the name of a coding problem, or paste a link to it. It asks "Is this the one you mean?" before you start.
- Click the title of a page and a card opens: what the problem is in easy words, what makes it tricky, a small example, how it was described, and where to read more.
- If you want, the AI finishes the sentence you're writing. The sentence, not the thought: after "because" it leaves you alone.
- Six **examples**, one of each kind, with every answer and a finished interview written in advance. They work even when the AI, the database and the server are all away.
- **Ask** while you work. An answer has parts: what a friend would say first, a small example, and one question back. It stays with the page. Ask it who the president is, and it says that it can only help here. The answer arrives word by word, and looks at your older pages if they fit.
- **Interview**: four questions about your own page, by typing or talking, and then marks out of 10.
- **In order**: how you got there, what was good, what is missing. Then turn it into an interview answer, a bug report, a design note or a decision record.
- Pages come back after 1, 3, 7, 16, 35 and 90 days, covered. You say or write what you still know, and the AI holds it against your notes and tells you what is gone. If it's gone completely, it explains the page to you again with your own words.
- There is no account, so the app can't remind you. But it gives you a file for your own calendar.
- Paste a list of notes and it becomes one thought for each line.
- Paper or blackboard, and three kinds of letters: handwritten, printed or extra clear. People read [about a third faster](https://jeffhuang.com/papers/Readability_TOCHI22.pdf) in the font that suits them, and it is not the same one for everybody.
- Share a page with a link, download everything, delete everything. Works offline.

## How it's built

```mermaid
flowchart LR
  subgraph Browser["Browser: React on Vercel"]
    N["notebook"] --> O["outbox"]
  end
  O -->|"again and again, until it is confirmed"| S["Express on Render"]
  S --> D[("PostgreSQL on Supabase")]
  S -->|first| G["Groq"]
  S -->|"if Groq is full, slow or gone"| R["OpenRouter"]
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
npm run evals           # asks a running server 33 questions and checks the answers

cd ../client
npm test                # the offline notebook, the examples, the pencil line, the guessed kinds, the security headers

cd ..
python3 e2e/test_browser.py   # a real browser uses the whole app. How to start it is at the top of the file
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

The tables are created at the first request. Changes to them are numbered files in `server/db/migrations/`.

How it is built and why: [docs/architecture.md](docs/architecture.md). What happens when something is down, how it scales and how AI was used: [docs/interview.md](docs/interview.md).

| Setting | Where | What for |
| --- | --- | --- |
| `DATABASE_URL` | server | the PostgreSQL database |
| `DATABASE_CA` | server, recommended | the certificate of the database provider. With it, the server makes sure that it talks to the real database |
| `GROQ_API_KEY` | server | the first AI provider, from console.groq.com |
| `RESEND_API_KEY` | server | mails the reports from "Did you break the app?", from resend.com. Without it they wait in the table `reports` |
| `REPORT_TO` | server | where the reports go. It has to be the address of the Resend account |
| `OPENROUTER_API_KEY` | server | the second one, from openrouter.ai |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | server | a third one, if you like |
| `NVIDIA_API_KEY` | server | a fourth one, if you like |
| `CORS_ORIGIN` | server, optional | which websites may call the API |
| `VITE_API_URL` | client | the address of the server |

## What it can't do yet

There are no accounts, so your notebook lives in one browser and in its private link. Two devices that change the same page at the same moment overwrite each other. And the AI is only as good as the free model that answers.
