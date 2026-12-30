// The notebook of this visitor. Everything is written into the browser first and shown at once.
// Each change also goes into an outbox, and leaves for the server as soon as that is awake. So nothing
// waits for a sleeping server, and nothing gets lost when the database is away. The ids are made here,
// so sending the same change twice does no harm.
import { request, stream } from './api';

const KEY = 'tt-notebook';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const isId = (v) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v || '');
const now = () => new Date().toISOString();

// A private link (#notebook=...) opens the same notebook on another device.
const invited = new URLSearchParams(location.hash.slice(1)).get('notebook');
const saved = read();
if (invited) history.replaceState(null, '', location.pathname);
const start = isId(invited) && invited !== saved.visitor ? { visitor: invited } : saved;

let state = {
  visitor: start.visitor || crypto.randomUUID(),
  problems: start.problems || [],
  outbox: start.outbox || [],
  server: 'waking', // or: awake, no database, away
  live: {}, // what the AI is writing right now, by page
  tried: {}, // talks on the example pages, which are never saved
  toast: null // a short message at the bottom, sometimes with an undo
};
const listeners = new Set();
const show = (change) => {
  state = { ...state, ...change };
  listeners.forEach((f) => f());
};
const save = (change) => {
  show(change);
  try {
    localStorage.setItem(KEY, JSON.stringify({ visitor: state.visitor, problems: state.problems, outbox: state.outbox }));
  } catch {
    /* full or private: the notebook then lives as long as the page */
  }
};
export const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const snapshot = () => state;

/* ---------- the outbox ---------- */
let sending = false;
let tries = 0;
let timer = 0;
const sendIn = (ms) => {
  clearTimeout(timer);
  timer = setTimeout(send, ms);
};

async function send() {
  if (sending) return;
  sending = true;
  clearTimeout(timer);
  try {
    while (state.outbox.length) {
      const { method, path, body } = state.outbox[0];
      try {
        await request(state.visitor, method, path, body);
      } catch (error) {
        if (error.later) throw error; // it stays in the outbox
        if (error.status !== 404) toast(error.message); // the server will never take this one. A 404 means that it is gone already
      }
      save({ outbox: state.outbox.slice(1) });
    }
    if (state.server !== 'awake') await pull(); // the first contact: from now on the server knows best
    show({ server: 'awake' });
    tries = 0;
  } catch (error) {
    show({ server: error.code === 'DATABASE_DOWN' ? 'no database' : 'away' });
    sendIn(Math.min(60000, 2000 * 2 ** tries++));
  } finally {
    sending = false;
  }
}

async function pull() {
  const problems = await request(state.visitor, 'GET', '/problems');
  if (!state.outbox.length && !bin) save({ problems });
}

// Typing in a long field changes the same page many times a second. Those changes wait for each other and leave as one.
function write(problems, call) {
  const last = state.outbox.at(-1);
  const waiting = last?.method === 'PATCH' && call.method === 'PATCH' && last.path === call.path && !(sending && state.outbox.length === 1);
  const outbox = waiting ? [...state.outbox.slice(0, -1), { ...last, body: { ...last.body, ...call.body } }] : [...state.outbox, call];
  save({ problems, outbox });
  sendIn(call.method === 'PATCH' ? 1200 : 0);
}
const change = (id, f) => state.problems.map((p) => (p.id === id ? f(p) : p));

/* ---------- messages and undo ---------- */
let toastTimer = 0;
export function toast(text, undo) {
  clearTimeout(toastTimer);
  show({ toast: { text, undo } });
  toastTimer = setTimeout(() => show({ toast: null }), undo ? 7000 : 4000);
}

// Something deleted lies in the bin for seven seconds. Only then the server hears about it.
let bin = null;
let binTimer = 0;
function empty() {
  if (!bin) return;
  const { call } = bin;
  bin = null;
  clearTimeout(binTimer);
  write(state.problems, call);
}
function throwAway(text, problems, call, restore) {
  empty();
  bin = { call };
  save({ problems });
  binTimer = setTimeout(empty, 7000);
  toast(text, () => {
    clearTimeout(binTimer);
    bin = null;
    save({ problems: restore() });
    show({ toast: null });
  });
}
const putBack = (list, i, item) => [...list.slice(0, i), item, ...list.slice(i)];

/* ---------- what the pages can do ---------- */
export const NEW = 'New page';

export function addProblem({ title = NEW, statement = '' } = {}) {
  const old = title === NEW && state.problems.find((p) => p.title === NEW && !p.thoughts.length && !p.chat && !p.statement);
  if (old) return old.id; // no pile of empty pages
  const problem = {
    id: crypto.randomUUID(),
    title: title.trim().slice(0, 120),
    difficulty: 'Medium',
    topic: 'No topic',
    created_at: now(),
    thoughts: []
  };
  write([problem, ...state.problems], {
    method: 'POST',
    path: '/problems',
    body: { id: problem.id, title: problem.title, difficulty: problem.difficulty, topic: problem.topic }
  });
  if (statement) updateProblem(problem.id, { statement });
  return problem.id;
}
export function updateProblem(id, fields) {
  write(
    change(id, (p) => ({ ...p, ...fields })),
    { method: 'PATCH', path: `/problems/${id}`, body: fields }
  );
}
export function removeProblem(id) {
  const i = state.problems.findIndex((p) => p.id === id);
  const problem = state.problems[i];
  throwAway(
    `"${problem.title}" is deleted.`,
    state.problems.filter((p) => p.id !== id),
    { method: 'DELETE', path: `/problems/${id}` },
    () => putBack(state.problems, i, problem)
  );
}
export function addThought(id, text, kind = 'idea') {
  const thought = { id: crypto.randomUUID(), raw_thought: text.trim().slice(0, 1000), kind, at: now() };
  write(
    change(id, (p) => ({ ...p, thoughts: [...p.thoughts, thought] })),
    { method: 'POST', path: `/problems/${id}/thoughts`, body: thought }
  );
}
export function editThought(id, thought, fields) {
  const next = { ...thought, ...fields };
  write(
    change(id, (p) => ({ ...p, thoughts: p.thoughts.map((t) => (t.id === thought.id ? next : t)) })),
    { method: 'PATCH', path: `/problems/${id}/thoughts/${thought.id}`, body: { raw_thought: next.raw_thought, kind: next.kind } }
  );
}
export function removeThought(id, thought) {
  const i = state.problems.find((p) => p.id === id).thoughts.findIndex((t) => t.id === thought.id);
  throwAway(
    'The thought is deleted.',
    change(id, (p) => ({ ...p, thoughts: p.thoughts.filter((t) => t.id !== thought.id) })),
    { method: 'DELETE', path: `/problems/${id}/thoughts/${thought.id}` },
    () => change(id, (p) => ({ ...p, thoughts: putBack(p.thoughts, i, thought) }))
  );
}

/* ---------- coming back to a page ---------- */
// Each time you still knew it, the next look is further away. If not, it starts again tomorrow.
const DAYS = [1, 3, 7, 16, 35, 90];
export const nextIn = (step) => DAYS[Math.min(step, DAYS.length - 1)];
export function review(id, step) {
  updateProblem(id, { review_step: step, review_at: new Date(Date.now() + nextIn(step) * 864e5).toISOString() });
}
export const isDue = (p) => !!p.review_at && new Date(p.review_at) <= new Date();

/* ---------- the AI ---------- */
const stops = {};
// The page travels with the question, so this also works while the database is away. The answer goes on when you leave the page.
async function live(problem, what, body, done) {
  const key = `${problem.id}/${what}`;
  if (state.live[key]?.busy) return;
  const put = (part) => show({ live: { ...state.live, [key]: { ...state.live[key], ...part } } });
  put({ busy: true, since: Date.now(), text: '', error: '', question: body.question });
  stops[key] = new AbortController();
  const { title, difficulty, topic, statement, solution, cost } = problem;
  const thoughts = problem.thoughts.slice(-60).map((t) => ({ text: t.raw_thought, kind: t.kind }));
  try {
    const text = await stream(
      state.visitor,
      `/ai/${what}`,
      { title, difficulty, topic, statement, solution, cost, thoughts, ...body },
      (sofar) => put({ text: sofar }),
      stops[key].signal
    );
    if (text) done(text);
    put({ busy: false, text: '', question: undefined });
  } catch (error) {
    put({ busy: false, text: '', error: stops[key].signal.aborted ? '' : error.message });
  }
}
export const stopAi = (id, what) => stops[`${id}/${what}`]?.abort();
export const talkOf = (book, problem) => (problem.example ? book.tried[problem.id] : problem.chat) || [];

export function explain(problem) {
  return live(problem, 'explain', {}, (reconstruction) => updateProblem(problem.id, { reconstruction }));
}
export function ask(problem, question) {
  const before = talkOf(state, problem);
  return live(problem, 'ask', { question, chat: before.slice(-10) }, (text) => {
    const chat = [...talkOf(state, problem), { who: 'you', text: question }, { who: 'ai', text: text.slice(0, 6000) }].slice(-60);
    if (problem.example) show({ tried: { ...state.tried, [problem.id]: chat } });
    else updateProblem(problem.id, { chat });
  });
}
export const clearTalk = (problem) =>
  problem.example ? show({ tried: { ...state.tried, [problem.id]: [] } }) : updateProblem(problem.id, { chat: [] });

export const link = () => `${location.origin}/#notebook=${state.visitor}`;

send();
addEventListener('online', () => {
  tries = 0;
  send();
});
addEventListener('pagehide', empty);
// Back from another tab or another device: see what is new.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.server === 'awake' && !state.outbox.length && !sending) pull().catch(() => {});
});
