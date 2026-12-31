// The small line on a card, as numbers.
import { chance, piece } from './line';
import { glide } from './motion';

export const place = (some, mess) => {
  const step = 212 / Math.max(1, some.length - 1);
  return some.map((t, i) => [42 + (chance(i, 3) - 0.5) * 34 * mess, 14 + (some.length > 1 ? i * step : 0)]);
};
export const between = (dots, i, mess) => piece(dots[i], dots[i + 1], i + 1, mess, Math.min(0.42, 212 / Math.max(1, dots.length - 1) / 90), true);

/** Draws the small line again: from the tangle to where it belongs. */
export function untangle(svg, thoughts) {
  if (!svg?.classList.contains('is-clear')) return;
  const some = thoughts.slice(0, 9);
  const paths = svg.querySelectorAll('path');
  const circles = svg.querySelectorAll('circle');
  glide(svg, 1, 0, 950, (mess) => {
    const dots = place(some, mess);
    circles.forEach((c, i) => c.setAttribute('cy', dots[i][0].toFixed(1)));
    paths.forEach((p, i) => p.setAttribute('d', between(dots, i, mess)));
  });
}
