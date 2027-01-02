import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addProblem, ask, isDue, isEmpty, markOf, snapshot } from '../notebook';
import { EXAMPLES } from '../examples';
import { guess, TYPES, typeOf } from '../types';
import { asks, count, gist, isQuestion, pageOf } from '../words';
import { Tell } from '../Broke';
import Icon from '../Icon';
import { useOpen } from '../open';
import { chance } from '../line';
import { CALM, deal, tilt } from '../motion';
import { untangle } from '../scribble';
import Trace, { Scribble } from '../Trace';

const SHORT = EXAMPLES.filter((e) => e.thoughts.length < 6); // about the same height, so the page below stays where it is

const BEGIN = 3; // with one line the rest of a phone screen is empty, and looks as if something was broken

/** One example that writes itself down, thought by thought, and then gets into order. */
function Demo({ sorted }) {
  const [turn, setTurn] = useState({ example: 0, shown: CALM ? 9 : BEGIN, clear: CALM });
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  const example = SHORT[turn.example];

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
        if (s.clear) return { example: (s.example + 1) % SHORT.length, shown: BEGIN, clear: false };
        return s.shown < all ? { ...s, shown: s.shown + 1 } : { ...s, clear: true };
      });
    const t = setTimeout(next, turn.clear ? 6500 : turn.shown < all ? 1150 : 1700);
    return () => clearTimeout(t);
  }, [turn, seen, example]);

  useEffect(() => sorted(turn.clear), [turn.clear, sorted]);

  const good = example.reconstruction.split('## Strengths')[1].split('## Sharpen')[0].trim().split('. ')[0];
  return (
    <div className="demo" ref={box}>
      <p className="demo-title">
        <b>{example.title}</b>
        <span>{turn.clear ? 'in order' : 'while thinking'}</span>
      </p>
      <p className="asks">{asks(example.brief)}</p>
      <Trace key={example.id} thoughts={example.thoughts} shown={turn.shown} clear={turn.clear} />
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
  const [chosen, setType] = useState(null);
  const type = chosen || guess(text) || TYPES[0]; // a choice of the reader always wins over our guess
  const [wrong, setWrong] = useState(false);
  const field = useRef(null);
  const question = isQuestion(text, type.id);
  const kinds = useRef(null);
  useEffect(() => {
    // On a phone the kinds are one row that can be pushed. The chosen one has to be in sight, also when it was guessed.
    const row = kinds.current;
    const on = row.querySelector('.on');
    row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: CALM ? 'auto' : 'smooth' });
  }, [type]);
  const start = (e) => {
    e.preventDefault();
    if (!text.trim()) {
      setWrong(true);
      field.current.focus();
      return;
    }
    const id = addProblem(pageOf(text, chosen?.id));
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
      <fieldset className="types" ref={kinds}>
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
  const open = useOpen();
  const line = useRef(null);
  useEffect(() => {
    const svg = line.current;
    if (!svg) return; // nothing to draw yet
    const o = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        untangle(svg, p.thoughts); // once by itself, because a phone has no mouse
      },
      { threshold: 0.9 }
    );
    o.observe(svg);
    return () => o.disconnect();
  }, [p.thoughts]);
  const type = typeOf(p);
  const mark = markOf(p.interview);
  const about = p.brief ? asks(p.brief) : !p.thoughts.length && gist(p.chat?.find((m) => m.who === 'ai')?.text); // else the card would be empty
  const state = isDue(p) ? 'look at it again' : mark >= 0 ? `interview ${mark}/10` : p.reconstruction ? 'explained' : p.solution ? 'finished' : '';
  return (
    // The place on the wall feels the mouse, not the card: the card moves, and would slip away from under the mouse at its edge
    <li onPointerEnter={() => line.current && untangle(line.current, p.thoughts)} {...tilt}>
      <Link to={to} className={`card ${p.pinned ? 'pinned' : ''}`} onClick={(e) => open(e, to)}>
        <b>{p.title}</b>
        <span className="facts">
          {type.id === 'code' ? <span className={`level ${p.difficulty}`}>{p.difficulty}</span> : <b className="type">{type.name}</b>}{' '}
          {p.topic !== 'No topic' && p.topic}
        </span>
        {about && <span className="asks">{about}</span>}
        {p.thoughts.length > 0 && <Scribble ref={line} thoughts={p.thoughts} clear={!!p.reconstruction} />}
        <span className="foot">
          <span>{p.thoughts.length ? count(p.thoughts.length, 'thought') : p.chat?.length ? 'a talk' : 'no thoughts yet'}</span>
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

/** The last word of the headline lies around like the thoughts beside it, and gets in line together with them. */
function Headline({ sorted }) {
  return (
    <h1 aria-label="A friend who helps you clean up the mess.">
      A friend who helps you clean up the{' '}
      <span className={`loose ${sorted ? 'sorted' : ''}`}>
        {[...'mess.'].map((letter, i) => (
          <span
            key={i}
            style={{ '--i': i, '--r': `${((chance(i, 6) - 0.5) * 34).toFixed(1)}deg`, '--y': `${((chance(i, 8) - 0.5) * 0.3).toFixed(2)}em` }}
          >
            {letter}
          </span>
        ))}
      </span>
    </h1>
  );
}

export default function Home({ book }) {
  const pages = book.problems.filter((p) => !isEmpty(p));
  const mine = pages.length > 0;
  const [sorted, setSorted] = useState(CALM);
  const wall = useRef(null);
  useEffect(() => (mine ? undefined : deal(wall.current)), [mine]);
  const examples = (
    <section>
      <h2>{mine ? 'Examples' : 'Six small problems, already thought through'}</h2>
      <ul className="wall examples" ref={wall}>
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
            <Headline sorted={sorted} />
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
          <Demo sorted={setSorted} />
        </div>
        {examples}
        <Foot />
      </div>
    );
  return (
    <div className="page home">
      <h1>All pages</h1>
      <Start />
      <Notebook problems={pages} />
      {examples}
      <Foot />
    </div>
  );
}
