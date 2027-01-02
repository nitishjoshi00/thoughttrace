import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addProblem, isEmpty } from './notebook';
import { EXAMPLES } from './examples';
import { turnLight } from './light';
import { fromText, pageOf, plain } from './words';

// Everything that is written on a page, from the most to the least important. The first line that fits is shown.
const lines = (p) =>
  [
    p.title,
    p.topic,
    ...p.thoughts.map((t) => t.raw_thought),
    plain(p.brief),
    p.statement,
    p.solution,
    p.reconstruction,
    p.writeup,
    ...(p.chat || []).map((m) => plain(m.text))
  ].filter(Boolean);

function find(pages, words) {
  return pages.flatMap((p) => {
    const all = lines(p);
    const text = all.join(' ').toLowerCase();
    if (!words.every((w) => text.includes(w))) return [];
    const has = (l, w) => l.toLowerCase().includes(w);
    const rest = all.slice(2);
    const line = rest.find((l) => words.every((w) => has(l, w))) || rest.find((l) => words.some((w) => has(l, w)));
    const hit = line ? line.toLowerCase().indexOf(words.find((w) => line.toLowerCase().includes(w))) : 0;
    const at = hit > 24 ? line.indexOf(' ', hit - 24) + 1 : 0; // a little before the word, and not in the middle of another one
    const first = words.length ? all.findIndex((l) => words.some((w) => l.toLowerCase().includes(w))) : 0;
    return [{ page: p, first, line: line && words.length ? `${at ? '... ' : ''}${line.slice(at, at + 90)}` : p.topic }];
  });
}

export default function Search({ book, close }) {
  const box = useRef(null);
  const go = useNavigate();
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  useEffect(() => box.current.showModal(), []);

  const pages = book.problems.filter((p) => !isEmpty(p));
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const commands = [
    ['All pages', () => go('/')],
    ['Come back to', () => go('/review')],
    ['Overview', () => go('/overview')],
    ['See how it works', () => go('/how')],
    ['Behind it: the code and its problems', () => go('/built')],
    ['As a product: costs and plans', () => go('/product')],
    ['Switch between paper and blackboard', turnLight]
  ].filter(([name]) => words.every((w) => name.toLowerCase().includes(w)));
  const found = [
    ...find(pages, words)
      .sort((a, b) => a.first - b.first)
      .slice(0, 8)
      .map(({ page, line }) => ({ id: page.id, name: page.title, line, act: () => go(`/problem/${page.id}`) })),
    ...(words.length || !pages.length ? find(EXAMPLES, words) : []).map(({ page, line }) => ({
      id: page.id,
      name: page.title,
      line,
      act: () => go(`/example/${page.id}`)
    })),
    ...commands.map(([name, act]) => ({ id: name, name, act })),
    ...(words.length ? [{ id: 'new', name: `Open a new page: ${fromText(text).title}`, act: () => go(`/problem/${addProblem(pageOf(text))}`) }] : [])
  ];
  const chosen = Math.min(at, found.length - 1);
  const pick = (f) => {
    close();
    f.act();
  };
  const key = (e) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move) {
      e.preventDefault();
      const next = (chosen + move + found.length) % found.length;
      setAt(next);
      box.current.querySelectorAll('[role=option]')[next].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && found[chosen]) {
      e.preventDefault();
      pick(found[chosen]);
    }
  };

  return (
    <dialog className="search" ref={box} onClose={close} onClick={(e) => e.target === box.current && close()} aria-label="Search">
      <input
        autoFocus
        role="combobox"
        aria-expanded="true"
        aria-controls="found"
        aria-activedescendant={found.length ? `found-${chosen}` : undefined}
        aria-label="Search your notebook"
        placeholder="A word from a page, or a new title"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setAt(0);
        }}
        onKeyDown={key}
      />
      <ul id="found" role="listbox" aria-label="Results">
        {found.map((f, i) => (
          <li
            key={f.id}
            id={`found-${i}`}
            role="option"
            aria-selected={i === chosen}
            onClick={() => pick(f)}
            onPointerMove={() => i !== chosen && setAt(i)}
          >
            <b>{f.name}</b>
            {f.line && <span>{f.line}</span>}
          </li>
        ))}
      </ul>
    </dialog>
  );
}
