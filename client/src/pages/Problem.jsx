import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { addThought, editThought, explain, NEW, removeProblem, removeThought, review, stopAi, toast, updateProblem } from '../notebook';
import { EXAMPLES, TOPICS } from '../examples';
import { asMarkdown, dueIn, fromLink, kindOf, KINDS } from '../words';
import useVoice, { canListen } from '../useVoice';
import Ask from '../Ask';
import Editable from '../Editable';
import Explanation from '../Explanation';
import Icon from '../Icon';
import Trace from '../Trace';
import Working from '../Working';

/** The field for the next thought: what kind it is, written or spoken. */
function Add({ onAdd }) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState(null);
  const voice = useVoice((spoken) => onAdd(spoken, 'idea'));
  const kind = picked || (text.trim().endsWith('?') ? 'question' : 'idea');
  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd(text, kind);
    setText('');
    setPicked(null);
  };
  return (
    <form className="add" onSubmit={add}>
      <label className="sr" htmlFor="thought">
        What are you thinking right now?
      </label>
      <textarea
        id="thought"
        rows="2"
        maxLength={1000}
        value={voice.on ? voice.soFar : text}
        readOnly={voice.on}
        placeholder={voice.on ? 'Listening. Just talk.' : 'What are you thinking right now?'}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) add(e);
        }}
      />
      <div className="tools">
        <fieldset className="kinds">
          <legend className="sr">What kind of thought is it?</legend>
          {KINDS.map((k) => (
            <label key={k.id} className={`${k.id.replace(' ', '-')} ${k.id === kind ? 'on' : ''}`}>
              <input type="radio" name="kind" checked={k.id === kind} onChange={() => setPicked(k.id)} />
              {k.name}
            </label>
          ))}
        </fieldset>
        {canListen && (
          <button type="button" className={`talk-now ${voice.on ? 'on' : ''}`} onClick={voice.turn} aria-pressed={voice.on}>
            <Icon name="mic" />
            {voice.on ? 'Stop listening' : 'Think out loud'}
          </button>
        )}
        <button className="btn small">Write it down</button>
      </div>
      {voice.on && (
        <p className="hint">Every pause makes a new thought. Your browser turns the sound into text, and Chrome uses Google's service for that.</p>
      )}
      {voice.error && (
        <p className="wrong" role="alert">
          {voice.error}
        </p>
      )}
    </form>
  );
}

function Order({ book, problem, open, setOpen, showNotes }) {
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
      <button type="button" className="btn" onClick={start} disabled={none}>
        Put it in order
      </button>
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

function Later({ problem }) {
  if (problem.review_at)
    return (
      <p className="later">
        <Icon name="again" /> You'll see this page again {dueIn(problem.review_at)}.{' '}
        <button type="button" className="link" onClick={() => updateProblem(problem.id, { review_at: null, review_step: 0 })}>
          Don't show it again
        </button>
      </p>
    );
  return (
    <p className="later">
      <Icon name="again" /> Will you still know this next week?{' '}
      <button type="button" className="link" onClick={() => review(problem.id, 0)}>
        Ask me again tomorrow
      </button>
    </p>
  );
}

const wide = matchMedia('(min-width: 900px)');
const isLink = (text) => /^https?:\/\/\S+$/.test(text?.trim() || '');

export default function Problem({ book }) {
  const { id } = useParams();
  const go = useNavigate();
  const { state } = useLocation();
  const problem = book.problems.find((p) => p.id === id) || EXAMPLES.find((e) => e.id === id);
  const [open, setOpen] = useState(() => !!problem?.reconstruction && !problem.example);
  // On a phone one part fills the screen. On a laptop the notes are always there, and this is the part beside them.
  const [tab, setTab] = useState(state?.ask ? 'ask' : !wide.matches ? 'notes' : open || problem?.example ? 'explain' : 'ask');
  const [playing, setPlaying] = useState(0);
  const all = problem?.thoughts.length || 0;

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPlaying(playing < all ? playing + 1 : 0), 1000);
    return () => clearTimeout(t);
  }, [playing, all]);

  if (!problem)
    return (
      <div className="page">
        <h1>{book.server === 'waking' ? 'Looking for this page.' : 'There is no such page.'}</h1>
        <p className="lead">
          {book.server === 'waking'
            ? 'The server is waking up, that can take a minute.'
            : 'It may have been deleted, or it belongs to another notebook.'}{' '}
          <Link to="/">All pages</Link>
        </p>
      </div>
    );

  const mine = !problem.example;
  const set = (fields) => updateProblem(problem.id, fields);
  const explaining = book.live[`${problem.id}/explain`];
  const sorted = (open && !!problem.reconstruction) || !!explaining?.text;
  const clear = sorted && !playing && (wide.matches || tab === 'notes'); // on a phone it waits until somebody can see it
  const add = (text, kind) => {
    addThought(problem.id, text, kind);
    setOpen(false);
  };
  const copy = async () => {
    await navigator.clipboard.writeText(asMarkdown(problem));
    toast('Copied as Markdown.');
  };
  const nextKind = (t) => KINDS[(KINDS.indexOf(kindOf(t)) + 1) % KINDS.length];

  return (
    <div className="work" data-tab={tab}>
      <section className="notes" aria-label="Notes">
        <div className="acts">
          {!mine && <mark>An example, written in advance</mark>}
          {mine && (
            <button
              type="button"
              className={problem.pinned ? 'on' : ''}
              aria-pressed={!!problem.pinned}
              onClick={() => set({ pinned: !problem.pinned })}
            >
              <Icon name="pin" />
              {problem.pinned ? 'Pinned' : 'Pin'}
            </button>
          )}
          {all > 1 && (
            <button type="button" onClick={() => setPlaying(playing ? 0 : 1)}>
              <Icon name="play" />
              {playing ? 'Stop' : 'Play it back'}
            </button>
          )}
          <button type="button" onClick={copy}>
            <Icon name="copy" />
            Copy
          </button>
          {mine && (
            <button
              type="button"
              onClick={() => {
                removeProblem(problem.id);
                go('/');
              }}
            >
              <Icon name="bin" />
              Delete
            </button>
          )}
        </div>

        <h1>
          {mine ? (
            <Editable
              value={problem.title}
              label="Change the title"
              max={300}
              start={!!state?.fresh && problem.title === NEW}
              onSave={(text) => {
                const { title, statement } = fromLink(text);
                set({ title: title.slice(0, 120), ...(statement && !problem.statement && { statement }) });
              }}
            />
          ) : (
            problem.title
          )}
        </h1>
        {mine ? (
          <div className="facts">
            <label>
              <span className="sr">Difficulty</span>
              <select className={`level ${problem.difficulty}`} value={problem.difficulty} onChange={(e) => set({ difficulty: e.target.value })}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
            <label>
              <span className="sr">Topic</span>
              <select value={problem.topic} onChange={(e) => set({ topic: e.target.value })}>
                {[...new Set([problem.topic, 'No topic', ...TOPICS])].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <p className="facts">
            <span className={`level ${problem.difficulty}`}>{problem.difficulty}</span> {problem.topic}
          </p>
        )}

        {mine && (
          <details className="fold">
            <summary>The task{problem.statement ? '' : ', if you want the AI to know it'}</summary>
            <textarea
              rows="4"
              maxLength={4000}
              value={problem.statement || ''}
              aria-label="The task"
              placeholder="Paste the text or the link of the problem"
              onChange={(e) => set({ statement: e.target.value })}
            />
            {isLink(problem.statement) && (
              <a href={problem.statement.trim()} target="_blank" rel="noreferrer">
                Open the problem
              </a>
            )}
          </details>
        )}

        {!all && <p className="empty">Nothing here yet. Write the first thing that comes to mind, even if it's wrong.</p>}
        {all > 0 && (
          <Trace
            thoughts={playing ? problem.thoughts.slice(0, playing) : problem.thoughts}
            clear={clear}
            dot={
              mine &&
              ((t, i) => (
                <button
                  type="button"
                  className="dot"
                  aria-label={`Thought ${i + 1}, ${kindOf(t).name}. Make it: ${nextKind(t).name}`}
                  title={`${kindOf(t).name}. Click to change`}
                  onClick={() => editThought(problem.id, t, { kind: nextKind(t).id })}
                >
                  <b>{kindOf(t).mark || i + 1}</b>
                </button>
              ))
            }
          >
            {mine &&
              ((t) => (
                <>
                  <Editable
                    value={t.raw_thought}
                    label="Change this thought"
                    max={1000}
                    onSave={(raw_thought) => editThought(problem.id, t, { raw_thought })}
                  />
                  <button type="button" className="x" aria-label={`Delete "${t.raw_thought}"`} onClick={() => removeThought(problem.id, t)}>
                    <Icon name="close" />
                  </button>
                </>
              ))}
          </Trace>
        )}
        {mine && <Add onAdd={add} />}

        {(mine || problem.solution) && (
          <details className="fold solution" open={!!problem.solution}>
            <summary>{mine ? 'My solution' : 'The solution they wrote'}</summary>
            <textarea
              className="code"
              rows="6"
              maxLength={8000}
              spellCheck="false"
              readOnly={!mine}
              value={problem.solution || ''}
              aria-label="Solution"
              placeholder="Paste your code when it works"
              onChange={(e) => set({ solution: e.target.value })}
            />
            <label>
              How fast, and how much memory?
              <input
                maxLength={80}
                readOnly={!mine}
                value={problem.cost || ''}
                placeholder="O(n) time, O(n) memory"
                onChange={(e) => set({ cost: e.target.value })}
              />
            </label>
          </details>
        )}
        {mine && all > 0 && <Later problem={problem} />}
      </section>

      <div className="tabs" role="tablist" aria-label="Parts of this page">
        {[
          ['notes', 'Notes', 'pages'],
          ['ask', 'Ask the AI', 'send'],
          ['explain', 'In order', 'parts']
        ].map(([name, words, icon]) => (
          <button key={name} type="button" role="tab" className={`tab-${name}`} aria-selected={tab === name} onClick={() => setTab(name)}>
            <Icon name={icon} />
            {words}
          </button>
        ))}
      </div>
      <aside className="panel" aria-label="AI">
        <div hidden={tab === 'explain'}>
          <Ask book={book} problem={problem} />
        </div>
        <div hidden={tab !== 'explain'}>
          <Order book={book} problem={problem} open={open} setOpen={setOpen} showNotes={() => setTab('notes')} />
        </div>
      </aside>
    </div>
  );
}
