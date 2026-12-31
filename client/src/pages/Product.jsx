import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { stats } from '../api';

// Prices from the providers' own pages, checked on 30 December 2026. In dollars a month.
const PRICE = { server: 7, bigServer: 25, database: 25, site: 20, mail: 20, read: 0.3, wrote: 2.5, card: [0.015, 0.25] };

/** What a month costs with this many people. `size` is how much one answer reads and writes, in tokens. */
function month({ people, answers, paying, price }, size) {
  const ai = (people * answers * (size.read * PRICE.read + size.wrote * PRICE.wrote)) / 1e6;
  const parts = [
    ['Server that never sleeps', people > 1000 ? PRICE.bigServer : PRICE.server],
    ['Database with backups', PRICE.database],
    ['Website, business plan', PRICE.site],
    ['Reminder mails', people * 4 > 3000 ? PRICE.mail : 0],
    ['AI answers', ai]
  ];
  const cost = parts.reduce((n, [, x]) => n + x, 0);
  const keep = price - price * PRICE.card[0] - PRICE.card[1]; // what is left of one payment after the card fee
  const payers = Math.round((people * paying) / 100);
  return { parts, cost, payers, left: payers * keep - cost, need: Math.ceil(cost / keep) };
}
const usd = (n) => `$${n >= 100 ? Math.round(n).toLocaleString('en') : n.toFixed(2).replace(/\.00$/, '')}`;
const STEPS = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

function Calculator({ size, measured }) {
  const [v, setV] = useState({ step: 4, answers: 20, paying: 3, price: 6 });
  const people = STEPS[v.step];
  const m = month({ ...v, people }, size);
  const most = Math.max(...m.parts.map(([, x]) => x));
  const slide = (id, label, words, min, max) => (
    <label key={id}>
      <span>
        {label} <b>{words}</b>
      </span>
      <input type="range" min={min} max={max} value={v[id]} aria-valuetext={words} onChange={(e) => setV({ ...v, [id]: Number(e.target.value) })} />
    </label>
  );
  return (
    <div className="calc">
      <div className="sliders">
        {slide('step', 'People who use it', people.toLocaleString('en'), 0, STEPS.length - 1)}
        {slide('answers', 'Answers for each of them, a month', v.answers, 1, 100)}
        {slide('paying', 'How many of them pay', `${v.paying}%`, 0, 15)}
        {slide('price', 'What they pay, a month', usd(v.price), 2, 20)}
      </div>
      <div className="bill">
        <ul>
          {m.parts.map(([name, x]) => (
            <li key={name}>
              <span>{name}</span>
              <i style={{ transform: `scaleX(${x / most})` }} />
              <b>{usd(x)}</b>
            </li>
          ))}
        </ul>
        <p className="total" aria-live="polite">
          It costs <b>{usd(m.cost)}</b> a month, and{' '}
          {m.left >= 0 ? <mark>{usd(m.left)} is left over</mark> : <mark className="minus">{usd(-m.left)} is missing</mark>}.
        </p>
        <p>
          {m.payers} {m.payers === 1 ? 'person pays' : 'people pay'}, and it takes {m.need} to cover everything.
        </p>
      </div>
      <p className="hint">
        One answer reads about {size.read} tokens and writes about {size.wrote}.{' '}
        {measured ? 'That is measured on this site.' : 'That is an estimate until enough real answers are counted.'} The AI is counted at $0.30 and
        $2.50 for a million tokens, although this site runs on free models.
      </p>
    </div>
  );
}

const MONEY = [
  ['A server that never sleeps', 'It sleeps after 15 quiet minutes. The first answer waits half a minute.', '$7 a month'],
  ['A database with backups that never pauses', 'It pauses after a quiet week, so a job visits it every day. There are no backups.', '$25 a month'],
  ['AI without a daily limit', 'The free plans allow a few hundred answers a day, for everybody together.', 'about $1 for 1,000 answers'],
  ['The right to earn money with the site', 'The free plan of the website is for personal projects only.', '$20 a month'],
  [
    'Mails that remind you of a page',
    'Pages wait in "Come back to" until you open it. The first 3,000 mails a month are free, after that it costs.',
    '$20 a month'
  ],
  ['Taking payments', 'Nothing to pay for yet.', '1.5% + €0.25 each time'],
  ['A security check by somebody else', 'I test it myself. A company would ask for more before its notes go in here.', 'a real budget']
];
const NEXT = [
  [
    'Without money',
    [
      ['Accounts', 'Sign in with GitHub or a mail link. The notebook of the browser moves into the account.'],
      [
        'Finding pages by meaning',
        'Today it counts shared words. Embeddings would see that "the complement" and "what I still need" are the same idea.'
      ],
      ['Subjects', 'Pages belong to a course with an exam date, and the days on which they come back are planned backwards from it.'],
      ['Photos and drawings', "Maths and biology don't fit into lines of text. A photo of the paper notebook would."],
      ['A button in the code editor', 'The best moment to write a thought down is in the editor, not in another tab.']
    ]
  ],
  [
    'With the first paying people',
    [
      ['Pages for a team', 'A new colleague reads how somebody got to a decision, and not only what was decided.'],
      [
        'A question on every pull request',
        'If an AI wrote the code, the app asks its owner three questions before it is merged. The answers stay with the code.'
      ],
      ['For teachers', 'They see where a whole class got stuck, without seeing whose page it was.']
    ]
  ],
  [
    'With a real budget',
    [
      ['A model of our own', 'Trained on pages whose owners agreed, only for asking good questions. Smaller, cheaper, and nothing leaves the house.'],
      ['Running inside a company', 'Their servers, their model, their rules.'],
      [
        'Proof of understanding',
        'A page that shows an employer how somebody thinks. This needs care, because people would write for the reader and not for themselves.'
      ]
    ]
  ]
];

export default function Product() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    let here = true;
    stats()
      .then((s) => here && setNow(s))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);
  const enough = now?.ok >= 20;
  const size = enough ? { read: now.read_tokens, wrote: now.wrote_tokens } : { read: 900, wrote: 220 };
  return (
    <div className="page product">
      <h1>What if this was a product?</h1>
      <p className="lead">
        It is a project, and it is free. But I built it as if somebody would have to pay for it one day, and these are my answers to the questions
        that would come up.
      </p>

      <div className="why">
        <section>
          <h2>Why anybody needs it</h2>
          <p>
            Answers got cheap. An AI writes the code in seconds, and the homework too. What stayed expensive is knowing why something is right,
            noticing when it isn't, and still knowing it a month later.
          </p>
          <p>That part happens in the head and is gone the next day. This app keeps it.</p>
        </section>
        <section>
          <h2>Who would pay</h2>
          <p>
            <b>Nobody who learns alone.</b> They should have it for free, because they are the ones who bring it along to work.
          </p>
          <p>
            <b>Teams that write code with AI.</b> They merge more code than they understand, and they pay for that later, at night.
          </p>
          <p>
            <b>Schools and universities.</b> A finished program no longer shows whether a student understood it. The way there does.
          </p>
        </section>
        <section>
          <h2>Why not just ChatGPT?</h2>
          <p>
            For one question, use ChatGPT. It is better at it. But it is built to give the answer, and the answer ends the thinking. Here the notes
            are yours, in your order, the AI is held back on purpose, and the page comes back in a week to ask you again.
          </p>
        </section>
      </div>

      <section>
        <h2>What research says</h2>
        <ul className="studies">
          <li>
            <b>17% worse</b>
            <p>
              Nearly a thousand pupils practised maths with an AI. Those with a normal chatbot did 17% worse in the exam than pupils without any AI.
              With an AI that only gave hints, that harm was gone.
            </p>
            <p>So this one starts with a hint. It didn't make the pupils better than the others either, and I don't promise that.</p>
            <a href="https://doi.org/10.1073/pnas.2422633122">Bastani and others, PNAS 2025</a>
          </li>
          <li>
            <b>2 of 10</b>
            <p>
              Ten ways to learn were compared. Only two got the best grade: testing yourself, and spreading it over many days. Reading again and
              marking text were among the weakest.
            </p>
            <p>So there is an interview about your own page, and pages come back covered.</p>
            <a href="https://doi.org/10.1177/1529100612453266">Dunlosky and others, 2013</a>
          </li>
          <li>
            <b>35% faster</b>
            <p>
              352 people read that much faster in their best font than in their worst. But it was a different font for different people, and they
              didn't always know which one it was.
            </p>
            <p>So you can choose the letters, next to the moon at the bottom of the menu.</p>
            <a href="https://jeffhuang.com/papers/Readability_TOCHI22.pdf">Wallace and others, 2022</a>
          </li>
        </ul>
      </section>

      <section>
        <h2>The bigger idea: a friend for every subject</h2>
        <p className="lead">
          I built it for code first. But a student who half understands photosynthesis has the same mess in the head as I have in front of a bug. So
          the first kind of page is now simply something to learn, and the rest could grow into a place where students learn anything.
        </p>
        <div className="why">
          <section>
            <h3>It helps to clean up</h3>
            <p>Thoughts come half right and in the wrong order. You write them down anyway, and your friend helps to sort them.</p>
          </section>
          <section>
            <h3>It knows where you are stuck</h3>
            <p>A course starts at chapter one for everybody. This starts at your last note, because that is the place where you got lost.</p>
          </section>
          <section>
            <h3>It was there when you understood it</h3>
            <p>
              You forget things, and you know that you once knew them. Your friend explains them again with your own words and examples, because those
              worked for you before.
            </p>
          </section>
        </div>
      </section>

      <section>
        <h2>What a month would cost</h2>
        <Calculator size={size} measured={enough} />
      </section>

      <section>
        <h2>What works today, and what money would change</h2>
        <ul className="money">
          {MONEY.map(([what, today, price]) => (
            <li key={what}>
              <b>{what}</b>
              <span>{today}</span>
              <em>{price}</em>
            </li>
          ))}
        </ul>
        <p className="hint">Prices from the pages of Render, Supabase, Vercel, Resend and Stripe on 30 December 2026.</p>
      </section>

      <section>
        <h2>What I would build next</h2>
        <ol className="road">
          {NEXT.map(([when, things]) => (
            <li key={when}>
              <h3>{when}</h3>
              <dl>
                {things.map(([name, why]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{why}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <div className="why">
        <section>
          <h2>How I would know that it works</h2>
          <p>Not by how many people sign up. I would count who writes a second page in the second week, and how many answers were rated helpful.</p>
          {now && now.answers > 0 && (
            <p className="live">
              In the last 30 days the AI answered {now.ok} {now.ok === 1 ? 'question' : 'questions'} here
              {now.first_ms > 0 && <>, half of them within {(now.first_ms / 1000).toFixed(1)} seconds</>}
              {now.rated > 4 && <>, and {Math.round((100 * now.good) / now.rated)}% of the rated answers helped</>}.
            </p>
          )}
        </section>
        <section>
          <h2>What could go wrong</h2>
          <p>People like the idea of writing things down more than writing things down. That is why you can talk, and why one line is enough.</p>
          <p>
            If it explains something wrong to a student, that is worse than no answer. So it has to say when it isn't sure, and I have to keep testing
            that.
          </p>
          <p>And a company won't put its secrets into the notebook of a stranger. The last step above is there for a reason.</p>
        </section>
        <section>
          <h2>The first ten people</h2>
          <p>I would sit beside them. No numbers tell you why somebody closed the page after the first thought.</p>
        </section>
      </div>
      <p className="onward">
        <Link to="/built">How it is built, and what went wrong on the way</Link>
      </p>
    </div>
  );
}
