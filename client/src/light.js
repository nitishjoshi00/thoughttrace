// Paper by day, a blackboard by night. The class on <html> is the truth, index.html sets it before the first picture.
import { useSyncExternalStore } from 'react';

const root = document.documentElement;
const listeners = new Set();

export const useNight = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => root.classList.contains('night')
  );

export function turnLight() {
  const night = root.classList.toggle('night');
  document.querySelector('meta[name=theme-color]').content = night ? '#17302a' : '#f3f6fc';
  try {
    localStorage.setItem('tt-light', night ? 'night' : 'day');
  } catch {
    /* private window */
  }
  listeners.forEach((f) => f());
}
