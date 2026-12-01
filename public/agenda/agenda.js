import { api, areas, dataEvento, esc, ligarCopiaPix, listaEncontros, moeda, opcoesPagamento } from './componentes.js';
import { guardarLink, iniciarPwa, linkPessoal } from './links.js';

const conteudo = document.querySelector('#agenda-conteudo');
const cabecalho = document.querySelector('#agenda-cabecalho');
const voltar = document.querySelector('#agenda-voltar');
const slug = new URLSearchParams(location.search).get('evento');
function mostrarLista(eventos) {
  conteudo.innerHTML = listaEncontros(eventos);
  conteudo.hidden = false;
}

function carregarTurnstile() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

function mostrarPagamento(box, pagamento, caminho) {
  box.innerHTML = `<h2 tabindex="-1">Inscrição recebida!</h2>
    ${opcoesPagamento(pagamento)}
    ${linkPessoal(caminho) ? `<a class="btn sec" href="${esc(caminho)}">Ver minha inscrição</a>` : ''}
    <p id="agenda-status" role="status"></p>`;
  box.querySelector('h2').focus();
  ligarCopiaPix(box, pagamento);
}

async function montarInscricao(box, evento, sitekey) {
  if (!sitekey || !evento.inscricao_aberta) {
    box.innerHTML = '<h2>Inscrição</h2><p>As inscrições estão fechadas.</p>';
    return;
  }
  box.innerHTML = `<h2>Inscrição</h2>
    <form class="agenda-form">
      <label>Seu nome<input name="nome" required maxlength="120" autocomplete="name"></label>
      <label>WhatsApp<input name="telefone" required type="tel" inputmode="tel" maxlength="40" autocomplete="tel" placeholder="(DDD) 99999-9999"></label>
      <label class="agenda-consentimento"><input name="consentimento" type="checkbox" required>
        <span>Li e concordo com a <a href="/privacidade/" target="_blank" rel="noopener">política de privacidade</a></span>
      </label>
      <div id="agenda-turnstile"></div>
      <button class="btn" disabled>Quero participar</button>
      <p id="agenda-status" role="status"></p>
    </form>`;
  const form = box.querySelector('form');
  const botao = form.querySelector('button');
  const status = box.querySelector('#agenda-status');
  const DICA = 'Confirme a verificação acima para liberar o botão.';
  let token = '';
  let enviando = false;
  let inscrito = false;
  let widget;
  status.textContent = DICA;
  const definirToken = (novo) => {
    token = novo;
    botao.disabled = enviando || !token;
    if (token && status.textContent === DICA) status.textContent = '';
    else if (!token && !enviando && !status.textContent) status.textContent = DICA;
  };
  try {
    await carregarTurnstile();
    widget = window.turnstile.render('#agenda-turnstile', {
      sitekey, action: 'agenda_inscricao', size: box.clientWidth < 360 ? 'compact' : 'normal', theme: document.documentElement.dataset.theme || 'auto',
      callback: definirToken,
      'expired-callback': () => definirToken(''),
      'error-callback': () => {
        definirToken('');
        status.textContent = 'Verificação indisponível. Tente recarregar a página.';
      },
    });
  } catch {
    status.textContent = 'Não foi possível carregar a verificação. Tente recarregar a página.';
    return;
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (enviando || !token) return;
    enviando = true;
    botao.disabled = true;
    status.textContent = 'Enviando inscrição…';
    const dados = new FormData(form);
    try {
      const { pagamento, caminho } = await api('inscricoes', {
        slug: evento.slug, nome: dados.get('nome'), telefone: dados.get('telefone'),
        consentimento: dados.has('consentimento'), turnstile: token,
      });
      inscrito = true;
      const pessoal = linkPessoal(caminho);
      if (pessoal) guardarLink(pessoal);
      try {
        window.turnstile.remove(widget);
      } finally {
        mostrarPagamento(box, pagamento, caminho);
      }
    } catch (erro) {
      status.textContent = erro.message;
    } finally {
      if (!inscrito) {
        enviando = false;
        definirToken('');
        window.turnstile.reset(widget);
      }
    }
  };
}

async function mostrarEvento(evento, sitekey) {
  voltar.href = '/agenda/';
  voltar.textContent = '← Agenda';
  document.title = evento.titulo + ' · Agenda';
  cabecalho.classList.add('agenda-titulo');
  cabecalho.innerHTML = `<div><p class="rotulo">${esc(areas[evento.comunidade] || 'Encontro')}</p>
    <h1>${esc(evento.titulo)}</h1><p class="lema">${esc(dataEvento(evento))}</p></div>`;
  const local = [evento.local_nome, evento.local_endereco, evento.local_cidade].filter(Boolean).join(' · ');
  conteudo.innerHTML = `<div class="agenda-cartao">
    ${evento.descricao ? `<p class="agenda-descricao">${esc(evento.descricao)}</p>` : ''}
    ${local ? `<p>${esc(local)}</p>` : ''}
    <p><strong>${Number(evento.valor) > 0 ? moeda(evento.valor) : 'Gratuito'}</strong></p>
  </div><section class="agenda-cartao" id="agenda-inscricao"></section>`;
  conteudo.hidden = false;
  await montarInscricao(conteudo.querySelector('#agenda-inscricao'), evento, sitekey);
}

async function iniciar() {
  let configuracao;
  try {
    configuracao = await api('agenda');
  } catch {
    return; // A página estática já mostra “Em breve”.
  }
  if (!configuracao.ativa) return;
  iniciarPwa();
  const minhas = document.createElement('a');
  minhas.href = '/agenda/minha/';
  minhas.textContent = 'Minhas inscrições';
  voltar.after(minhas);
  cabecalho.querySelector('.lema').textContent = 'Encontre uma data e participe dos próximos encontros.';
  cabecalho.querySelector('.acoes').hidden = true;
  try {
    if (slug) await mostrarEvento(await api('eventos/' + encodeURIComponent(slug)), configuracao.sitekey);
    else mostrarLista(await api('eventos'));
  } catch (erro) {
    if (slug) {
      voltar.href = '/agenda/';
      voltar.textContent = '← Agenda';
    }
    conteudo.textContent = erro.message;
    conteudo.hidden = false;
  }
}

iniciar();
