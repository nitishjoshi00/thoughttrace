import { useEffect, useState } from 'react';
import { health } from '../api';
import { REPO } from '../links';

const file = (path) => `${REPO}/blob/main/${path}`;

// Each part, and how to read its state from the answer of /health. No answer at all means that the server is away.
const STOPS = [
  [
    'The browser',
    'React, on Vercel',
    'Every change is shown and stored here first. A copy waits in an outbox until the server has taken it, so a sleeping server never holds anybody up.',
    'client/src/notebook.js',
    () => 'You are looking at it'
  ],
  [
    'The API',
    'Express, on Render',
    'It checks the input and who is asking. The browser chose the id of each row, so the same request sent twice makes one row.',
    'server/routes/problems.js',
    () => 'Awake'
  ],
  [
    'The database',
    'PostgreSQL, on Supabase',
    'Pages and thoughts, linked by a foreign key. When it is away, the API says exactly that, and carries on by itself once it is back.',
    'server/db/index.js',
    (h) => h.database === 'up' && 'Answers'
  ],
  [
    'The AI',
    'Open models, on NVIDIA NIM',
    'Its answers arrive word by word. A list of models is tried from top to bottom, and one that has left the catalogue is skipped.',
    'server/ai/client.js',
    (h) => h.ai.ready && (h.ai.answering ? `Last answer: ${h.ai.answering.split('/').pop()}` : 'Ready')
  ]
];

export default function Built() {
  const [state, setState] = useState(null); // null: still asking, false: no answer
  useEffect(() => {
    let here = true;
    health()
      .catch(() => false)
      .then((answer) => here && setState(answer));
    return () => (here = false);
  }, []);
  const light = (read, i) => {
    if (i === 0) return ['ok', read()];
    if (state === null) return ['wait', 'Asking, it may be asleep'];
    const words = state && read(state);
    return words ? ['ok', words] : ['bad', 'No answer'];
  };
  return (
    <div className="page built">
      <h1>How it's built</h1>
      <p className="lead">Four parts that can each be away for a while. The page keeps working with whatever is there. The lights below are live.</p>
      <ol className="stops">
        {STOPS.map(([name, where, what, path, read], i) => {
          const [kind, words] = light(read, i);
          return (
            <li key={name} className={kind}>
              <h2>{name}</h2>
              <p className="where">{where}</p>
              <p className="now">{words}</p>
              <p>{what}</p>
              <p>
                <a href={file(path)}>Read this part</a>
              </p>
            </li>
          );
        })}
      </ol>
      <div className="more">
        <section>
          <h2>What went wrong once</h2>
          <p>
            The first version died twice without telling anybody. The free database pauses after a quiet week, and the AI model left the provider's
            catalogue. The page was simply empty.
          </p>
          <p>
            Now the notes live in the browser first, the status says what is going on, there is more than one model, and a small job on GitHub visits
            the server every day.
          </p>
        </section>
        <section>
          <h2>What the tests check</h2>
          <p>
            The whole API runs on a real PostgreSQL inside Node. The tests pull the plug on the database, send the same request twice, try to read
            somebody else's notebook, and let AI models fail or stop in the middle of a sentence.
          </p>
          <p>
            <a href={file('server/test/api.test.js')}>Read the tests</a>
          </p>
        </section>
        <section>
          <h2>What it can't do yet</h2>
          <p>
            There is no login. Whoever has your private link has your notebook. For real accounts I'd add Supabase Auth and keep the rest as it is.
          </p>
        </section>
      </div>
      <p className="ends">
        <a href={REPO}>Code on GitHub</a>
        <a href="https://gate-22.netlify.app">My Kafka project</a>
        <a href="https://nitishjoshi.netlify.app">My portfolio</a>
      </p>
    </div>
  );
}
