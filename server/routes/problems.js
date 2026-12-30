const express = require('express');
const { HttpError, uuid, uuidParam, text, maybeText, difficulty } = require('../http');

// What may be changed on a page, and what each value has to look like. The names are also the column names,
// so only these words can ever get into the SQL below.
const FIELDS = {
  title: (v) => text(v, 'The title', 120),
  topic: (v) => text(v, 'The topic', 60),
  difficulty,
  statement: (v) => maybeText(v, 'The task', 4000),
  reconstruction: (v) => maybeText(v, 'The explanation', 8000),
  solution: (v) => maybeText(v, 'The solution', 8000),
  cost: (v) => maybeText(v, 'The cost', 80),
  pinned: (v) => v === true,
  review_step: (v) => Math.min(9, Math.max(0, Math.trunc(Number(v)) || 0)),
  review_at: (v) => {
    if (v === null) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'That is not a date');
    return d;
  },
  chat: (v) => {
    if (!Array.isArray(v) || v.length > 60) throw new HttpError(400, 'A talk has 60 messages at most');
    return JSON.stringify(v.map((m) => ({ who: m?.who === 'ai' ? 'ai' : 'you', text: text(m?.text, 'A message', 6000) })));
  }
};

module.exports = (db) => {
  const router = express.Router();
  router.param('id', uuidParam);

  // The whole notebook in one request, each problem with its thoughts in the order they came.
  router.get('/', async (req, res) => {
    const { rows } = await db.query(
      `SELECT p.id, p.title, p.difficulty, p.topic, p.reconstruction, p.statement, p.solution, p.cost, p.pinned, p.chat, p.review_at, p.review_step, p.created_at,
              COALESCE(json_agg(json_build_object('id', t.id, 'raw_thought', t.raw_thought, 'kind', t.kind, 'at', t.created_at) ORDER BY t.created_at, t.id) FILTER (WHERE t.id IS NOT NULL), '[]') AS thoughts
         FROM problems p LEFT JOIN thoughts t ON t.problem_id = p.id
        WHERE p.visitor = $1 GROUP BY p.id ORDER BY p.created_at DESC LIMIT 200`,
      [req.visitor]
    );
    res.json(rows);
  });

  // The browser chooses the id. If the answer gets lost and it sends the same problem again, there is still only one.
  router.post('/', async (req, res) => {
    const { title, topic } = req.body || {};
    const { rows } = await db.query(
      `INSERT INTO problems (id, title, difficulty, topic, visitor) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING RETURNING id`,
      [uuid(req.body?.id), text(title, 'The title', 120), difficulty(req.body?.difficulty), text(topic, 'The topic', 60), req.visitor]
    );
    res.status(rows.length ? 201 : 200).json({ id: req.body.id });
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
