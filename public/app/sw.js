// Service worker: deixa o app abrir mesmo sem internet (o conteúdo da API não é guardado).
const VERSAO = 'carol-v16';
const ARQUIVOS = [
  './', 'index.html', 'css/app.css', 'js/app.js', 'js/demo.js', 'js/contatos-importacao.js', 'js/palavras.js', 'js/checklist.js', 'manifest.webmanifest',
  'assets/mais-perto-de-deus.jpg', 'assets/prosperas.jpg', 'assets/conexao.jpg', 'assets/proposito.jpg', 'assets/consultoria.jpg', 'assets/carol.jpg', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)));
});

self.addEventListener('message', (e) => {
  if (e.data?.tipo === 'atualizar') e.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // Rede primeiro (sempre a versão mais nova); se estiver offline, usa a cópia guardada.
  e.respondWith(
    fetch(e.request)
      .then((r) => { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
