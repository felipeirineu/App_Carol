const conteudo = document.querySelector('#agenda-conteudo');
const cabecalho = document.querySelector('#agenda-cabecalho');
const voltar = document.querySelector('#agenda-voltar');
const slug = new URLSearchParams(location.search).get('evento');
const areas = {
  'mais-perto-de-deus': 'Mais perto de Deus',
  prosperas: 'Prósperas',
  conexao: 'Conexão',
  proposito: 'Mulheres de Propósito',
  consultoria: 'Consultoria',
};

const esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const moeda = (valor) => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataEvento = (evento) => {
  const data = new Date(evento.data + 'T12:00:00').toLocaleDateString('pt-BR', { dateStyle: 'long' });
  return evento.hora ? data + ' às ' + evento.hora : data;
};

async function api(caminho, dados) {
  let resposta;
  try {
    resposta = await fetch('/api/public/' + caminho, dados && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados),
    });
  } catch {
    throw new Error('Não foi possível conectar à agenda. Tente novamente.');
  }
  const json = await resposta.json().catch(() => null);
  if (!resposta.ok || !json) throw new Error(json?.erro || 'Não foi possível concluir a solicitação.');
  return json;
}

function mostrarLista(eventos) {
  conteudo.innerHTML = `<h2>Próximos encontros</h2>${eventos.length ? `<div class="projetos">${eventos.map((e) => `
    <article class="agenda-cartao">
      <p class="rotulo">${esc(areas[e.comunidade] || 'Encontro')}</p>
      <h3><a href="/agenda/?evento=${encodeURIComponent(e.slug)}">${esc(e.titulo)}</a></h3>
      <p>${esc(dataEvento(e))}</p>
      <p>${Number(e.valor) > 0 ? moeda(e.valor) : 'Gratuito'}</p>
    </article>`).join('')}</div>` : '<p>Ainda não há encontros publicados para as próximas datas.</p>'}`;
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

function linkPagamento(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function mostrarPagamento(box, pagamento) {
  const hotmart = linkPagamento(pagamento.link_hotmart);
  const temValor = Number(pagamento.valor) > 0;
  box.innerHTML = `<h2 tabindex="-1">Inscrição recebida!</h2>
    ${temValor ? `<p>Faça o pagamento de <strong>${moeda(pagamento.valor)}</strong>. A Carol confirma a vaga depois de verificar o pagamento.</p>
      ${pagamento.pix_chave ? `<p><strong>Chave Pix</strong><br><span class="agenda-pix">${esc(pagamento.pix_chave)}</span></p>
        <button class="btn sec" id="copiar-pix" type="button">Copiar chave Pix</button>
        <p>Depois do Pix, envie o comprovante para a Carol.</p>` : ''}
      ${hotmart ? `<a class="btn" href="${esc(hotmart)}" target="_blank" rel="noopener noreferrer">Pagar no Hotmart</a>` : ''}
      ${!pagamento.pix_chave && !hotmart ? '<p>A Carol vai entrar em contato pelo WhatsApp com as instruções de pagamento.</p>' : ''}
    ` : '<p>Sua vaga está reservada. Até o encontro!</p>'}
    <p id="agenda-status" role="status"></p>`;
  box.querySelector('h2').focus();
  const copiar = box.querySelector('#copiar-pix');
  if (copiar) copiar.onclick = async () => {
    let mensagem = 'Chave Pix copiada.';
    try {
      await navigator.clipboard.writeText(pagamento.pix_chave);
    } catch {
      mensagem = 'Selecione a chave Pix acima para copiar.';
    }
    box.querySelector('#agenda-status').textContent = mensagem;
  };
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
      const { pagamento } = await api('inscricoes', {
        slug: evento.slug, nome: dados.get('nome'), telefone: dados.get('telefone'),
        consentimento: dados.has('consentimento'), turnstile: token,
      });
      inscrito = true;
      try {
        window.turnstile.remove(widget);
      } finally {
        mostrarPagamento(box, pagamento);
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
