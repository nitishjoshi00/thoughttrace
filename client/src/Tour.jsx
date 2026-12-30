import { useEffect, useRef, useState } from 'react';
import { EXAMPLES } from './examples';
import Icon from './Icon';
import Trace from './Trace';

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const site = EXAMPLES.find((e) => e.id === 'empty-site');
const moon = EXAMPLES.find((e) => e.id === 'moon');
const coins = EXAMPLES.find((e) => e.id === 'coin-change');

// Each scene gets the number of its step, and draws what is there at that step. So a pause is only a number that stops counting.
const CODE = [
  'function twoSum(nums, target) {',
  '  const seen = new Map();',
  '  for (const [i, n] of nums.entries()) {',
  '    const other = seen.get(target - n);',
  '    if (other >= 0) return [other, i];',
  '    seen.set(n, i);',
  '  }',
  '}'
];
function Written({ step }) {
  return (
    <>
      <pre className="code typed">
        {CODE.map((line, i) => (
          <span key={line + i} className={i < step ? 'on' : ''}>{`${line}\n`}</span>
        ))}
      </pre>
      {step > 8 && <p className="says you">Nice. Why a map, and not two loops?</p>}
      {step > 9 && <p className="hand">ehm... the AI said so</p>}
    </>
  );
}

const HINT =
  'Good question. The server is fine, so go one step further back. What sits between it and your notes, and what does it do when nobody visits?'.split(
    ' '
  );
function Asked({ step }) {
  return (
    <>
      {step > 0 && <p className="says you">The server is up, but the page is empty. What now?</p>}
      {step === 1 && (
        <div className="working">
          <svg viewBox="0 0 120 40" aria-hidden="true">
            <path
              pathLength="1"
              d="M4 22C14 4 30 6 26 20S8 32 16 16 44 2 46 18s-16 18-14 4S58 4 64 18s-14 16-12 4S82 4 86 18s-12 14-10 4 22-14 40-4"
            />
          </svg>
          <p>
            <b>Reading your page</b>
          </p>
        </div>
      )}
      {step > 1 && <p className="says ai">{HINT.slice(0, (step - 1) * 3).join(' ')}</p>}
    </>
  );
}

function Sorted({ step }) {
  return (
    <>
      <Trace thoughts={coins.thoughts} clear={step > 0} />
      <p className="labels">
        {[
          ['flow', 'How your thinking flowed'],
          ['good', 'Strengths'],
          ['next', 'Sharpen this']
        ].map(([kind, words], i) => (
          <span key={kind} className={`${kind} ${step > i + 1 ? 'on' : ''}`}>
            {words}
          </span>
        ))}
      </p>
    </>
  );
}

function Marked({ step }) {
  return (
    <>
      {step > 0 && <p className="says ai">Why did you not just always take the biggest coin?</p>}
      {step > 1 && <p className="says you">Because with 1, 3 and 4 it needs three coins for 6, and two threes are enough.</p>}
      {step > 2 && (
        <p className="mark-circle">
          8<small>/10</small>
          <svg viewBox="0 0 120 100" aria-hidden="true">
            <path pathLength="1" d="M70 8C30 2 6 26 8 52s30 44 62 40 48-30 40-56S72 2 40 12" />
          </svg>
        </p>
      )}
      {step > 3 && <p className="hand">Clear reason, with an example. Say what it costs, too.</p>}
    </>
  );
}

const BACK = [1, 4, 11, 27];
const AGAIN =
  "Sure. First you thought it doesn't turn at all. Then you walked around a chair, kept looking at it, and had turned once yourself. The moon does the same with us.".split(
    ' '
  );
function Again({ step }) {
  if (step > 3)
    return (
      <>
        <p className="hand">a month later...</p>
        <p className="says you">{moon.title} I forgot this.</p>
        {step > 4 && <p className="says ai">{AGAIN.slice(0, (step - 4) * 4).join(' ')}</p>}
      </>
    );
  return (
    <>
      <div className="month" role="img" aria-label="The page comes back after 1, 3 and 7 days, and then later and later">
        {Array.from({ length: 35 }, (_, i) => {
          const at = BACK.indexOf(i);
          return (
            <i key={i} className={i === 0 ? 'l3' : at >= 0 && step > at ? 'l1 on' : ''}>
              {i === 0 ? '' : at >= 0 && step > at ? '✓' : ''}
            </i>
          );
        })}
      </div>
      <p className="hand">{['written today', 'tomorrow you still know it', '3 days later, too', 'a week later, almost'][step]}</p>
    </>
  );
}

const SCENES = [
  {
    name: 'The problem',
    words: 'You read it, or an AI wrote it for you. Then somebody asks you why it works.',
    steps: [250, 200, 200, 300, 300, 200, 150, 150, 900, 1500],
    show: Written
  },
  {
    name: 'Write',
    words: 'So write down what you think, while you think it. Dead ends too. Type, or just talk.',
    steps: [1100, 1100, 1100, 1100, 1100],
    show: ({ step }) => <Trace thoughts={site.thoughts.slice(0, step + 1)} clear={false} />
  },
  {
    name: 'Ask',
    words: 'Stuck? Ask. The AI has read your page, and it answers with a hint instead of the solution.',
    steps: [500, 1700, ...Array(9).fill(260)],
    show: Asked
  },
  {
    name: 'Sort',
    words: 'At the end it puts the mess in order: how you got there, what was good, what is missing.',
    steps: [1200, 1500, 500, 500],
    show: Sorted
  },
  {
    name: 'Practise',
    words: 'Then it plays the interviewer. Four questions about your own page, and honest marks.',
    steps: [500, 1900, 1900, 1200],
    show: Marked
  },
  {
    name: 'Remember',
    words: "The page comes back, each time a little later. And if it's gone, your friend explains it again, with your own pictures.",
    steps: [1000, 1000, 1000, 1500, 1500, ...Array(8).fill(280)],
    show: Again
  }
];

/** The whole idea in under a minute. It plays by itself, a click stops it, and the names above lead to each scene. */
export default function Tour() {
  const [at, setAt] = useState({ scene: 0, step: CALM ? 99 : 0 });
  const [playing, setPlaying] = useState(!CALM);
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  const scene = SCENES[at.scene];
  const Show = scene.show;

  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !seen) return;
    const more = at.step < scene.steps.length;
    const next = () => setAt(more ? { ...at, step: at.step + 1 } : { scene: (at.scene + 1) % SCENES.length, step: 0 });
    const t = setTimeout(next, more ? scene.steps[at.step] : 3200);
    return () => clearTimeout(t);
  }, [at, playing, seen, scene]);

  const go = (i, stop = true) => {
    setAt({ scene: (i + SCENES.length) % SCENES.length, step: CALM ? 99 : 0 });
    if (stop && CALM) setPlaying(false);
  };
  const done = Math.min(1, (at.step + 1) / (scene.steps.length + 1));
  return (
    <section className={`tour ${playing ? '' : 'paused'}`} ref={box} aria-label="How it works, in six scenes">
      <div className="scenes" role="tablist" aria-label="Scenes">
        {SCENES.map((s, i) => (
          <button key={s.name} type="button" role="tab" aria-selected={i === at.scene} onClick={() => go(i)}>
            <i>
              <b style={{ transform: `scaleX(${i < at.scene ? 1 : i > at.scene ? 0 : done})` }} />
            </i>
            {s.name}
          </button>
        ))}
      </div>
      <div className="stage" onClick={() => setPlaying(!playing)}>
        <p className="says-what" key={`w${at.scene}`} aria-live="polite">
          {scene.words}
        </p>
        <div className="scene" key={at.scene}>
          <Show step={at.step} />
        </div>
      </div>
      <div className="remote">
        <button type="button" className="round" aria-label="Scene before" onClick={() => go(at.scene - 1)}>
          <Icon name="back" />
        </button>
        <button type="button" className="btn small" onClick={() => setPlaying(!playing)}>
          <Icon name={playing ? 'pause' : 'play'} />
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="round" aria-label="Next scene" onClick={() => go(at.scene + 1)}>
          <Icon name="next" />
        </button>
      </div>
    </section>
  );
}
