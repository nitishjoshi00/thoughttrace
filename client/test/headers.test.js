// The browser only runs scripts that vercel.json knows. If one of these two drifts away, the page would stay white.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const file = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const policy = JSON.parse(file('vercel.json')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;

test('the one script inside index.html is on the list', () => {
  const scripts = [...file('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1);
  const hash = createHash('sha256').update(scripts[0]).digest('base64');
  assert.ok(policy.includes(`'sha256-${hash}'`), `put 'sha256-${hash}' into vercel.json`);
});

test('the page may talk to our server, and to nobody else', () => {
  assert.match(policy, /connect-src 'self' https:\/\/thoughttrace\.onrender\.com;/);
  assert.match(policy, /img-src 'self' data: blob:;/);
  assert.match(policy, /frame-ancestors 'none'/);
});
