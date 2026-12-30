const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { HttpError, visitor, onError } = require('./http');

// The database and the AI come from outside, so the tests can hand in a small database and an AI that answers at once.
function createApp({ db, ai, mail = { on: false }, origins = [], aiPerHour = 30 }) {
  const app = express();
  app.set('trust proxy', 1); // Render stands in front. Without this every visitor would share one rate limit
  app.use(helmet());
  app.use(cors({ origin: origins.length ? origins : '*', exposedHeaders: ['x-answer', 'x-answered-by', 'x-looked-at'] }));
  app.use(express.json({ limit: '256kb' }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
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

  const perHour = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: aiPerHour,
    skip: (req) => req.path === '/rate',
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: `The AI answers ${aiPerHour} times an hour for each visitor. Try again later.` }
  });
  const reports = require('./routes/reports')(db, mail);
  app.use(reports.router);
  reports.mailOut(); // what is still waiting from before the restart
  app.use(require('./routes/open')(db));
  app.use('/problems', visitor, require('./routes/problems')(db));
  app.use('/problems', visitor, require('./routes/thoughts')(db));
  app.use('/ai', visitor, perHour, require('./routes/ai')(db, ai));

  app.use(() => {
    throw new HttpError(404, 'Not found');
  });
  app.use(onError);
  return app;
}

module.exports = createApp;
