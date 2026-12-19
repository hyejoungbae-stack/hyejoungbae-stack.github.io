/* 진보라 오피스 서비스 워커 (캐시 v44)
   - 설치형 앱(PWA) 요건: fetch 리스너를 가진 서비스 워커
   - 원칙: 화면(HTML)과 미니게임(/games/), 하위 프로젝트(/korea-news/, /profile/), 데이터(/data/)는
     fetch(req, {cache:'no-store'})로 네트워크에서 항상 최신을 받는다.
     → GitHub Pages의 cache-control: max-age=600(10분) HTTP 캐시에 옛 화면이 갇히지 않습니다.
     → 네트워크가 실패했을 때만 캐시로 폴백합니다.
   - 그 밖의 같은 출처 정적 자산은 네트워크 우선(성공 시 캐시 갱신), 실패 시 캐시
   - 다른 출처(Open-Meteo 날씨 API, 폰트 CDN, 뉴스 링크)는 건드리지 않고 그대로 통과
   - 대용량 영상(jinvora-promo.mp4, christmas-popup.mp4)은 프리캐시(CORE)에 넣지 않는다 —
     설치 시 내려받는 용량을 늘리지 않고, 재생할 때마다 네트워크에서 받는다.
   - 앱 업그레이드: 페이지에서 {type:'SKIP_WAITING'} 또는 {type:'FORCE_UPDATE'} 메시지를 보내면
     기다리던 새 워커가 바로 활성화되고(필요하면 캐시도 비움) 앱이 스스로 새로고침됩니다. */
const CACHE = 'jinvora-office-v44';
/* 항상 네트워크에서 최신을 받아야 하는 경로 (미니게임·하위 프로젝트·데이터) */
const FRESH = /^\/(games|korea-news|profile|data)(\/|$)/;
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
        // 일부 자산이 실패해도 설치는 계속 진행 (no-store로 옛 HTTP 캐시를 쓰지 않게)
        return Promise.all(CORE.map(function (url) {
          return cache.add(new Request(url, { cache: 'no-store' })).catch(function () {});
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

function remember(req, res) {
  if (!res || !res.ok || res.type !== 'basic') return;
  // 캐시 무효화용 타임스탬프(?u=·?v=1712345678901)는 매번 새 키가 되므로 저장하지 않는다
  try {
    if (/[?&](u|v)=\d{10,}/.test(new URL(req.url).search)) return;
  } catch (e) {}
  const copy = res.clone();
  caches.open(CACHE)
    .then(function (cache) { return cache.put(req, copy); })
    .catch(function () {});
}

/* 네트워크 최우선 + no-store: HTTP 캐시(10분)를 건너뛰고 항상 서버 최신을 받는다.
   실패했을 때만 캐시 → 마지막 화면 순서로 폴백. */
function networkFresh(req) {
  return fetch(req, { cache: 'no-store' })
    .then(function (res) {
      remember(req, res);
      return res;
    })
    .catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') {
          return caches.match('/').then(function (page) {
            return page || Response.error();
          });
        }
        return Response.error();
      });
    });
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // 외부 API·CDN은 손대지 않음

  /* 화면 문서(HTML)와 미니게임·하위 프로젝트는 언제나 서버 최신 */
  const isDoc = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').indexOf('text/html') !== -1;
  if (isDoc || FRESH.test(url.pathname)) {
    event.respondWith(networkFresh(req));
    return;
  }

  event.respondWith(
    fetch(req)
      .then(function (res) {
        remember(req, res);
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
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
