// 설치한 앱이 인터넷이 없어도 열리게, 한 번 본 파일을 저장해 둔다.
// 화면(index.html)은 인터넷이 되면 항상 새로 받고, 나머지 파일은 저장본을 먼저 보여 준 뒤 뒤에서 새로 받아 둔다.
const CACHE = 'subway-v1';

// 화면이 쓰는 파일(스타일, 스크립트, 그림, 글꼴 스타일)을 모두 받아 둔 다음에 화면을 저장한다. 첫 방문 뒤 바로 인터넷을 꺼도 열리고,
// 새 버전의 화면과 옛 파일이 섞이지 않는다. 하나라도 받지 못하면 전에 저장한 것을 그대로 둔다.
async function save(res) {
  const cache = await caches.open(CACHE);
  const html = await res.clone().text();
  const urls = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => new URL(m[1], self.registration.scope))
    // 이 사이트의 파일과 글꼴 스타일만. 출처 링크 같은 바깥 페이지까지 받으면 그 사이트가 느릴 때 저장이 끝나지 않는다.
    .filter((u) => u.origin === location.origin || (u.host === 'fonts.googleapis.com' && u.pathname !== '/'));
  const need = new Set(urls.map((u) => u.href));
  await Promise.all([...need].map(async (u) => {
    if (await cache.match(u)) return;
    // 글꼴 스타일은 없어도 화면이 열리니, 받지 못해도 넘어간다
    await cache.add(u).catch((err) => { if (new URL(u).origin === location.origin) throw err; });
  }));
  await cache.put('./', res);
  // 이제 쓰지 않는 옛 버전 파일(주소 끝의 ?v= 값이 다른 것)을 지운다
  const old = (await cache.keys()).filter((r) => { const u = new URL(r.url); return u.origin === location.origin && u.searchParams.has('v') && !need.has(r.url); });
  await Promise.all(old.map((r) => cache.delete(r)));
}
const precache = async () => save(await fetch('./', { cache: 'reload' }));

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
      fetch(req).then((res) => { if (res.ok) e.waitUntil(save(res.clone()).catch(() => {})); return res; })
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
