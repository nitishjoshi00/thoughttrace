# ThoughtTrace

A notebook for how you think. Write down what goes through your head while you solve a coding problem, ask the AI when you're stuck, and let it put your messy thoughts in order at the end.

**Live:** https://thoughttrace.vercel.app (the free server sleeps, so the first answer can take a minute; writing works at once)

## What it does

- A page for each problem: the task, your thoughts in the order you had them, your solution, and what it costs in time and memory.
- Every thought is an idea, a question, a dead end or a "got it". The line that connects them shows where you got lost.
- Ask the AI about the page while you work. Its answer arrives word by word. It explains and gives hints, but it won't write the solution.
- "Put it in order" turns the notes into a short story of how you got there, what was good, and what is missing.
- Pages come back after 1, 3, 7, 16, 35 and 90 days, covered, to see whether you still know them.
- Thinking out loud, quick search (Ctrl K), pinned pages, undo, copy as Markdown, paper and blackboard.

## How it's built

```
React (Vercel)  ->  Express (Render)  ->  PostgreSQL (Supabase)
 notebook and                         ->  open models (NVIDIA NIM)
 outbox in the browser
```

- **The browser comes first.** Every change is shown and stored there, and a copy waits in an outbox until the server has taken it. `client/src/notebook.js`
- **Sending twice does no harm.** The browser chooses the id of each row, so a repeated request makes one row. `server/routes/problems.js`
- **The database may be away.** The API answers 503 and says so, the page keeps working, and both carry on when it is back. `server/db/index.js`
- **Models may disappear.** A list of models is tried from top to bottom, and one that has left the catalogue is skipped for an hour. `server/ai/client.js`
- **No login yet.** The browser makes a random id, every query asks for it, and a private link opens the notebook on another device.

## Run it

You need Node 20 or newer, a PostgreSQL database and a free key from [build.nvidia.com](https://build.nvidia.com).

```bash
cd server
npm install
printf 'DATABASE_URL=postgres://...\nNVIDIA_API_KEY=...\n' > .env
npm run dev

# in a second terminal
cd client
npm install
npm run dev
```

The tables are created at the first request. `npm test` in `server` needs neither the database nor the key: it runs the whole API on a PostgreSQL inside Node.

| Setting | Where | What for |
| --- | --- | --- |
| `DATABASE_URL` | server | the PostgreSQL database |
| `NVIDIA_API_KEY` | server | the AI |
| `NVIDIA_MODEL` | server, optional | a model to try first |
| `AI2_BASE_URL`, `AI2_API_KEY`, `AI2_MODEL` | server, optional | one more provider that speaks the OpenAI format |
| `CORS_ORIGIN` | server, optional | which websites may call the API |
| `VITE_API_URL` | client | the address of the server |
