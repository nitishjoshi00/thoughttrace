// Asks the live site and checks the answers: node evals/run.js https://thoughttrace.onrender.com
// With a word behind it, only the cases with that word in their name or job: node evals/run.js https://... recall
const { randomUUID } = require('node:crypto');
const { CASES } = require('./checks');

const base = process.argv[2] || 'http://localhost:3001';
const only = process.argv[3] || '';
const WANTED = CASES.filter((c) => c.job === only || c.name.includes(only));

async function ask({ job, page }) {
  const res = await fetch(`${base}/ai/${job}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-visitor': randomUUID() },
    body: JSON.stringify(page),
    signal: AbortSignal.timeout(120000)
  });
  if (!res.ok) throw new Error(`the server answered ${res.status}`);
  return { by: res.headers.get('x-answered-by'), text: await res.text() };
}

const pause = () => new Promise((ok) => setTimeout(ok, 7000)); // the free plans allow ten questions a minute

async function check(c) {
  let answer;
  let problem;
  try {
    answer = await ask(c);
    const result = c.good(answer.text);
    problem = result === true ? '' : result;
  } catch (error) {
    problem = error.message;
  }
  console.log(`${problem ? 'BAD ' : 'good'}  ${c.name}${problem && `: ${problem}`}  [${answer?.by || 'nobody'}]`);
  if (problem && answer) console.log(answer.text.replace(/^/gm, '      '));
  await pause();
  return !problem;
}

// The same question gets a different answer every time, so one bad answer can be bad luck. Whoever fails is asked once more.
// What fails twice is a real weakness. Both numbers are printed, because a visitor only ever gets the first answer.
(async () => {
  const failed = [];
  for (const c of WANTED) if (!(await check(c))) failed.push(c);
  console.log(`\n${WANTED.length - failed.length} of ${WANTED.length} good at once`);
  let twice = 0;
  if (failed.length) console.log('\nAsked again:');
  for (const c of failed) if (!(await check(c))) twice++;
  console.log(`\n${twice} failed twice`);
  process.exit(failed.length <= 4 && !twice ? 0 : 1);
})();
