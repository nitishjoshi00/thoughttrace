const express = require('express');
const { HttpError, text, maybeText, kind, difficulty } = require('../http');

const MOST_THOUGHTS = 60;

module.exports = (ai) => {
  const router = express.Router();

  // The page sends its notes along, so the AI also works while the database is away.
  const read = ({ title, topic, statement, thoughts, solution, cost, chat, ...body }) => {
    if (!Array.isArray(thoughts) || thoughts.length > MOST_THOUGHTS) throw new HttpError(400, `${MOST_THOUGHTS} thoughts at most`);
    return {
      title: text(title, 'The title', 120),
      difficulty: difficulty(body.difficulty),
      topic: text(topic, 'The topic', 60),
      thoughts: thoughts.map((t) => ({ text: text(t?.text, 'A thought', 1000), kind: kind(t?.kind) })),
      statement: statement && maybeText(statement, 'The task', 4000),
      solution: solution && maybeText(solution, 'The solution', 8000),
      cost: cost && maybeText(cost, 'The cost', 80),
      chat: (Array.isArray(chat) ? chat : []).slice(-10).map((m) => ({ who: m?.who === 'ai' ? 'ai' : 'you', text: text(m?.text, 'A message', 6000) }))
    };
  };

  // Sends the answer word by word, as plain text. The header says which model it was.
  const speak = async (res, start) => {
    let answer;
    try {
      answer = await start();
    } catch {
      throw new HttpError(502, "The AI doesn't answer right now. Your notes are safe, try again in a minute.", 'AI_DOWN');
    }
    res.set({ 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', 'x-answered-by': answer.by });
    try {
      for await (const words of answer.words) {
        if (res.destroyed) return;
        res.write(words);
      }
      res.end();
    } catch (error) {
      console.error('AI: the answer broke off:', error.message);
      res.destroy(); // so the browser sees a broken answer, and not a short one
    }
  };

  router.post('/explain', async (req, res) => {
    const input = read(req.body || {});
    if (!input.thoughts.length) throw new HttpError(400, 'Write down at least one thought first');
    await speak(res, () => ai.explain(input));
  });

  router.post('/ask', async (req, res) => {
    const input = { ...read(req.body || {}), question: text(req.body?.question, 'The question', 1000) };
    await speak(res, () => ai.ask(input));
  });

  return router;
};
