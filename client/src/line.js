// The pencil line of this app, as numbers. It goes from thought to thought and makes loops on the way.
// `mess` is 1 for the tangled line and 0 for the straight one, and everything between is a step of the animation.

/** The same thought always lies in the same place, however often the page is drawn. */
export const chance = (i, k) => {
  const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5;
  return x - Math.floor(x);
};

/** The path from point a to point b, written for a line that runs downwards. `flip` turns it into one that runs to the right. */
export function piece([ax, ay], [bx, by], i, mess, size, flip) {
  const at = (x, y) => (flip ? `${y.toFixed(1)} ${x.toFixed(1)}` : `${x.toFixed(1)} ${y.toFixed(1)}`);
  const side = i % 2 ? 1 : -1;
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const r = (24 + chance(i, 4) * 34) * mess * size;
  const pull = mess * size;
  return [
    `M${at(ax, ay)}`,
    `C${at(ax + side * 110 * pull, ay + 14 * size)} ${at(mx + side * r * 2.4, my - r)} ${at(mx, my - r * 0.4)}`, // out, and into a loop
    `C${at(mx - side * r * 2.2, my + r * 0.4)} ${at(mx - side * r * 1.4, my + r * 1.7)} ${at(mx + side * r * 0.5, my + r * 0.6)}`,
    `C${at(mx + side * r * 1.8, my - r * 0.3)} ${at(bx - side * 90 * pull, by - 16 * size)} ${at(bx, by)}`
  ].join('');
}
