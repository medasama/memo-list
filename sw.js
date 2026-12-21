const CACHE_NAME = 'memo-list-v10';
const STATIC_ASSETS = [
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './characters/memo.jpg',
  './characters/yaritai.jpg',
  './characters/todo.jpg',
  './characters/done.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // 更新の確認（no-store）はキャッシュを通さない
  if (event.request.cache === 'no-store') return;
  // ページ本体は常にネットワーク優先（リダイレクト入りのキャッシュ返却を避ける）
  if (event.request.mode === 'navigate') {
    // 新しい版がすぐ届くよう、ブラウザのキャッシュを使わずサーバーに確かめる
    event.respondWith(fetch(new Request(event.request, { cache: 'no-cache' })).catch(() => fetch(event.request)).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && !response.redirected && event.request.url.startsWith(self.location.origin)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
