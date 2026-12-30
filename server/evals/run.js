// Asks the live site and checks the answers: node evals/run.js https://thoughttrace.onrender.com
const { randomUUID } = require('node:crypto');
const { CASES } = require('./checks');

const base = process.argv[2] || 'http://localhost:3001';
const visitor = randomUUID();

async function ask({ job, page }) {
  const res = await fetch(`${base}/ai/${job}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-visitor': visitor },
    body: JSON.stringify(page),
    signal: AbortSignal.timeout(120000)
  });
  if (!res.ok) throw new Error(`the server answered ${res.status}`);
  return { by: res.headers.get('x-answered-by'), text: await res.text() };
}

(async () => {
  let good = 0;
  for (const c of CASES) {
    let result, answer;
    try {
      answer = await ask(c);
      result = c.good(answer.text);
    } catch (error) {
      result = error.message;
    }
    if (result === true) good++;
    console.log(`${result === true ? 'good' : 'BAD '}  ${c.name}${result === true ? '' : `: ${result}`}  [${answer?.by || 'nobody'}]`);
    if (result !== true && answer) console.log(answer.text.replace(/^/gm, '      '));
    await new Promise((ok) => setTimeout(ok, 7000)); // the free plans allow ten questions a minute
  }
  console.log(`\n${good} of ${CASES.length} good`);
  process.exit(good >= CASES.length - 1 ? 0 : 1); // a small model may have one bad day, but not two
})();
