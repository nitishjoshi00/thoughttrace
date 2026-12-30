import { useEffect } from 'react';
import { recognise, stopAi, thatsIt } from './notebook';
import Working from './Working';

/** "Is this the one you mean?" For a page that has only the name of a problem, or a link to one. */
export default function Recognise({ book, problem, showTask }) {
  const live = book.live[`${problem.id}/recognise`] || {};
  const known = book.known[problem.id] || {};
  useEffect(() => {
    if (!live.busy) recognise(problem);
  }, [problem, live.busy]);

  const answer = (yes) => {
    thatsIt(problem, yes);
    showTask();
  };
  if (known.task)
    return (
      <section className="mean" aria-label="Which problem do you mean?">
        <p>Is this the one you mean?</p>
        <h2>{known.title}</h2>
        {known.task.split('\n').map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="choose">
          <button type="button" className="btn small" onClick={() => answer(true)}>
            Yes, let's start
          </button>
          <button type="button" className="btn small plain" onClick={() => answer(false)}>
            No, another one
          </button>
        </p>
      </section>
    );
  if (problem.type !== 'code') return null; // for any other subject it only speaks up when it knows something
  if (live.busy) return <Working server={book.server} since={live.since} first="Do I know this one?" stop={() => stopAi(problem.id, 'recognise')} />;
  if (known.none && !problem.statement && !problem.thoughts.length)
    return <p className="hint">I don't know a problem with this name. Paste the task, and I can help you better.</p>;
  return null;
}
