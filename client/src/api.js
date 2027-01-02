// The only file that knows the server.
const BASE = import.meta.env?.VITE_API_URL || 'http://localhost:3001'; // the tests run without Vite, and there is no env

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.code = data?.code;
    this.messages = data?.messages; // what the AI would have been told, for a model in the browser
  }
  // Nobody answered, too many requests, or the database is away: the same request may work later.
  get later() {
    return !this.status || this.status === 429 || this.status >= 500;
  }
}

async function call(visitor, method, path, body, signal) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...(visitor && { 'x-visitor': visitor }), ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal
    });
  } catch {
    throw new ApiError("The server doesn't answer");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(data?.error || `The server answered ${res.status}`, res.status, data);
  }
  return res;
}

// A free server sleeps after a while and needs up to a minute to wake up, so the first request may take long.
export async function request(visitor, method, path, body) {
  const res = await call(visitor, method, path, body, AbortSignal.timeout(75000));
  return res.status === 204 ? null : res.json();
}

/** All pages of a notebook. The server sends 200 at a time and says if there are more. */
export async function notebook(visitor) {
  const all = [];
  for (;;) {
    const from = all.length ? `?after=${all.at(-1).id}` : '';
    const res = await call(visitor, 'GET', `/problems${from}`, undefined, AbortSignal.timeout(75000));
    all.push(...(await res.json()));
    if (!res.headers.get('x-more')) return all;
  }
}

// iPhones know AbortSignal.any only since iOS 17.4.
function either(a, b) {
  if (AbortSignal.any) return AbortSignal.any([a, b]);
  const both = new AbortController();
  for (const s of [a, b]) s.addEventListener('abort', () => both.abort(s.reason), { once: true });
  if (a.aborted || b.aborted) both.abort();
  return both.signal;
}

/** Reads an answer of the AI while it is being written. `onText` gets everything so far. `stop` ends it early and keeps what is there. */
export async function stream(visitor, path, body, onText, stop) {
  const res = await call(visitor, 'POST', path, body, either(stop, AbortSignal.timeout(120000)));
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += value;
      onText(text);
    }
  } catch {
    if (!stop.aborted) throw new ApiError('The answer broke off halfway. Ask again.');
  }
  const used = (res.headers.get('x-looked-at') || '').split(',').filter(Boolean);
  return { text: text.trim(), answer: res.headers.get('x-answer'), ...(used.length && { used }) };
}

/** The rest of a sentence that somebody is writing, or nothing. */
export async function restOf(visitor, sentence, stop) {
  const res = await call(visitor, 'POST', '/ai/finish', sentence, either(stop, AbortSignal.timeout(5000)));
  return (await res.json()).rest;
}

export const health = () => request(null, 'GET', '/health');
export const stats = () => request(null, 'GET', '/stats');
export const shared = (id) => request(null, 'GET', `/shared/${encodeURIComponent(id)}`);
