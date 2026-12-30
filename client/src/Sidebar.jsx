import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { addProblem, isDue, openReport } from './notebook';
import { EXAMPLES } from './examples';
import { turnLight, useNight } from './light';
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

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="ThoughtTrace, start page">
      <svg viewBox="0 0 62 34" aria-hidden="true">
        <path pathLength="1" d="M3 13C9 1 21 2 18 13S5 23 9 11 27-1 29 11s-9 14-9 5S35 3 41 12s7 8 18 6" />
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
  const { problems } = book;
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
