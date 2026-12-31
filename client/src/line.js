// The pencil line of this app, as numbers. It goes from thought to thought and makes loops on the way.
// `mess` is 1 for the tangled line and 0 for the straight one, and everything between is a step of the animation.

/** The same thought always lies in the same place, however often the page is drawn. */
export const chance = (i, k) => {
  const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5;
  return x - Math.floor(x);
};

/** The line on a page. It leaves a thought at its dot, goes to the free space between the two thoughts, makes its loops there and drops into the next
    dot. So it never runs behind the words. `low` is where the words of the first one end, `top` is where those of the next one begin. */
export function trail(a, b, i, mess) {
  const my = Math.max(a.y + 16, (a.low + b.top) / 2);
  const c1 = my + (my - a.y) * 0.35;
  const c2 = my - (b.y - my) * 0.35;
  const wide = Math.abs(b.x - a.x);
  const way = b.x < a.x ? -1 : 1;
  const turns = 2;
  const r = Math.min(8 + chance(i, 4) * 8, Math.max(5, (b.top - a.low) * 0.55)) * mess;
  const across = Math.max(r * 1.5, (wide * 0.34 * mess) / turns); // wide enough to close the loop, however far the line has to go
  const points = [];
  for (let k = 0; k <= 48; k++) {
    const t = k / 48;
    const u = 1 - t;
    const x = u * u * (u + 3 * t) * a.x + t * t * (t + 3 * u) * b.x;
    const y = u * u * u * a.y + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * b.y;
    const swell = Math.sin(Math.PI * t);
    const angle = 2 * Math.PI * turns * t;
    points.push(`${(x - way * across * swell * Math.sin(angle)).toFixed(1)} ${(y - r * swell ** 2 * Math.cos(angle)).toFixed(1)}`);
  }
  return `M${points.join('L')}`;
}

/** The small one on a card, from point a to point b. `flip` turns a line that runs downwards into one that runs to the right. */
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

/** The line in the logo: tangled on the left, straight on the right. With `mess` 0 it is straight all the way. */
export function logo(mess) {
  const N = 110;
  const from = 4 + 7 * mess;
  let points = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N;
    const r = mess * 12 * Math.max(0, 1 - t / 0.7) ** 0.85;
    const angle = 2.4 + 2 * Math.PI * 2.6 * Math.min(1, t / 0.7);
    return [from + (58 - from) * t ** (1 + 0.35 * mess) - r * Math.sin(angle), 17 - r * Math.cos(angle)];
  });
  for (let k = 0; k < 14; k++)
    points = points.map((p, i) => (i && i < N ? [0, 1].map((j) => (points[i - 1][j] + 2 * p[j] + points[i + 1][j]) / 4) : p)); // rounds the corner where the loops end
  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
}
