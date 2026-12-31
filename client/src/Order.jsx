import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { copy, explain, stopAi, writeUp } from './notebook';
import { typeOf } from './types';
import Explanation from './Explanation';
import Working from './Working';

/** The page as something you can use: an interview answer, a bug report, a decision record. */
function WriteUp({ book, problem }) {
  const [open, setOpen] = useState(false);
  const live = book.live[`${problem.id}/writeup`] || {};
  const text = live.text || ((open || !problem.example) && problem.writeup);
  const start = () => (problem.example && problem.writeup ? setOpen(true) : writeUp(problem));
  if (live.busy && !live.text) return <Working server={book.server} since={live.since} stop={() => stopAi(problem.id, 'writeup')} />;
  return (
    <section className="writeup">
      {text ? (
        <>
          <div className="sheet">
            <ReactMarkdown>{text}</ReactMarkdown>
          </div>
          {!live.busy && (
            <p className="again">
              <button type="button" className="link" onClick={() => copy(text, 'Copied.')}>
                Copy this
              </button>
              {!problem.example && (
                <button type="button" className="link" onClick={start}>
                  Write it again
                </button>
              )}
            </p>
          )}
        </>
      ) : (
        (!problem.shared || problem.writeup) && (
          <button type="button" className="btn plain" onClick={start}>
            {typeOf(problem).writeup}
          </button>
        )
      )}
      {live.error && (
        <p className="wrong" role="alert">
          {live.error}
        </p>
      )}
    </section>
  );
}

export default function Order({ book, problem, open, setOpen, showNotes }) {
  const live = book.live[`${problem.id}/explain`] || {};
  const none = !problem.thoughts.length;
  const start = () => {
    setOpen(true);
    if (!problem.example) explain(problem);
  };
  if (live.busy && !live.text) return <Working server={book.server} since={live.since} stop={() => stopAi(problem.id, 'explain')} />;
  if (live.text || (open && problem.reconstruction))
    return (
      <div className="order">
        <Explanation text={live.text || problem.reconstruction} />
        {!live.busy && (
          <>
            <p className="again">
              <button type="button" className="link phone" onClick={showNotes}>
                See my notes in order
              </button>
              <button type="button" className="link" onClick={() => setOpen(false)}>
                Show it messy again
              </button>
              {!problem.example && (
                <button type="button" className="link" onClick={start}>
                  Explain it again
                </button>
              )}
            </p>
            {live.error && (
              <p className="wrong" role="alert">
                {live.error} This is still the last explanation.
              </p>
            )}
            <WriteUp book={book} problem={problem} />
          </>
        )}
      </div>
    );
  return (
    <div className="order hello">
      <h2>Ready to see it clearly?</h2>
      <p>
        {none
          ? 'Write at least one thought first.'
          : 'The AI reads your thoughts in the order you had them, and tells you how you got there, what was good, and what is still missing.'}
      </p>
      {(!problem.shared || problem.reconstruction) && (
        <button type="button" className="btn" onClick={start} disabled={none}>
          Put it in order
        </button>
      )}
      {problem.reconstruction && !problem.example && (
        <button type="button" className="link" onClick={() => setOpen(true)}>
          Show the last explanation
        </button>
      )}
      {live.error && (
        <p className="wrong" role="alert">
          {live.error}
        </p>
      )}
    </div>
  );
}
