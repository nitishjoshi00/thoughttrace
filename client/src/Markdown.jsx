import { useSyncExternalStore } from 'react';
import { snapshot, subscribe } from './lateMarkdown';

const AS_IT_CAME = { whiteSpace: 'pre-wrap' };

/** What the AI wrote. Until everything for it has arrived, the text is shown as it came. */
export default function Markdown({ children }) {
  const draw = useSyncExternalStore(subscribe, snapshot);
  return draw ? draw(children) : <p style={AS_IT_CAME}>{children}</p>;
}
