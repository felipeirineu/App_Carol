import { NOMES_PROJETOS as areas, MOSTRAR_VALOR_NA_LISTA } from './config.js';
import { horaBR } from '../app/js/proposito-config.js';

export { areas };

export const esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const moeda = (valor) => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataSemHora = (data, dateStyle = 'long') =>
  new Date(data + 'T12:00:00').toLocaleDateString('pt-BR', { dateStyle });
export const dataEvento = (evento) => dataSemHora(evento.data) + (evento.hora ? ' às ' + horaBR(evento.hora) : '');
export const valorEvento = (evento) => Number(evento.valor) > 0 ? moeda(evento.valor) : 'Gratuito';
// Prazo do pagamento (AAAA-MM-DD) como "10/12"; vazio quando o evento não tem prazo.
export const prazoPagamento = (evento) => /^\d{4}-\d{2}-\d{2}$/.test(evento.pagamento_ate || '')
  ? new Date(evento.pagamento_ate + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';

export async function api(caminho, dados, pessoal, metodo = dados ? 'POST' : 'GET') {
  let resposta;
  try {
    resposta = await fetch('/api/public/' + caminho, {
      method: metodo,
      headers: { ...(dados ? { 'Content-Type': 'application/json' } : {}),
        ...(pessoal ? { Authorization: 'Bearer ' + pessoal } : {}) },
      body: dados ? JSON.stringify(dados) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar à agenda. Tente novamente.');
  }
  const json = await resposta.json().catch(() => null);
  if (!resposta.ok || !json) throw Object.assign(new Error(json?.erro || 'Não foi possível concluir a solicitação.'), { status: resposta.status });
  return json;
}

export function listaEncontros(eventos, comunidade) {
  const filtro = comunidade ? '&amp;comunidade=' + encodeURIComponent(comunidade) : '';
  return `<h2>Próximos encontros</h2>${eventos.length ? `<div class="agenda-lista">${eventos.map((e, i) => `
    <article class="agenda-cartao agenda-encontro">
      <a href="/agenda/?evento=${encodeURIComponent(e.slug)}${filtro}" aria-labelledby="encontro-${i}">
        <p class="agenda-destaques"><time datetime="${esc(e.data)}">${esc(dataSemHora(e.data, 'medium'))}</time>
          ${MOSTRAR_VALOR_NA_LISTA ? `<strong>${valorEvento(e)}</strong>` : ''}</p>
        <h3 id="encontro-${i}">${esc(e.titulo)}</h3>
        <p class="agenda-local-hora">${[e.local_nome, horaBR(e.hora)].filter(Boolean).map(esc).join(' · ') || 'Local e horário a confirmar'}</p>
      </a>
    </article>`).join('')}</div>` : '<p>Ainda não há encontros publicados para as próximas datas.</p>'}`;
}

export function linkPagamento(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function opcoesPagamento(pagamento) {
  const hotmart = linkPagamento(pagamento.link_hotmart);
  const temValor = Number(pagamento.valor) > 0;
  return temValor ? `<p>Sua vaga estará garantida após a confirmação do pagamento, no valor de <strong>${moeda(pagamento.valor)}</strong>.</p>
      ${prazoPagamento(pagamento) ? `<p><strong>Pagamento até ${prazoPagamento(pagamento)}</strong></p>` : ''}
      ${pagamento.pix_chave ? `<p><strong>Chave Pix</strong><br><span class="agenda-pix">${esc(pagamento.pix_chave)}</span></p>
        <button class="btn sec" id="copiar-pix" type="button">Copiar chave Pix</button>
        <p>Depois do Pix, envie o comprovante pelo WhatsApp.</p>` : ''}
      ${hotmart ? `<a class="btn" href="${esc(hotmart)}" target="_blank" rel="noopener noreferrer">Pagar no Hotmart</a>` : ''}
      ${!pagamento.pix_chave && !hotmart ? '<p>Entraremos em contato pelo WhatsApp com as instruções de pagamento.</p>' : ''}
    ` : '<p>Sua vaga está reservada. Até o encontro!</p>';
}

export function ligarCopiaPix(box, pagamento) {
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

// "Convidar alguém": compartilha o link do evento (folha do celular) ou abre o WhatsApp com o texto pronto.
export function ligarConvite(botao, evento, status) {
  botao.onclick = async () => {
    const url = location.origin + '/agenda/?evento=' + encodeURIComponent(evento.slug);
    const texto = 'Vamos juntas? ' + evento.titulo + ' · ' + dataEvento(evento) + '. Inscrição: ';
    if (navigator.share) {
      try { await navigator.share({ title: evento.titulo, text: texto, url }); return; }
      catch (erro) { if (erro?.name === 'AbortError') return; }
    }
    // api.whatsapp.com/send preserva os acentos e emojis (o atalho wa.me troca alguns por "?").
    open('https://api.whatsapp.com/send?text=' + encodeURIComponent(texto + url), '_blank', 'noopener');
    if (status) status.textContent = '';
  };
}
