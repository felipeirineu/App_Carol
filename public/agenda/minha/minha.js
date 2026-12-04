import { api, dataEvento, esc, ligarConvite, ligarCopiaPix, linkPagamento, listaEncontros, opcoesPagamento } from '../componentes.js';
import { esquecerLink, guardarLink, iniciarPwa, linkPessoal, linksGuardados } from '../links.js';

const box = document.querySelector('#minha-inscricao');
const titulo = document.querySelector('#titulo');
const agenda = document.querySelector('#proximos-encontros');
const entrada = linkPessoal(location.href);
if (location.search) history.replaceState(null, '', '/agenda/minha/' + location.hash);
const INSTAGRAM = 'https://www.instagram.com/maispertodedeus.mulheres/';
const notificadas = new Set();
let pedido = 0;
let observadorLista;

function detalhe(e) {
  const confirmado = ['pago', 'confirmado'].includes(e.status);
  const endereco = [e.local_nome, e.local_endereco, e.local_cidade].filter(Boolean).join(' · ');
  const mapa = linkPagamento(e.maps_url) || (endereco
    ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(endereco) : '');
  const rotuloFotos = e.momento === 'depois' ? 'Como foi' : 'Como vai ser';
  const instagram = linkPagamento(e.link_instagram) || INSTAGRAM;
  return `<article class="agenda-cartao">
    <h2>${esc(e.titulo)}</h2>
    <p>${esc(dataEvento(e))}</p>
    <p>${esc(endereco || 'Local a confirmar')}${mapa ? ` · <a href="${esc(mapa)}" rel="noopener noreferrer" target="_blank">Ver mapa</a>` : ''}</p>
    <p><strong>${confirmado ? 'Inscrição confirmada' : 'Pagamento pendente'}</strong></p>
    ${!confirmado ? opcoesPagamento(e) : ''}
    <p id="agenda-status" role="status"></p>
  </article>
  <section class="agenda-cartao agenda-acoes-inscrita">
    <button class="btn sec" type="button" id="convidar">Convidar alguém</button>
    <a class="btn sec" href="/agenda/?evento=${encodeURIComponent(e.slug)}">Inscrever outra pessoa</a>
    ${e.pode_cancelar ? '<button class="btn-texto perigo" type="button" id="cancelar">Cancelar minha inscrição</button>' : ''}
    <p id="acoes-status" role="status"></p>
  </section>
  ${e.fotos?.length ? `<section class="agenda-cartao"><h2>${rotuloFotos}</h2><div class="agenda-fotos">
    ${e.fotos.map(({ id }, indice) => `<a href="${esc(instagram)}" target="_blank" rel="noopener noreferrer"
      aria-label="${rotuloFotos} · foto ${indice + 1} no Instagram"><img src="/api/public/fotos/${Number(id)}" loading="lazy" alt=""></a>`).join('')}
  </div></section>` : ''}
  <div id="minha-push"></div>`;
}

async function mostrarDetalhe(token, atual) {
  const e = await api('minha', null, token);
  if (atual !== pedido) return;
  guardarLink(token, e.id, e.slug);
  history.replaceState(null, '', '/agenda/minha/#inscricao-' + Number(e.id));
  titulo.textContent = 'Minha inscrição';
  box.innerHTML = `<p>Olá, ${esc(e.primeiro_nome)}.</p>${detalhe(e)}`;
  ligarCopiaPix(box, e);
  const avisoAcoes = box.querySelector('#acoes-status');
  ligarConvite(box.querySelector('#convidar'), e, avisoAcoes);
  const cancelar = box.querySelector('#cancelar');
  if (cancelar) {
    // Dois toques: o primeiro pede confirmação, o segundo cancela.
    cancelar.onclick = async () => {
      if (!cancelar.dataset.confirmar) {
        cancelar.dataset.confirmar = '1';
        cancelar.textContent = 'Toque de novo para confirmar o cancelamento';
        return;
      }
      cancelar.disabled = true;
      try {
        await api('minha/cancelar', {}, token);
        esquecerLink(token);
        titulo.textContent = 'Inscrição cancelada';
        box.innerHTML = `<p>Sua inscrição em <strong>${esc(e.titulo)}</strong> foi cancelada.</p>
          <p>Se mudar de ideia, é só se inscrever de novo pela agenda.</p>
          <a class="btn sec" href="/agenda/">Ver a agenda</a>`;
      } catch (erro) {
        avisoAcoes.textContent = erro.message;
        cancelar.disabled = false;
      }
    };
  }
  if (e.push) ligarPush(e, token, box.querySelector('#minha-push'));
}

// Colar o link só serve dentro do app da agenda instalado: no iPhone, o link aberto pelo WhatsApp vai para o
// Safari, e não para o app. No navegador, tocar no link já abre a inscrição.
function abrirFormulario() {
  const form = box.querySelector('form');
  if (!form) return;
  form.onsubmit = (event) => {
    event.preventDefault();
    const token = linkPessoal(new FormData(form).get('link'));
    if (token) renderizar(token);
    else form.querySelector('[role=status]').textContent = 'Cole o link completo da sua inscrição.';
  };
}

async function mostrarLista(atual) {
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const guardadas = linksGuardados().slice(0, 100);
  titulo.textContent = 'Minhas inscrições';
  box.innerHTML = `<div id="inscricoes-guardadas" class="agenda-lista"></div>
    <p id="inscricoes-carregando" role="status"></p>
    ${instalado ? `<details class="agenda-colar"><summary>Tem o link de uma inscrição? Abra aqui</summary>
      <form class="agenda-form"><label>Link da inscrição<input name="link" type="url" required autocomplete="off"></label>
      <button class="btn sec" type="submit">Abrir inscrição</button><p role="status"></p></form></details>` : ''}`;
  abrirFormulario();
  const lista = box.querySelector('#inscricoes-guardadas');
  const status = box.querySelector('#inscricoes-carregando');
  const tamanhoLote = 4;
  let inicio = 0;
  let erros = 0;
  const observador = observadorLista = new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting) carregarLote();
  }, { rootMargin: '0px 0px 100px' });

  async function carregarCartao({ token, id, slug }, ordem) {
    let dados;
    try {
      dados = await api('minha', null, token);
    } catch (erro) {
      if (atual !== pedido) return;
      if (erro.status === 404) esquecerLink(token);
      else erros++;
      return;
    }
    if (atual !== pedido) return;
    if (id !== dados.id || slug !== dados.slug) guardarLink(token, dados.id, dados.slug);
    // Mesmo cartão tocável da lista de encontros.
    const cartao = document.createElement('article');
    cartao.className = 'agenda-cartao agenda-encontro';
    cartao.innerHTML = `<a href="#inscricao-${Number(dados.id)}">
      <p class="agenda-destaques"><span>${esc(dataEvento(dados))}</span></p>
      <h3>${esc(dados.titulo)}</h3>
      <p class="agenda-local-hora">${['pago', 'confirmado'].includes(dados.status) ? 'Inscrição confirmada' : 'Pagamento pendente'}</p></a>`;
    cartao.querySelector('a').onclick = (event) => { event.preventDefault(); renderizar(token); };
    cartao.dataset.ordem = ordem;
    const proximo = Array.from(lista.children).find((item) => Number(item.dataset.ordem) > ordem);
    lista.insertBefore(cartao, proximo ?? null);
  }

  async function carregarLote() {
    observador.disconnect();
    if (atual !== pedido) return;
    const lote = guardadas.slice(inicio, inicio + tamanhoLote);
    const primeiraOrdem = inicio;
    inicio += lote.length;
    if (lote.length) {
      status.textContent = 'Carregando inscrições…';
      await Promise.all(lote.map((inscricao, i) => carregarCartao(inscricao, primeiraOrdem + i)));
    }
    if (atual !== pedido) return;
    if (inicio < guardadas.length) {
      status.textContent = 'Role para carregar mais inscrições.';
      observador.observe(status);
    } else if (erros) {
      status.textContent = 'Algumas inscrições não puderam ser carregadas. Recarregue a página para tentar novamente.';
    } else {
      status.textContent = lista.childElementCount ? '' : 'Nenhuma inscrição neste aparelho ainda. Quando você se inscrever num encontro, ela aparece aqui.';
    }
  }

  await carregarLote();
}

function ligarPush(e, token, raiz) {
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!instalado && (ios || 'PushManager' in window)) {
    raiz.innerHTML = `<section class="agenda-cartao"><p><strong>Instale na tela inicial para receber lembretes.</strong></p>
      <p>${ios ? 'No iPhone com iOS 16.4 ou posterior, use Compartilhar → Adicionar à Tela de Início.' : 'No Chrome, abra o menu e toque em Instalar app.'}</p></section>`;
    return;
  }
  if (!instalado || !('PushManager' in window) || !('Notification' in window) || !('serviceWorker' in navigator)) return;
  raiz.innerHTML = '<section class="agenda-cartao"><button class="btn sec" type="button"></button><p role="status"></p></section>';
  const botao = raiz.querySelector('button');
  const status = raiz.querySelector('[role=status]');
  const chave = 'carol-agenda-push:' + e.id;
  const ativa = () => {
    try { return notificadas.has(e.id) || localStorage.getItem(chave) === token; } catch { return notificadas.has(e.id); }
  };
  const render = () => { botao.textContent = ativa() ? 'Desativar lembretes' : 'Ativar lembretes'; };
  render();
  botao.onclick = async () => {
    botao.disabled = true;
    const desativando = ativa();
    try {
      if (!desativando && await Notification.requestPermission() !== 'granted') throw new Error('Permita as notificações nos ajustes do aparelho.');
      const registro = await navigator.serviceWorker.getRegistration('/agenda/');
      if (!registro?.active) throw new Error('Abra o app novamente para configurar os lembretes.');
      let sub = await registro.pushManager.getSubscription();
      if (desativando) {
        if (sub) await api('minha/push', { endpoint: sub.endpoint }, token, 'DELETE');
        notificadas.delete(e.id);
        try { localStorage.removeItem(chave); } catch { /* sessão atual */ }
      } else {
        const applicationServerKey = Uint8Array.from(atob(e.push.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
        sub ||= await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
        await api('minha/push', sub.toJSON(), token);
        notificadas.add(e.id);
        try { localStorage.setItem(chave, token); } catch { /* sessão atual */ }
      }
      status.textContent = desativando ? 'Lembretes desativados.' : 'Lembretes ativados.';
    } catch (erro) { status.textContent = erro.message; }
    finally { render(); botao.disabled = false; }
  };
}

async function renderizar(token) {
  observadorLista?.disconnect();
  const atual = ++pedido;
  box.textContent = 'Carregando…';
  try {
    if (token) await mostrarDetalhe(token, atual);
    else await mostrarLista(atual);
  } catch (erro) {
    if (atual !== pedido) return;
    if (erro.status === 404 && token) esquecerLink(token);
    titulo.textContent = 'Minha inscrição';
    box.innerHTML = `<p>${esc(erro.message)}</p><a class="btn sec" href="/agenda/minha/">Ver minhas inscrições</a>`;
  }
}
const tokenDoDestino = () => {
  const id = /^#inscricao-(\d+)$/.exec(location.hash)?.[1];
  return id ? linksGuardados().find((i) => String(i.id) === id)?.token : null;
};

try {
  if (!(await api('agenda')).ativa) box.textContent = 'A agenda ainda está em breve.';
  else {
    iniciarPwa();
    if (entrada) guardarLink(entrada);
    addEventListener('hashchange', () => renderizar(tokenDoDestino()));
    renderizar(entrada || tokenDoDestino());
    api('eventos').then((eventos) => {
      agenda.innerHTML = listaEncontros(eventos);
      // Marca os encontros em que já há inscrição neste aparelho.
      const inscritas = new Set(linksGuardados().map((i) => i.slug).filter(Boolean));
      agenda.querySelectorAll('.agenda-encontro a').forEach((a) => {
        const slugEvento = new URL(a.href).searchParams.get('evento');
        if (inscritas.has(slugEvento)) a.querySelector('.agenda-destaques').insertAdjacentHTML('beforeend', '<span class="selo">Inscrita</span>');
      });
      agenda.hidden = false;
    }).catch(() => {});
  }
} catch { box.textContent = 'Não foi possível conectar à agenda. Tente novamente.'; }
