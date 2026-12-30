import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addProblem, ask, isDue, snapshot } from '../notebook';
import { EXAMPLES } from '../examples';
import { count, fromLink } from '../words';
import Trace, { Scribble } from '../Trace';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One example that writes itself down, thought by thought, and then gets into order. */
function Demo() {
  const [turn, setTurn] = useState({ example: 0, shown: CALM ? 9 : 1, clear: CALM });
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  const example = EXAMPLES[turn.example];

  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (CALM || !seen) return;
    const all = example.thoughts.length;
    const next = () =>
      setTurn((s) => {
        if (s.clear) return { example: (s.example + 1) % EXAMPLES.length, shown: 1, clear: false };
        return s.shown < all ? { ...s, shown: s.shown + 1 } : { ...s, clear: true };
      });
    const t = setTimeout(next, turn.clear ? 6500 : turn.shown < all ? 1150 : 1700);
    return () => clearTimeout(t);
  }, [turn, seen, example]);

  const good = example.reconstruction.split('## Strengths')[1].split('## Sharpen')[0].trim().split('. ')[0];
  return (
    <div className="demo" ref={box}>
      <p className="demo-title">
        <b>{example.title}</b>
        <span>{turn.clear ? 'in order' : 'while solving it'}</span>
      </p>
      <Trace key={example.id} thoughts={example.thoughts.slice(0, turn.shown)} clear={turn.clear} />
      <p className={`verdict ${turn.clear ? 'on' : ''}`}>
        <mark>What was good</mark> {good}.
      </p>
    </div>
  );
}

/** One line to begin with: a title, a link to a problem, or a question. A question goes to the AI at once. */
function Start() {
  const go = useNavigate();
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const field = useRef(null);
  const question = text.trim().endsWith('?');
  const start = (words) => {
    if (!words.trim()) {
      setWrong(true);
      field.current.focus();
      return;
    }
    const asks = words.trim().endsWith('?');
    const id = addProblem(fromLink(words));
    if (asks)
      ask(
        snapshot().problems.find((p) => p.id === id),
        words.trim()
      );
    go(`/problem/${id}`, { state: { ask: asks } });
  };
  return (
    <form
      className="start"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(text);
      }}
    >
      <label htmlFor="start">What are you working on, or stuck on?</label>
      <div className="line">
        <input
          id="start"
          ref={field}
          value={text}
          maxLength={300}
          placeholder="Two Sum, a LeetCode link, or a question"
          aria-invalid={wrong}
          aria-describedby={wrong ? 'no-title' : undefined}
          onChange={(e) => {
            setText(e.target.value);
            setWrong(false);
          }}
        />
        <button className="btn">{question ? 'Ask this' : 'Open a page'}</button>
      </div>
      {wrong && (
        <p id="no-title" className="wrong">
          Write a name or a question first.
        </p>
      )}
      <p className="ideas">
        {['Two Sum', 'Valid parentheses', 'What is a hash map?'].map((t) => (
          <button key={t} type="button" onClick={() => start(t)}>
            {t}
          </button>
        ))}
      </p>
    </form>
  );
}

function Card({ p, to }) {
  const state = isDue(p) ? 'look at it again' : p.reconstruction ? 'explained' : p.solution ? 'solved' : '';
  return (
    <li>
      <Link to={to} className={`card ${p.pinned ? 'pinned' : ''}`}>
        <b>{p.title}</b>
        <span className="facts">
          <span className={`level ${p.difficulty}`}>{p.difficulty}</span> {p.topic}
        </span>
        <Scribble thoughts={p.thoughts} clear={!!p.reconstruction} />
        <span className="foot">
          <span>{p.thoughts.length ? count(p.thoughts.length, 'thought') : p.chat?.length ? 'a talk' : 'empty'}</span>
          {state && <span className={isDue(p) ? 'due' : ''}>{state}</span>}
        </span>
      </Link>
    </li>
  );
}

const FILTERS = [
  ['All', () => true],
  ['Still open', (p) => !p.solution && !p.reconstruction],
  ['Explained', (p) => p.reconstruction],
  ['Pinned', (p) => p.pinned]
];

function Notebook({ problems }) {
  const [filter, setFilter] = useState(0);
  const [topic, setTopic] = useState('');
  const topics = [...new Set(problems.map((p) => p.topic))].sort();
  const shown = problems.filter((p) => FILTERS[filter][1](p) && (!topic || p.topic === topic)).sort((a, b) => !!b.pinned - !!a.pinned);
  return (
    <section>
      <div className="filters" role="group" aria-label="Show">
        {FILTERS.map(([name, f], i) => (
          <button key={name} type="button" aria-pressed={i === filter} onClick={() => setFilter(i)}>
            {name} <small>{problems.filter(f).length}</small>
          </button>
        ))}
        {topics.length > 1 && (
          <select value={topic} aria-label="Topic" onChange={(e) => setTopic(e.target.value)}>
            <option value="">Every topic</option>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
      </div>
      {shown.length ? (
        <ul className="wall">
          {shown.map((p) => (
            <Card key={p.id} p={p} to={`/problem/${p.id}`} />
          ))}
        </ul>
      ) : (
        <p className="empty">No page fits here.</p>
      )}
    </section>
  );
}

const Foot = () => (
  <footer>
    <p>
      Made by <a href="https://nitishjoshi.netlify.app">Nitish Joshi</a>, a backend engineer in Dublin.
    </p>
  </footer>
);

export default function Home({ book }) {
  const mine = book.problems.length > 0;
  const examples = (
    <section>
      <h2>{mine ? 'Examples' : 'Look into a finished page'}</h2>
      <ul className="wall">
        {EXAMPLES.map((p) => (
          <Card key={p.id} p={p} to={`/example/${p.id}`} />
        ))}
      </ul>
    </section>
  );
  if (!mine)
    return (
      <div className="page home">
        <div className="hero">
          <div>
            <h1>A notebook for how you think.</h1>
            <p className="lead">
              Write down what goes through your head while you solve a coding problem. Ask the AI when you're stuck. At the end it puts your messy
              thoughts in order and tells you what was good.
            </p>
            <Start />
          </div>
          <Demo />
        </div>
        {examples}
        <Foot />
      </div>
    );
  return (
    <div className="page home">
      <h1>All pages</h1>
      <Start />
      <Notebook problems={book.problems} />
      {examples}
      <Foot />
    </div>
  );
}
