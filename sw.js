// 인터넷이 없어도 앱이 열리도록 파일을 저장해 둠.
// 앱 파일: 열 때마다 서버에 바뀌었는지 먼저 물어봐서(안 바뀌었으면 아주 짧은 응답) 새 버전을 바로 씀.
//          인터넷이 없거나 4초 넘게 걸리면 저장해 둔 파일을 씀.
// 외부 라이브러리·글꼴: 저장본을 바로 쓰고 뒤에서 새로 받아 둠.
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
    // 앱 파일은 브라우저 캐시를 건너뛰고 서버에 확인 (no-cache = 바뀌었는지 물어보기)
    const net = (mine ? fetch(req.url, {cache:'no-cache', credentials:'same-origin'}) : fetch(req))
      .then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    if (!mine) return hit;
    const fresh = net.then(res => res.ok ? res : hit, () => hit);
    return Promise.race([fresh, new Promise(r => setTimeout(() => r(hit), 4000))]);
  }));
});
