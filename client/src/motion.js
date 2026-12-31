// The few movements that need numbers. Everything else is in styles.css.
export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches; // somebody asked for less movement
const ease = (t) => 1 - (1 - t) ** 3;
const running = new WeakMap();

/** Calls `draw` with numbers from `from` to `to`. A new movement of the same thing takes over from the old one. */
export function glide(thing, from, to, ms, draw) {
  cancelAnimationFrame(running.get(thing));
  if (CALM) return draw(to);
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - t0) / ms));
    draw(from + (to - from) * ease(t));
    if (t < 1) running.set(thing, requestAnimationFrame(step));
  };
  running.set(thing, requestAnimationFrame(step));
}

/** Tilts the card in this place towards the mouse, like a sheet of paper that is held at one corner. Only for a mouse: a finger covers what it touches. */
export const tilt = {
  onPointerMove(e) {
    if (CALM || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.firstElementChild.style.transform = `perspective(900px) translateY(-6px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg)`;
  },
  onPointerLeave(e) {
    e.currentTarget.firstElementChild.style.transform = '';
  }
};

/** Deals the cards out from one pile, the first time the wall comes into view. On a phone they lie under each other, so there is no pile. */
export function deal(wall) {
  if (CALM || !wall || wall.clientWidth < 620) return () => {};
  const cards = [...wall.children];
  const middle = wall.clientWidth / 2;
  const moves = cards.map((card, i) => {
    const x = middle - card.offsetLeft - card.offsetWidth / 2;
    const y = cards[0].offsetTop + 24 - card.offsetTop;
    const turn = ((i * 7) % 11) - 5;
    const move = card.animate([{ transform: `translate(${x}px, ${y}px) rotate(${turn}deg)` }, { transform: 'none' }], {
      duration: 820,
      delay: (cards.length - 1 - i) * 60, // the one on top of the pile goes first
      easing: 'cubic-bezier(.2, .85, .25, 1)',
      fill: 'backwards'
    });
    move.pause();
    return move;
  });
  const seen = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      moves.forEach((m) => m.play());
    },
    { rootMargin: '0px 0px -22% 0px' }
  );
  seen.observe(wall);
  return () => {
    seen.disconnect();
    moves.forEach((m) => m.cancel());
  };
}
