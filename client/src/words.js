// Small helpers that turn things into words.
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

/** A pasted link to a problem becomes a page with its name. */
export function fromLink(text) {
  const name = /^https?:\/\/\S+\/problems?\/([a-z0-9-]+)\S*$/i.exec(text.trim())?.[1];
  return name ? { title: name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), statement: text.trim() } : { title: text.trim() };
}

export function asMarkdown(p) {
  return [
    `# ${p.title}`,
    `${p.difficulty}, ${p.topic}`,
    p.statement && `## The task\n\n${p.statement}`,
    p.thoughts.length &&
      `## My thoughts\n\n${p.thoughts.map((t, i) => `${i + 1}. ${t.kind && t.kind !== 'idea' ? `(${kindOf(t).name.toLowerCase()}) ` : ''}${t.raw_thought}`).join('\n')}`,
    p.solution && `## My solution\n\n\`\`\`\n${p.solution}\n\`\`\`${p.cost ? `\n\n${p.cost}` : ''}`,
    p.reconstruction
  ]
    .filter(Boolean)
    .join('\n\n');
}
