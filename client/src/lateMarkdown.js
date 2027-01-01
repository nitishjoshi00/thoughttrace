import { createElement } from 'react';

// An answer is written by a model that has read somebody's notes, and a picture is loaded as soon as it is shown. So an address like
// "https://somewhere.example/?notes=..." in a picture would send those notes away without a click. Links need a click, pictures are left out.
const how = { disallowedElements: ['img'] };

// What turns Markdown into a page is a fifth of all our code, and nobody needs it for the first screen.
// So it comes right after that, and every page that wants it waits here.
let draw = null;
let loading = null;
const listeners = new Set();

export const load = () =>
  (loading ||= import('react-markdown').then(
    (found) => {
      draw = (text) => createElement(found.default, how, text);
      listeners.forEach((f) => f());
    },
    () => (loading = null) // no network right now. The next one who needs it tries again
  ));
export const subscribe = (f) => {
  listeners.add(f);
  load();
  return () => listeners.delete(f);
};
export const snapshot = () => draw;
