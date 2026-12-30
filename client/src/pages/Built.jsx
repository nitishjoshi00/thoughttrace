import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { health } from '../api';
import { REPO } from '../links';
import { STORY } from '../story';

const file = (path) => `${REPO}/blob/main/${path}`;

// Each part, and how to read its state from the answer of /health. No answer at all means that the server is away.
const STOPS = [
  [
    'The browser',
    'React, on Vercel',
    'Shows and stores every change first. A copy waits in an outbox until the server has taken it.',
    () => 'You are looking at it'
  ],
  [
    'The API',
    'Express, on Render',
    'Checks the input and who is asking. It keeps nothing itself, so it can sleep and restart at any time.',
    () => 'Awake'
  ],
  [
    'The database',
    'PostgreSQL, on Supabase',
    'Pages, thoughts, and how long each answer took. It also finds the older pages that fit a question.',
    (h) => h.database === 'up' && 'Answers'
  ],
  [
    'The AI',
    'Groq first, OpenRouter as the backup',
    'Groq runs open models, and usually starts to answer within a second. If it is full or refuses, OpenRouter takes over.',
    (h) => h.ai.ready && (h.ai.answering ? `Last: ${h.ai.answering.replace(':free', '')}` : 'Ready')
  ]
];

function Parts() {
  const [state, setState] = useState(null); // null: still asking, false: no answer
  useEffect(() => {
    let here = true;
    health()
      .catch(() => false)
      .then((answer) => here && setState(answer));
    return () => {
      here = false;
    };
  }, []);
  const light = (read, i) => {
    if (i === 0) return ['ok', read()];
    if (state === null) return ['wait', 'Asking, it may be asleep'];
    const words = state && read(state);
    return words ? ['ok', words] : ['bad', 'No answer'];
  };
  return (
    <ol className="stops">
      {STOPS.map(([name, where, what, read], i) => {
        const [kind, words] = light(read, i);
        return (
          <li key={name} className={kind}>
            <h2>{name}</h2>
            <p className="where">{where}</p>
            <p className="now">{words}</p>
            <p>{what}</p>
          </li>
        );
      })}
    </ol>
  );
}

function Chapter({ s, i }) {
  return (
    <li>
      <details open={i === 0}>
        <summary>
          <b aria-hidden="true">{i + 1}</b>
          <h3>{s.title}</h3>
        </summary>
        <div className="chapter">
          <div>
            <p>{s.what}</p>
            <p>{s.fix}</p>
          </div>
          <div>
            <pre className="code">{s.code}</pre>
            <p>
              <a href={file(s.file)}>{s.file}</a>
            </p>
          </div>
          <blockquote>
            <p className="q">{s.ask}</p>
            <p>{s.answer}</p>
          </blockquote>
        </div>
      </details>
    </li>
  );
}

export default function Built() {
  return (
    <div className="page built">
      <h1>Behind it</h1>
      <p className="lead">Four parts that can each be away for a while. The page keeps working with whatever is there. These lights are live.</p>
      <Parts />
      <section className="story">
        <h2>What went wrong, from the start</h2>
        <p className="lead">
          {STORY.length} problems in the order they came up, the code that solved each of them, and the question somebody would ask me about it.
        </p>
        <ol>
          {STORY.map((s, i) => (
            <Chapter key={s.title} s={s} i={i} />
          ))}
        </ol>
      </section>
      <section className="rest">
        <h2>What it can't do yet</h2>
        <p>
          There are no accounts. Two devices that change the same page at the same moment overwrite each other. And the AI is as good as the free
          model that happens to answer.
        </p>
        <p className="onward">
          <Link className="btn" to="/example/sleeping-server" state={{ tab: 'interview' }}>
            Let the AI ask you about this design
          </Link>
          <a href={REPO}>All the code</a>
          <Link to="/product">What it would take to be a product</Link>
        </p>
      </section>
    </div>
  );
}
