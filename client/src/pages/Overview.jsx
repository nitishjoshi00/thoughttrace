import { useState } from 'react';
import { Link } from 'react-router-dom';
import { copy as copyText, forgetEverything, goBack, isEmpty, link, putIn, toast } from '../notebook';
import { typeOf } from '../types';
import { asMarkdown, count, download, KINDS, kindOf } from '../words';

const DAY = 864e5;
const day = (date) => new Date(date).toLocaleDateString('en-CA'); // 2026-12-30, in the time of the reader
const most = (list, key) => {
  const n = {};
  list.forEach((p) => (n[key(p)] = (n[key(p)] || 0) + 1));
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
};

/** Strokes in groups of five, like on a wall. */
function Tally({ n, kind }) {
  const groups = Array.from({ length: Math.ceil(Math.min(n, 40) / 5) }, (_, g) => Math.min(5, n - g * 5));
  return (
    <span className={`tally ${kind || ''}`} role="img" aria-label={String(n)}>
      {groups.map((k, g) => (
        <svg key={g} viewBox="0 0 40 30" aria-hidden="true">
          <path
            d={
              [4, 13, 22, 31]
                .slice(0, k)
                .map((x, i) => `M${x + (i % 2)} 3L${x - 1} 27`)
                .join('') + (k === 5 ? 'M-1 22L38 7' : '')
            }
          />
        </svg>
      ))}
    </span>
  );
}

/** Sixteen weeks on squared paper. A day with thoughts is filled in with a pencil, more thoughts make it darker. */
function Weeks({ thoughts }) {
  const n = Object.fromEntries(most(thoughts, (t) => day(t.at)));
  const [today] = useState(() => new Date());
  const last = 15 * 7 + ((today.getDay() + 6) % 7); // the grid ends with this week, and weeks start on Monday
  const days = Array.from({ length: last + 1 }, (_, i) => new Date(today.getTime() - (last - i) * DAY));
  return (
    <div className="weeks" role="img" aria-label={`Thoughts on ${count(Object.keys(n).length, 'day')} in the last sixteen weeks`}>
      {days.map((d) => {
        const k = n[day(d)] || 0;
        return <i key={d} className={k ? `l${Math.min(3, Math.ceil(k / 3))}` : ''} title={`${d.toLocaleDateString()}: ${count(k, 'thought')}`} />;
      })}
    </div>
  );
}

/** Everything about whose notes these are: take them along, bring them back, or have them deleted. */
function Data({ problems, before }) {
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const copy = async () => {
    setCopied(await copyText(link(), 'Copied. Whoever has this link can read and change everything.'));
  };
  const bring = async (e) => {
    try {
      const n = putIn(JSON.parse(await e.target.files[0].text()));
      toast(n ? `${count(n, 'page')} added.` : 'All of these pages are already here.');
    } catch {
      toast("This file isn't a notebook.");
    }
    e.target.value = '';
  };
  const forget = async () => {
    try {
      await forgetEverything();
      toast('Everything is deleted, here and on the server.');
    } catch {
      toast("The server doesn't answer, so nothing was deleted. Try again in a minute.");
    }
    setSure(false);
  };
  return (
    <section className="carry">
      <h2>Your notes are yours</h2>
      <p>There is no account. Your notebook belongs to this browser. The private link opens it on another device too, so keep it to yourself.</p>
      <p>
        When you ask the AI, your page goes to a free model of another company, and that company may keep it. If you let it finish your sentences, they go there while you write. Leave out passwords, names, and the code
        of your employer.
      </p>
      {before.map((b) => (
        <p key={b.visitor}>
          An earlier notebook with {count(b.problems.length, 'page')} is kept in this browser.{' '}
          <button type="button" className="link" onClick={() => goBack(b.visitor)}>
            Go back to it
          </button>
        </p>
      ))}
      <p className="choose">
        <button type="button" className="btn plain" onClick={copy}>
          {copied ? 'Copied' : 'Copy my private link'}
        </button>
        {problems.length > 0 && (
          <>
            <button type="button" className="link" onClick={() => download('thoughttrace.md', problems.map(asMarkdown).join('\n\n\n'))}>
              Download as text
            </button>
            <button type="button" className="link" onClick={() => download('thoughttrace.json', JSON.stringify(problems, null, 2))}>
              Download as a backup
            </button>
          </>
        )}
        <label className="link">
          <input type="file" accept="application/json,.json" className="sr" onChange={bring} />
          Bring a backup in
        </label>
        {problems.length > 0 && !sure && (
          <button type="button" className="link" onClick={() => setSure(true)}>
            Delete everything
          </button>
        )}
      </p>
      {sure && (
        <p className="choose">
          <b>This deletes {count(problems.length, 'page')} for good, on the server too.</b>
          <button type="button" className="btn" onClick={forget}>
            Delete it all
          </button>
          <button type="button" className="link" onClick={() => setSure(false)}>
            Keep it
          </button>
        </p>
      )}
    </section>
  );
}

export default function Overview({ book }) {
  const problems = book.problems.filter((p) => !isEmpty(p));
  const thoughts = problems.flatMap((p) => p.thoughts);
  const lists = [
    ['What you wrote', KINDS.map((k) => [k.name, thoughts.filter((t) => kindOf(t) === k).length, k.id.replace(' ', '-')]).filter(([, n]) => n)],
    ['Kinds of pages', most(problems, (p) => typeOf(p).name)],
    ['Topics', most(problems, (p) => p.topic)]
  ];
  return (
    <div className="page">
      <h1>Overview</h1>
      {!problems.length ? (
        <p className="lead">
          There is nothing to count yet. <Link to="/">Open your first page</Link>
        </p>
      ) : (
        <>
          <dl className="sum">
            {[
              ['page', problems.length],
              ['thought', thoughts.length],
              ['explained', problems.filter((p) => p.reconstruction).length]
            ].map(([name, n]) => (
              <div key={name}>
                <dt>{name === 'explained' || n === 1 ? name : `${name}s`}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          <section className="when">
            <h2>The last sixteen weeks</h2>
            <Weeks thoughts={thoughts} />
          </section>
          <div className="counts">
            {lists.map(([title, rows]) => (
              <section key={title}>
                <h2>{title}</h2>
                <ul>
                  {rows.map(([name, n, kind]) => (
                    <li key={name}>
                      <span>{name}</span>
                      <Tally n={n} kind={kind} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
      <Data problems={problems} before={book.before} />
    </div>
  );
}
