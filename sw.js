// オフライン対応のサービスワーカー
// ・ページ本体と日ごとの問題：最新版を先に取りに行く（2.5秒待っても来なければキャッシュ）
// ・それ以外：キャッシュから即座に表示し、裏で最新版を取得する（次回起動時に反映）
const CACHE = 'eshikaku-py-drill-v8';
const ASSETS = [
  './', 'index.html', 'css/style.css', 'js/app.js', 'js/notes.js',
  'js/data/ch1.js', 'js/data/ch2.js', 'js/data/ch3.js', 'js/data/ch4.js', 'js/data/ch5.js',
  'js/data/ch6.js', 'js/data/ch7.js', 'js/data/ch8.js', 'js/data/ch9.js',
  'js/daily/plan.js',
  'js/daily/exam.js',
  'js/daily/2027-01-01.js',
  'js/daily/2027-01-02.js',
  'js/daily/2027-01-03.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(e.request, { ignoreSearch: true }).then((cached) => {
        const fresh = fetch(e.request)
          .then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; })
          .catch(() => cached);
        const newest = e.request.mode === 'navigate' || e.request.url.includes('/js/daily/');
        if (!cached || !newest) return cached || fresh;
        return Promise.race([
          fresh.then((res) => (res.ok ? res : cached)),
          new Promise((ok) => setTimeout(() => ok(cached), 2500))
        ]);
      })
    )
  );
});
