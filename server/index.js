const createApp = require('./app');
const { port, origins, providers } = require('./config');
const { connect } = require('./db');
const { createAi } = require('./ai/client');

createApp({ db: connect(), ai: createAi(providers), origins }).listen(port, () => {
  console.log(`ThoughtTrace API on port ${port}, AI: ${providers.map((p) => p.model).join(', then ') || 'no key'}`);
});
