import ReactMarkdown from 'react-markdown';
import { parts } from './words';

/** What the AI said, part by part: the answer, a small example, the way there, and one question back.
    While it is still writing, half a label can stand at the end. That is not for reading, so it is left out. */
export default function Answer({ text, live }) {
  const words = live ? text.replace(/(^|\n)[A-Z][A-Z ]{0,9}$/, '') : text;
  const list = parts(words);
  if (!list.length) return <ReactMarkdown>{words}</ReactMarkdown>;
  return list.map(({ name, text: part }, i) => (
    <section key={name + i} className={`part ${name}`}>
      {name === 'example' && <h3>For example</h3>}
      {name === 'your-turn' && <h3>Your turn</h3>}
      {name === 'steps' ? (
        <ol>
          {part
            .split('\n')
            .filter((line) => line.trim())
            .map((line) => (
              <li key={line}>{line.replace(/^\s*(\d+[.)]|[-*])\s*/, '')}</li>
            ))}
        </ol>
      ) : (
        <ReactMarkdown>{part}</ReactMarkdown>
      )}
    </section>
  ));
}
