const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { ipKeyGenerator, rateLimit } = require('express-rate-limit');
const { budget } = require('./budget');
const { HttpError, visitor, onError } = require('./http');

// Who is asking? Render has several machines in front of the app, and req.ip is the address of one of them. Counting by that,
// all visitors of the world shared three counters. Cloudflare writes the real address into this header, also over a made-up one.
const address = (req) => ipKeyGenerator(req.get('cf-connecting-ip') || req.ip);

// The database and the AI come from outside, so the tests can hand in a small database and an AI that answers at once.
function createApp({ db, ai, mail = { on: false }, origins = [], aiPerHour = 30, aiPerAddress = aiPerHour * 6, bytesPerDay = 50e6, finishesPerHour = 240 }) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: origins.length ? origins : '*', exposedHeaders: ['x-answer', 'x-answered-by', 'x-looked-at', 'x-more'] }));
  // a talk of 60 long messages is the biggest thing that a page sends
  app.use(express.json({ limit: '512kb', verify: (req, res, body) => (req.size = body.length) }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
      keyGenerator: address,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Try again in a few minutes.' }
    })
  );

  app.get('/health', async (req, res) => {
    res.json({
      status: 'ok',
      version: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7),
      database: (await db.isUp()) ? 'up' : 'down',
      ai: ai.state(),
      mail: mail.on ? 'on' : 'no key'
    });
  });

  app.get('/providers', async (req, res) => {
    res.json(await ai.check());
  });

  // Counted by notebook, because a whole office can have one address. And by address too, because a new notebook costs nothing.
  const perHour = (limit, keyGenerator, error, counts = (path) => !['/rate', '/finish'].includes(path)) =>
    rateLimit({
      windowMs: 60 * 60 * 1000,
      limit,
      keyGenerator,
      skip: (req) => !counts(req.path),
      standardHeaders: true,
      legacyHeaders: false,
      message: { error }
    });
  const limits = [
    perHour(aiPerAddress, address, 'Too many people ask the AI from your network right now. Try again later.'),
    perHour(aiPerHour, (req) => req.visitor, `The AI answers ${aiPerHour} times an hour for each visitor. Try again later.`),
    // the ends of sentences are counted on their own, or ten minutes of writing would use up the questions of an hour
    perHour(finishesPerHour, address, 'Enough sentences for this hour', (path) => path === '/finish')
  ];
  const reports = require('./routes/reports')(db, mail, address);
  app.use(reports.router);
  reports.mailOut(); // what is still waiting from before the restart
  app.use(require('./routes/open')(db));
  app.use('/problems', visitor, budget({ bytes: bytesPerDay, ms: 24 * 60 * 60 * 1000, key: address }), require('./routes/problems')(db));
  app.use('/problems', visitor, require('./routes/thoughts')(db));
  app.use('/ai', visitor, limits, require('./routes/ai')(db, ai));

  app.use(() => {
    throw new HttpError(404, 'Not found');
  });
  app.use(onError);
  return app;
}

module.exports = createApp;
