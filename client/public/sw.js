// Opens the app without a network. The page itself is always asked for first, so a new version is never held back.
// The files in /assets have their content in their name and never change, so those come from here.
const NAME = 'thoughttrace-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const keep = async (key, answer) => {
  if (answer.ok) await (await caches.open(NAME)).put(key, answer.clone());
  return answer;
};

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return; // the server is not our business here
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((answer) => keep('/', answer))
        .catch(() => caches.match('/'))
    );
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(request).then((kept) => kept || fetch(request).then((answer) => keep(request, answer))));
  }
});
