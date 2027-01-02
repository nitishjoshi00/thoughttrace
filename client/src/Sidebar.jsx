import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { addProblem, isDue, isEmpty, openReport } from './notebook';
import { EXAMPLES } from './examples';
import { turnLight, useNight } from './light';
import { chooseLetters, LETTERS, useLetters } from './letters';
import { logo } from './line';
import { glide } from './motion';
import Icon from './Icon';

const SERVER = {
  waking: [
    'wait',
    'Waking the server',
    'It sleeps when nobody is here and needs up to a minute. You can start writing now, everything is sent when it is awake.'
  ],
  awake: ['ok', 'Saved', 'Your notebook is saved on the server.'],
  'no database': [
    'wait',
    'Saved in this browser',
    "The database doesn't answer. Your notes are kept in this browser and sent as soon as it is back."
  ],
  away: ['wait', 'Saved in this browser', "The server doesn't answer. Your notes are kept in this browser and sent as soon as it is back."]
};

const TANGLED = logo(1);

/** The whole idea as a line: it starts as a mess and arrives at a point. Under the mouse it sorts itself out. */
export function Brand() {
  const line = useRef(null);
  const mess = useRef(1);
  const to = (goal) =>
    glide(line.current, mess.current, goal, 620, (m) => {
      mess.current = m;
      line.current.setAttribute('d', logo(m));
    });
  return (
    <Link to="/" className="brand" aria-label="ThoughtTrace, start page" onPointerEnter={() => to(0)} onPointerLeave={() => to(1)}>
      <svg viewBox="0 0 64 34" aria-hidden="true">
        <path ref={line} pathLength="1" d={TANGLED} />
        <circle cx="58" cy="17" r="4.6" />
      </svg>
      ThoughtTrace
    </Link>
  );
}

function Status({ book }) {
  const [open, setOpen] = useState(false);
  const [kind, words, long] = SERVER[book.server];
  const sending = book.server === 'awake' && book.outbox.length > 0;
  return (
    <div className="status">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
        <i className={sending ? 'wait' : kind} />
        {sending ? 'Saving' : words}
      </button>
      {open && <p role="status">{long}</p>}
    </div>
  );
}

/** Handwriting is nice to look at, but not everybody can read it well. */
function Letters() {
  const [open, setOpen] = useState(false);
  const letters = useLetters();
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) && setOpen(false);
    addEventListener('pointerdown', away);
    addEventListener('keydown', away);
    return () => {
      removeEventListener('pointerdown', away);
      removeEventListener('keydown', away);
    };
  }, [open]);
  return (
    <div className="letters" ref={box}>
      <button type="button" className="round" aria-label="Choose the letters" title="Letters" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="letters" />
      </button>
      {open && (
        <fieldset>
          <legend>Which one can you read best?</legend>
          {LETTERS.map((l) => (
            <label key={l.id} className={`in-${l.id}`}>
              <input type="radio" name="letters" checked={l.id === letters} onChange={() => chooseLetters(l.id)} />
              {l.name}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

const Pages = ({ title, pages, to = '/problem' }) =>
  pages.length > 0 && (
    <section>
      <h2>{title}</h2>
      <ul>
        {pages.map((p) => (
          <li key={p.id}>
            <NavLink to={`${to}/${p.id}`}>
              <i className={`kind-${p.type || 'code'}`} />
              <span>{p.title}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </section>
  );

export default function Sidebar({ book, open, close, search }) {
  const go = useNavigate();
  const night = useNight();
  const problems = book.problems.filter((p) => !isEmpty(p));
  const due = problems.filter(isDue).length;
  return (
    <aside
      className={`sidebar ${open ? 'open' : ''}`}
      aria-label="Notebook"
      onClick={(e) => e.target.closest('a, .new, .find, nav button') && close()}
    >
      <div className="spine">
        <Brand />
        <button type="button" className="round shut" aria-label="Close the menu" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <button type="button" className="btn new" onClick={() => go(`/problem/${addProblem()}`, { state: { fresh: true } })}>
        <Icon name="plus" />
        New page
      </button>
      <button type="button" className="find" onClick={search}>
        <Icon name="search" />
        Search
        <kbd>Ctrl K</kbd>
      </button>
      <nav aria-label="Main">
        <NavLink to="/" end>
          <Icon name="pages" />
          All pages
        </NavLink>
        <NavLink to="/review">
          <Icon name="again" />
          Come back to{due > 0 && <b className="due">{due}</b>}
        </NavLink>
        <NavLink to="/overview">
          <Icon name="chart" />
          Overview
        </NavLink>
      </nav>
      <div className="lists">
        <Pages title="Pinned" pages={problems.filter((p) => p.pinned)} />
        <Pages title="Newest" pages={problems.filter((p) => !p.pinned).slice(0, 12)} />
        <Pages title="Examples" pages={EXAMPLES} to="/example" />
      </div>
      <nav className="about" aria-label="About this project">
        <NavLink to="/how">
          <Icon name="film" />
          See how it works
        </NavLink>
        <NavLink to="/built">
          <Icon name="parts" />
          Behind it
        </NavLink>
        <NavLink to="/product">
          <Icon name="coin" />
          As a product
        </NavLink>
        <button type="button" aria-haspopup="dialog" onClick={() => openReport()}>
          <Icon name="broken" />
          Did you break it?
        </button>
      </nav>
      <div className="foot">
        <Status book={book} />
        <Letters />
        <button
          type="button"
          className="round"
          onClick={turnLight}
          aria-label={night ? 'Switch to paper' : 'Switch to blackboard'}
          title={night ? 'Paper' : 'Blackboard'}
        >
          <Icon name={night ? 'sun' : 'moon'} />
        </button>
      </div>
    </aside>
  );
}
