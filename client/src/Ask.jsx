import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FORGOT } from './answers';
import { Tell } from './Broke';
import { addThought, ask, clearTalk, rate, remind, stopAi, talkOf, toast } from './notebook';
import { typeOf } from './types';
import Answer from './Answer';
import Field from './Field';
import Icon from './Icon';
import Working from './Working';

/** The AI is given up to two older pages. A link to one only helps when the answer talks about it. */
function Used({ ids, text, book }) {
  const pages = ids.map((id) => book.problems.find((p) => p.id === id)).filter((p) => p && text.toLowerCase().includes(p.title.toLowerCase()));
  if (!pages.length) return null;
  return (
    <p className="used">
      Your page{' '}
      {pages.map((p, i) => (
        <span key={p.id}>
          {i > 0 && ' and '}
          <Link to={`/problem/${p.id}`}>{p.title}</Link>
        </span>
      ))}
    </p>
  );
}

/** What somebody takes along from an answer, in their own words. On a phone the notes are behind another tab, and nobody goes there for one sentence. */
function Takeaway({ problem }) {
  const [text, setText] = useState(null);
  if (text === null)
    return (
      <p className="rate">
        Did it click?{' '}
        <button type="button" className="link" onClick={() => setText('')}>
          Write it down in your own words
        </button>
      </p>
    );
  const keep = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    addThought(problem.id, text, 'aha');
    setText(null);
    toast('It is on your page now.');
  };
  return (
    <form className="takeaway" onSubmit={keep}>
      <textarea
        autoFocus
        rows="2"
        maxLength={1000}
        value={text}
        aria-label="What you take from it, in your own words"
        placeholder="What did you just understand?"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) keep(e);
          if (e.key === 'Escape') setText(null);
        }}
      />
      <button className="btn small" disabled={!text.trim()}>
        Put it on my page
      </button>
      <button type="button" className="link" onClick={() => setText(null)}>
        Not now
      </button>
    </form>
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
  // Before the first word there is nothing to keep, so the question goes back to where it was written.
  const stop = () => {
    if (!live.text && live.question !== FORGOT) setText((now) => now || live.question);
    stopAi(problem.id, 'ask');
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
            {m.who === 'ai' ? <Answer text={m.text} /> : <p>{m.text}</p>}
            {m.used && <Used ids={m.used} text={m.text} book={book} />}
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
            ) : last.good ? (
              'Thanks, that is counted.'
            ) : (
              <>
                Sorry about that. <Tell about={`I asked: ${talk.at(-2)?.text}\n\nThe answer was:\n${last.text}`}>Tell me what was wrong</Tell>
              </>
            )}
          </p>
        )}
        {last?.who === 'ai' && !problem.example && !live.busy && !live.question && <Takeaway key={talk.length} problem={problem} />}
        {last?.saved && !live.busy && !live.question && (
          <p className="rate">This answer was written in advance, like the page. Ask something of your own, and the AI answers.</p>
        )}
        {live.question && (
          <div className="says you">
            <p>{live.question}</p>
          </div>
        )}
        {live.busy && !live.text && <Working server={book.server} since={live.since} stop={stop} />}
        {live.busy && live.text && (
          <div className="says ai writing">
            <Answer text={live.text} live />
            <button type="button" className="link" onClick={stop}>
              Stop
            </button>
          </div>
        )}
        {live.error && (
          <p className="wrong" role="alert">
            {live.error}{' '}
            <button type="button" className="link" onClick={() => send(live.question)}>
              Ask again
            </button>{' '}
            or <Tell about={`I asked: ${live.question}\n\nWhat the app said: ${live.error}`}>tell me how you broke it</Tell>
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
          <Field
            problem={problem}
            rows="1"
            maxLength={1000}
            value={text}
            aria-label="Your question"
            placeholder="Ask about this page"
            onText={setText}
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
