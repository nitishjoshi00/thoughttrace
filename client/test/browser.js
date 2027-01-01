// Just enough of a browser for notebook.js, with a server behind it that can be asleep. Every call starts a fresh tab.
let n = 0;

export class Server {
  rows = [];
  seen = [];
  tried = 0;
  down = false;
  slow = 0;
  refuse = {};
  atOnce = 200;
  async fetch(url, { method, body, headers } = {}) {
    if (this.slow) await new Promise((ok) => setTimeout(ok, this.slow));
    this.tried++;
    if (this.down) throw new TypeError('Failed to fetch');
    const path = url.replace('http://localhost:3001', '');
    const data = body && JSON.parse(body);
    this.seen.push({ method, path, body: data, visitor: headers['x-visitor'] });
    const answer = (status, json, more) => new Response(json === undefined ? null : JSON.stringify(json), { status, headers: more });
    const no = this.refuse[`${method} ${path}`];
    if (no) return answer(no.status, { error: no.error, code: no.code });
    if (method !== 'GET') return answer(method === 'POST' ? 201 : 204, method === 'POST' ? { id: data.id } : undefined);
    const after = /after=(.+)/.exec(path)?.[1];
    const from = after ? this.rows.findIndex((r) => r.id === after) + 1 : 0;
    const part = this.rows.slice(from, from + this.atOnce);
    return answer(200, part, from + this.atOnce < this.rows.length ? { 'x-more': 'yes' } : {});
  }
  /** What reached it, without the questions for the notebook. */
  writes = () => this.seen.filter((s) => s.method !== 'GET').map((s) => `${s.method} ${s.path}`);
}

export async function tab(server, { storage = {}, hash = '' } = {}) {
  const on = {};
  const listen = (type, f) => (on[type] ||= []).push(f);
  const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  define('localStorage', { getItem: (k) => storage[k] ?? null, setItem: (k, v) => (storage[k] = String(v)) });
  define('location', { origin: 'http://localhost', pathname: '/', hash });
  define('history', { replaceState() {} });
  define('document', { visibilityState: 'visible', addEventListener: listen });
  define('addEventListener', listen);
  define('fetch', (url, how) => server.fetch(url, how));
  const notebook = await import(`../src/notebook.js?tab=${++n}`);
  return { ...notebook, storage, happens: (type, event = {}) => on[type]?.forEach((f) => f(event)), saved: () => JSON.parse(storage['tt-notebook']) };
}

export const until = async (what, ms = 4000) => {
  const end = Date.now() + ms;
  while (!what()) {
    if (Date.now() > end) throw new Error(`waited in vain for ${what}`);
    await new Promise((ok) => setTimeout(ok, 5));
  }
};
