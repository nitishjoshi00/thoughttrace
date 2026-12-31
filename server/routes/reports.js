// "Did you break the app?" Whoever did can say how, and it lands in my inbox.
// It goes into the database first and into the mail second. So a missing key or a mail service that is away costs time, but no report.
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { HttpError, uuid, text, maybeText } = require('../http');

const MAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

// The mail service is there, but it doesn't take this letter. Then the others must not wait behind it.
const refused = (error) => [400, 422].includes(error.status);

const letter = (r) => ({
  subject: `Somebody broke ThoughtTrace: ${r.words.replace(/\s+/g, ' ').slice(0, 60)}`,
  replyTo: r.mail || undefined,
  text: [
    r.words,
    r.mail ? `Answer to: ${r.mail}` : 'They left no address.',
    r.about && `What the app knew about it:\n${r.about}`,
    `Where: ${r.place || 'unknown'}\nWith: ${r.browser || 'unknown'}`
  ]
    .filter(Boolean)
    .join('\n\n')
});

module.exports = (db, mail, keyGenerator) => {
  const router = express.Router();

  // Everything that is still waiting leaves, the oldest first. One run at a time, or a mail would go out twice.
  let running = null;
  const mailOut = () =>
    (running ||= (async () => {
      if (!mail.on) return;
      const { rows } = await db.query('SELECT * FROM reports WHERE mailed_at IS NULL ORDER BY created_at LIMIT 20');
      for (const r of rows) {
        try {
          await mail.send(letter(r)).catch((error) => {
            if (!refused(error) || !r.mail) throw error;
            return mail.send({ ...letter(r), replyTo: undefined }); // mostly it is the address to answer to, and that is in the text too
          });
        } catch (error) {
          if (!refused(error)) throw error;
          console.error('This report waits for me to look at it:', r.id, error.message);
          continue;
        }
        await db.query('UPDATE reports SET mailed_at = now() WHERE id = $1', [r.id]);
      }
    })()
      .catch((error) => console.error('Reports are waiting:', error.message))
      .finally(() => (running = null)));

  const few = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    keyGenerator,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Five reports an hour are enough, even for you. Try again later' }
  });

  router.post('/reports', few, async (req, res) => {
    const body = req.body || {};
    if (body.website) return res.status(204).end(); // nobody can see this field, so only a robot fills it in
    const r = {
      id: uuid(body.id),
      words: text(body.words, 'What happened', 3000),
      mail: body.mail ? maybeText(body.mail, 'The address', 200) : null,
      about: body.about ? maybeText(body.about, 'The rest', 4000) : null,
      place: String(body.place || '').slice(0, 300),
      browser: String(req.get('user-agent') || '').slice(0, 300)
    };
    if (r.mail && !MAIL.test(r.mail)) throw new HttpError(400, "That doesn't look like a mail address");
    try {
      await db.query('INSERT INTO reports (id, words, mail, about, place, browser) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING', [
        r.id,
        r.words,
        r.mail,
        r.about,
        r.place,
        r.browser
      ]);
    } catch (error) {
      if (!mail.on) throw error;
      await mail.send(letter(r)); // no database, but the mail may still work
      return res.status(204).end();
    }
    await mailOut();
    res.status(204).end();
  });

  return { router, mailOut };
};
