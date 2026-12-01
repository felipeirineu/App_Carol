import { api, dataEvento, esc, ligarCopiaPix, linkPagamento, listaEncontros, opcoesPagamento } from '../componentes.js';
import { esquecerLink, guardarLink, iniciarPwa, linkPessoal, linksGuardados } from '../links.js';

const box = document.querySelector('#minha-inscricao');
const titulo = document.querySelector('#titulo');
const agenda = document.querySelector('#proximos-encontros');
const entrada = linkPessoal(location.href);
if (location.search) history.replaceState(null, '', '/agenda/minha/' + location.hash);
const INSTAGRAM = 'https://www.instagram.com/maispertodedeus.mulheres/';
const notificadas = new Set();
let pedido = 0;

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
  ${e.fotos?.length ? `<section class="agenda-cartao"><h2>${rotuloFotos}</h2><div class="agenda-fotos">
    ${e.fotos.map(({ id }, indice) => `<a href="${esc(instagram)}" target="_blank" rel="noopener noreferrer"
      aria-label="${rotuloFotos} · foto ${indice + 1} no Instagram"><img src="/api/public/fotos/${Number(id)}" loading="lazy" alt=""></a>`).join('')}
  </div></section>` : ''}
  <div id="minha-push"></div>`;
}

async function mostrarDetalhe(token, atual) {
  const e = await api('minha', null, token);
  if (atual !== pedido) return;
  guardarLink(token, e.id);
  history.replaceState(null, '', '/agenda/minha/#inscricao-' + Number(e.id));
  titulo.textContent = 'Minha inscrição';
  box.innerHTML = `<p>Olá, ${esc(e.primeiro_nome)}.</p>${detalhe(e)}`;
  ligarCopiaPix(box, e);
  if (e.push) ligarPush(e, token, box.querySelector('#minha-push'));
}

function abrirFormulario() {
  const form = box.querySelector('form');
  form.onsubmit = (event) => {
    event.preventDefault();
    const token = linkPessoal(new FormData(form).get('link'));
    if (token) renderizar(token);
    else form.querySelector('[role=status]').textContent = 'Cole o link completo da sua inscrição.';
  };
}

async function mostrarLista(atual) {
  const guardadas = linksGuardados();
  const limite = 10;
  let deslocamento = 0;
  titulo.textContent = 'Minhas inscrições';
  box.innerHTML = `<div id="inscricoes-guardadas" class="agenda-conteudo"></div>
    <button class="btn sec" id="mais-inscricoes" type="button" hidden>Ver mais inscrições</button>
    <form class="agenda-cartao agenda-form">
      <label>Abrir um link pessoal<input name="link" type="url" required autocomplete="off"></label>
      <button class="btn sec" type="submit">Abrir inscrição</button>
      <p role="status"></p>
    </form>`;
  abrirFormulario();
  const lista = box.querySelector('#inscricoes-guardadas');
  const mais = box.querySelector('#mais-inscricoes');
  const carregar = async () => {
    mais.disabled = true;
    const itens = guardadas.slice(deslocamento, deslocamento + limite);
    const resultados = await Promise.all(itens.map(async ({ token }) => {
      try {
        return { token, dados: await api('minha', null, token) };
      } catch (erro) {
        if (erro.status === 404) esquecerLink(token);
        return { erro };
      }
    }));
    if (atual !== pedido) return;
    deslocamento += itens.length;
    for (const { token, dados, erro } of resultados) {
      if (erro) {
        if (erro.status !== 404) {
          const aviso = document.createElement('p');
          aviso.textContent = erro.message;
          lista.append(aviso);
        }
        continue;
      }
      const cartao = document.createElement('article');
      cartao.className = 'agenda-cartao';
      cartao.innerHTML = `<h2><a href="#inscricao-${Number(dados.id)}">${esc(dados.titulo)}</a></h2><p>${esc(dataEvento(dados))}</p>`;
      cartao.querySelector('a').onclick = (event) => { event.preventDefault(); renderizar(token); };
      lista.append(cartao);
    }
    mais.hidden = deslocamento >= guardadas.length;
    if (deslocamento === itens.length && !lista.childElementCount) lista.textContent = 'Nenhuma inscrição disponível neste aparelho.';
    mais.disabled = false;
  };
  mais.onclick = carregar;
  await carregar();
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
      agenda.hidden = false;
    }).catch(() => {});
  }
} catch { box.textContent = 'Não foi possível conectar à agenda. Tente novamente.'; }
