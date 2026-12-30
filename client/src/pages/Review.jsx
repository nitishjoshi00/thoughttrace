import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isDue, nextIn, review } from '../notebook';
import { count, dueIn } from '../words';
import Trace from '../Trace';

/** One page at a time, covered. Say what the idea was, then look. */
export default function Review({ book }) {
  const [look, setLook] = useState('');
  const planned = book.problems.filter((p) => p.review_at).sort((a, b) => new Date(a.review_at) - new Date(b.review_at));
  const due = planned.filter(isDue);
  const page = due[0];
  const answer = (step) => {
    review(page.id, step);
    setLook('');
  };
  const step = page?.review_step || 0;

  if (!page)
    return (
      <div className="page">
        <h1>Nothing to repeat today.</h1>
        <p className="lead">
          {planned.length
            ? `The next page is "${planned[0].title}", ${dueIn(planned[0].review_at)}.`
            : 'Open a page and choose "Ask me again tomorrow". It comes back here after 1 day, then 3, 7, 16, 35 and 90, as long as you still know it.'}
        </p>
        <p className="lead">
          <Link to="/">All pages</Link>
        </p>
      </div>
    );
  return (
    <div className="page review">
      <p className="left">{count(due.length, 'page')} for today</p>
      <h1>{page.title}</h1>
      <p className="facts">
        <span className={`level ${page.difficulty}`}>{page.difficulty}</span> {page.topic}
      </p>
      {look !== page.id ? (
        <div className="covered">
          <h2>What was the idea that solved it?</h2>
          <p>Say it out loud, as if somebody asked you in an interview. Then look.</p>
          <button type="button" className="btn" onClick={() => setLook(page.id)}>
            Show my notes
          </button>
        </div>
      ) : (
        <>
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
            <Link to={`/problem/${page.id}`}>Open the page</Link>
          </p>
        </>
      )}
    </div>
  );
}
