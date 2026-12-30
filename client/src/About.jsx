import { useEffect, useRef } from 'react';
import { brief, NEW, stopAi, updateProblem } from './notebook';
import { typeOf } from './types';
import { firstLink, parts } from './words';
import Editable from './Editable';
import Icon from './Icon';
import Working from './Working';

/** What a problem asks, what makes it tricky, and one small case. The AI writes it, in words that anybody knows. */
export function Easy({ text }) {
  return parts(text)
    .filter((p) => p.name !== 'title')
    .map(({ name, text: words }) => (
      <p key={name} className={`easy ${name}`}>
        {name === 'catch' && <b>What makes it tricky </b>}
        {name === 'example' && <b>For example </b>}
        {words}
      </p>
    ));
}

/** The card behind the title: what the problem is, in easy words, how it was described, and where to read more. */
export default function About({ book, problem, mine, rename, start, close }) {
  const box = useRef(null);
  const live = book.live[`${problem.id}/brief`] || {};
  const text = live.text || problem.brief;
  const unclear = book.known[problem.id]?.unclear;
  const link = firstLink(problem.statement);
  const type = typeOf(problem);
  const words = encodeURIComponent(type.id === 'code' ? `${problem.title} coding problem explained` : problem.title);

  useEffect(() => {
    box.current.showModal();
    if (start === 'describe') box.current.querySelector('textarea').focus();
    if (mine && !problem.brief && problem.title !== NEW && start !== 'describe') brief(problem);
    // only when the card opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <dialog
      className="about-card"
      ref={box}
      aria-label={`What "${problem.title}" is about`}
      onClose={close}
      onClick={(e) => e.target === box.current && box.current.close()}
    >
      <div>
        <button type="button" className="round shut-card" aria-label="Close" onClick={() => box.current.close()}>
          <Icon name="close" />
        </button>
        <h2>{mine ? <Editable value={problem.title} label="Change the title" max={300} onSave={rename} /> : problem.title}</h2>

        <section>
          <h3>In easy words</h3>
          <Easy text={text} />
          {live.busy && !live.text && (
            <Working server={book.server} since={live.since} first="Reading the problem" stop={() => stopAi(problem.id, 'brief')} />
          )}
          {!text && !live.busy && unclear && <p>There isn't enough here yet to say what the problem is. Describe it below in a sentence or two.</p>}
          {!text && !mine && <p>Nobody has written that down here.</p>}
          {live.error && (
            <p className="wrong" role="alert">
              {live.error}
            </p>
          )}
          {mine && !live.busy && (
            <button type="button" className="link" onClick={() => brief(problem)}>
              {problem.brief ? 'Explain it again' : 'Explain it to me'}
            </button>
          )}
        </section>

        {(mine || problem.statement) && (
          <section>
            <h3>How it was described</h3>
            {mine ? (
              <textarea
                rows="3"
                maxLength={4000}
                value={problem.statement || ''}
                aria-label="How it was described"
                placeholder={`You only gave it a name. Paste the text of the problem here, a link, or an error message.`}
                onChange={(e) => updateProblem(problem.id, { statement: e.target.value })}
              />
            ) : (
              <p className="described">{problem.statement.replace(link, '').trim()}</p>
            )}
          </section>
        )}

        <p className="read-more">
          {link && (
            <a href={link} target="_blank" rel="noreferrer">
              Open the original
            </a>
          )}
          <a href={`https://www.google.com/search?q=${words}`} target="_blank" rel="noreferrer">
            Read more on Google
          </a>
        </p>
      </div>
    </dialog>
  );
}
