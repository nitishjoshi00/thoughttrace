// Small helpers that turn things into words.
import { typeOf } from './types';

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

/** A pasted link to a problem becomes a page with its name. */
export function fromLink(text) {
  const name = /^https?:\/\/\S+\/(?:problems?|challenges)\/([a-z0-9-]+)\S*$/i.exec(text.trim())?.[1];
  return name ? { title: name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), statement: text.trim() } : { title: text.trim() };
}

export function asMarkdown(p) {
  const t = typeOf(p);
  const thought = (x, i) => `${i + 1}. ${x.kind && x.kind !== 'idea' ? `(${kindOf(x).name.toLowerCase()}) ` : ''}${x.raw_thought}`;
  const result = /[;{}()]\n|=>/.test(p.solution || '') ? `\`\`\`\n${p.solution}\n\`\`\`` : p.solution;
  return [
    `# ${p.title}`,
    [t.name, t.id === 'code' && p.difficulty, p.topic].filter(Boolean).join(', '),
    p.statement && `## The task\n\n${p.statement}`,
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
export function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
