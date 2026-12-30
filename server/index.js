const createApp = require('./app');
const { port, origins, providers, mail } = require('./config');
const { connect } = require('./db');
const { createAi } = require('./ai/client');
const { createMail } = require('./mail');

createApp({ db: connect(), ai: createAi(providers), mail: createMail(mail), origins }).listen(port, () => {
  console.log(`ThoughtTrace API on port ${port}, AI: ${providers.map((p) => p.name).join(', then ') || 'no key'}`);
});
