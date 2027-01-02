// Small helpers that turn things into words.
import { guess, typeOf } from './types.js';

export const KINDS = [
  { id: 'idea', name: 'Idea', mark: '' },
  { id: 'question', name: 'Question', mark: '?' },
  { id: 'dead end', name: 'Dead end', mark: '×' },
  { id: 'aha', name: 'Got it', mark: '!' }
];
export const kindOf = (t) => KINDS.find((k) => k.id === t.kind) || KINDS[0];
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The time between two thoughts, but only if it says something: a minute or more of silence is where the work happened. */
export function gap(before, after) {
  if (!before?.at || !after?.at) return '';
  const min = Math.round((new Date(after.at) - new Date(before.at)) / 60000);
  if (min < 1) return '';
  if (min < 90) return `${count(min, 'minute')} later`;
  if (min < 36 * 60) return `${count(Math.round(min / 60), 'hour')} later`;
  return `${count(Math.round(min / 1440), 'day')} later`;
}

export function dueIn(date) {
  const days = Math.ceil((new Date(date) - Date.now()) / 864e5);
  return days <= 0 ? 'now' : days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** Is this a question for the AI, or the name of a page? A decision is often written as a question, but it is the name. */
export const isQuestion = (text, type) =>
  type !== 'decision' &&
  (/\?\s*$/.test(text) || (type === 'learn' && /^(how|why|what|when|where|who|which|explain|tell me|teach me|help me)\b.+/i.test(text.trim())));

export const firstLink = (text) => /https?:\/\/\S+/.exec(text || '')?.[0];

// The AI writes in parts, and each one begins with a label: "ANSWER: ...". See PARTS in server/ai/prompt.js.
const LABEL = /^[\s*_#]*(TITLE|ANSWER|EXAMPLE|STEPS|YOUR TURN|ASKS|CATCH|RECALL|KNEW|MISSING)\b[*_]*\s*:[*_]*[ \t]*/gim;
export function parts(text) {
  const all = [...(text || '').matchAll(LABEL)];
  if (!all.length) return [];
  const before = text.slice(0, all[0].index).trim();
  return [
    ...(before ? [{ name: 'answer', text: before }] : []),
    ...all.map((m, i) => ({ name: m[1].toLowerCase().replace(' ', '-'), text: text.slice(m.index + m[0].length, all[i + 1]?.index).trim() }))
  ].filter((p) => p.text);
}
/** The one sentence that says what a problem asks. */
export const asks = (brief) => parts(brief).find((p) => p.name === 'asks')?.text;
export const plain = (text) => (text || '').replace(LABEL, '\n').trim();

/** The first thing that an answer says, as plain words for a small card. */
export const gist = (text) =>
  (parts(text || '').find((p) => p.name === 'answer')?.text || plain(text))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // a picture
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // of a link only its words
    .replace(/[*_`#]/g, '')
    .trim();
/** How much somebody still knew, in the words of the AI. True if that is enough to wait longer until the next time. */
export const stillKnown = (text) => /^(all|most)/i.test(parts(text).find((p) => p.name === 'recall')?.text || '');

/** A pasted list as single lines, without the signs in front. The AI reads the last 60 thoughts of a page, so more make no sense. */
export const linesOf = (text) =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*([-*\u2022\u00b7\u2013]|\d{1,3}[.)]|\[[ x]?\])\s+/i, '').trim())
    .filter(Boolean)
    .slice(0, 60);

export const isCut = (title) => title.endsWith('...');

/** What somebody typed or pasted becomes a page: a link gives it a name, and a long text gets a short title and is kept as the description. */
export function fromText(text) {
  const clean = text.trim();
  const name = /^https?:\/\/\S+\/(?:problems?|challenges)\/([a-z0-9-]+)\S*$/i.exec(clean)?.[1];
  if (name) return { title: name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), statement: clean, link: true };
  if (clean.length <= 80) return { title: clean };
  return { title: `${clean.slice(0, 64).replace(/\s+\S*$/, '')}...`, statement: clean };
}

/** The same, together with the kind of page that the words speak of. What the reader has chosen always wins. */
export function pageOf(text, chosen) {
  const { link, ...page } = fromText(text);
  const type = chosen || guess(text)?.id || 'learn';
  return { ...page, type: link && type === 'learn' ? 'code' : type };
}

export function asMarkdown(p) {
  const t = typeOf(p);
  const thought = (x, i) => `${i + 1}. ${x.kind && x.kind !== 'idea' ? `(${kindOf(x).name.toLowerCase()}) ` : ''}${x.raw_thought}`;
  const result = /[;{}()]\n|=>/.test(p.solution || '') ? `\`\`\`\n${p.solution}\n\`\`\`` : p.solution;
  return [
    `# ${p.title}`,
    [t.name, t.id === 'code' && p.difficulty, p.topic].filter(Boolean).join(', '),
    p.brief && `## What it is about\n\n${plain(p.brief)}`,
    p.statement && `## How it was described\n\n${p.statement}`,
    p.thoughts.length && `## My thoughts\n\n${p.thoughts.map(thought).join('\n')}`,
    p.solution && `## ${t.result[0]}\n\n${result}`,
    p.cost && `${t.result[2]} ${p.cost}`,
    p.reconstruction,
    p.writeup && `---\n\n${p.writeup}`
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Hands the reader a file, without asking any server. */
export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
