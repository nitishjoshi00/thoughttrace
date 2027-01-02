const express = require('express');
const { createHash, randomUUID } = require('node:crypto');
const { HttpError, uuid, text, maybeText, kind, type, difficulty } = require('../http');
const { messages, OFF, JOBS } = require('../ai/prompt');
const { earlier } = require('../ai/earlier');
const { finishing, restOf } = require('../ai/finish');

const MOST_THOUGHTS = 60;
// With little thinking the model told somebody that their way doesn't work, although it does.
const CAREFUL = ['ask', 'interview', 'recall'];
const guess = (words) => Math.ceil(words.length / 4); // a token is about four letters

// The page sends its notes along, so the AI also works while the database is away.
function read({ title, topic, statement, brief, thoughts, solution, cost, chat, ...body }) {
  if (!Array.isArray(thoughts) || thoughts.length > MOST_THOUGHTS) throw new HttpError(400, `${MOST_THOUGHTS} thoughts at most`);
  return {
    title: text(title, 'The title', 120),
    type: type(body.type),
    difficulty: difficulty(body.difficulty),
    topic: text(topic, 'The topic', 60),
    thoughts: thoughts.map((t) => ({ text: text(t?.text, 'A thought', 1000), kind: kind(t?.kind) })),
    statement: statement && maybeText(statement, 'The task', 4000),
    brief: brief && maybeText(brief, 'The summary', 2000),
    solution: solution && maybeText(solution, 'The result', 8000),
    cost: cost && maybeText(cost, 'The cost', 200),
    chat: (Array.isArray(chat) ? chat : []).slice(-10).map((m) => ({ who: m?.who === 'ai' ? 'ai' : 'you', text: text(m?.text, 'A message', 6000) }))
  };
}

// If a question doesn't belong to the page, the model writes one agreed word. The visitor gets our own sentence instead,
// so it is always the same one, whichever model answers. The first letters wait until it is clear which case this is.
async function* inZone(words, title) {
  let begin = '';
  let open = false;
  const off = () => OFF[/^\W*(?:ANSWER\W+)?(OUTSIDE|LOOKUP)\b/i.exec(begin)?.[1]?.toUpperCase()];
  for await (const some of words) {
    if (open) {
      yield some;
      continue;
    }
    begin += some;
    if (begin.length < 18) continue;
    if (off()) return yield off()(title);
    open = true;
    yield begin;
  }
  if (!open && begin) yield off() ? off()(title) : begin;
}

module.exports = (db, ai) => {
  const router = express.Router();
  // Counting and keeping are nice to have. If the database is away, the answer still goes out.
  const quietly = (query) => query.catch((error) => console.error('Not counted:', error.message));

  router.post('/rate', async (req, res) => {
    await db.query('UPDATE ai_calls SET good = $1 WHERE id = $2 AND visitor = $3', [req.body?.good === true, uuid(req.body?.answer), req.visitor]);
    res.status(204).end();
  });

  // While somebody is writing. An empty answer means that there is nothing to suggest, and it is never an error:
  // a field that complains while you think would be worse than one that doesn't help.
  router.post('/finish', async (req, res) => {
    const { title, thoughts, begun } = req.body || {};
    const sentence = {
      title: text(title, 'The title', 120),
      thoughts: (Array.isArray(thoughts) ? thoughts : []).slice(-6).map((t) => ({ text: text(t?.text, 'A thought', 1000) })),
      begun: text(begun, 'The sentence', 300)
    };
    const answer = await ai.quick(finishing(sentence)).catch(() => '');
    res.json({ rest: restOf(sentence.begun, answer) });
  });

  router.post('/:job', async (req, res) => {
    const { job } = req.params;
    if (!JOBS.includes(job)) throw new HttpError(404, 'Not found');
    const input = read(req.body || {});
    if (job === 'ask') input.question = text(req.body.question, 'The question', 1000);
    if (job === 'recall') input.question = text(req.body.question, 'What you still know', 2000);
    if (!['ask', 'recognise', 'brief'].includes(job) && !input.thoughts.length && !input.solution)
      throw new HttpError(400, 'Write down at least one thought first');

    // Everybody asks the same about the example pages, and "Two Sum" is the same problem for everybody. Those answers are kept.
    const example = req.body.example === true || job === 'recognise';
    if (job === 'ask' && !example) input.earlier = await earlier(db, req.visitor, input, req.body.id && uuid(req.body.id));
    const talk = messages(job, input);
    const key = example && createHash('sha256').update(JSON.stringify(talk)).digest('hex');
    const kept = key && (await db.query('SELECT text, model FROM ai_answers WHERE key = $1', [key]).catch(() => ({ rows: [] }))).rows[0];

    const id = randomUUID();
    const begin = Date.now();
    const call = { model: kept?.model, first: 0, whole: '' };
    const count = (ok, usage = {}) =>
      quietly(
        db.query(
          'INSERT INTO ai_calls (id, visitor, job, model, first_ms, total_ms, read_tokens, wrote_tokens, ok) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
          [
            id,
            req.visitor,
            job,
            call.model,
            call.first,
            Date.now() - begin,
            usage.read ?? guess(talk.map((m) => m.content).join('')),
            usage.wrote ?? guess(call.whole),
            ok
          ]
        )
      );

    let answer;
    try {
      answer = kept ? { by: kept.model, words: [kept.text] } : await ai.open(talk, { careful: CAREFUL.includes(job) });
    } catch {
      count(false);
      // The messages go back, so that a browser with a model of its own can answer them itself.
      throw new HttpError(502, "The AI doesn't answer right now. Your notes are safe, try again in a minute.", 'AI_DOWN', { messages: talk });
    }
    call.model = answer.by;
    call.first = Date.now() - begin;
    res.set({
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no', // no proxy on the way may collect the words
      'x-answer': id,
      'x-answered-by': answer.by || 'kept',
      'x-looked-at': (input.earlier || []).map((e) => e.id).join(',')
    });
    try {
      for await (const words of job === 'ask' ? inZone(answer.words, input.title) : answer.words) {
        if (res.destroyed) return count(true, answer.usage);
        call.whole += words;
        res.write(words);
      }
      if (!kept) count(true, answer.usage);
      if (key && !kept && !/^\W*UNKNOWN/i.test(call.whole))
        quietly(db.query('INSERT INTO ai_answers (key, text, model) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [key, call.whole, answer.by]));
      res.end();
    } catch (error) {
      console.error('AI: the answer broke off:', error.message);
      count(false, answer.usage);
      res.destroy(); // so the browser sees a broken answer, and not a short one
    }
  });

  return router;
};
