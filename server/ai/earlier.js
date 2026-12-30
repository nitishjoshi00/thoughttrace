// Before the AI answers, it may look at older pages of the same person. This finds the two that fit best.
// PostgreSQL turns every page into its word stems ("counted" and "counting" are both "count"), and we count how many two pages share.
// Long pages share a few words with everything ("one", "new", "every"), so the count is measured against the length of both.
// In the pages I tried, different things came out below 0.17 and the same idea above 0.4.
// This needs no extra service and no embeddings. What it can't do: see that "complement" and "what I still need" mean the same.
const FIND = `
WITH wanted AS (SELECT tsvector_to_array(to_tsvector('english', $3)) AS stems),
     pages AS (
       SELECT p.id, p.title, p.solution, string_agg(t.raw_thought, E'\\n' ORDER BY t.created_at) AS notes
         FROM problems p JOIN thoughts t ON t.problem_id = p.id
        WHERE p.visitor = $1 AND p.id <> $2 GROUP BY p.id),
     scored AS (
       SELECT id, title, solution, notes,
              tsvector_to_array(to_tsvector('english', concat_ws(' ', title, notes, solution))) AS stems FROM pages)
SELECT id, title, left(concat_ws(E'\\nResult: ', notes, solution), 900) AS text, shared
  FROM scored, wanted, LATERAL (SELECT count(*)::int AS shared FROM unnest(scored.stems) s WHERE s = ANY (wanted.stems)) c,
       LATERAL (SELECT shared / sqrt(cardinality(scored.stems) * cardinality(wanted.stems)) AS alike) d
 WHERE shared >= 3 AND alike >= 0.25
 ORDER BY alike DESC LIMIT 2`;

const NOBODY = '00000000-0000-0000-0000-000000000000';

async function earlier(db, visitor, input, id) {
  const words = [input.title, input.question, ...input.thoughts.slice(-6).map((t) => t.text)].join(' ');
  try {
    return (await db.query(FIND, [visitor, id || NOBODY, words])).rows;
  } catch (error) {
    console.error('No earlier pages:', error.message); // the answer is a little worse without them, but it comes
    return [];
  }
}

module.exports = { earlier };
