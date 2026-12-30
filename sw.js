const CACHE = 'velada-hub-v39';
const SHELL = ['./manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.svg', './icons/favicon-32.png', './index.html', './aviso.js', './participante.html',
  './puntos.js', './ayuda.js', './rockola-orden.js', './velada-sfx.js', './team-maps.js', './duplas-fotos.js', './fases-extra.js', './fases-view.js', './hub-rounds.js',
  './buzzer-rounds.js', './buzz-fair.js', './auto-live.js', './round-host.js', './common-rounds.js', './velada-fotos.js', './ruleta-fx.js', './impostor.js', './reglas.js', './fixture.js', './dialogo.js', './roster.js', './fase2.js'];
const CDN_OK = /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function guardar(req, res) {
  if (res && (res.status === 200 || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  if (req.destination === 'audio' || req.destination === 'video') return;
  const url = new URL(req.url);
  // SDK de Firebase y librerías: del caché primero (no cambian), así la app arranca sin conexión
  if (url.origin !== self.location.origin) {
    if (!CDN_OK.test(req.url)) return;
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => guardar(req, res))));
    return;
  }
  // Propio: red primero con tope de 4 s (wifi flojo) y caché de respaldo
  e.respondWith(new Promise(resolve => {
    let listo = false;
    const desdeCache = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./participante.html') : null));
    const t = setTimeout(() => desdeCache().then(r => { if (r && !listo) { listo = true; resolve(r); } }), 4000);
    fetch(req).then(res => { clearTimeout(t); if (!listo) { listo = true; resolve(guardar(req, res)); } else guardar(req, res); })
      .catch(() => { clearTimeout(t); if (listo) return; desdeCache().then(r => { listo = true; resolve(r || Response.error()); }); });
  }));
});
