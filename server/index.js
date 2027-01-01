const createApp = require('./app');
const { port, origins, providers, mail } = require('./config');
const { connect } = require('./db');
const { createAi } = require('./ai/client');
const { createMail } = require('./mail');

const db = connect();
const server = createApp({ db, ai: createAi(providers), mail: createMail(mail), origins }).listen(port, () => {
  console.log(`ThoughtTrace API on port ${port}, AI: ${providers.map((p) => p.name).join(', then ') || 'no key'}`);
});

// A new version is on its way and this server has to go. New requests go to the next one, and an answer that the AI is
// writing right now may finish. Render waits for 30 seconds before it pulls the plug.
const leave = () => {
  server.close(() => db.end().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 25000).unref();
};
process.once('SIGTERM', leave);
process.once('SIGINT', leave);
