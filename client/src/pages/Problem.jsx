import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { shared } from '../api';
import {
  addThought,
  addThoughts,
  brief,
  copy,
  editThought,
  NEW,
  remind,
  removeProblem,
  removeThought,
  review,
  share,
  shareLink,
  updateProblem
} from '../notebook';
import { EXAMPLES } from '../examples';
import { TOPICS, typeOf, TYPES } from '../types';
import { asks, asMarkdown, download, dueIn, fromText, isCut, kindOf, KINDS, pageOf } from '../words';
import { calendar } from '../calendar';
import About from '../About';
import Add from '../Add';
import Ask from '../Ask';
import Editable from '../Editable';
import Icon from '../Icon';
import Interview from '../Interview';
import Order from '../Order';
import Recognise from '../Recognise';
import Trace from '../Trace';

const wide = matchMedia('(min-width: 900px)');
const TABS = [
  ['notes', 'Notes', 'pages'],
  ['ask', 'Ask', 'send'],
  ['interview', 'Interview', 'mic'],
  ['explain', 'In order', 'parts']
];

/** The buttons above the title. */
function Acts({ problem, mine, playing, setPlaying }) {
  const go = useNavigate();
  return (
    <>
      <div className="acts">
        {!mine && <mark>{problem.shared ? 'Somebody shared this page with you' : 'An example, written in advance'}</mark>}
        {mine && (
          <button
            type="button"
            className={problem.pinned ? 'on' : ''}
            aria-pressed={!!problem.pinned}
            onClick={() => updateProblem(problem.id, { pinned: !problem.pinned })}
          >
            <Icon name="pin" />
            {problem.pinned ? 'Pinned' : 'Pin'}
          </button>
        )}
        {problem.thoughts.length > 1 && (
          <button type="button" onClick={() => setPlaying(playing ? 0 : 1)}>
            <Icon name="play" />
            {playing ? 'Stop' : 'Play it back'}
          </button>
        )}
        <button type="button" onClick={() => copy(asMarkdown(problem), 'Copied as Markdown.')}>
          <Icon name="copy" />
          Copy
        </button>
        {mine && (
          <button
            type="button"
            className={problem.share_id ? 'on' : ''}
            aria-pressed={!!problem.share_id}
            onClick={() => !problem.share_id && share(problem, true)}
          >
            <Icon name="share" />
            {problem.share_id ? 'Shared' : 'Share'}
          </button>
        )}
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
      {mine && problem.share_id && (
        <p className="shared">
          Everybody with the link can read this page, but not your talk with the AI.{' '}
          <button type="button" className="link" onClick={() => copy(shareLink(problem), 'Link copied.')}>
            Copy the link
          </button>{' '}
          <button type="button" className="link" onClick={() => share(problem, false)}>
            Stop sharing
          </button>
        </p>
      )}
    </>
  );
}

function Facts({ problem, mine, set }) {
  const type = typeOf(problem);
  if (!mine)
    return (
      <p className="facts">
        <b>{type.name}</b>
        {type.id === 'code' && <span className={`level ${problem.difficulty}`}>{problem.difficulty}</span>} {problem.topic}
      </p>
    );
  const pick = (name, value, options, className, change) => (
    <label>
      <span className="sr">{name}</span>
      <select className={className} value={value} onChange={(e) => change(e.target.value)}>
        {options.map(([v, words]) => (
          <option key={v} value={v}>
            {words}
          </option>
        ))}
      </select>
    </label>
  );
  const same = (list) => [...new Set(list)].map((v) => [v, v]);
  return (
    <div className="facts">
      {pick(
        'Kind of page',
        type.id,
        TYPES.map((t) => [t.id, t.name]),
        '',
        (v) => set({ type: v })
      )}
      {type.id === 'code' &&
        pick('Difficulty', problem.difficulty, same(['Easy', 'Medium', 'Hard']), `level ${problem.difficulty}`, (v) => set({ difficulty: v }))}
      {pick('Topic', problem.topic, same([problem.topic, 'No topic', ...TOPICS]), '', (v) => set({ topic: v }))}
    </div>
  );
}

function Later({ problem }) {
  return (
    <p className="later">
      <Icon name="again" /> {problem.review_at ? `You'll see this page again ${dueIn(problem.review_at)}.` : 'Will you still know this next week?'}{' '}
      <button
        type="button"
        className="link"
        onClick={() => (problem.review_at ? updateProblem(problem.id, { review_at: null, review_step: 0 }) : review(problem.id, 0))}
      >
        {problem.review_at ? "Don't show it again" : 'Ask me again tomorrow'}
      </button>{' '}
      {problem.review_at && (
        <button type="button" className="link" onClick={() => download('thoughttrace.ics', calendar([problem], location.origin), 'text/calendar')}>
          Put it in my calendar
        </button>
      )}{' '}
      <Link className="link" to={`/review/${problem.id}`}>
        Test me now
      </Link>
    </p>
  );
}

/** What came out of it. Open as soon as there is something in it, and then it stays as the reader leaves it, also while it is empty. */
function Solution({ problem, mine, type, set }) {
  const [open, setOpen] = useState(null);
  return (
    <details className="fold solution" open={open ?? !!problem.solution} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{type.result[0]}</summary>
      <textarea
        className={type.id === 'code' || type.id === 'review' ? 'code' : ''}
        rows="4"
        maxLength={8000}
        spellCheck="false"
        readOnly={!mine}
        value={problem.solution || ''}
        aria-label={type.result[0]}
        placeholder={type.result[1]}
        onChange={(e) => set({ solution: e.target.value })}
      />
      <label>
        {type.result[2]}
        <input
          maxLength={200}
          readOnly={!mine}
          value={problem.cost || ''}
          placeholder={type.result[3]}
          onChange={(e) => set({ cost: e.target.value })}
        />
      </label>
    </details>
  );
}

/** One page: the notes, and beside them the AI. On an example or a shared page the notes can only be read. */
function Page({ book, problem }) {
  const { state } = useLocation();
  const mine = !problem.example;
  const type = typeOf(problem);
  const [open, setOpen] = useState(() => !!problem.reconstruction && (mine || !!problem.shared));
  // On a phone one part fills the screen. On a laptop the notes are always there, and this is the part beside them.
  const [tab, setTab] = useState(state?.tab || (!wide.matches ? 'notes' : open || !mine ? 'explain' : 'ask'));
  const [playing, setPlaying] = useState(0);
  const [about, setAbout] = useState(''); // the card behind the title: 'read', or 'describe' to begin with the description
  const all = problem.thoughts.length;
  const set = (fields) => updateProblem(problem.id, fields);

  const rename = (text) => {
    const { title, statement, link } = fromText(text);
    set({
      title: title.slice(0, 120),
      ...(statement && !problem.statement && { statement }),
      // a new page doesn't know yet what it is, so its first name may say it
      ...(type.id === 'learn' && (link || problem.title === NEW) && { type: pageOf(text).type }),
      ...(problem.brief && !problem.statement && { brief: '' }) // it explained the old name
    });
  };
  const live = book.live[`${problem.id}/brief`];
  const sentence = asks(live?.text || problem.brief);
  const known = book.known[problem.id];

  // A pasted description gets a name and an explanation at once, without a click. "Design WhatsApp" gets the explanation too:
  // everybody knows the app, but not what they are supposed to build. (For a coding problem, see Recognise.)
  useEffect(() => {
    if (mine && !problem.brief && (isCut(problem.title) || (type.id === 'design' && problem.title !== NEW && !all))) brief(problem);
    // only for a new name or another kind of page, and not for each thought
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem.title, type.id]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPlaying(playing < all ? playing + 1 : 0), 1000);
    return () => clearTimeout(t);
  }, [playing, all]);

  const sorted = (open && !!problem.reconstruction) || !!book.live[`${problem.id}/explain`]?.text;
  const clear = sorted && !playing && (wide.matches || tab === 'notes'); // on a phone it waits until somebody can see it
  const nextKind = (t) => KINDS[(KINDS.indexOf(kindOf(t)) + 1) % KINDS.length];

  return (
    <div className="work" data-tab={tab}>
      <section className="notes" aria-label="Notes">
        <Acts problem={problem} mine={mine} playing={playing} setPlaying={setPlaying} />
        <h1>
          {mine && state?.fresh && problem.title === NEW ? (
            <Editable value={problem.title} label="Change the title" max={4000} start onSave={rename} />
          ) : (
            <button type="button" className="words" title="What is this problem about?" aria-haspopup="dialog" onClick={() => setAbout('read')}>
              {problem.title}
            </button>
          )}
        </h1>
        <Facts problem={problem} mine={mine} set={set} />
        {(sentence || (problem.title !== NEW && !known?.task && !known?.none)) && (
          <p className="asks">
            {sentence}{' '}
            <button type="button" className="link" aria-haspopup="dialog" onClick={() => setAbout('read')}>
              {sentence ? 'More about the problem' : 'What is this problem about?'}
            </button>
          </p>
        )}
        {mine && <Recognise book={book} problem={problem} describe={() => setAbout('describe')} />}
        {about && <About book={book} problem={problem} mine={mine} rename={rename} start={about} close={() => setAbout('')} />}

        {!all && (
          <p className="empty">
            {type.id === 'learn'
              ? "What do you already know about it, or think you know? Write it down, even if it's wrong."
              : "Nothing here yet. Write the first thing that comes to mind, even if it's wrong."}
          </p>
        )}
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
                    lines
                    onSave={(raw_thought) => editThought(problem.id, t, { raw_thought })}
                  />
                  <button type="button" className="x" aria-label={`Delete "${t.raw_thought}"`} onClick={() => removeThought(problem.id, t)}>
                    <Icon name="close" />
                  </button>
                </>
              ))}
          </Trace>
        )}
        {mine && (
          <Add
            problem={problem}
            onAdd={(text, kind) => {
              addThought(problem.id, text, kind);
              setOpen(false);
            }}
            onAddAll={(texts) => {
              addThoughts(problem.id, texts);
              setOpen(false);
            }}
          />
        )}

        {(mine || problem.solution) && <Solution problem={problem} mine={mine} type={type} set={set} />}
        {all > 1 && (
          <p className="later">
            <Icon name="send" /> Did you know this once, and now it's gone?{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                remind(problem);
                setTab('ask');
              }}
            >
              Explain it to me again
            </button>
          </p>
        )}
        {mine && all > 0 && <Later problem={problem} />}
      </section>

      <div className="tabs" role="tablist" aria-label="Parts of this page">
        {TABS.map(([name, words, icon]) => (
          <button key={name} type="button" role="tab" className={`tab-${name}`} aria-selected={tab === name} onClick={() => setTab(name)}>
            <Icon name={icon} />
            {words}
          </button>
        ))}
      </div>
      <aside className="panel" aria-label="AI">
        <div hidden={tab !== 'ask' && tab !== 'notes'}>
          <Ask book={book} problem={problem} />
        </div>
        <div hidden={tab !== 'interview'}>
          <Interview book={book} problem={problem} />
        </div>
        <div hidden={tab !== 'explain'}>
          <Order book={book} problem={problem} open={open} setOpen={setOpen} showNotes={() => setTab('notes')} />
        </div>
      </aside>
    </div>
  );
}

const Missing = ({ title, children }) => (
  <div className="page">
    <h1>{title}</h1>
    <p className="lead">
      {children} <Link to="/">All pages</Link>
    </p>
  </div>
);

export default function Problem({ book }) {
  const { id } = useParams();
  const problem = book.problems.find((p) => p.id === id) || EXAMPLES.find((e) => e.id === id);
  if (problem) return <Page book={book} problem={problem} />;
  if (book.server === 'waking') return <Missing title="Looking for this page.">The server is waking up, that can take a minute.</Missing>;
  return <Missing title="There is no such page.">It may have been deleted, or it belongs to another notebook.</Missing>;
}

/** A page of somebody else, opened with their link. */
export function Shared({ book }) {
  const { id } = useParams();
  const [found, setFound] = useState(null);
  useEffect(() => {
    let here = true;
    shared(id)
      .then((p) => here && setFound({ ...p, id: `shared-${id}`, example: true, shared: true }))
      .catch((error) => here && setFound({ error: error.message }));
    return () => {
      here = false;
    };
  }, [id]);
  if (!found) return <Missing title="Opening the page.">The server may be asleep, then this takes up to a minute.</Missing>;
  if (found.error) return <Missing title="This page can't be opened.">{found.error}.</Missing>;
  return <Page book={book} problem={found} />;
}
