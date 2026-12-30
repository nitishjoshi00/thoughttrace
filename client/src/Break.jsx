import { useEffect, useRef, useState } from 'react';

const NODES = {
  browser: ['Your browser', 'shows and keeps every note'],
  server: ['The server', 'checks who is asking'],
  db: ['The database', 'keeps the notes'],
  ai1: ['AI number one', 'is asked first'],
  ai2: ['AI number two', 'takes over']
};
const LINES = [
  ['browser', 'server'],
  ['server', 'db'],
  ['server', 'ai1'],
  ['server', 'ai2']
];
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** A small model of the real thing, with switches. It follows the same rules as notebook.js and ai/client.js, but nothing leaves this page. */
export default function Break() {
  const board = useRef(null);
  const [up, setUp] = useState({ server: true, db: true, ai1: true, ai2: true });
  const [count, setCount] = useState({ waiting: 0, saved: 0 });
  const [log, setLog] = useState(['Everything is on. Write a note, or switch something off first.']);
  const [lines, setLines] = useState([]);
  const world = useRef({ up, waiting: 0, saved: 0, sending: false, wake: () => {} });

  useEffect(() => {
    const root = board.current;
    const measure = () => {
      const home = root.getBoundingClientRect();
      const mid = (id) => {
        const r = root.querySelector(`[data-node=${id}]`).getBoundingClientRect();
        return [r.left - home.left + r.width / 2, r.top - home.top + r.height / 2];
      };
      setLines(LINES.map(([a, b]) => ({ id: b, a: mid(a), b: mid(b) })));
    };
    const o = new ResizeObserver(measure);
    o.observe(root);
    return () => o.disconnect();
  }, []);

  const tell = (words) => setLog((l) => [...l.slice(-3), words]);
  const show = () => setCount({ waiting: world.current.waiting, saved: world.current.saved });

  // A dot that travels from one part to the next.
  const fly = async (from, to, kind) => {
    const root = board.current;
    if (!root) return;
    const home = root.getBoundingClientRect();
    const at = (id) => {
      const r = root.querySelector(`[data-node=${id}]`).getBoundingClientRect();
      return `translate(${r.left - home.left + r.width / 2 - 9}px, ${r.top - home.top + r.height / 2 - 9}px)`;
    };
    const dot = document.createElement('i');
    dot.className = `packet ${kind}`;
    root.append(dot);
    await dot
      .animate([{ transform: at(from) }, { transform: at(to) }], { duration: CALM ? 1 : 620, easing: 'cubic-bezier(.4,0,.3,1)' })
      .finished.catch(() => {});
    dot.remove();
  };

  const send = async () => {
    const w = world.current;
    if (w.sending) return;
    w.sending = true;
    let wait = 1500;
    while (w.waiting && board.current) {
      await fly('browser', 'server', 'note');
      if (w.up.server) await fly('server', 'db', 'note');
      if (w.up.server && w.up.db) {
        w.waiting--;
        w.saved++;
        wait = 1500;
        tell(w.waiting ? 'Saved. The next one leaves.' : 'Saved. The outbox is empty.');
        show();
        continue;
      }
      if (w.up.server) await fly('server', 'browser', 'no');
      tell(
        `${w.up.server ? 'The server says 503, the database is away.' : 'Nobody answers.'} The note stays in the outbox. Next try in ${wait / 1000} seconds.`
      );
      await Promise.race([nap(wait), new Promise((ok) => (w.wake = ok))]);
      wait = Math.min(12000, wait * 2);
    }
    w.sending = false;
  };
  const write = () => {
    world.current.waiting++;
    show();
    tell('The note is on the page at once, and a copy lies in the outbox.');
    send();
  };
  const ask = async () => {
    const w = world.current;
    tell('Your question leaves, with the whole page.');
    await fly('browser', 'server', 'ask');
    if (!w.up.server) return tell("The server doesn't answer. Your notes are safe, ask again later.");
    for (const id of ['ai1', 'ai2']) {
      await fly('server', id, 'ask');
      if (w.up[id]) {
        tell(id === 'ai1' ? 'It answers, word by word.' : 'Number two takes over. You notice nothing but a short wait.');
        for (let i = 0; i < 3; i++) {
          fly(id, 'server', 'word').then(() => fly('server', 'browser', 'word'));
          await nap(CALM ? 1 : 170);
        }
        return;
      }
      await fly(id, 'server', 'no');
      tell(
        id === 'ai1'
          ? 'Number one refuses. The server asks the next one.'
          : 'Both refuse. The page says so, and a model inside your own browser may still help.'
      );
    }
  };
  const turn = (id) => {
    const next = { ...world.current.up, [id]: !world.current.up[id] };
    world.current.up = next;
    setUp(next);
    tell(`${NODES[id][0]} is ${next[id] ? 'back' : 'away'}.`);
    if (next[id]) world.current.wake();
  };

  return (
    <section className="break">
      <h2>Now try to break it</h2>
      <p>Switch parts off, then write a note or ask something. This is a model of the real system and follows the same rules.</p>
      <div className="board" ref={board}>
        <svg aria-hidden="true">
          {lines.map(({ id, a, b }) => (
            <path key={id} className={up[id] ? '' : 'off'} d={`M${a}L${b}`} />
          ))}
        </svg>
        {Object.entries(NODES).map(([id, [name, what]]) => (
          <div key={id} data-node={id} className={`node ${id} ${id === 'browser' || up[id] ? '' : 'off'}`}>
            <b>{name}</b>
            <span>
              {id === 'browser'
                ? count.waiting
                  ? `${count.waiting} in the outbox`
                  : what
                : id === 'db' && up.db
                  ? `${count.saved} saved`
                  : up[id]
                    ? what
                    : 'away'}
            </span>
            {id !== 'browser' && (
              <button type="button" role="switch" aria-checked={up[id]} aria-label={name} onClick={() => turn(id)}>
                <i />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="do">
        <button type="button" className="btn" onClick={write}>
          Write a note
        </button>
        <button type="button" className="btn plain" onClick={ask}>
          Ask the AI
        </button>
      </div>
      <ol className="log" aria-live="polite">
        {log.map((words, i) => (
          <li key={`${words}${i}`}>{words}</li>
        ))}
      </ol>
    </section>
  );
}
