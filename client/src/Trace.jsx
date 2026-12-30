import { useEffect, useRef } from 'react';
import { chance, piece } from './line';
import { gap, kindOf } from './words';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const css = (t) => (t?.kind || 'idea').replace(' ', '-');

/** The thoughts with a pencil line through them. Messy: they lie across the page and the line makes loops between them.
    Clear: the same thoughts, in a straight column. `clear` moves the page from one to the other. */
export default function Trace({ thoughts, clear, children, dot }) {
  const box = useRef(null);
  const at = useRef(clear ? 1 : 0);

  useEffect(() => {
    const root = box.current;
    let frame = 0;
    const draw = () => {
      const mess = 1 - at.current;
      const width = root.clientWidth;
      const size = Math.min(1, width / 620);
      const dots = [...root.querySelectorAll('li')].map((li, i) => {
        const thought = li.querySelector('.thought');
        const room = Math.max(0, width - thought.offsetWidth - 40);
        const x = (i % 2 ? 0.55 + chance(i, 1) * 0.45 : chance(i, 1) * 0.35) * room * mess;
        const y = (chance(i, 3) - 0.5) * 12 * mess;
        const turn = (chance(i, 2) - 0.5) * 7 * mess;
        li.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg)`;
        return [x + 15, li.offsetTop + thought.offsetTop + 22 + y];
      });
      root.firstElementChild.querySelectorAll('path').forEach((path, i) => path.setAttribute('d', piece(dots[i], dots[i + 1], i + 1, mess, size)));
    };
    const goal = clear ? 1 : 0;
    const from = at.current;
    const t0 = performance.now();
    const ms = CALM ? 0 : 1300;
    const step = (now) => {
      const t = ms ? Math.min(1, (now - t0) / ms) : 1;
      at.current = from + (goal - from) * ease(t);
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    if (from === goal) draw();
    else frame = requestAnimationFrame(step);
    const seen = new ResizeObserver(draw);
    seen.observe(root);
    document.fonts?.ready.then(draw);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, [clear, thoughts]);

  return (
    <div className={`trace ${clear ? 'is-clear' : ''}`} ref={box}>
      <svg aria-hidden="true">
        {thoughts.slice(1).map((t) => (
          <path key={t.id} className={css(t)} pathLength="1" />
        ))}
      </svg>
      <ol>
        {thoughts.map((t, i) => {
          const silence = gap(thoughts[i - 1], t);
          return (
            <li key={t.id} className={css(t)}>
              {silence && <span className="gap">{silence}</span>}
              <div className="thought">
                {dot ? dot(t, i) : <b aria-hidden="true">{kindOf(t).mark || i + 1}</b>}
                {children ? children(t) : <span>{t.raw_thought}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** A page as a small drawing: one dot for each thought, tangled until it has been explained. */
export function Scribble({ thoughts, clear }) {
  const some = thoughts.slice(0, 9);
  const mess = clear ? 0 : 1;
  const step = 212 / Math.max(1, some.length - 1);
  const dots = some.map((t, i) => [42 + (chance(i, 3) - 0.5) * 34 * mess, 14 + (some.length > 1 ? i * step : 0)]);
  return (
    <svg className="scribble" viewBox="0 0 240 84" aria-hidden="true">
      {some.slice(1).map((t, i) => (
        <path
          key={t.id}
          className={css(t)}
          pathLength="1"
          style={{ '--i': i }}
          d={piece(dots[i], dots[i + 1], i + 1, mess, Math.min(0.42, step / 90), true)}
        />
      ))}
      {some.map((t, i) => (
        <circle key={t.id} className={css(t)} cx={dots[i][1]} cy={dots[i][0]} r="5" />
      ))}
      {!some.length && <path className="blank" d="M14 42H226" />}
    </svg>
  );
}
