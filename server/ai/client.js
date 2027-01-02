const OpenAI = require('openai');
const { once } = require('../once');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const PATIENCE = 30 * 1000; // for the first word. The careful ones think for a while before they write
const NOT_FOR_TALKING = /guard|safe|embed|whisper|tts|orpheus|vision|image|rerank|code-?only/i;

// Asks one model after the other until one of them answers.
function createAi(
  providers,
  makeClient = (p) => new OpenAI({ apiKey: p.key, baseURL: p.baseURL, timeout: 25000, maxRetries: 0 }),
  patience = PATIENCE
) {
  const sources = providers.map((p) => ({
    ...p,
    models: p.models.map((m) => ({ ...m, skipUntil: 0 })),
    client: makeClient(p),
    skipUntil: 0,
    problem: null,
    looked: 0
  }));
  let answering = null;

  // Opens the answer word by word. Going on to the next model is only possible before the first word, so that word is part of the attempt.
  async function attempt(source, m, messages, { careful, ...settings }, longest = patience) {
    const stream = await source.client.chat.completions.create({
      model: m.model,
      messages,
      stream: true,
      ...settings,
      ...m.extra,
      ...(careful && m.careful)
    });
    const usage = {};
    const words = answerOnly(pieces(stream, usage));
    // Some accept the question and then never say anything. The timeout of the client ends with the first byte, so this one goes on.
    let timer;
    const silence = new Promise((_, no) => {
      timer = setTimeout(() => {
        stream.controller?.abort();
        no(new Error('no word came'));
      }, longest);
    });
    const first = await Promise.race([words.next(), silence]).finally(() => clearTimeout(timer));
    if (first.done) throw new Error('an empty answer');
    return {
      by: m.model,
      usage, // some providers send it with the last piece of the answer
      words: (async function* () {
        yield first.value;
        yield* words;
      })()
    };
  }

  // What an error says about the next hour. A refused key is a matter of the provider, a missing model only of the model.
  function learn(source, m, error) {
    source.problem = `${error.status || error.message}`;
    if (error.status === 401 || error.status === 403) source.skipUntil = Date.now() + 10 * MINUTE;
    else if ([400, 404, 410, 422].includes(error.status)) m.skipUntil = Date.now() + HOUR;
    else if (error.status === 429) m.skipUntil = Date.now() + Math.min(HOUR, (Number(error.headers?.get?.('retry-after')) || 60) * 1000);
    console.error(`AI: ${source.name}, ${m.model}:`, error.message);
  }

  // Every name we knew is gone. Ask the provider what it has today, at most once an hour.
  async function lookAround(source) {
    if (!source.pick || Date.now() - source.looked < HOUR) return;
    source.looked = Date.now();
    try {
      const { data } = await source.client.models.list();
      const known = source.models.map((m) => m.model);
      const fresh = data.map((m) => m.id).filter((id) => source.pick.test(id) && !NOT_FOR_TALKING.test(id) && !known.includes(id));
      source.models.push(...fresh.slice(0, 3).map((model) => ({ model, skipUntil: 0 })));
    } catch (error) {
      console.error(`AI: ${source.name} doesn't show its list:`, error.message);
    }
  }

  async function open(messages, settings = {}, from = sources) {
    let last = new Error('There is no key for an AI provider');
    for (const source of from) {
      if (source.skipUntil > Date.now()) continue;
      for (let i = 0; i < source.models.length && source.skipUntil <= Date.now(); i++) {
        const m = source.models[i];
        if (m.skipUntil <= Date.now()) {
          try {
            const answer = await attempt(source, m, messages, { max_tokens: 3000, temperature: 0.6, ...settings });
            source.problem = null;
            answering = `${source.name}, ${m.model.split('/').pop()}`;
            return answer;
          } catch (error) {
            last = error;
            learn(source, m, error);
          }
        }
        if (i === source.models.length - 1 && source.models.every((x) => x.skipUntil > Date.now())) await lookAround(source);
      }
    }
    answering = null;
    throw last;
  }

  // For the end of a sentence. Nobody waits for it, so if no quick model answers at once there is simply no suggestion.
  async function quick(messages) {
    for (const source of sources) {
      for (const m of source.models) {
        if (!m.quick || Math.max(m.skipUntil, source.skipUntil) > Date.now()) continue;
        try {
          const { words } = await attempt(source, m, messages, { max_tokens: 250, temperature: 0.2 }, 2000);
          let whole = '';
          for await (const word of words) whole += word;
          return whole;
        } catch (error) {
          if (error.status) learn(source, m, error); // slow once is no reason to avoid it for the real questions
        }
      }
    }
    return '';
  }

  // Asks every provider one small question, so that we know about a dead backup before we need it. Kept for six hours, because it costs answers.
  const check = once(async () => {
    const body = {};
    for (const source of sources) {
      const begin = Date.now();
      const before = answering;
      try {
        const answer = await open([{ role: 'user', content: 'Answer with one word: is water wet?' }], {}, [source]);
        for await (const word of answer.words) if (!word) break;
        body[source.name] = `${answer.by} answered in ${((Date.now() - begin) / 1000).toFixed(1)} s`;
      } catch (error) {
        body[source.name] = `no answer: ${error.status || error.message}`;
      }
      answering = before;
    }
    return body;
  }, 6 * HOUR);

  return {
    open,
    quick,
    check,
    // For /health: who answered last, and what is wrong with the others.
    state: () => ({
      ready: sources.length > 0,
      answering,
      failing: Object.fromEntries(sources.filter((s) => s.problem).map((s) => [s.name, s.problem]))
    })
  };
}

async function* pieces(stream, usage) {
  for await (const part of stream) {
    const count = part.usage || part.x_groq?.usage;
    if (count) Object.assign(usage, { read: count.prompt_tokens, wrote: count.completion_tokens });
    const text = part.choices?.[0]?.delta?.content;
    if (text) yield tidy(text);
  }
}

// Some models like signs that no keyboard has. They look strange in handwriting fonts and break when somebody copies them.
const tidy = (text) =>
  text
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/\s*[\u2014\u2015]\s*|\s+\u2013\s+/g, ', ')
    .replace(/[\u00a0\u202f\u2009]/g, ' ');

// Some models think out loud first, between <think> and </think>. That part is not for the reader.
async function* answerOnly(words) {
  let held = '';
  let started = false;
  for await (const word of words) {
    if (started) {
      yield word;
      continue;
    }
    held = (held + word).trimStart();
    if (!held) continue;
    if ('<think>'.startsWith(held.slice(0, 7))) {
      const end = held.indexOf('</think>');
      if (end < 0) continue; // it is still thinking, or we can't tell yet
      held = held.slice(end + 8).trimStart();
      if (!held) continue;
    }
    started = true;
    yield held;
  }
  if (!started && held && !held.startsWith('<think>')) yield held;
}

module.exports = { createAi };
