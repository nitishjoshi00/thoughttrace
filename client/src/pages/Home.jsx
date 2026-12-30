import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addProblem, ask, isDue, markOf, snapshot } from '../notebook';
import { EXAMPLES } from '../examples';
import { TYPES, typeOf } from '../types';
import { asks, count, fromText, isQuestion } from '../words';
import { Tell } from '../Broke';
import Icon from '../Icon';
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
        <span>{turn.clear ? 'in order' : 'while thinking'}</span>
      </p>
      <p className="asks">{asks(example.brief)}</p>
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
  const [type, setType] = useState(TYPES[0]);
  const [wrong, setWrong] = useState(false);
  const field = useRef(null);
  const question = isQuestion(text, type.id);
  const start = (e) => {
    e.preventDefault();
    if (!text.trim()) {
      setWrong(true);
      field.current.focus();
      return;
    }
    const { link, ...page } = fromText(text);
    const id = addProblem({ ...page, type: link && type.id === 'learn' ? 'code' : type.id });
    if (question)
      ask(
        snapshot().problems.find((p) => p.id === id),
        text.trim().slice(0, 1000)
      );
    go(`/problem/${id}`, { state: question ? { tab: 'ask' } : null });
  };
  return (
    <form className="start" noValidate onSubmit={start}>
      <label htmlFor="start">What are you stuck on, or trying to understand?</label>
      <fieldset className="types">
        <legend className="sr">What kind of page is it?</legend>
        {TYPES.map((t) => (
          <label key={t.id} className={t === type ? 'on' : ''}>
            <input type="radio" name="type" checked={t === type} onChange={() => setType(t)} />
            {t.name}
          </label>
        ))}
      </fieldset>
      <div className="line">
        <input
          id="start"
          ref={field}
          value={text}
          maxLength={4000}
          placeholder={type.start}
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
    </form>
  );
}

function Card({ p, to }) {
  const type = typeOf(p);
  const mark = markOf(p.interview);
  const state = isDue(p) ? 'look at it again' : mark >= 0 ? `interview ${mark}/10` : p.reconstruction ? 'explained' : p.solution ? 'finished' : '';
  return (
    <li>
      <Link to={to} className={`card ${p.pinned ? 'pinned' : ''}`}>
        <b>{p.title}</b>
        <span className="facts">
          {type.id === 'code' ? <span className={`level ${p.difficulty}`}>{p.difficulty}</span> : <b className="type">{type.name}</b>}{' '}
          {p.topic !== 'No topic' && p.topic}
        </span>
        {p.brief && <span className="asks">{asks(p.brief)}</span>}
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
  const types = TYPES.filter((t) => problems.some((p) => typeOf(p) === t));
  const [type, setType] = useState('');
  const shown = problems
    .filter((p) => FILTERS[filter][1](p) && (!topic || p.topic === topic) && (!type || typeOf(p).id === type))
    .sort((a, b) => !!b.pinned - !!a.pinned);
  return (
    <section>
      <div className="filters" role="group" aria-label="Show">
        {FILTERS.map(([name, f], i) => (
          <button key={name} type="button" aria-pressed={i === filter} onClick={() => setFilter(i)}>
            {name} <small>{problems.filter(f).length}</small>
          </button>
        ))}
        {types.length > 1 && (
          <select value={type} aria-label="Kind of page" onChange={(e) => setType(e.target.value)}>
            <option value="">Every kind</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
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
      Made by <a href="https://nitishjoshi.netlify.app">Nitish Joshi</a>, a backend engineer in Dublin. Did you break something?{' '}
      <Tell>Tell me how</Tell>
    </p>
  </footer>
);

export default function Home({ book }) {
  const mine = book.problems.length > 0;
  const examples = (
    <section>
      <h2>{mine ? 'Examples' : 'Six small problems, already thought through'}</h2>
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
            <h1>A friend who helps you clean up the mess.</h1>
            <p className="lead">
              Write your thoughts down as they come, half right and in the wrong order. This is an AI that reads your page and helps when you're
              stuck. And if you've forgotten something weeks later, it explains it to you again, from your own notes.
            </p>
            <p className="onward">
              <Link className="btn watch" to="/how">
                <Icon name="film" />
                See how it works
              </Link>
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
