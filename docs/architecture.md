# How ThoughtTrace is built, and why

```mermaid
flowchart LR
  P["The page (React)"] -->|writes first| L[(Browser storage)]
  L -->|outbox, in order| A["API (Express, Render)"]
  A --> D[(PostgreSQL, Supabase)]
  A -->|first one that answers| M["Groq, OpenRouter, Cloudflare, NVIDIA"]
  M -->|word by word| A -->|word by word| P
  P -.->|all of them away| B["the model inside Chrome"]
```

Everything runs on free plans. So the server sleeps, the database pauses after a quiet week, and AI models disappear. Most decisions here follow from that.

## The questions

**What happens if I write something while the server sleeps?**
It is saved in the browser first and shown at once. The change also goes into an outbox, and that is sent in order as soon as the server answers. The browser makes the ids, so sending the same change twice makes one row. See `client/src/notebook.js`.

**How do you handle an AI provider that fails?**
Every provider speaks the same format, so one is only an address, a key and some model names. They are asked one after the other until one answers. A refused key rules out the provider for ten minutes, a missing model only that model, and "too many requests" as long as the provider says. If every name we know is gone, the provider is asked for its current list. See `server/ai/client.js`.

**Why can you switch the model only before the first word?**
Because the answer is shown while it is written. After the first word, a second model would start a different answer in the middle of a sentence. So the first word belongs to the attempt.

**There is no login. How is that safe?**
The browser makes a random id of 122 bits and sends it with every request, and every query has it in its WHERE. Whoever has the id has the notebook, like a private link, and the page says so. The price: no password means no way back if somebody loses it.

**What stops one person from using up everything?**
The AI answers 30 times an hour for each notebook and 180 times for each address, because a new notebook costs nothing. Each address can write 50 MB a day, because the database only has room for 500. The counters live in the memory of the one server. With two servers they would have to move to Redis.

**Can somebody's notes trick the AI?**
They can try. The notes are marked as material and not as orders, and the AI has no tools: it can only write text. What it writes is shown without pictures, because a picture is loaded by itself and its address could carry the notes away. The security headers forbid such an address as well, so there are two locks.

**You have an autocomplete. Doesn't that do the thinking for me?**
It may finish the sentence, and not the thought. The model has to give the sentence back from its first word, and the server only takes the answer if it begins with exactly what you wrote. After "the hash map is faster because" it is told to stay silent, because what comes next is the thinking. It is off until you switch it on, because your words then go to the AI while you write. It uses only the quick models, has a limit of its own, and if it fails there is just no suggestion. See `server/ai/finish.js` and `client/src/finish.js`.

**How do the tables change?**
Each change is a numbered file in `server/db/migrations/` and runs once. Its name is written down in the same transaction, so a file has either run completely or not at all. A lock makes two servers that start together take turns. Before January 2027 the whole schema ran after every start. That locked both tables and checked every row again: 55 ms with 200,000 thoughts, and 1 ms now.

**Why does the next page of a list start with an id and not with a number?**
"Skip the first 200" goes wrong when a new page is written in between: everything moves by one, and one page comes twice. "After this one" stays right. See `GET /problems` in `server/routes/problems.js`.

**Tell me about a bug that a test brought to light.**
If a tab was closed before its last change had been sent, the next tab sent it. But it never crossed it off in the browser. So the change went out again at every start, and one day an old draft could overwrite a newer text. The offline part had no tests until January 2027. The first ones counted the requests, and one counted too many.

**What would you do differently with ten times the users?**
Move the limits into Redis and run two servers. Give a page a version number, so that two devices that change the same field get a question and not a silent overwrite. Search older pages with embeddings, because today "complement" and "what I still need" don't find each other.

## What is checked

| | |
|---|---|
| Certificate of the database | as soon as `DATABASE_CA` is set. Without it the line is encrypted, but nobody checks who is at the other end |
| Scripts on the page | only our own, see `client/vercel.json` |
| Input | every field has a type and a longest length, see `server/http.js` |
| SQL | values never become part of a query. The only names that do come from a fixed list |
