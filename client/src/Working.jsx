import { useEffect, useState } from 'react';

/** What the AI is doing while there is nothing to read yet: a pencil that keeps drawing, one honest sentence, and a way out. */
export default function Working({ server, since, stop, first = 'Reading your page' }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds(Math.round((Date.now() - since) / 1000)), 500);
    return () => clearInterval(t);
  }, [since]);
  const words = server === 'waking' ? 'Waking the server' : seconds < 2 ? first : seconds < 12 ? 'Thinking about it' : 'Still working on it';
  return (
    <div className="working" role="status">
      <svg viewBox="0 0 120 40" aria-hidden="true">
        <path pathLength="1" d="M4 22C14 4 30 6 26 20S8 32 16 16 44 2 46 18s-16 18-14 4S58 4 64 18s-14 16-12 4S82 4 86 18s-12 14-10 4 22-14 40-4" />
      </svg>
      <p>
        <b>{words}</b>
        {seconds > 3 && <span> {seconds} s</span>}
        {server === 'waking' && <small>It sleeps when nobody is here. The first answer can take a minute, the next ones are quick.</small>}
      </p>
      <button type="button" className="link" onClick={stop}>
        Stop
      </button>
    </div>
  );
}
