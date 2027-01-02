// The notebook of this visitor. Everything is written into the browser first and shown at once.
// Each change also goes into an outbox, and leaves for the server as soon as that is awake. So nothing
// waits for a sleeping server, and nothing gets lost when the database is away. The ids are made here,
// so sending the same change twice does no harm.
import { notebook, request, stream } from './api.js';
import { askBrowser } from './browserAi.js';
import { ANSWERS, FORGOT } from './answers.js';
import { firstLink, isCut, isQuestion, parts } from './words.js';

const KEY = 'tt-notebook';
const BEFORE = 'tt-notebooks-before'; // others that were open in this browser
const read = (key = KEY) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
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
const another = isId(invited) && saved.visitor && invited !== saved.visitor;
const start = isId(invited) && invited !== saved.visitor ? { visitor: invited } : saved;

// One damaged page may not take the whole notebook down.
const list = (v) => (Array.isArray(v) ? v : []);
const whole = (p) => ({ ...p, thoughts: list(p.thoughts).filter((t) => typeof t?.raw_thought === 'string') });

const TAB = crypto.randomUUID(); // whose turn it is to send a change, when two tabs show the same notebook

let state = {
  visitor: start.visitor || crypto.randomUUID(),
  problems: list(start.problems)
    .filter((p) => p?.id && typeof p.title === 'string')
    .map(whole),
  outbox: list(start.outbox).map((call) => ({ ...call, tab: TAB })), // also what a closed tab left behind
  before: list(read(BEFORE).all),
  server: 'waking', // or: awake, no database, away
  live: {}, // what the AI is writing right now, by page
  tried: {}, // talks on the example pages, which are never saved
  recalled: {}, // what somebody still knew of a page, and what the AI said to it
  known: {}, // which problem the AI thinks you mean, until you say yes or no
  report: null, // "Did you break the app?" is open, and this is what the app already knows about it
  toast: null // a short message at the bottom, sometimes with an undo
};
// From here on those changes belong to this tab, and that has to be written down. Otherwise they stay in the browser under the
// name of the closed one, go out again at every start, and one day an old draft overwrites a newer one.
if (state.outbox.length) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ visitor: state.visitor, problems: state.problems, outbox: state.outbox }));
  } catch {
    /* full or private */
  }
}
const listeners = new Set();
const show = (change) => {
  state = { ...state, ...change };
  listeners.forEach((f) => f());
};
const save = (change) => {
  show(change);
  try {
    const there = read();
    const others = there.visitor === state.visitor ? list(there.outbox).filter((call) => call.tab && call.tab !== TAB) : [];
    localStorage.setItem(KEY, JSON.stringify({ visitor: state.visitor, problems: state.problems, outbox: [...others, ...state.outbox] }));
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
let edits = 0; // how often something was written here. An older answer of the server must not undo it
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
    do {
      while (state.outbox.length) {
        const [first] = state.outbox;
        try {
          await request(state.visitor, first.method, first.path, first.body);
        } catch (error) {
          if (error.later) throw error; // it stays in the outbox
          if (error.status !== 404) toast(error.message); // the server will never take this one. A 404 means that it is gone already
        }
        if (state.outbox[0] === first) save({ outbox: state.outbox.slice(1) }); // if not, another notebook was opened meanwhile
      }
    } while (state.server !== 'awake' && !(await pull())); // the first contact: from now on the server knows best
    show({ server: 'awake' });
    tries = 0;
  } catch (error) {
    show({ server: error.code === 'DATABASE_DOWN' ? 'no database' : 'away' });
    sendIn(Math.min(60000, 2000 * 2 ** tries++));
  } finally {
    sending = false;
  }
}

/** Says whether the answer was still fresh when it arrived. */
async function pull() {
  const { visitor } = state;
  const before = edits;
  const problems = await notebook(visitor);
  if (state.visitor !== visitor || state.outbox.length || edits !== before) return false;
  if (!bin) save({ problems });
  return true;
}

// Typing in a long field changes the same page many times a second. Those changes wait for each other and leave as one.
function write(problems, call) {
  edits++;
  const last = state.outbox.at(-1);
  const waiting = last?.method === 'PATCH' && call.method === 'PATCH' && last.path === call.path && !(sending && state.outbox.length === 1);
  const outbox = waiting
    ? [...state.outbox.slice(0, -1), { ...last, body: { ...last.body, ...call.body } }]
    : [...state.outbox, { ...call, tab: TAB }];
  save({ problems, outbox });
  sendIn(call.method === 'PATCH' && !('share_id' in call.body) ? 1200 : 0); // a link has to work when it is opened, and stop when it is taken back
}
const change = (id, f) => state.problems.map((p) => (p.id === id ? f(p) : p));

/* ---------- messages and undo ---------- */
let toastTimer = 0;
export function toast(text, undo) {
  clearTimeout(toastTimer);
  show({ toast: { text, undo } });
  toastTimer = setTimeout(() => show({ toast: null }), undo ? 7000 : 4000);
}

/** Copying can be forbidden, or the browser doesn't know how. Then a short text is shown to copy by hand. */
export async function copy(text, said) {
  try {
    await navigator.clipboard.writeText(text);
    toast(said);
    return true;
  } catch {
    if (text.length < 300) prompt('Copy this', text);
    else toast("Your browser doesn't let me copy that. Mark the text and copy it by hand.");
    return false;
  }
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

/** A new page in which nobody has written anything yet. It gets into the lists with its first word. */
export const isEmpty = (p) =>
  p.title === NEW &&
  !p.pinned &&
  ![p.thoughts, p.chat, p.interview].some((list) => list?.length) &&
  !['statement', 'brief', 'solution', 'cost', 'reconstruction', 'writeup'].some((field) => p[field]);

export function addProblem({ title = NEW, statement = '', type = 'learn' } = {}) {
  const old = title === NEW && state.problems.find(isEmpty);
  if (old) return old.id; // no pile of empty pages
  const problem = {
    id: crypto.randomUUID(),
    title: title.trim().slice(0, 120),
    type,
    difficulty: 'Medium',
    topic: 'No topic',
    created_at: now(),
    thoughts: []
  };
  write([problem, ...state.problems], {
    method: 'POST',
    path: '/problems',
    body: { id: problem.id, title: problem.title, type, difficulty: problem.difficulty, topic: problem.topic }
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
/** Several at once. Each gets a moment of its own, because the server puts them in order by that. */
export function addThoughts(id, texts) {
  const begin = Date.now();
  texts.forEach((text, i) => addThought(id, text, text.endsWith('?') ? 'question' : 'idea', new Date(begin + i).toISOString()));
}
export function addThought(id, text, kind = 'idea', at = now()) {
  const thought = { id: crypto.randomUUID(), raw_thought: text.trim().slice(0, 1000), kind, at };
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
// One job of the AI, see server/ai/prompt.js. `place` is where the answer appears. The page travels with it, so this also works while the database is away.
// It goes on when you leave the page. If no model on the server answers, the browser may have one of its own.
async function live(problem, job, body, done, place = job) {
  const key = `${problem.id}/${place}`;
  if (state.live[key]?.busy) return;
  const put = (part) => show({ live: { ...state.live, [key]: { ...state.live[key], ...part } } });
  put({ busy: true, since: Date.now(), text: '', error: '', question: body.question });
  const stop = (stops[key] = new AbortController());
  const { signal } = stop;
  const onText = (text) => put({ text });
  const { type, title, difficulty, topic, statement, brief, solution, cost } = problem;
  const thoughts = problem.thoughts.slice(-60).map((t) => ({ text: t.raw_thought, kind: t.kind }));
  const page = {
    type,
    title,
    difficulty,
    topic,
    statement,
    brief,
    solution,
    cost,
    thoughts,
    ...(problem.shared || (problem.example ? { example: true } : { id: problem.id }))
  };
  try {
    const result = await stream(state.visitor, `/ai/${job}`, { ...page, ...body }, onText, signal).catch(async (error) => {
      const text = error.code === 'AI_DOWN' && (await askBrowser(error.messages, onText, signal).catch(() => null));
      if (!text) throw error;
      return { text };
    });
    if (result.text && !stop.forget) done(result);
    put({ busy: false, text: '', question: undefined });
  } catch (error) {
    put(signal.aborted ? { busy: false, text: '', question: undefined } : { busy: false, text: '', error: error.message });
  }
}
/** Ends an answer early. What is there already stays, unless nobody wants it any more. */
export function stopAi(id, job, forget = false) {
  const stop = stops[`${id}/${job}`];
  if (!stop) return;
  stop.forget = forget;
  stop.abort();
}

// A talk belongs to the page. On an example or on somebody else's page it only lives as long as the tab.
export const talkOf = (book, problem, field = 'chat') => (problem.example ? book.tried[`${problem.id}/${field}`] : problem[field]) || [];
function setTalk(problem, field, talk) {
  if (problem.example) show({ tried: { ...state.tried, [`${problem.id}/${field}`]: talk } });
  else updateProblem(problem.id, { [field]: talk.slice(-60) });
}
export const clearTalk = (problem, field = 'chat') => setTalk(problem, field, []);

export function explain(problem) {
  return live(problem, 'explain', {}, ({ text }) => updateProblem(problem.id, { reconstruction: text.slice(0, 8000) }));
}
export function writeUp(problem) {
  return live(problem, 'writeup', {}, ({ text }) => updateProblem(problem.id, { writeup: text.slice(0, 8000) }));
}
const says = ({ text, answer, used }) => ({ who: 'ai', text: text.slice(0, 6000), ...(answer && { answer }), ...(used && { used }) });
// The examples have their answers with them. So they come at once, and they come every time.
export const written = (problem, what) => (!problem.shared && ANSWERS[problem.id]?.[what]) || null;
const fromSaved = (problem, question) => {
  const text = written(problem, question);
  if (text) setTalk(problem, 'chat', [...talkOf(state, problem), { who: 'you', text: question }, { who: 'ai', text, saved: true }]);
  return !!text;
};
export function ask(problem, question) {
  if (fromSaved(problem, question)) return;
  const bare = talkOf(state, problem).slice(-10);
  return live(problem, 'ask', { question, chat: bare }, (result) => {
    setTalk(problem, 'chat', [...talkOf(state, problem), { who: 'you', text: question }, says(result)]);
  });
}
/** For somebody who learned this once and has forgotten it. The answer uses their own notes, and lands in the talk. */
export function remind(problem) {
  if (fromSaved(problem, FORGOT)) return;
  const done = (result) => setTalk(problem, 'chat', [...talkOf(state, problem), { who: 'you', text: FORGOT }, says(result)]);
  return live(problem, 'remind', { question: FORGOT }, done, 'ask');
}

/** Somebody says what they still know, and the AI holds it against the page. Only for now, the notes stay as they were. */
export function compare(problem, said) {
  show({ recalled: { ...state.recalled, [problem.id]: { said } } });
  return live(problem, 'recall', { question: said }, ({ text }) => show({ recalled: { ...state.recalled, [problem.id]: { said, text } } }));
}
export const forgetRecall = (id) => {
  stopAi(id, 'recall', true);
  show({ recalled: { ...state.recalled, [id]: undefined } });
};

/* Somebody often knows only the name of a problem, or has a link. Then the AI says which one it thinks it is, and they say yes or no. */
const onlyAName = (p) =>
  ['learn', 'code'].includes(p.type) &&
  p.title !== NEW &&
  !isQuestion(p.title, p.type) &&
  !p.thoughts.length &&
  !p.solution &&
  !p.brief &&
  (!p.statement || p.statement.trim() === firstLink(p.statement));
const setKnown = (id, known) => show({ known: { ...state.known, [id]: known } });
export function recognise(problem) {
  const name = problem.title;
  if (problem.example || !onlyAName(problem) || state.known[problem.id]?.name === name) return;
  setKnown(problem.id, { name });
  live(problem, 'recognise', {}, ({ text }) => {
    const [title, ...rest] = text.trim().split('\n');
    const task = rest.join('\n').trim();
    setKnown(problem.id, parts(task).length > 1 ? { name, title: title.replace(/^[#*\s]+|[*\s]+$/g, '').slice(0, 120), task } : { name, none: true });
  });
}
export function thatsIt(problem, yes) {
  const { name, title, task } = state.known[problem.id];
  setKnown(problem.id, { name });
  if (yes) updateProblem(problem.id, { type: 'code', title, brief: task.slice(0, 2000) });
}

/** The problem in easy words, for the card behind the title. If there is too little to go by, the AI says so instead of guessing. */
export function brief(problem) {
  const known = { ...state.known[problem.id], unclear: false };
  setKnown(problem.id, known);
  // Without the notes and the solution, so that the card can't give away how it is solved.
  return live(problem, 'brief', { thoughts: [], solution: undefined, cost: undefined }, ({ text }) => {
    if (state.problems.find((p) => p.id === problem.id)?.title !== problem.title) return; // it got another name meanwhile
    const found = parts(text);
    const title = found.find((p) => p.name === 'title')?.text;
    const rest = text.replace(/^.*TITLE:.*\n?/im, '').trim();
    // a pasted description has no name yet, only its first words
    if (found.length > 1)
      updateProblem(problem.id, { brief: rest.slice(0, 2000), ...(title && isCut(problem.title) && { title: title.slice(0, 120) }) });
    else setKnown(problem.id, { ...known, unclear: true });
  });
}

/** An example has a finished interview, so that you can see what you are in for. */
export const showInterview = (problem) => setTalk(problem, 'interview', written(problem, 'interview'));
/** The next step of the practice interview. Without an answer it begins. */
export function interview(problem, answer) {
  const talk = [...talkOf(state, problem, 'interview'), ...(answer ? [{ who: 'you', text: answer }] : [])];
  return live(problem, 'interview', { question: answer, chat: talk }, (result) => setTalk(problem, 'interview', [...talk, says(result)]));
}
export const markOf = (talk) => Number(/Mark:\W*(\d+)/i.exec(talk?.at(-1)?.text || '')?.[1] ?? NaN);

export function rate(problem, message, good) {
  setTalk(
    problem,
    'chat',
    talkOf(state, problem).map((m) => (m.answer === message.answer ? { ...m, good } : m))
  );
  request(state.visitor, 'POST', '/ai/rate', { answer: message.answer, good }).catch(() => {}); // it helps us, not the reader, so it may get lost
}

/* ---------- "Did you break the app?" ---------- */
export const openReport = (about = '') => show({ report: { about } });
export const closeReport = () => show({ report: null });
export const report = (what) =>
  request(null, 'POST', '/reports', { id: crypto.randomUUID(), place: location.pathname, ...what, about: what.about?.slice(0, 4000) });

/* ---------- sharing, taking along, taking back ---------- */
export const shareLink = (p) => `${location.origin}/shared/${p.share_id}`;
export function share(problem, on) {
  updateProblem(problem.id, { share_id: on ? crypto.randomUUID() : null });
}

export function putIn(pages) {
  // A page from a file gets a new number, so the second time only its words can tell that it is here already.
  const sum = (p) => JSON.stringify([String(p.title).trim().slice(0, 120), list(p.thoughts).map((t) => String(t?.raw_thought).trim())]);
  const known = new Set(state.problems.flatMap((p) => [p.id, sum(p)]));
  let n = 0;
  // from the oldest to the newest, because each new page is put on top
  for (const p of [...pages].reverse()) {
    if (!p?.title || known.has(p.id) || known.has(sum(p))) continue;
    const id = addProblem({ title: String(p.title), type: p.type || 'code' });
    for (const t of p.thoughts || []) addThought(id, String(t.raw_thought), t.kind, t.at);
    const fields = [
      'difficulty',
      'topic',
      'statement',
      'brief',
      'solution',
      'cost',
      'reconstruction',
      'writeup',
      'chat',
      'interview',
      'pinned',
      'review_at',
      'review_step'
    ].filter((f) => p[f]);
    if (fields.length) updateProblem(id, Object.fromEntries(fields.map((f) => [f, p[f]])));
    n++;
  }
  return n;
}
export async function forgetEverything() {
  await request(state.visitor, 'DELETE', '/problems');
  save({ visitor: crypto.randomUUID(), problems: [], outbox: [] });
}

/* ---------- another notebook in the same browser ---------- */
// There is no login, so the number of a notebook is the only key to it. Opening the private link of another one may not throw that key away.
const keepOld = (old) => {
  const before = [...state.before.filter((b) => b.visitor !== old.visitor), old].filter((b) => b.visitor !== state.visitor && b.problems.length);
  show({ before });
  try {
    localStorage.setItem(BEFORE, JSON.stringify({ all: before }));
  } catch {
    /* full or private */
  }
};
export function goBack(visitor) {
  const next = state.before.find((b) => b.visitor === visitor);
  if (!next) return;
  empty();
  const old = { visitor: state.visitor, problems: state.problems, outbox: state.outbox };
  tries = 0;
  save({ visitor, problems: list(next.problems).map(whole), outbox: list(next.outbox).map((c) => ({ ...c, tab: TAB })), server: 'waking', live: {} });
  keepOld(old);
  send();
}

export const link = () => `${location.origin}/#notebook=${state.visitor}`;

if (another && list(saved.problems).length) {
  keepOld({ visitor: saved.visitor, problems: list(saved.problems).map(whole), outbox: list(saved.outbox) });
  toast('This is another notebook now. Yours is kept.', () => goBack(saved.visitor));
}
send();
// Another tab wrote something. Both show the same notebook, so this one takes it over, unless it has changes of its own on the way.
addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  const there = read();
  if (there.visitor !== state.visitor) {
    // everything was deleted over there, or another notebook was opened
    clearTimeout(binTimer);
    bin = null;
    edits++;
    show({
      visitor: there.visitor,
      problems: list(there.problems).map(whole),
      outbox: [],
      live: {},
      server: 'waking',
      before: list(read(BEFORE).all)
    });
    send();
  } else if (!state.outbox.length && !bin) show({ problems: list(there.problems).map(whole) });
});
addEventListener('online', () => {
  tries = 0;
  send();
});
addEventListener('pagehide', empty);
// Back from another tab or another device: see what is new.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.server === 'awake' && !state.outbox.length && !sending) pull().catch(() => {});
});
