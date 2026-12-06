import { api, areas, dataSemHora, esc, ligarConvite, ligarCopiaPix, listaEncontros, opcoesPagamento, prazoPagamento, valorEvento } from './componentes.js';
import { guardarLink, iniciarPwa, inscricaoNoEvento, linkPessoal } from './links.js';
import { ehDiaDeEncontro, frequenciaProposito, horaBR, PROPOSITO, proximasSegundas } from '../app/js/proposito-config.js';

const conteudo = document.querySelector('#agenda-conteudo');
const cabecalho = document.querySelector('#agenda-cabecalho');
const voltar = document.querySelector('#agenda-voltar');
const busca = new URLSearchParams(location.search);
const slug = busca.get('evento');
const comunidadePedida = busca.get('comunidade');
const comunidade = Object.hasOwn(areas, comunidadePedida) ? comunidadePedida : null;
const voltaAgenda = '/agenda/' + (comunidade ? '?comunidade=' + encodeURIComponent(comunidade) : '');

// Mulheres de Propósito não é cadastrado como evento: as próximas segundas são calculadas pela mesma regra do app.
const INSTAGRAM = 'https://www.instagram.com/maispertodedeus.mulheres/';
const segundaProposito = (data) => ({ slug: 'proposito-' + data, comunidade: 'proposito', titulo: PROPOSITO.nome,
  data, hora: PROPOSITO.hora, valor: 0, local_nome: 'Online' });

function mostrarLista(eventos) {
  const segundas = comunidade === 'proposito' ? 6 : comunidade ? 0 : 2;
  const todos = [...eventos, ...proximasSegundas(segundas).map(segundaProposito)]
    .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  conteudo.innerHTML = listaEncontros(todos, comunidade);
  conteudo.hidden = false;
}

function mostrarProposito(data) {
  const evento = segundaProposito(data);
  voltar.href = voltaAgenda;
  voltar.textContent = '← Agenda';
  document.title = PROPOSITO.nome + ' · Agenda';
  cabecalho.classList.add('agenda-titulo');
  cabecalho.innerHTML = `<div><p class="rotulo">${esc(areas.proposito)}</p>
    <h1>${esc(PROPOSITO.nome)}</h1>
    <p class="agenda-dados"><time datetime="${esc(data)}">${esc(dataSemHora(data))}</time>
      <span>${esc(horaBR(PROPOSITO.hora))}</span><span>Online</span><strong>Gratuito</strong></p>
  </div>`;
  const grupo = PROPOSITO.grupoWhatsapp;
  conteudo.innerHTML = `<div class="agenda-cartao"><p class="agenda-descricao">Comunidade online e gratuita, com encontros às segundas-feiras às ${esc(horaBR(PROPOSITO.hora))} (${esc(frequenciaProposito().toLowerCase())}). O link da reunião é enviado no grupo do WhatsApp.</p></div>
    <section class="agenda-cartao"><h2>Como participar</h2>
      <div class="agenda-acoes-inscrita">
        ${grupo ? `<a class="btn" href="${esc(grupo)}" target="_blank" rel="noopener noreferrer">Entrar no grupo do WhatsApp</a>`
          : `<a class="btn" href="${INSTAGRAM}" target="_blank" rel="noopener noreferrer">Pedir o grupo pelo Instagram</a>`}
        <button class="btn sec" type="button" id="convidar">Convidar alguém</button>
      </div>
      <p id="convite-status" role="status"></p>
    </section>`;
  conteudo.hidden = false;
  ligarConvite(conteudo.querySelector('#convidar'), evento, conteudo.querySelector('#convite-status'));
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

function mostrarEsgotadas(box, focar = false) {
  box.innerHTML = '<h2>Inscrição</h2><p class="agenda-vagas" role="status" tabindex="-1">Vagas esgotadas</p>'
    + '<button class="btn" type="button" disabled>Quero participar</button>';
  if (focar) box.querySelector('[role=status]').focus();
}

async function montarInscricao(box, evento, sitekey) {
  if (evento.vagas_restantes === 0) {
    mostrarEsgotadas(box);
    return;
  }
  const vagas = evento.vagas_restantes === 1 ? '<p class="agenda-vagas">Resta 1 vaga</p>'
    : evento.vagas_restantes > 1 ? `<p class="agenda-vagas">Restam ${Number(evento.vagas_restantes)} vagas</p>` : '';
  if (!sitekey || !evento.inscricao_aberta) {
    const prazo = prazoPagamento(evento);
    box.innerHTML = `<h2>Inscrição</h2>${vagas}<p>${prazo && evento.data >= new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10)
      ? `As inscrições encerraram em ${esc(prazo)}, junto com o prazo do pagamento.` : 'As inscrições estão fechadas.'}</p>`;
    return;
  }
  box.innerHTML = `<h2>Inscrição</h2>
    ${vagas}
    <form class="agenda-form">
      <label>Seu nome<input name="nome" required maxlength="120" autocomplete="name"></label>
      <label>WhatsApp<input name="telefone" required type="tel" inputmode="tel" maxlength="40" autocomplete="tel" placeholder="(DDD) 99999-9999"></label>
      <label class="agenda-consentimento"><input name="consentimento" type="checkbox" required>
        <span>Li e concordo com a <a href="/privacidade/" target="_blank" rel="noopener">política de privacidade</a></span>
      </label>
      <p class="agenda-orientacao">${Number(evento.valor) > 0
        ? 'Sua vaga estará garantida após a confirmação do pagamento' : 'Sua vaga fica reservada'}.</p>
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
  let esgotado = false;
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
      sitekey, action: 'agenda_inscricao', size: box.clientWidth < 302 ? 'compact' : 'normal', theme: document.documentElement.dataset.theme || 'auto',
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
  const envios = new Map();
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (enviando || !token) return;
    enviando = true;
    botao.disabled = true;
    status.textContent = 'Enviando inscrição…';
    const dados = new FormData(form);
    const campos = [dados.get('nome').trim(), dados.get('telefone').replace(/\D/g, '')];
    const chave = JSON.stringify(campos);
    if (!envios.has(chave)) envios.set(chave, crypto.randomUUID());
    try {
      const { pagamento, caminho } = await api('inscricoes', {
        slug: evento.slug, nome: dados.get('nome'), telefone: dados.get('telefone'),
        consentimento: dados.has('consentimento'), turnstile: token, envio_id: envios.get(chave),
      });
      inscrito = true;
      const pessoal = linkPessoal(caminho);
      if (pessoal) guardarLink(pessoal, null, evento.slug);
      try {
        window.turnstile.remove(widget);
      } finally {
        mostrarPagamento(box, pagamento, caminho);
      }
    } catch (erro) {
      if (erro.status === 409) {
        esgotado = true;
        try { window.turnstile.remove(widget); }
        finally { mostrarEsgotadas(box, true); }
      } else status.textContent = erro.message;
    } finally {
      if (!inscrito && !esgotado) {
        enviando = false;
        definirToken('');
        window.turnstile.reset(widget);
      }
    }
  };
}

async function mostrarEvento(evento, sitekey) {
  voltar.href = voltaAgenda;
  voltar.textContent = '← Agenda';
  document.title = evento.titulo + ' · Agenda';
  cabecalho.classList.add('agenda-titulo');
  const local = [evento.local_nome, evento.local_endereco, evento.local_cidade].filter(Boolean).join(' · ');
  cabecalho.innerHTML = `<div><p class="rotulo">${esc(areas[evento.comunidade] || 'Encontro')}</p>
    <h1>${esc(evento.titulo)}</h1>
    <p class="agenda-dados"><time datetime="${esc(evento.data)}">${esc(dataSemHora(evento.data))}</time>
      <span>${esc(horaBR(evento.hora) || 'Horário a confirmar')}</span><span>${esc(local || 'Local a confirmar')}</span>
      <strong>${valorEvento(evento)}</strong>${prazoPagamento(evento) ? `<span>Pagamento até ${esc(prazoPagamento(evento))}</span>` : ''}</p>
  </div>`;
  conteudo.innerHTML = `${evento.descricao ? `<div class="agenda-cartao"><p class="agenda-descricao">${esc(evento.descricao)}</p></div>` : ''}
    <section class="agenda-cartao" id="agenda-inscricao"></section>`;
  conteudo.hidden = false;
  const caixa = conteudo.querySelector('#agenda-inscricao');
  const anterior = inscricaoNoEvento(evento.slug);
  if (!anterior) return montarInscricao(caixa, evento, sitekey);
  // Já inscrita neste aparelho: avisa antes, para não repetir a inscrição sem querer.
  caixa.innerHTML = `<h2>Você já se inscreveu neste evento</h2>
    <div class="agenda-acoes-inscrita">
      <a class="btn" href="/agenda/minha/?t=${encodeURIComponent(anterior.token)}">Ver minha inscrição</a>
      <button class="btn sec" type="button" id="inscrever-outra">Inscrever outra pessoa</button>
      <button class="btn sec" type="button" id="convidar">Convidar alguém</button>
    </div>
    <p class="agenda-orientacao">Para cancelar, abra a sua inscrição.</p>
    <p id="convite-status" role="status"></p>`;
  caixa.querySelector('#inscrever-outra').onclick = () => montarInscricao(caixa, evento, sitekey);
  ligarConvite(caixa.querySelector('#convidar'), evento, caixa.querySelector('#convite-status'));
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
    const dataProposito = /^proposito-(\d{4}-\d{2}-\d{2})$/.exec(slug || '')?.[1];
    if (dataProposito && ehDiaDeEncontro(dataProposito)) mostrarProposito(dataProposito);
    else if (slug) await mostrarEvento(await api('eventos/' + encodeURIComponent(slug)), configuracao.sitekey);
    else {
      if (comunidade) {
        document.title = areas[comunidade] + ' · Agenda';
        cabecalho.querySelector('h1').textContent = areas[comunidade];
        cabecalho.querySelector('.lema').textContent = comunidade === 'proposito'
          ? 'Mulheres de Propósito é uma comunidade gratuita, com encontros online às segundas-feiras.'
          : 'Veja os próximos encontros deste projeto.';
        voltar.href = '/agenda/';
        voltar.textContent = '← Toda a agenda';
      }
      mostrarLista(await api('eventos' + (comunidade ? '?comunidade=' + encodeURIComponent(comunidade) : '')));
    }
  } catch (erro) {
    if (slug) {
      voltar.href = voltaAgenda;
      voltar.textContent = '← Agenda';
    }
    conteudo.textContent = erro.message;
    conteudo.hidden = false;
  }
}

iniciar();
