export const areas = {
  'mais-perto-de-deus': 'Mais perto de Deus',
  prosperas: 'Prósperas',
  conexao: 'Conexão',
  proposito: 'Mulheres de Propósito',
  consultoria: 'Consultoria',
};

export const esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const moeda = (valor) => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataEvento = (evento) => {
  const data = new Date(evento.data + 'T12:00:00').toLocaleDateString('pt-BR', { dateStyle: 'long' });
  return evento.hora ? data + ' às ' + evento.hora : data;
};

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

export function listaEncontros(eventos) {
  return `<h2>Próximos encontros</h2>${eventos.length ? `<div class="projetos">${eventos.map((e) => `
    <article class="agenda-cartao">
      <p class="rotulo">${esc(areas[e.comunidade] || 'Encontro')}</p>
      <h3><a href="/agenda/?evento=${encodeURIComponent(e.slug)}">${esc(e.titulo)}</a></h3>
      <p>${esc(dataEvento(e))}</p>
      <p>${Number(e.valor) > 0 ? moeda(e.valor) : 'Gratuito'}</p>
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
  return temValor ? `<p>Faça o pagamento de <strong>${moeda(pagamento.valor)}</strong>. A Carol confirma a vaga depois de verificar o pagamento.</p>
      ${pagamento.pix_chave ? `<p><strong>Chave Pix</strong><br><span class="agenda-pix">${esc(pagamento.pix_chave)}</span></p>
        <button class="btn sec" id="copiar-pix" type="button">Copiar chave Pix</button>
        <p>Depois do Pix, envie o comprovante para a Carol.</p>` : ''}
      ${hotmart ? `<a class="btn" href="${esc(hotmart)}" target="_blank" rel="noopener noreferrer">Pagar no Hotmart</a>` : ''}
      ${!pagamento.pix_chave && !hotmart ? '<p>A Carol vai entrar em contato pelo WhatsApp com as instruções de pagamento.</p>' : ''}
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
