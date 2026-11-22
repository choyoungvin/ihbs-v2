/*
 * IHBS 서비스 워커
 * - HTML 페이지 이동: network-first (캐시 저장 안 함), 오프라인이면 /offline.html
 * - 정적 파일(_next/static, 아이콘, 폰트)만 cache-first
 * - /admin, /api, 외부(Supabase 등) 요청은 절대 캐시하지 않는다
 * 새 버전 배포 시 아래 CACHE_VERSION 을 올리면 이전 캐시가 정리된다.
 */
const CACHE_VERSION = "v4";
// 내 컴퓨터(localhost)에서는 캐시하지 않는다: 개발 서버는 파일 이름이 안 바뀌어 옛 CSS/JS 가 계속 나온다
const LOCAL = ["localhost", "127.0.0.1", "[::1]"].includes(self.location.hostname);
const STATIC_CACHE = `ihbs-static-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ihbs-") && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isNeverCache(url) {
  return (
    url.origin !== self.location.origin ||
    url.pathname === "/admin" ||
    url.pathname.startsWith("/admin/") ||
    url.pathname.startsWith("/api/")
  );
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(?:woff2?|ttf|otf)$/.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (LOCAL || request.method !== "GET") return;
  const url = new URL(request.url);

  // 관리자/API/외부 요청: 서비스 워커가 관여하지 않는다 (브라우저 기본 네트워크 동작)
  if (isNeverCache(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok && res.type === "basic") {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
  // 그 외(RSC 데이터 요청 등)는 네트워크 그대로
});
