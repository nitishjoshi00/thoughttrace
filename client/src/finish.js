// The AI can finish the sentence that somebody is writing. It is off until they want it, because then their words go to another
// company while they write, and not only when they ask.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { restOf } from './api.js';
import { snapshot } from './notebook.js';

const KEY = 'tt-finish';
const PAUSE = 650; // longer than between two words, shorter than a thought
const listeners = new Set();
let on = false;
try {
  on = localStorage.getItem(KEY) === 'on';
} catch {
  /* private window */
}

export const useFinishing = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => on
  );
export function turnFinishing() {
  on = !on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private window */
  }
  listeners.forEach((f) => f());
}

/** The sentence that is being written, or nothing if it is too early to say where it goes. */
export function begun(text) {
  const sentence = /[^.?!\n]*$/.exec(text)[0].trimStart();
  return sentence.length >= 10 && sentence.length <= 300 && sentence.trim().split(/\s+/).length >= 3 ? sentence : '';
}

/** What could come next after `text`, and a way to wave it off. It stays while somebody types the same words themselves. */
export function useFinish(text, problem) {
  const wanted = useFinishing();
  const [found, setFound] = useState({ text: null, rest: '' });
  const whole = found.text + found.rest;
  const rest = wanted && found.rest && text.startsWith(found.text) && whole.startsWith(text) ? whole.slice(text.length) : '';
  const known = found.text === text || !!rest;
  useEffect(() => {
    const sentence = begun(text);
    if (!wanted || !sentence || known) return;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      const thoughts = problem.thoughts.slice(-6).map((t) => ({ text: t.raw_thought }));
      restOf(snapshot().visitor, { title: problem.title, thoughts, begun: sentence }, stop.signal).then(
        (words) => stop.signal.aborted || setFound({ text, rest: words }),
        () => {} // no network, no suggestion
      );
    }, PAUSE);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [text, wanted, known, problem]);
  return [rest, () => setFound({ text, rest: '' })];
}
