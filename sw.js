/* Service worker do Registro de Ponto.
   Estratégia: rede primeiro (sempre a versão mais nova quando há internet) e cache como reserva offline. */
const CACHE = 'ponto-v2.12.0';
const ESCOPO = self.registration.scope;
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icone-192.png',
  './icone-512.png',
  './icone-apple.png',
  './icone-maskable-512.png',
  './cab-porto.webp',
  './porto-inicio.webp',
  './fundo-porto.webp',
  './fundo-calendario.webp',
  './fundo-telas.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new URL(a, ESCOPO).href))));
  self.skipWaiting();
});

/* Só apaga caches deste app: os outros apps do mesmo endereço (ex.: Garagem) dividem o mesmo armazenamento */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k.startsWith('ponto-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      /* no-cache: confere com o servidor em vez de reaproveitar a cópia HTTP (o GitHub Pages guarda por 10 min) */
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        return (await cache.match(new URL('./index.html', ESCOPO).href)) || Response.error();
      }
      return Response.error();
    }
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window' }).then(lista => {
      const janela = lista.find(c => c.url.startsWith(ESCOPO));
      return janela ? janela.focus() : clients.openWindow(ESCOPO);
    })
  );
});
