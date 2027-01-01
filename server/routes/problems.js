const express = require('express');
const { HttpError, uuid, uuidParam, text, maybeText, type, difficulty } = require('../http');

const AT_ONCE = 200;
const MOST_PAGES = 2000;

// A talk is a list of messages. An answer of the AI also knows its number in ai_calls, how it was rated, and which older pages it was given.
const talk = (v, name) => {
  if (!Array.isArray(v) || v.length > 60) throw new HttpError(400, `${name} has 60 messages at most`);
  return JSON.stringify(
    v.map((m) => ({
      who: m?.who === 'ai' ? 'ai' : 'you',
      text: text(m?.text, 'A message', 6000),
      ...(m.answer && { answer: uuid(m.answer) }),
      ...(typeof m.good === 'boolean' && { good: m.good }),
      ...(Array.isArray(m.used) && { used: m.used.slice(0, 2).map(uuid) })
    }))
  );
};
// What may be changed on a page, and what each value has to look like. The names are also the column names,
// so only these words can ever get into the SQL below.
const FIELDS = {
  type,
  share_id: (v) => (v === null ? null : uuid(v)),
  interview: (v) => talk(v, 'An interview'),
  writeup: (v) => maybeText(v, 'The text', 8000),
  title: (v) => text(v, 'The title', 120),
  topic: (v) => text(v, 'The topic', 60),
  difficulty,
  statement: (v) => maybeText(v, 'The task', 4000),
  brief: (v) => maybeText(v, 'The summary', 2000),
  reconstruction: (v) => maybeText(v, 'The explanation', 8000),
  solution: (v) => maybeText(v, 'The solution', 8000),
  cost: (v) => maybeText(v, 'The cost', 200),
  pinned: (v) => v === true,
  review_step: (v) => Math.min(9, Math.max(0, Math.trunc(Number(v)) || 0)),
  review_at: (v) => {
    if (v === null) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'That is not a date');
    return d;
  },
  chat: (v) => talk(v, 'A talk')
};

module.exports = (db) => {
  const router = express.Router();
  router.param('id', uuidParam);

  // The notebook, each problem with its thoughts in the order they came. The newest 200 first, and `x-more` says that there are others.
  // The next request names the last one it got. That stays right while new pages are written, which counting ("skip 200") would not.
  router.get('/', async (req, res) => {
    const last = req.query.after ? uuid(req.query.after) : null;
    const { rows } = await db.query(
      `SELECT p.id, p.title, p.difficulty, p.topic, p.type, p.reconstruction, p.writeup, p.interview, p.share_id, p.statement, p.brief, p.solution, p.cost, p.pinned, p.chat, p.review_at, p.review_step, p.created_at, t.thoughts
         FROM (SELECT * FROM problems
                WHERE visitor = $1 AND ($2::uuid IS NULL OR (created_at, id) < (SELECT created_at, id FROM problems WHERE id = $2 AND visitor = $1))
                ORDER BY created_at DESC, id DESC LIMIT $3) p
         CROSS JOIN LATERAL (
              SELECT COALESCE(json_agg(json_build_object('id', id, 'raw_thought', raw_thought, 'kind', kind, 'at', created_at) ORDER BY created_at, id), '[]') AS thoughts
                FROM thoughts WHERE problem_id = p.id) t
        ORDER BY p.created_at DESC, p.id DESC`,
      [req.visitor, last, AT_ONCE + 1] // one more than we send, to see if there is one
    );
    if (rows.length > AT_ONCE) res.set('x-more', 'yes');
    res.json(rows.slice(0, AT_ONCE));
  });

  // The browser chooses the id. If the answer gets lost and it sends the same problem again, there is still only one.
  router.post('/', async (req, res) => {
    const { title, topic } = req.body || {};
    const { rows } = await db.query(
      `WITH room AS (SELECT count(*) < $7 AS free FROM problems WHERE visitor = $5),
            put AS (INSERT INTO problems (id, title, difficulty, topic, visitor, type) SELECT $1, $2, $3, $4, $5, $6 FROM room WHERE free
                    ON CONFLICT (id) DO NOTHING RETURNING id)
       SELECT EXISTS (SELECT 1 FROM put) AS added, EXISTS (SELECT 1 FROM problems WHERE id = $1 AND visitor = $5) AS there`,
      [
        uuid(req.body?.id),
        text(title, 'The title', 120),
        difficulty(req.body?.difficulty),
        text(topic, 'The topic', 60),
        req.visitor,
        type(req.body?.type),
        MOST_PAGES
      ]
    );
    if (!rows[0].added && !rows[0].there) throw new HttpError(409, `A notebook has room for ${MOST_PAGES} pages. Delete some old ones first`);
    res.status(rows[0].added ? 201 : 200).json({ id: req.body.id });
  });

  // Everything of this visitor, for good. The counted answers stay, but they no longer say whose they were.
  router.delete('/', async (req, res) => {
    await db.query('DELETE FROM problems WHERE visitor = $1', [req.visitor]);
    await db.query('UPDATE ai_calls SET visitor = NULL WHERE visitor = $1', [req.visitor]);
    res.status(204).end();
  });

  router.patch('/:id', async (req, res) => {
    const names = Object.keys(req.body || {}).filter((name) => Object.hasOwn(FIELDS, name));
    if (!names.length) throw new HttpError(400, 'There is nothing to change');
    const values = names.map((name) => FIELDS[name](req.body[name]));
    const { rows } = await db.query(
      `UPDATE problems SET ${names.map((name, i) => `${name} = $${i + 3}`).join(', ')} WHERE id = $1 AND visitor = $2 RETURNING id`,
      [req.params.id, req.visitor, ...values]
    );
    if (!rows.length) throw new HttpError(404, 'There is no such problem');
    res.status(204).end();
  });

  router.delete('/:id', async (req, res) => {
    const { rows } = await db.query('DELETE FROM problems WHERE id = $1 AND visitor = $2 RETURNING id', [req.params.id, req.visitor]);
    if (!rows.length) throw new HttpError(404, 'There is no such problem');
    res.status(204).end();
  });

  return router;
};
