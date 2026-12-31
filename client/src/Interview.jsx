import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Tell } from './Broke';
import { clearTalk, interview, markOf, showInterview, stopAi, talkOf, written } from './notebook';
import useVoice, { canListen } from './useVoice';
import Icon from './Icon';
import Working from './Working';

const QUESTIONS = 4;

/** Four questions about your own page, one after the other, and then marks. You can answer out loud, like in a real one. */
export default function Interview({ book, problem }) {
  const [text, setText] = useState('');
  const voice = useVoice((spoken) => setText((t) => `${t} ${spoken}`.trim()));
  const end = useRef(null);
  const talk = talkOf(book, problem, 'interview');
  const live = book.live[`${problem.id}/interview`] || {};
  const answered = talk.filter((m) => m.who === 'you').length;
  const mark = markOf(talk);
  const over = answered >= QUESTIONS && talk.at(-1)?.who === 'ai';
  const empty = !problem.thoughts.length && !problem.solution;
  const finished = !!talk.length && talk === written(problem, 'interview'); // the one that comes with an example

  useEffect(() => {
    if (finished)
      end.current?.parentElement.scrollTo(0, 0); // to be read from the beginning
    else if (talk.length || live.busy) end.current?.scrollIntoView({ block: 'nearest', behavior: live.text ? 'auto' : 'smooth' });
  }, [talk.length, finished, live.busy, live.text, live.error]);

  const said = (voice.on ? `${text} ${voice.soFar}` : text).trim(); // the words that are still being heard count too
  const stop = () => {
    if (!live.text) setText((now) => now || live.question || '');
    stopAi(problem.id, 'interview');
  };
  const send = (e) => {
    e.preventDefault();
    if (!said || live.busy) return;
    if (voice.on) voice.cut();
    interview(problem, said.slice(0, 1000));
    setText('');
  };

  if (!talk.length && !live.busy)
    return (
      <div className="order hello">
        <h2>Could you explain this to somebody?</h2>
        <p>
          The AI plays the interviewer. It asks {QUESTIONS} questions about this page, one at a time, and then gives you honest marks out of 10.
          Answer by typing, or out loud.
        </p>
        <button type="button" className="btn" disabled={empty} onClick={() => interview(problem)}>
          Start the interview
        </button>
        {written(problem, 'interview') && (
          <>
            <p>Not sure what to say? Read a finished one first. One answer in it isn't good, on purpose.</p>
            <button type="button" className="btn plain" onClick={() => showInterview(problem)}>
              Read a finished interview
            </button>
          </>
        )}
        {empty && <p>Write at least one thought first, so that there is something to ask about.</p>}
        {live.error && (
          <p className="wrong" role="alert">
            {live.error}
          </p>
        )}
      </div>
    );
  return (
    <div className="ask">
      <div className="talk" aria-live="polite">
        <p className="round-of">
          {finished
            ? 'A finished interview, written in advance'
            : over
              ? 'The interview is over'
              : `Question ${Math.min(QUESTIONS, answered + 1)} of ${QUESTIONS}`}
        </p>
        {talk.map((m, i) =>
          over && i === talk.length - 1 ? (
            <div key={i} className="says ai result">
              {mark >= 0 && (
                <p className="mark-circle" role="img" aria-label={`${mark} out of 10`}>
                  {mark}
                  <small>/10</small>
                  <svg viewBox="0 0 120 100" aria-hidden="true">
                    <path pathLength="1" d="M70 8C30 2 6 26 8 52s30 44 62 40 48-30 40-56S72 2 40 12" />
                  </svg>
                </p>
              )}
              <ReactMarkdown>{m.text.replace(/^.*Mark:.*\n?/i, '')}</ReactMarkdown>
            </div>
          ) : (
            <div key={i} className={`says ${m.who}`}>
              {m.who === 'ai' ? <ReactMarkdown>{m.text}</ReactMarkdown> : <p>{m.text}</p>}
            </div>
          )
        )}
        {live.question && (
          <div className="says you">
            <p>{live.question}</p>
          </div>
        )}
        {live.busy && !live.text && <Working server={book.server} since={live.since} stop={stop} />}
        {live.busy && live.text && (
          <div className="says ai writing">
            <ReactMarkdown>{live.text}</ReactMarkdown>
          </div>
        )}
        {live.error && (
          <p className="wrong" role="alert">
            {live.error}{' '}
            <button type="button" className="link" onClick={() => interview(problem, live.question)}>
              Try again
            </button>{' '}
            or <Tell about={`In the interview I said: ${live.question}\n\nWhat the app said: ${live.error}`}>tell me how you broke it</Tell>
          </p>
        )}
        <i ref={end} />
      </div>
      {over ? (
        <div className="write">
          <button
            type="button"
            className="btn"
            onClick={() => {
              clearTalk(problem, 'interview');
              if (finished) interview(problem);
            }}
          >
            {finished ? "Now it's your turn" : 'Do it again'}
          </button>
        </div>
      ) : (
        <form className="write" onSubmit={send}>
          <div className="line">
            <textarea
              rows="3"
              maxLength={1000}
              value={voice.on ? said : text}
              readOnly={voice.on}
              aria-label="Your answer"
              placeholder={voice.on ? 'Listening. Just talk.' : 'Your answer'}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send(e)}
            />
            <button className="round send" aria-label="Send the answer" disabled={live.busy || !said}>
              <Icon name="send" />
            </button>
          </div>
          <div className="under">
            {canListen && (
              <button type="button" className={`talk-now ${voice.on ? 'on' : ''}`} onClick={voice.turn} aria-pressed={voice.on}>
                <Icon name="mic" />
                {voice.on ? 'Stop listening' : 'Answer out loud'}
              </button>
            )}
            <button
              type="button"
              className="link"
              onClick={() => {
                stopAi(problem.id, 'interview', true); // or its answer would begin the interview again
                clearTalk(problem, 'interview');
              }}
            >
              End it
            </button>
          </div>
          {voice.error && <p className="wrong">{voice.error}</p>}
        </form>
      )}
    </div>
  );
}
