// 설치한 앱이 인터넷이 없어도 열리게, 한 번 본 파일을 저장해 둔다.
// 화면(index.html)은 인터넷이 되면 항상 새로 받고, 나머지 파일은 저장본을 먼저 보여 준 뒤 뒤에서 새로 받아 둔다.
const CACHE = 'subway-v1';

// 설치할 때 화면이 쓰는 파일(스타일, 스크립트, 그림, 글꼴 스타일)을 미리 받아 둔다. 첫 방문 뒤 바로 인터넷을 꺼도 열리게 한다.
async function precache() {
  const cache = await caches.open(CACHE);
  const res = await fetch('./', { cache: 'reload' });
  const html = await res.clone().text();
  await cache.put('./', res);
  const urls = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
  await Promise.all([...new Set(urls)].map((u) => cache.add(new URL(u, self.registration.scope).href).catch(() => {})));
}

self.addEventListener('install', (e) => { e.waitUntil(precache().catch(() => {}).then(() => self.skipWaiting())); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put('./', c)); } return res; })
        .catch(() => caches.match('./').then((r) => r || caches.match(req)))
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then((cache) => cache.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }).catch(() => hit);
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }))
  );
});
