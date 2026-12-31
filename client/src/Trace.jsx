import { useEffect, useRef } from 'react';
import { chance, trail } from './line';
import { CALM } from './motion';
import { between, place } from './scribble';
import { gap, kindOf } from './words';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const css = (t) => (t?.kind || 'idea').replace(' ', '-');

/** The thoughts with a pencil line through them. Messy: they lie across the page and the line makes loops between them.
    Clear: the same thoughts, in a straight column. `clear` moves the page from one to the other.
    `shown`: so many of them can be seen. The others already have their place, so nothing below jumps when they come. */
export default function Trace({ thoughts, clear, children, dot, shown = Infinity }) {
  const box = useRef(null);
  const at = useRef(clear ? 1 : 0);

  useEffect(() => {
    const root = box.current;
    let frame = 0;
    const draw = () => {
      const mess = 1 - at.current;
      const width = root.clientWidth;
      const dots = [...root.querySelectorAll('li')].map((li, i) => {
        const thought = li.querySelector('.thought');
        const room = Math.max(0, width - thought.offsetWidth - 40);
        const x = (i % 2 ? 0.55 + chance(i, 1) * 0.45 : chance(i, 1) * 0.35) * room * mess;
        const y = (chance(i, 3) - 0.5) * 12 * mess;
        const turn = (chance(i, 2) - 0.5) * 5 * mess;
        li.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg)`;
        const top = li.offsetTop + y;
        const y0 = top + thought.offsetTop;
        return {
          x: x + 15,
          y: y0 + 22,
          top: top + (li.querySelector('.gap')?.offsetTop ?? thought.offsetTop + 4),
          low: y0 + thought.offsetHeight - 4
        };
      });
      root.firstElementChild.querySelectorAll('path').forEach((path, i) => path.setAttribute('d', trail(dots[i], dots[i + 1], i + 1, mess)));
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
        {thoughts.slice(1).map((t, i) => (
          <path key={t.id} className={`${css(t)} ${i + 1 < shown ? '' : 'later'}`} pathLength="1" />
        ))}
      </svg>
      <ol>
        {thoughts.map((t, i) => {
          const silence = gap(thoughts[i - 1], t);
          return (
            <li key={t.id} className={`${css(t)} ${i < shown ? '' : 'to-come'}`}>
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
export function Scribble({ thoughts, clear, ref }) {
  const some = thoughts.slice(0, 9);
  const mess = clear ? 0 : 1;
  const dots = place(some, mess);
  return (
    <svg className={`scribble ${clear ? 'is-clear' : ''}`} viewBox="0 0 240 84" aria-hidden="true" ref={ref}>
      {some.slice(1).map((t, i) => (
        <path key={t.id} className={css(t)} pathLength="1" style={{ '--i': i }} d={between(dots, i, mess)} />
      ))}
      {some.map((t, i) => (
        <circle key={t.id} className={css(t)} cx={dots[i][1]} cy={dots[i][0]} r="5" />
      ))}
      {!some.length && <path className="blank" d="M14 42H226" />}
    </svg>
  );
}
