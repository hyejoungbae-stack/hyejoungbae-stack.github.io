/* 진보라 오피스 서비스 워커
   - 설치형 앱(PWA) 요건: fetch 리스너를 가진 서비스 워커
   - 전략: 같은 출처는 네트워크 우선(항상 최신), 실패할 때만 캐시
     → 창밖 실시간 날씨와 페이지 업데이트가 옛 캐시에 갇히지 않습니다.
   - 다른 출처(Open-Meteo 날씨 API, 폰트 CDN, 국내 뉴스 링크)는 건드리지 않고 그대로 통과
   - 앱 업그레이드: 페이지에서 {type:'SKIP_WAITING'} 또는 {type:'FORCE_UPDATE'} 메시지를 보내면
     기다리던 새 워커가 바로 활성화되고(필요하면 캐시도 비움) 앱이 스스로 새로고침됩니다. */
const CACHE = 'jinvora-office-v5';
/* 이 워커는 루트(오피스) 화면만 맡는다. /korea-news/, /profile/ 같은 하위 독립 프로젝트는
   자체 갱신·캐시 규칙을 그대로 쓰도록 가로채지도, 캐시하지도 않고 브라우저에 넘긴다. */
const BYPASS = /^\/(korea-news|profile)(\/|$)/;
const CORE = [
  '/',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/favicon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        // 일부 자산이 실패해도 설치는 계속 진행
        return Promise.all(CORE.map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
        }));
      })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== CACHE) return caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* ── 앱 업그레이드 요청 ───────────────────── */
self.addEventListener('message', function (event) {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'FORCE_UPDATE') {
    event.waitUntil(
      caches.keys()
        .then(function (keys) {
          return Promise.all(keys.map(function (key) { return caches.delete(key); }));
        })
        .catch(function () {})
        .then(function () { return self.skipWaiting(); })
    );
  }
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // 외부 API·CDN은 손대지 않음
  if (BYPASS.test(url.pathname)) return; // 하위 프로젝트는 그대로 통과 (옛 캐시가 뉴스를 비우지 않도록)

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(req, copy).catch(function () {});
          }).catch(function () {});
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          // 오프라인에서 페이지 이동이면 마지막으로 저장된 오피스 화면
          if (req.mode === 'navigate') {
            return caches.match('/').then(function (page) {
              return page || Response.error();
            });
          }
          return Response.error();
        });
      })
  );
});
