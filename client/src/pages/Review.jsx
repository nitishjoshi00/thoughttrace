import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { compare, forgetRecall, isDue, nextIn, remind, review, stopAi } from '../notebook';
import { typeOf } from '../types';
import { count, download, dueIn, stillKnown } from '../words';
import { calendar } from '../calendar';
import useVoice, { canListen } from '../useVoice';
import Answer from '../Answer';
import Icon from '../Icon';
import Trace from '../Trace';
import Working from '../Working';

const DAYS = [1, 3, 7, 16, 35, 90];

/** Nothing to do today: what comes next, how the days work, and which pages could still be put on the list. */
function Nothing({ planned, pages }) {
  return (
    <div className="page review">
      <h1>Nothing to repeat today.</h1>
      <p className="lead">A page comes back after a day. If you still know it, it waits longer the next time. If not, it starts again tomorrow.</p>
      <ol className="gaps" aria-label="The days between two visits">
        {DAYS.map((d) => (
          <li key={d} style={{ '--w': 1.5 + Math.sqrt(d) }}>
            <b>{d}</b> {d === 90 && 'days'}
          </li>
        ))}
      </ol>
      {planned.length > 0 && (
        <>
          <h2>Coming back</h2>
          <ul className="coming">
            {planned.slice(0, 8).map((p) => (
              <li key={p.id}>
                <Link to={`/problem/${p.id}`}>{p.title}</Link>
                <span>{dueIn(p.review_at)}</span>
              </li>
            ))}
          </ul>
          <p className="onward">
            <button
              type="button"
              className="btn plain"
              onClick={() => download('thoughttrace.ics', calendar(planned, location.origin), 'text/calendar')}
            >
              Put these days in my calendar
            </button>
          </p>
        </>
      )}
      {pages.length > 0 ? (
        <>
          <h2>Would you still know these next week?</h2>
          <ul className="coming">
            {pages.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link to={`/problem/${p.id}`}>{p.title}</Link>
                <button type="button" className="btn plain small" onClick={() => review(p.id, 0)}>
                  Ask me tomorrow
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        !planned.length && (
          <p className="onward">
            <Link className="btn" to="/">
              Open your first page
            </Link>
            <Link to="/example/moon">Look into a finished one</Link>
          </p>
        )
      )}
    </div>
  );
}

/** The page is covered. First say what is still there, and then look. Without the help of the AI in this field, on purpose: it has to come from you. */
function Covered({ page, look }) {
  const [text, setText] = useState('');
  const voice = useVoice((spoken) => setText((t) => `${t} ${spoken}`.trim()));
  const said = (voice.on ? `${text} ${voice.soFar}` : text).trim(); // the words that are still being heard count too
  const check = (e) => {
    e.preventDefault();
    if (!said) return;
    if (voice.on) voice.cut();
    compare(page, said.slice(0, 2000));
    look();
  };
  return (
    <form className="covered" onSubmit={check}>
      <h2>{typeOf(page).id === 'learn' ? 'How did it work again?' : 'What was the idea that solved it?'}</h2>
      <p>Say it as if somebody had asked you. The AI holds it against your notes and tells you what is gone.</p>
      <textarea
        rows="4"
        maxLength={2000}
        value={voice.on ? said : text}
        readOnly={voice.on}
        aria-label="What you still know"
        placeholder={voice.on ? 'Listening. Just talk.' : 'What you still know, in your own words'}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="tools">
        <button className="btn" disabled={!said}>
          Check what I still know
        </button>
        {canListen && (
          <button type="button" className={`talk-now ${voice.on ? 'on' : ''}`} onClick={voice.turn} aria-pressed={voice.on}>
            <Icon name="mic" />
            {voice.on ? 'Stop listening' : 'Say it out loud'}
          </button>
        )}
        <button type="button" className="link" onClick={look}>
          Just show my notes
        </button>
      </div>
      {voice.error && (
        <p className="wrong" role="alert">
          {voice.error}
        </p>
      )}
    </form>
  );
}

/** What you said, and how much of the page was in it. */
function Checked({ book, page }) {
  const live = book.live[`${page.id}/recall`] || {};
  const { said, text } = book.recalled[page.id];
  return (
    <section className="checked" aria-live="polite">
      <p className="mine">{said}</p>
      {live.busy && !live.text && (
        <Working server={book.server} since={live.since} stop={() => stopAi(page.id, 'recall')} first="Holding it against your notes" />
      )}
      {(live.text || text) && (
        <div className="says ai">
          <Answer text={live.text || text} live={live.busy} />
        </div>
      )}
      {live.error && (
        <p className="wrong" role="alert">
          {live.error} Your notes are below, so you can judge for yourself, or{' '}
          <button type="button" className="link" onClick={() => compare(page, said)}>
            try it again
          </button>
        </p>
      )}
    </section>
  );
}

/** One page at a time: the ones for today, or the one that somebody wants to be asked about right now. */
export default function Review({ book }) {
  const go = useNavigate();
  const { id } = useParams();
  const [look, setLook] = useState('');
  const planned = book.problems.filter((p) => p.review_at).sort((a, b) => new Date(a.review_at) - new Date(b.review_at));
  const due = planned.filter(isDue);
  const page = id ? book.problems.find((p) => p.id === id && (p.thoughts.length || p.solution)) : due[0];

  if (!page) return <Nothing planned={planned} pages={book.problems.filter((p) => !p.review_at && p.thoughts.length > 0)} />;
  const step = page.review_step || 0;
  const answer = (next) => {
    review(page.id, next);
    forgetRecall(page.id);
    setLook('');
    if (id) go(`/problem/${id}`);
  };
  const said = book.recalled[page.id];
  const gone = !!said?.text && !stillKnown(said.text); // the AI only suggests, the choice stays with the reader
  const yes = (
    <button key="yes" type="button" className={`btn ${gone ? 'plain' : ''}`} onClick={() => answer(step + 1)}>
      Yes, ask me in {count(nextIn(step + 1), 'day')}
    </button>
  );
  const no = (
    <button key="no" type="button" className={`btn ${gone ? '' : 'plain'}`} onClick={() => answer(0)}>
      Not really, ask me tomorrow
    </button>
  );
  return (
    <div className="page review">
      <p className="left">{id ? 'Only this one' : `${count(due.length, 'page')} for today`}</p>
      <h1>{page.title}</h1>
      <p className="facts">
        {typeOf(page).id === 'code' ? <span className={`level ${page.difficulty}`}>{page.difficulty}</span> : <b>{typeOf(page).name}</b>} {page.topic}
      </p>
      {look !== page.id ? (
        <Covered key={page.id} page={page} look={() => setLook(page.id)} />
      ) : (
        <div className="turned">
          {said && <Checked book={book} page={page} />}
          <h2>{said ? 'Your notes' : 'This is what you wrote'}</h2>
          <Trace thoughts={page.thoughts} clear />
          {page.solution && <pre className="code">{page.solution}</pre>}
          <h2>Did you know it?</h2>
          <p className="choose">
            {gone ? [no, yes] : [yes, no]}
            <button
              type="button"
              className="btn plain"
              onClick={() => {
                answer(0);
                remind(page);
                go(`/problem/${page.id}`, { state: { tab: 'ask' } });
              }}
            >
              It's gone, explain it to me again
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
