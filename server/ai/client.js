const OpenAI = require('openai');
const prompt = require('./prompt');

const HOUR = 60 * 60 * 1000;

// Asks the models one after the other until one of them answers. A model is only an address, a key and a name.
function createAi(providers, makeClient = (p) => new OpenAI({ apiKey: p.key, baseURL: p.baseURL, timeout: 25000, maxRetries: 0 })) {
  const models = providers.map((p) => ({ ...p, client: makeClient(p), skipUntil: 0, problem: null }));
  let answering = null;

  // Opens the answer word by word. Changing to the next model is only possible before the first word, so that word is part of the attempt.
  async function open(messages, settings) {
    let last = new Error('There is no key for an AI provider');
    const awake = models.filter((m) => m.skipUntil < Date.now());
    for (const m of awake.length ? awake : models) {
      try {
        const stream = await m.client.chat.completions.create({ model: m.model, messages, stream: true, ...settings, ...m.extra });
        const words = answerOnly(pieces(stream)),
          first = await words.next();
        if (first.done) throw new Error('an empty answer');
        m.problem = null;
        answering = m.model;
        return {
          by: m.model,
          words: (async function* () {
            yield first.value;
            yield* words;
          })()
        };
      } catch (error) {
        last = error;
        m.problem = error.status || error.message;
        if ([400, 404, 410].includes(error.status)) m.skipUntil = Date.now() + HOUR; // it is gone, or it doesn't take our settings
        console.error(`AI: ${m.model} failed:`, error.message);
      }
    }
    answering = null;
    throw last;
  }

  return {
    // For /health: which model answered last, and what is wrong with the others.
    state: () => ({
      ready: models.length > 0,
      answering,
      failing: Object.fromEntries(models.filter((m) => m.problem).map((m) => [m.model, m.problem]))
    }),
    explain: (input) => open(prompt.explain(input), { max_tokens: 900, temperature: 0.4 }),
    ask: (input) => open(prompt.ask(input), { max_tokens: 700, temperature: 0.4 })
  };
}

async function* pieces(stream) {
  for await (const part of stream) {
    const text = part.choices?.[0]?.delta?.content;
    if (text) yield text;
  }
}

// Some models think out loud first, between <think> and </think>. That part is not for the reader.
async function* answerOnly(words) {
  let held = '',
    open = true;
  for await (const word of words) {
    if (!open) {
      yield word;
      continue;
    }
    held += word;
    const start = held.trimStart();
    if ('<think>'.startsWith(start.slice(0, 7))) {
      // it may be, or it is, such a part
      const end = held.indexOf('</think>');
      if (end < 0) continue;
      held = held.slice(end + 8);
    }
    held = held.trimStart();
    if (held) {
      yield held;
      held = '';
      open = false;
    }
  }
  if (held.trim() && !held.trimStart().startsWith('<think>')) yield held;
}

module.exports = { createAi };
