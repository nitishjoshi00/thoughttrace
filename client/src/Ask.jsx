import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
import { ask, clearTalk, FORGOT, rate, remind, stopAi, talkOf } from './notebook';
import { typeOf } from './types';
import Icon from './Icon';
import Working from './Working';

/** The older pages that the AI was given with the question. */
function Used({ ids, book }) {
  const pages = ids.map((id) => book.problems.find((p) => p.id === id)).filter(Boolean);
  if (!pages.length) return null;
  return (
    <p className="used">
      It also looked at{' '}
      {pages.map((p, i) => (
        <span key={p.id}>
          {i > 0 && ' and '}
          <Link to={`/problem/${p.id}`}>{p.title}</Link>
        </span>
      ))}
    </p>
  );
}

/** A talk with the AI about this page. It sees the notes, and it doesn't give the solution away. */
export default function Ask({ book, problem }) {
  const [text, setText] = useState('');
  const end = useRef(null);
  const talk = talkOf(book, problem);
  const live = book.live[`${problem.id}/ask`] || {};
  const type = typeOf(problem);
  const quick = problem.thoughts.length
    ? [...type.quick.slice(0, 3), problem.solution ? type.check : type.quick[3]]
    : type.first || ['How could I start?', type.quick[0]];
  const last = talk.at(-1);

  useEffect(() => {
    if (talk.length || live.busy) end.current?.scrollIntoView({ block: 'nearest', behavior: live.text ? 'auto' : 'smooth' });
  }, [talk.length, live.busy, live.text, live.error]);

  const send = (question) => {
    if (!question.trim() || live.busy) return;
    if (question === FORGOT) remind(problem);
    else ask(problem, question.trim());
    setText('');
  };
  return (
    <div className="ask">
      <div className="talk" aria-live="polite">
        {!talk.length && !live.question && (
          <div className="hello">
            <h2>Stuck? Ask.</h2>
            <p>
              {type.id === 'learn'
                ? 'It reads this page first, then explains what you ask, as simply as it can. At the end you say it back in your own words.'
                : "It reads this page before it answers. It asks good questions and gives hints, but it won't do the thinking for you."}
            </p>
          </div>
        )}
        {talk.map((m, i) => (
          <div key={i} className={`says ${m.who}`}>
            {m.who === 'ai' ? <ReactMarkdown>{m.text}</ReactMarkdown> : <p>{m.text}</p>}
            {m.used && <Used ids={m.used} book={book} />}
          </div>
        ))}
        {last?.answer && !live.busy && !live.question && (
          <p className="rate">
            {last.good === undefined ? (
              <>
                Did that help?{' '}
                <button type="button" className="link" onClick={() => rate(problem, last, true)}>
                  Yes
                </button>{' '}
                <button type="button" className="link" onClick={() => rate(problem, last, false)}>
                  No
                </button>
              </>
            ) : (
              'Thanks, that is counted.'
            )}
          </p>
        )}
        {live.question && (
          <div className="says you">
            <p>{live.question}</p>
          </div>
        )}
        {live.busy && !live.text && <Working server={book.server} since={live.since} stop={() => stopAi(problem.id, 'ask')} />}
        {live.busy && live.text && (
          <div className="says ai writing">
            <ReactMarkdown>{live.text}</ReactMarkdown>
            <button type="button" className="link" onClick={() => stopAi(problem.id, 'ask')}>
              Stop
            </button>
          </div>
        )}
        {live.error && (
          <p className="wrong" role="alert">
            {live.error}{' '}
            <button type="button" className="link" onClick={() => send(live.question)}>
              Ask again
            </button>
          </p>
        )}
        <i ref={end} />
      </div>
      <form
        className="write"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <div className="quick">
          {quick.map((q) => (
            <button type="button" key={q} disabled={live.busy} onClick={() => send(q)}>
              {q}
            </button>
          ))}
        </div>
        <div className="line">
          <textarea
            rows="1"
            maxLength={1000}
            value={text}
            aria-label="Your question"
            placeholder="Ask about this page"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
          />
          <button className="round send" aria-label="Send" disabled={live.busy || !text.trim()}>
            <Icon name="send" />
          </button>
        </div>
        {talk.length > 0 && !live.busy && (
          <button type="button" className="link" onClick={() => clearTalk(problem)}>
            Clear this talk
          </button>
        )}
      </form>
    </div>
  );
}
