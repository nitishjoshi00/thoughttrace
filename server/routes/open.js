// What everybody may see: a page that its owner shares, and the numbers of the whole site.
const express = require('express');
const { HttpError, uuidParam } = require('../http');

module.exports = (db) => {
  const router = express.Router();
  router.param('share', uuidParam);

  // The talk with the AI and the practice interview stay private.
  router.get('/shared/:share', async (req, res) => {
    const { rows } = await db.query(
      `SELECT p.title, p.type, p.difficulty, p.topic, p.statement, p.brief, p.reconstruction, p.writeup, p.solution, p.cost, p.created_at,
              COALESCE(json_agg(json_build_object('id', t.id, 'raw_thought', t.raw_thought, 'kind', t.kind, 'at', t.created_at) ORDER BY t.created_at, t.id) FILTER (WHERE t.id IS NOT NULL), '[]') AS thoughts
         FROM problems p LEFT JOIN thoughts t ON t.problem_id = p.id WHERE p.share_id = $1 GROUP BY p.id`,
      [req.params.share]
    );
    if (!rows.length) throw new HttpError(404, 'This page is not shared any more');
    res.json(rows[0]);
  });

  let last = { at: 0 };
  router.get('/stats', async (req, res) => {
    if (Date.now() - last.at > 60000) {
      const { rows } = await db.query(
        `SELECT count(*)::int AS answers,
                count(*) FILTER (WHERE ok)::int AS ok,
                (percentile_cont(0.5) WITHIN GROUP (ORDER BY first_ms) FILTER (WHERE ok))::int AS first_ms,
                round(avg(read_tokens) FILTER (WHERE ok))::int AS read_tokens,
                round(avg(wrote_tokens) FILTER (WHERE ok))::int AS wrote_tokens,
                count(good)::int AS rated,
                count(*) FILTER (WHERE good)::int AS good,
                (SELECT count(*)::int FROM problems WHERE visitor IS NOT NULL) AS pages,
                (SELECT count(DISTINCT visitor)::int FROM problems) AS notebooks
           FROM ai_calls WHERE created_at > now() - interval '30 days'`
      );
      last = { at: Date.now(), body: rows[0] };
    }
    res.json(last.body);
  });

  return router;
};
