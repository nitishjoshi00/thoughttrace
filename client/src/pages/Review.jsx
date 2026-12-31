import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isDue, nextIn, remind, review } from '../notebook';
import { typeOf } from '../types';
import { count, dueIn } from '../words';
import Trace from '../Trace';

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

/** One page at a time, covered. Say what the idea was, then look. */
export default function Review({ book }) {
  const go = useNavigate();
  const [look, setLook] = useState('');
  const planned = book.problems.filter((p) => p.review_at).sort((a, b) => new Date(a.review_at) - new Date(b.review_at));
  const due = planned.filter(isDue);
  const page = due[0];
  const answer = (step) => {
    review(page.id, step);
    setLook('');
  };
  const step = page?.review_step || 0;

  if (!page) return <Nothing planned={planned} pages={book.problems.filter((p) => !p.review_at && p.thoughts.length > 0)} />;
  return (
    <div className="page review">
      <p className="left">{count(due.length, 'page')} for today</p>
      <h1>{page.title}</h1>
      <p className="facts">
        {typeOf(page).id === 'code' ? <span className={`level ${page.difficulty}`}>{page.difficulty}</span> : <b>{typeOf(page).name}</b>} {page.topic}
      </p>
      {look !== page.id ? (
        <div className="covered">
          <h2>{typeOf(page).id === 'learn' ? 'How did it work again?' : 'What was the idea that solved it?'}</h2>
          <p>Say it out loud, as if somebody had asked you. Then look.</p>
          <button type="button" className="btn" onClick={() => setLook(page.id)}>
            Show my notes
          </button>
        </div>
      ) : (
        <div className="turned">
          <Trace thoughts={page.thoughts} clear />
          {page.solution && <pre className="code">{page.solution}</pre>}
          <h2>Did you know it?</h2>
          <p className="choose">
            <button type="button" className="btn" onClick={() => answer(step + 1)}>
              Yes, ask me in {count(nextIn(step + 1), 'day')}
            </button>
            <button type="button" className="btn plain" onClick={() => answer(0)}>
              Not really, ask me tomorrow
            </button>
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
