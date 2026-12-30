import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ask, clearTalk, stopAi, talkOf } from './notebook';
import Icon from './Icon';
import Working from './Working';

/** A talk with the AI about this page. It sees the notes, and it doesn't give the solution away. */
export default function Ask({ book, problem }) {
  const [text, setText] = useState('');
  const end = useRef(null);
  const talk = talkOf(book, problem);
  const live = book.live[`${problem.id}/ask`] || {};
  const quick = [
    'Give me a small hint',
    problem.thoughts.length ? 'What am I missing?' : 'How could I start?',
    problem.thoughts.length && 'Is my last idea right?',
    problem.solution ? 'Check my solution' : 'How fast must it be?'
  ].filter(Boolean);

  useEffect(() => {
    if (talk.length || live.busy) end.current?.scrollIntoView({ block: 'nearest', behavior: live.text ? 'auto' : 'smooth' });
  }, [talk.length, live.busy, live.text, live.error]);

  const send = (question) => {
    if (!question.trim() || live.busy) return;
    ask(problem, question.trim());
    setText('');
  };
  return (
    <div className="ask">
      <div className="talk" aria-live="polite">
        {!talk.length && !live.question && (
          <div className="hello">
            <h2>Stuck? Ask.</h2>
            <p>The AI reads this page before it answers. It explains things and gives hints, but it won't write the solution for you.</p>
          </div>
        )}
        {talk.map((m, i) => (
          <div key={i} className={`says ${m.who}`}>
            {m.who === 'ai' ? <ReactMarkdown>{m.text}</ReactMarkdown> : <p>{m.text}</p>}
          </div>
        ))}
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
            placeholder="Ask about this problem"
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
