import { parts } from './words';
import Markdown from './Markdown';

/** What the AI said, part by part: the answer, a small example, the way there, and one question back.
    While it is still writing, half a label can stand at the end. That is not for reading, so it is left out. */
export default function Answer({ text, live }) {
  const words = live ? text.replace(/(^|\n)[A-Z][A-Z ]{0,9}$/, '') : text;
  const list = parts(words);
  if (!list.length) return <Markdown>{words}</Markdown>;
  return list.map(({ name, text: part }, i) => (
    <section key={name + i} className={`part ${name}`}>
      {name === 'example' && <h3>For example</h3>}
      {name === 'your-turn' && <h3>Your turn</h3>}
      {name === 'knew' && <h3>You still knew</h3>}
      {name === 'missing' && <h3>Look at this again</h3>}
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
        <Markdown>{part}</Markdown>
      )}
    </section>
  ));
}
