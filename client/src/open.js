// A card opens into its page: the title on the card grows into the title of the page. Only where the browser can do it by itself,
// and never for somebody who asked for less movement. Everywhere else the link is a normal link.
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { CALM } from './motion';

export function useOpen() {
  const go = useNavigate();
  return (e, to) => {
    if (CALM || !document.startViewTransition || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const title = e.currentTarget.querySelector('b');
    title.style.viewTransitionName = 'title';
    const move = document.startViewTransition(() => {
      title.style.viewTransitionName = '';
      flushSync(() => go(to));
    });
    move.ready.catch(() => {}); // skipped, for example in a tab that nobody sees. The page is open anyway
    move.finished.catch(() => {});
  };
}
