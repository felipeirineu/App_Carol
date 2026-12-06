// Service worker: deixa o app abrir mesmo sem internet (o conteúdo da API não é guardado).
const VERSAO = 'carol-v63';
const ARQUIVOS = [
  './', 'index.html', 'css/app.css', 'js/app.js', 'js/demo.js', 'js/contatos-importacao.js', 'js/palavras.js', 'js/checklist.js', 'js/proposito-config.js', 'js/titulo.js', 'js/notificacoes.js', 'js/fotos-evento.js', 'js/rascunhos.js', 'manifest.webmanifest',
  'assets/mais-perto-de-deus.jpg', 'assets/prosperas.jpg', 'assets/conexao.jpg', 'assets/proposito.jpg', 'assets/consultoria.jpg', 'assets/carol.jpg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/badge-96.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' busca no servidor, sem reaproveitar a cópia que o navegador guardou por conta própria.
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((arquivo) => new Request(arquivo, { cache: 'reload' })))));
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
  // Fora as navegações (que não podem ser recriadas), confere sempre com o servidor: uma cópia antiga
  // no cache do navegador deixava o app preso na versão anterior mesmo depois de atualizar.
  const pedido = e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(
    fetch(pedido)
      .then((r) => {
        // Só guarda respostas boas: um erro temporário (503) não pode apagar a cópia que funciona sem internet.
        if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); }
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});

function destinoPush(caminho) {
  if (typeof caminho === 'string' && /^\/app\/#\/admin\/(evento\/\d+|(calendario|proposito)\/\d{4}-\d{2}-\d{2})$/.test(caminho)) return caminho;
  return '/app/#/admin';
}

self.addEventListener('push', (e) => {
  let aviso;
  try { aviso = e.data?.json(); } catch { /* usa o título padrão */ }
  e.waitUntil(self.registration.showNotification(aviso?.titulo || 'App da Carol', {
    body: aviso?.texto,
    icon: '/app/icons/icon-192.png',
    badge: '/app/icons/badge-96.png', // Android: ícone pequeno da barra de status (só a forma conta)
    tag: aviso?.chave,
    data: { caminho: destinoPush(aviso?.caminho) },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const destino = destinoPush(e.notification.data?.caminho);
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aberta = janelas.find((janela) => new URL(janela.url).pathname === '/app/');
    const janela = await aberta?.navigate(destino).catch(() => null);
    if (janela) await janela.focus();
    else await self.clients.openWindow(destino);
  })());
});
