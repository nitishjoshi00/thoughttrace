import ReactMarkdown from 'react-markdown';

const KIND = [
  [/flow/i, 'flow'],
  [/strength/i, 'good'],
  [/sharpen/i, 'next']
];
const kind = (head) => KIND.find(([r]) => r.test(head))?.[1];

/** The answer of the AI has three headings. Each part gets its own sheet. If a model forgets the headings, the text is shown as it came. */
export default function Explanation({ text }) {
  const parts = text
    .split(/^\s*(?:#{1,4}\s+|\*\*(?=[^*\n]+\*\*\s*$))/m)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [head, ...rest] = p.split('\n');
      return { head: head.replace(/[*#:]+\s*$/, '').trim(), body: rest.join('\n').trim() };
    })
    .filter((p) => kind(p.head));
  if (!parts.length)
    return (
      <div className="sheet">
        <ReactMarkdown>{text}</ReactMarkdown>
      </div>
    );
  return parts.map(({ head, body }) => (
    <section key={head} className={`sheet ${kind(head)}`}>
      <h3>{head}</h3>
      <ReactMarkdown>{body}</ReactMarkdown>
    </section>
  ));
}
