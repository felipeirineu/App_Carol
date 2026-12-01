// A agenda faz as consultas pela rede. Links pessoais e respostas da API não entram em cache.
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function destino(caminho) {
  return typeof caminho === 'string' && /^\/agenda\/minha\/#inscricao-\d+$/.test(caminho) ? caminho : '/agenda/minha/';
}

self.addEventListener('push', (e) => {
  let aviso;
  try { aviso = e.data?.json(); } catch { /* usa o título padrão */ }
  e.waitUntil(self.registration.showNotification(aviso?.titulo || 'Agenda da Carol', {
    body: aviso?.texto, icon: '/app/icons/icon-192.png', tag: aviso?.chave,
    data: { caminho: destino(aviso?.caminho) },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const caminho = destino(e.notification.data?.caminho);
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aberta = janelas.find((janela) => new URL(janela.url).pathname.startsWith('/agenda/'));
    const janela = await aberta?.navigate(caminho).catch(() => null);
    if (janela) await janela.focus();
    else await self.clients.openWindow(caminho);
  })());
});
