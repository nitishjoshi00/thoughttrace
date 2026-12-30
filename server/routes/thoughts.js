const express = require('express');
const { HttpError, uuid, uuidParam, text, kind, moment } = require('../http');

module.exports = (db) => {
  const router = express.Router();
  router.param('id', uuidParam);
  router.param('thoughtId', uuidParam);

  // Writes only if the problem belongs to this visitor. One statement, so nothing can happen between the check and the insert.
  router.post('/:id/thoughts', async (req, res) => {
    const { rows } = await db.query(
      `WITH mine AS (SELECT id FROM problems WHERE id = $2 AND visitor = $4),
            put AS (INSERT INTO thoughts (id, problem_id, raw_thought, kind, created_at) SELECT $1, id, $3, $5, $6 FROM mine ON CONFLICT (id) DO NOTHING RETURNING id)
       SELECT (SELECT COUNT(*) FROM mine)::int AS found, (SELECT COUNT(*) FROM put)::int AS added`,
      [uuid(req.body?.id), req.params.id, text(req.body?.raw_thought, 'The thought', 1000), req.visitor, kind(req.body?.kind), moment(req.body?.at)]
    );
    if (!rows[0].found) throw new HttpError(404, 'There is no such problem');
    res.status(rows[0].added ? 201 : 200).json({ id: req.body.id });
  });

  router.patch('/:id/thoughts/:thoughtId', async (req, res) => {
    const { rows } = await db.query(
      `UPDATE thoughts t SET raw_thought = $3, kind = $5 FROM problems p
        WHERE t.id = $2 AND t.problem_id = p.id AND p.id = $1 AND p.visitor = $4
       RETURNING t.id`,
      [req.params.id, req.params.thoughtId, text(req.body?.raw_thought, 'The thought', 1000), req.visitor, kind(req.body?.kind)]
    );
    if (!rows.length) throw new HttpError(404, 'There is no such thought');
    res.status(204).end();
  });

  router.delete('/:id/thoughts/:thoughtId', async (req, res) => {
    const { rows } = await db.query(
      `DELETE FROM thoughts t USING problems p
        WHERE t.id = $2 AND t.problem_id = p.id AND p.id = $1 AND p.visitor = $3 RETURNING t.id`,
      [req.params.id, req.params.thoughtId, req.visitor]
    );
    if (!rows.length) throw new HttpError(404, 'There is no such thought');
    res.status(204).end();
  });

  return router;
};
