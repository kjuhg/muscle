// 인터넷이 없어도 앱이 열리도록 파일을 저장해 둠.
// 열 때는 저장된 파일을 바로 쓰고, 뒤에서 새 버전을 받아 다음번에 반영함.
// GitHub API(기록 동기화)는 건드리지 않음.
const CACHE = 'muscle-app';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname === 'api.github.com') return;
  const mine = url.origin === location.origin, lib = /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname);
  if (!mine && !lib) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, {ignoreSearch: mine});
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; });
    if (hit){ e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
