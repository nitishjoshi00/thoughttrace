// The letters of the notebook. There is no best font for everybody: people read up to a third faster in the one that suits them
// (Wallace and others, 2022), so the reader decides. The attribute on <html> is the truth, index.html sets it before the first picture.
import { useSyncExternalStore } from 'react';

export const LETTERS = [
  { id: 'hand', name: 'Handwritten' },
  { id: 'print', name: 'Printed' },
  { id: 'clear', name: 'Extra clear' }
];
const root = document.documentElement;
const listeners = new Set();
const now = () => root.dataset.letters || 'hand';

export const useLetters = () =>
  useSyncExternalStore((f) => {
    listeners.add(f);
    return () => listeners.delete(f);
  }, now);

export function chooseLetters(id) {
  root.dataset.letters = id;
  try {
    localStorage.setItem('tt-letters', id);
  } catch {
    /* private window */
  }
  listeners.forEach((f) => f());
}
