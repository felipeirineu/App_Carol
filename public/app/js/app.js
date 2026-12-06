import { prepararFotoEvento } from './fotos-evento.js';
import { apagarTodosRascunhos, contarRascunhos, ligarRascunho, limparRascunhosVencidos } from './rascunhos.js';
import { ehSegundaDeEncontro, frequenciaProposito, horaBR, PROPOSITO, proximasSegundas } from './proposito-config.js';
import { arrumarTitulo } from './titulo.js';
import { ligarNotificacoes } from './notificacoes.js';
import { COMUNIDADES_IMPORTACAO, decodificarArquivo, lerCsv, lerVCard, LIMITE_IMPORTACAO,
  formatarTelefone, normalizarTelefone, TAMANHO_LOTE } from './contatos-importacao.js';
import { demoApi, resetDemo } from './demo.js';
import { ATRIBUICAO, PALAVRAS, palavraDoDia, TRADUCAO } from './palavras.js';
import { SEM_CHECKLIST } from './checklist.js';

// ================= configuração =================
// Por enquanto o app é só a área da Carol. Troque para true para religar a parte pública
// (página inicial, comunidades, página do evento com inscrição e consultoria).
const VERSAO_APP = 'carol-v64';
const PARTE_PUBLICA = false;
const CAROL = {
  nome: 'Caroline Vessani',
  subtitulo: 'Mulheres mais perto de Deus',
  bio: 'Palavras, direção e fé para sua caminhada. Porque quando nos aproximamos dEle, tudo muda.',
  foto: 'assets/carol.jpg', // coloque a foto do WhatsApp dela com este nome
  instagram: 'https://www.instagram.com/maispertodedeus.mulheres/',
};
const COMUNIDADES = {
  'mais-perto-de-deus': {
    nome: 'Mais perto de Deus', img: 'assets/mais-perto-de-deus.jpg', estilo: '',
    frase: 'Cafés, encontros e comunhão entre mulheres. Valor de custo, porque o propósito é estar junto.',
  },
  prosperas: {
    nome: 'Prósperas', img: 'assets/prosperas.jpg', estilo: 'ouro',
    frase: 'Encontros especiais para mulheres que crescem com propósito, sabedoria e fé.',
  },
  conexao: {
    nome: 'Conexão', img: 'assets/conexao.jpg', estilo: 'terracota',
    frase: 'Um projeto da Carol com encontros próprios e outro tema.',
  },
};
// As 5 áreas que aparecem depois do login. Imagens: se o arquivo não existir, aparece a letra ou o ícone.
const AREAS = {
  'mais-perto-de-deus': { nome: 'Mais perto de Deus', img: 'assets/mais-perto-de-deus.jpg', letra: 'M', estilo: 'rosa', href: '#/admin/area/mais-perto-de-deus' },
  prosperas: { nome: 'Prósperas', img: 'assets/prosperas.jpg', letra: 'P', estilo: 'ouro', href: '#/admin/area/prosperas' },
  conexao: { nome: 'Conexão', img: 'assets/conexao.jpg', letra: 'C', estilo: 'terracota', href: '#/admin/area/conexao' },
  proposito: { nome: 'Mulheres de Propósito', img: 'assets/proposito.jpg', icone: 'video', letra: 'P', estilo: 'noite', href: '#/admin/proposito' },
  consultoria: { nome: 'Consultoria', img: 'assets/consultoria.jpg', icone: 'brilho', letra: '✦', estilo: 'ouro', href: '#/admin/consultoria' },
};
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// ================= ícones (traço no estilo SF Symbols do iPhone) =================
const ICONES = {
  casa: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>',
  pessoas: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.7-3.3 3-5 6-5s5.3 1.7 6 5"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16.8 14.6c2.3.2 3.7 1.7 4.2 4.4"/>',
  local: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  dinheiro: '<rect x="2.5" y="6" width="19" height="12" rx="3"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.8v4.4M18 9.8v4.4"/>',
  mais: '<path d="M12 5.5v13M5.5 12h13"/>',
  voltar: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  seta: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  mensagem: '<path d="M12 4c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-1 0-2-.1-2.9-.4L5 19.5l1.1-3.4C4.4 14.8 3.5 13 3.5 11c0-3.9 3.8-7 8.5-7z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  baixar: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  mapa: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
  check: '<path d="M5.5 12.5 10 17l8.5-9.5"/>',
  video: '<rect x="2.5" y="6.5" width="13" height="11" rx="3"/><path d="m15.5 10.5 5-3v9l-5-3"/>',
  brilho: '<path d="M12 3.5 13.7 9 19 10.5 13.7 12 12 17.5 10.3 12 5 10.5 10.3 9z"/><path d="m18.5 15 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  lixo: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
  compartilhar: '<path d="M12 3.5v11M8 7l4-3.5L16 7"/><path d="M7.5 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1.5"/>',
  fechar: '<path d="M7 7l10 10M17 7 7 17"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  lua: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  olhoFechado: '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 7.1C4 8.9 2.5 12 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.3-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  ajuda: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.7"/><path d="M12 16.9v.1"/>',
  sair: '<path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h9.5"/>',
};
// Botão "+" redondo, igual em todas as listas (o nome completo fica para o leitor de tela).
const botaoNovo = (id, rotulo) => `<button class="btn-redondo cheio btn-novo" type="button" id="${id}" aria-label="${rotulo}" title="${rotulo}">${ic('mais')}</button>`;
const ic = (nome, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] || ''}</svg>`;

// ================= utilidades =================
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
// Lê um valor digitado em reais: "1.200,00", "1200,5", "1200.50", "R$ 45" → número. Vazio → 0. Inválido → NaN.
function lerValor(texto) {
  let t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Math.round(Number(t) * 100) / 100;
}
const VALOR_INVALIDO = 'Valor inválido. Use, por exemplo, 1.200,00.';
// Valor no campo sempre com centavos: 80 aparece como 80,00 (ao abrir o formulário e ao sair do campo).
const valorCampo = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? ''
  : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
document.addEventListener('focusout', (ev) => {
  const campo = ev.target;
  if (!(campo instanceof HTMLInputElement) || campo.name !== 'valor' || !campo.value.trim()) return;
  const valor = lerValor(campo.value);
  if (Number.isFinite(valor)) campo.value = valorCampo(valor);
});
const dataObj = (d) => new Date(`${d}T12:00:00`);
const dataLonga = (d) => { const t = dataObj(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
const dataCurta = (d) => (d ? dataObj(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '');
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hojeISO = () => isoLocal(new Date());
const soDigitos = (t) => String(t || '').replace(/\D/g, '');
const linkZap = (tel, texto = '') => {
  let n = soDigitos(tel);
  if (String(tel).trim().startsWith("00")) n = n.slice(2);
  else if (n && n.length <= 11 && !String(tel).trim().startsWith("+")) n = `55${n}`;
  // Endereço direto: o atalho wa.me redireciona e, no caminho, troca emojis (💛, 📅) por "?".
  const q = [n && `phone=${n}`, texto && `text=${encodeURIComponent(texto)}`].filter(Boolean).join('&');
  return `https://api.whatsapp.com/send${q ? `?${q}` : ''}`;
};
const preco = (e) => (Number(e.valor) > 0 ? brl(e.valor) : 'Gratuito');
// Prazo do pagamento (AAAA-MM-DD) escrito como "10/12".
const prazoTexto = (e) => (Number(e.valor) > 0 && e.pagamento_ate ? `Pagamento até ${dataObj(e.pagamento_ate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}` : '');
const linkEvento = (e) => `${location.origin}${location.pathname}#/e/${e.slug}`;
const comunidade = (id) => COMUNIDADES[id] || AREAS[id] || COMUNIDADES['mais-perto-de-deus'];
// Link do mapa: só endereços https (um "javascript:" colado no campo não vira link); sem link, busca pelo endereço.
const linkHttps = (url) => { try { return new URL(url).protocol === 'https:' ? url : ''; } catch { return ''; } };
const mapaUrl = (l) => esc(linkHttps(l.maps_url || l.local_maps_url || '') ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.endereco || l.local_endereco, l.cidade || l.local_cidade].filter(Boolean).join(', '))}`);

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}
async function copiar(texto, msg = 'Copiado!') {
  try { await navigator.clipboard.writeText(texto); } catch (e) {
    const ta = document.createElement('textarea'); ta.value = texto; document.body.append(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  toast(msg);
}
const dadosForm = (f) => Object.fromEntries(new FormData(f).entries());

// ================= API (Cloudflare D1 ou modo demonstração) =================
let MODO_DEMO = false;
const leiturasD1 = new Map();
const errosJs = [];
function registrarErroJs(tipo, arquivo = '', linha = 0) {
  const dados = [tipo, arquivo && `${arquivo}:${linha}`].filter(Boolean);
  errosJs.unshift(`${new Date().toISOString()} · ${dados.join(' · ')}`);
  if (errosJs.length > 20) errosJs.pop();
}
function tipoErro(erro, padrao) {
  const nome = erro?.name;
  return ['TypeError', 'ReferenceError', 'SyntaxError', 'RangeError', 'URIError', 'EvalError'].includes(nome) ? nome : padrao;
}
addEventListener('error', (e) => {
  // Registre apenas tipo e localização dos scripts do app. Mensagens podem incluir dados do formulário.
  const arquivo = ['app.js', 'demo.js', 'palavras.js'].find((nome) =>
    new URL(`js/${nome}`, document.baseURI).href === e.filename);
  registrarErroJs(tipoErro(e.error, 'Erro de JavaScript'), arquivo, e.lineno);
});
addEventListener('unhandledrejection', (e) => registrarErroJs(tipoErro(e.reason, 'Rejeição de promessa')));

const orcamentosD1 = {
  'GET admin/eventos': '1.000',
  'GET admin/eventos/:id': '500',
  'GET admin/inscricoes?evento_id=': '500',
  'GET admin/contatos': '1 por contato',
  'GET admin/anotacoes': '200 por mês',
  'POST admin/contatos/importar': '410',
  'GET admin/interesses': '1 por interessada + sessão',
  'GET admin/interesses/total': '2',
  'GET admin/resumo?ano=': '3.000',
  'GET admin/lancamentos?ano=': '1 por lançamento do ano',
  'GET admin/lancamentos?evento_id=': '200',
  'GET dev/estado': '0',
  'GET dev/tabelas': '20',
  'GET dev/copia': '1 para metadados ou 500 por página',
  'POST dev/push-teste': 'até 4 (aparelhos)',
  'POST dev/push-limpar': 'até 4 (aparelhos)',
};
function registrarLeitura(metodo, caminho, resposta) {
  const cabecalho = resposta.headers.get('x-d1-linhas-lidas');
  if (cabecalho === null || !/^\d+$/.test(cabecalho)) return;
  const [rota, consulta] = caminho.split('?');
  const busca = new URLSearchParams(consulta);
  const parametro = busca.has('evento_id') ? '?evento_id=' : (busca.has('ano') ? '?ano=' : '');
  const chave = `${metodo} ${rota.replace(/\/\d+$/, '/:id')}${parametro}`;
  leiturasD1.set(chave, (leiturasD1.get(chave) || 0) + Number(cabecalho));
}

// No site de verdade o app nunca cai no modo demonstração: sem conexão, mostra o aviso e "Tentar de novo"
// (senão a Carol poderia achar que salvou algo que ficou só no celular). A demonstração vale para as prévias.
const SITE_REAL = /(^|\.)carolinevessani\.com\.br$|(^|\.)app-carol\.pages\.dev$/.test(location.hostname);
async function detectarBackend() {
  let ok = false;
  try {
    const r = await fetch('/api/saude', { cache: 'no-store' });
    registrarLeitura('GET', 'saude', r);
    ok = r.ok && (await r.json()).ok;
  } catch (e) { ok = false; }
  MODO_DEMO = !ok && !SITE_REAL;
  return ok || MODO_DEMO;
}
function telaSemConexao() {
  app.innerHTML = `<section class="hero" style="padding-top:12vh">${avatarCarol()}
    <h1>Sem conexão</h1>
    <p class="bio">Não foi possível falar com o servidor. Confira a internet do celular e tente de novo.</p>
    <button class="btn bloco secao" id="tentar-de-novo" type="button">Tentar de novo</button></section>`;
  $('#tentar-de-novo').onclick = async () => {
    $('#tentar-de-novo').disabled = true;
    if (await detectarBackend()) rotear(); else telaSemConexao();
  };
}
const token = {
  get: () => { try { return localStorage.getItem('carol-token'); } catch (e) { return token.mem; } },
  set: (v) => { token.mem = v; try { v ? localStorage.setItem('carol-token', v) : localStorage.removeItem('carol-token'); } catch (e) { /* ok */ } },
};
function sessaoDev() {
  const atual = token.get();
  return MODO_DEMO ? atual === 'demo.dev' : /^\d{13}\.dev\.[A-Za-z0-9_-]{43}$/.test(atual);
}
// Memória das consultas: trocar de aba não volta ao banco. Qualquer alteração (POST/PUT/DELETE)
// limpa a memória; sem alteração, os dados valem por 5 minutos. Cada leitura no D1 conta na cota diária.
const MEMORIA_MS = 5 * 60 * 1000;
const memoria = new Map();
async function api(metodo, caminho, corpo, sinal) {
  if (metodo !== 'GET') memoria.clear();
  else {
    const m = memoria.get(caminho);
    if (m && Date.now() - m.em < MEMORIA_MS) return structuredClone(m.dados);
  }
  const dados = await chamarApi(metodo, caminho, corpo, sinal);
  if (metodo === 'GET') memoria.set(caminho, { em: Date.now(), dados: structuredClone(dados) });
  return dados;
}
async function chamarApi(metodo, caminho, corpo, sinal) {
  if (MODO_DEMO) return demoApi(metodo, `/api/${caminho}`, corpo, token.get());
  const r = await fetch(`/api/${caminho}`, {
    method: metodo,
    signal: sinal,
    headers: { 'content-type': 'application/json', ...(token.get() ? { authorization: `Bearer ${token.get()}` } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  registrarLeitura(metodo, caminho, r);
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && /^(admin|dev)\//.test(caminho)) {
    token.set(null);
    memoria.clear();
    location.hash = '#/admin';
  }
  if (!r.ok) throw Object.assign(new Error(j.erro || 'Algo deu errado. Tente de novo.'), { status: r.status });
  return j;
}

// ================= folha (bottom sheet) =================
// O "voltar" do celular (Android) e o gesto de voltar fecham a folha em vez de sair da tela ou do app.
// Abrir uma folha cria UM passo no histórico (folhas seguintes reaproveitam o mesmo passo). Fechar pelo
// app não mexe no histórico; se a folha já foi fechada, o "voltar" segue direto para a tela anterior.
let passoDaFolha = false;
let rascunhoDaFolha;
let telaDaFolha = ''; // tela (hash) em que a folha foi aberta
function abrirSheet(html, aoMontar) {
  const root = $('#sheet-root');
  guardarRascunhoDaFolha();
  root.innerHTML = `<div class="fundo-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="alca"></div>`
    + `<button class="fechar-sheet" type="button" aria-label="Cancelar" data-fechar>${ic('fechar')}</button>${html}</div>`;
  travarFundo();
  $('.fundo-sheet', root).onclick = () => fecharSheet();
  root.querySelectorAll('[data-fechar]').forEach((b) => { b.onclick = () => fecharSheet(); });
  if (!passoDaFolha) {
    try { history.pushState({ folha: true }, ''); passoDaFolha = true; telaDaFolha = location.hash; } catch (e) { /* sem histórico: segue normal */ }
  }
  aoMontar?.($('.sheet', root));
}
function rascunhoFormulario(form, tipo, id = 'novo') {
  const chave = (MODO_DEMO ? 'demo-' : '') + tipo + ':' + id;
  rascunhoDaFolha = ligarRascunho(form, chave);
  return rascunhoDaFolha;
}
function guardarRascunhoDaFolha() {
  if (rascunhoDaFolha?.fechar()) toast('Rascunho guardado');
  rascunhoDaFolha = undefined;
}
let depoisDaFolha = null; // ação única ao fechar a folha atual (ex.: tour depois da Palavra do dia)
function fecharSheet() {
  guardarRascunhoDaFolha();
  const raiz = $('#sheet-root');
  if (!raiz) return; // a página foi trocada (ex.: app dentro de outra página): não há folha a fechar
  const tinhaFolha = raiz.childElementCount > 0;
  raiz.innerHTML = '';
  soltarFundo();
  if (tinhaFolha && depoisDaFolha) { const acao = depoisDaFolha; depoisDaFolha = null; acao(); }
}
addEventListener('pagehide', () => rascunhoDaFolha?.gravar());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) rascunhoDaFolha?.gravar();
  else limparRascunhosVencidos();
});
// Com a folha aberta, a tela de trás não rola junto (no iPhone, overflow:hidden não basta: fixa o corpo
// na posição atual e devolve a rolagem ao fechar).
let rolagemGuardada = null;
function travarFundo() {
  if (rolagemGuardada !== null) return;
  rolagemGuardada = scrollY;
  document.body.style.top = `-${rolagemGuardada}px`;
  document.documentElement.classList.add('folha-aberta');
}
function soltarFundo() {
  if (rolagemGuardada === null) return;
  const y = rolagemGuardada;
  rolagemGuardada = null;
  document.documentElement.classList.remove('folha-aberta');
  document.body.style.top = '';
  scrollTo(0, y);
}
addEventListener('popstate', (ev) => {
  const aberta = $('#sheet-root').childElementCount > 0;
  // Tocar num link de outra tela também dispara popstate (com outro hash): é navegação normal.
  if (location.hash !== telaDaFolha) { passoDaFolha = false; return; }
  if (passoDaFolha && !ev.state?.folha) {
    passoDaFolha = false;
    if (aberta) fecharSheet(); // o "voltar" fecha a folha
    else history.back(); // a folha já estava fechada: o "voltar" vale para a tela anterior
    return;
  }
  if (ev.state?.folha && !aberta) history.back(); // caiu num passo de folha antigo: pula
});
addEventListener('hashchange', () => { passoDaFolha = false; }); // trocar de tela deixa o passo da folha para trás

function confirmar(msg, rotuloSim = 'Sim, apagar') {
  return new Promise((ok) => abrirSheet(`<h2>${esc(msg)}</h2>
    <div class="pilha"><button class="btn perigo bloco" id="sim">${esc(rotuloSim)}</button><button class="btn sec bloco" id="nao">Cancelar</button></div>`, (s) => {
    $('#sim', s).onclick = () => ok(true);
    $('#nao', s).onclick = () => { fecharSheet(); ok(false); };
  }));
}

// ================= componentes =================
function seloData(e) {
  const d = dataObj(e.data);
  return `<div class="data-selo ${comunidade(e.comunidade).estilo}"><b>${d.getDate()}</b><small>${MESES[d.getMonth()]}</small></div>`;
}
function cardEvento(e, href = `#/e/${e.slug}`) {
  return `<a class="card evento" href="${href}">
    ${seloData(e)}
    <div class="info">
      <h3>${esc(e.titulo)}</h3>
      <p>${e.hora ? esc(horaBR(e.hora)) + ' · ' : ''}${esc(e.local_nome || 'Local a confirmar')}</p>
    </div>
    <span class="preco">${preco(e)}</span>
  </a>`;
}
function seloComunidade(id) {
  const c = comunidade(id);
  return c.img ? `<img class="selo" src="${c.img}" alt="">` : '<div class="selo prosperas">P</div>';
}
function seloArea(id, grande = false) {
  const a = AREAS[id];
  return `<div class="selo-area ${a.estilo}${grande ? ' grande' : ''}">${a.icone ? ic(a.icone) : a.letra}${a.img ? `<img src="${a.img}" alt="" onerror="this.remove()">` : ''}</div>`;
}
function avatarCarol() {
  // As iniciais só aparecem se a foto não carregar (antes piscavam "CV" enquanto a foto chegava).
  return `<div class="avatar"><span class="iniciais" aria-hidden="true">CV</span><img src="${CAROL.foto}" alt="${esc(CAROL.nome)}" decoding="async"
    onload="this.classList.add('pronta')" onerror="this.parentNode.classList.add('sem-foto');this.remove()"></div>`;
}
function ehIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function estaInstalado() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
let promptInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e; });

// Instruções para instalar o app na tela de início (some quando o app já está instalado).
function passosInstalar() {
  if (ehIOS()) return `<ol>
      <li>Abra este endereço no <b>Safari</b> (se abriu pelo WhatsApp ou Instagram, toque em "Abrir no Safari").</li>
      <li>Toque em <b>Compartilhar</b> (o quadrado com a seta para cima). Se não aparecer, toque antes em <b>•••</b>.</li>
      <li>Role a lista e toque em <b>Adicionar à Tela de Início</b>. Deixe ligado <b>Abrir como App Web</b>, se aparecer.</li>
      <li>Toque em <b>Adicionar</b> e abra o app pelo ícone com a sua foto.</li>
    </ol>`;
  return `<ol>
      <li>No <b>Chrome</b>, toque no menu <b>⋮</b> (três pontinhos).</li>
      <li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li>
      <li>Abra o app pelo ícone com a sua foto.</li>
    </ol>`;
}
function blocoInstalar(titulo = 'Instale o app no seu celular') {
  if (estaInstalado()) return '';
  return `<div class="card instalar pilha">
    <strong class="instalar-titulo">${ic('baixar')}${esc(titulo)}</strong>
    ${promptInstalar ? '<button class="btn bloco" id="btn-instalar" type="button">Instalar agora</button>' : passosInstalar()}
  </div>`;
}
function ligarInstalar() {
  const b = $('#btn-instalar');
  if (b) b.onclick = async () => { promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; rotear(); };
}

// ================= telas públicas =================
async function telaInicio() {
  const eventos = await api('GET', 'public/eventos');
  app.innerHTML = `
    <section class="hero">
      ${avatarCarol()}
      <h1>${esc(CAROL.nome)}</h1>
      <div class="subtitulo">${esc(CAROL.subtitulo)}</div>
      <p class="bio">${esc(CAROL.bio)}</p>
    </section>

    <section class="secao">
      <div class="comunidades">
        ${Object.entries(COMUNIDADES).map(([id, c]) => `
          <a class="comunidade" href="#/c/${id}">
            ${seloComunidade(id)}
            <h3>${esc(c.nome)}</h3>
            <p>${id === 'prosperas' ? 'Encontros especiais' : 'Cafés e comunhão'}</p>
          </a>`).join('')}
      </div>
    </section>

    <section class="secao">
      <div class="secao-titulo"><h2>Próximos encontros</h2></div>
      <div class="pilha">
        ${eventos.length ? eventos.map((e) => cardEvento(e)).join('') : '<div class="card vazio">Em breve novas datas. Fique de olho! 💛</div>'}
      </div>
    </section>

    <section class="secao">
      <a class="consultoria" href="#/consultoria">
        <span class="tag ouro">Em breve</span>
        <h3 style="margin-top:8px">Consultoria</h3>
        <p class="suave pequeno" style="margin-top:4px">Um acompanhamento individual com a Carol está sendo preparado. Entre na lista de espera →</p>
      </a>
    </section>

    <section class="secao">${blocoInstalar()}</section>

    <footer class="rodape pilha">
      <a href="${CAROL.instagram}" target="_blank" rel="noopener">Instagram @maispertodedeus.mulheres</a><br>
      <a href="#/admin">Área da Carol 🔒</a>
    </footer>`;
  ligarInstalar();
}

async function telaComunidade(id) {
  const c = COMUNIDADES[id];
  if (!c) return telaNaoEncontrada();
  const eventos = (await api('GET', 'public/eventos')).filter((e) => e.comunidade === id);
  app.innerHTML = `
    <a class="voltar" href="#/">← Início</a>
    <section class="hero">
      <div style="display:flex;justify-content:center;margin-bottom:12px">${seloComunidade(id).replace('class="selo', 'style="width:120px;height:120px;font-size:56px" class="selo')}</div>
      <h1>${esc(c.nome)}</h1>
      <p class="bio">${esc(c.frase)}</p>
    </section>
    <section class="secao">
      <div class="secao-titulo"><h2>Agenda</h2></div>
      <div class="pilha">
        ${eventos.length ? eventos.map((e) => cardEvento(e)).join('') : '<div class="card vazio">Novas datas em breve 💛</div>'}
      </div>
    </section>`;
}

function arquivoAgenda(e) {
  const ini = `${e.data.replace(/-/g, '')}T${(e.hora || '09:00').replace(':', '')}00`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Carol Vessani//PT', 'BEGIN:VEVENT',
    `UID:${e.slug}@carolvessani`, `DTSTART:${ini}`, `SUMMARY:${e.titulo}`,
    `LOCATION:${[e.local_nome, e.local_endereco].filter(Boolean).join(' - ')}`,
    `DESCRIPTION:${(e.descricao || '').replace(/\n/g, '\\n')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

async function telaEvento(slug) {
  let e;
  try { e = await api('GET', `public/eventos/${slug}`); } catch (err) { return telaNaoEncontrada('Este evento não está mais disponível.'); }
  const c = comunidade(e.comunidade);
  const esgotado = e.vagas && e.inscritas >= e.vagas;
  app.innerHTML = `
    <a class="voltar" href="#/">← Início</a>
    <div class="banner-evento ${e.comunidade}">
      <span class="tag">${esc(c.nome)}</span>
      <h1 style="margin-top:10px">${esc(e.titulo)}</h1>
      <p style="opacity:.9;margin-top:6px">${esc(CAROL.nome)}</p>
    </div>
    <div class="card detalhes">
      <div class="detalhe"><span class="ic">📅</span><div><strong>${dataLonga(e.data)}</strong>${e.hora ? `<br><span class="suave">às ${esc(horaBR(e.hora))}</span>` : ''}</div></div>
      <div class="detalhe"><span class="ic">📍</span><div><strong>${esc(e.local_nome || 'Local a confirmar')}</strong>
        ${e.local_endereco ? `<br><a href="${mapaUrl(e)}" target="_blank" rel="noopener">${esc(e.local_endereco)}${e.local_cidade ? ', ' + esc(e.local_cidade) : ''}</a>` : ''}</div></div>
      <div class="detalhe"><span class="ic">💛</span><div><strong>${preco(e)}</strong>
        <br><span class="suave pequeno">${e.modalidade === 'especial' ? 'Experiência especial' : 'Valor de custo'}${e.vagas ? ` · ${Math.max(e.vagas - e.inscritas, 0)} vagas restantes` : ''}</span></div></div>
    </div>
    ${e.descricao ? `<p class="secao" style="margin-top:18px;white-space:pre-line">${esc(e.descricao)}</p>` : ''}

    <section class="secao card pilha" id="inscricao">
      ${esgotado ? '<h3>Vagas esgotadas</h3><p class="suave">Fale com a Carol pelo Instagram para entrar na lista de espera.</p>' : `
      <h3>Garanta sua vaga</h3>
      <form id="f-insc" class="pilha">
        <label class="campo"><span>Seu nome</span><input name="nome" required autocomplete="name"></label>
        <label class="campo"><span>WhatsApp</span><input name="telefone" required inputmode="tel" autocomplete="tel" placeholder="(00) 00000-0000"></label>
        <button class="btn bloco">Quero participar</button>
      </form>`}
    </section>
    <div class="secao linha-btns">
      <a class="btn sec" href="${arquivoAgenda(e)}" download="${e.slug}.ics">${ic('calendario')}Salvar na agenda</a>
      <button class="btn sec" id="compartilhar">${ic('compartilhar')}Convidar amiga</button>
    </div>`;

  $('#compartilhar').onclick = () => compartilhar(e);
  const f = $('#f-insc');
  if (f) f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $('button', f); b.disabled = true; b.textContent = 'Enviando...';
    try {
      const r = await api('POST', 'public/inscricoes', { ...dadosForm(f), slug: e.slug });
      mostrarPagamento(r.pagamento, e);
    } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Quero participar'; }
  };
}

function mostrarPagamento(p, e) {
  const box = $('#inscricao');
  const temValor = Number(p.valor) > 0;
  box.innerHTML = `
    <h3>🎉 Inscrição recebida!</h3>
    ${!temValor ? '<p>Sua vaga está reservada. Te esperamos lá! 💛</p>' : `
      <p>Para confirmar sua vaga, faça o pagamento de <b>${brl(p.valor)}</b>:</p>
      ${p.pix_chave ? `<div><span class="pequeno suave">Chave Pix</span><div class="pix"><span style="flex:1">${esc(p.pix_chave)}</span>
        <button class="btn mini" id="copiar-pix">Copiar</button></div></div>` : ''}
      ${linkHttps(p.link_hotmart) ? `<a class="btn bloco ouro" href="${esc(linkHttps(p.link_hotmart))}" target="_blank" rel="noopener">Pagar com cartão (Hotmart)</a>` : ''}
      ${!p.pix_chave && !p.link_hotmart ? '<p class="suave">A Carol vai te chamar no WhatsApp com as informações de pagamento.</p>' : ''}
      ${p.pix_chave ? '<p class="suave pequeno">Depois do Pix, envie o comprovante para a Carol. Ela confirma sua vaga.</p>' : ''}`}
  `;
  $('#copiar-pix')?.addEventListener('click', () => copiar(p.pix_chave, 'Chave Pix copiada!'));
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function telaConsultoria() {
  app.innerHTML = `
    <a class="voltar" href="#/">← Início</a>
    <section class="hero">
      ${avatarCarol()}
      <span class="tag ouro">Em breve</span>
      <h1 style="margin-top:10px">Consultoria</h1>
      <p class="bio">Um acompanhamento individual com a Carol está sendo preparado com muito carinho. Deixe seu contato e seja a primeira a saber quando abrir.</p>
    </section>
    <section class="secao card pilha">
      <h3>Lista de espera</h3>
      <form id="f-int" class="pilha">
        <label class="campo"><span>Seu nome</span><input name="nome" required autocomplete="name"></label>
        <label class="campo"><span>WhatsApp</span><input name="telefone" required inputmode="tel" autocomplete="tel"></label>
        <label class="campo"><span>Conte em uma frase o que você busca (opcional)</span><textarea name="mensagem"></textarea></label>
        <button class="btn bloco ouro">Quero entrar na lista</button>
      </form>
    </section>`;
  const f = $('#f-int');
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await api('POST', 'public/interesses', { ...dadosForm(f), produto: 'consultoria' });
      f.outerHTML = '<p>💛 Prontinho! Você está na lista. A Carol vai te avisar assim que abrir.</p>';
    } catch (err) { toast(err.message); }
  };
}

function telaNaoEncontrada(msg = 'Página não encontrada.') {
  app.innerHTML = `<a class="voltar" href="#/">← Início</a><div class="card vazio"><h3>Ops!</h3><p>${esc(msg)}</p></div>`;
}

// ================= área da Carol (painel) =================
// Área escolhida (Mais perto de Deus ou Prósperas): filtra agenda, contatos e financeiro.
let AREA = (() => { try { return sessionStorage.getItem('carol-area') || null; } catch (e) { return null; } })();
function definirArea(id) { AREA = COMUNIDADES[id] ? id : null; try { sessionStorage.setItem('carol-area', AREA || ''); } catch (e) { /* ok */ } }
// Mulheres de Propósito: os encontros de segunda têm tela própria; os eventos especiais (pagos, com data própria) entram na agenda.
const encontroSegunda = (e) => e.comunidade === 'proposito' && !Number(e.especial);
const daArea = (e) => !encontroSegunda(e) && (!AREA || e.comunidade === AREA);

const ABAS = [
  ['inicio', 'casa', 'Resumo'], ['agenda', 'calendario', 'Agenda'], ['contatos', 'pessoas', 'Contatos'],
  ['locais', 'local', 'Locais'], ['financeiro', 'dinheiro', 'Financeiro'],
];
function avisoDemo() {
  return MODO_DEMO ? '<div class="aviso-demo"><span>Modo demonstração: os dados ficam só neste aparelho.</span><button id="reset-demo">Restaurar exemplos</button></div>' : '';
}
function ligarDemo() { $('#reset-demo')?.addEventListener('click', () => { resetDemo(); toast('Exemplos restaurados'); rotear(); }); }
function moldura(ativa, titulo, conteudo, acao = '', voltar = { href: '#/admin', rotulo: 'Início' }) {
  app.classList.add('com-abas');
  const href = (k) => (k === 'inicio' ? (AREA ? `#/admin/area/${AREA}` : '#/admin') : `#/admin/${k}`);
  app.innerHTML = `
    ${avisoDemo()}
    <div class="barra-area">
      <a class="voltar" href="${voltar.href}">${ic('voltar')}${esc(voltar.rotulo)}</a>
      ${AREA ? `<span class="chip-area ${AREAS[AREA].estilo}">${esc(AREAS[AREA].nome)}</span>` : ''}
    </div>
    <div class="topo-painel"><h1>${titulo}</h1>${acao}</div>
    ${conteudo}
    <div class="abas"><nav>${ABAS.map(([k, icn, n]) => `<a href="${href(k)}" class="${k === ativa ? 'ativa' : ''}"${k === ativa ? ' aria-current="page"' : ''}>${ic(icn)}${n}</a>`).join('')}</nav></div>`;
  ligarDemo();
}

function telaLogin() {
  app.innerHTML = `
    ${PARTE_PUBLICA ? '<a class="voltar" href="#/">← Início</a>' : ''}
    <section class="hero">${avatarCarol()}<h1>Área da Carol</h1>
      <p class="bio">Entre para cuidar da agenda, contatos, locais e financeiro.</p></section>
    <form id="f-login" class="card pilha secao">
      <!-- Nome fixo e invisível: ajuda o iPhone a guardar a senha nas Senhas do iCloud e preencher com o Face ID. -->
      <input class="so-leitor" type="text" name="usuario" value="Carol" autocomplete="username" tabindex="-1" aria-hidden="true">
      <div class="campo-senha">
        <label class="campo"><span>Senha</span><input type="password" name="senha" id="senha-login" required autocomplete="current-password"></label>
        <button type="button" class="ver-senha" id="ver-senha" aria-label="Mostrar senha" aria-pressed="false">${ic('olho')}</button>
      </div>
      <button class="btn bloco">Entrar</button>
      <button type="button" class="btn-texto" id="esqueci-senha">Esqueci a senha</button>
      ${MODO_DEMO ? '<p class="suave pequeno">Demonstração: qualquer senha entra.</p>' : ''}
    </form>
    ${estaInstalado() ? '' : `<section class="secao">${blocoInstalar()}</section>`}`;
  ligarInstalar();
  const f = $('#f-login');
  const campoSenha = $('#senha-login');
  const verSenha = $('#ver-senha');
  verSenha.onclick = () => {
    const mostrar = campoSenha.type === 'password';
    campoSenha.type = mostrar ? 'text' : 'password';
    verSenha.setAttribute('aria-pressed', String(mostrar));
    verSenha.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
    verSenha.innerHTML = ic(mostrar ? 'olhoFechado' : 'olho');
    campoSenha.focus();
  };
  // A senha é uma só e fica guardada como segredo na Cloudflare: quem troca é o Felipe, pelo painel.
  $('#esqueci-senha').onclick = () => abrirSheet(`
    <h2>Esqueci a senha</h2>
    <div class="pilha">
      <p>No iPhone, a senha costuma estar guardada: toque no campo de senha e escolha a sugestão do teclado (com o Face ID).
        Ou abra o app <b>Senhas</b> e procure por "carolinevessani".</p>
      <p>Se não estiver lá, fale com o Felipe: ele cria uma senha nova para você em poucos minutos.</p>
      <button class="btn sec bloco" type="button" data-fechar>Entendi</button>
    </div>`);
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    try { token.set((await api('POST', 'login', { senha: dadosForm(f).senha })).token); rotear(); } catch (err) { toast(err.message); }
  };
}

// ----- início do painel -----
async function painelInicio() {
  const [todosEventos, contatos] = await Promise.all([api('GET', 'admin/eventos'), api('GET', 'admin/contatos')]);
  const eventos = todosEventos.filter(daArea);
  const r = { contatos: contatos.filter((c) => !AREA || c.comunidade === AREA).length, interesses: 0 };
  const futuros = eventos.filter((e) => e.data >= hojeISO());
  const soma = (k) => eventos.reduce((t, e) => t + Number(e[k] || 0), 0);
  const pendentes = soma('pendentes');
  const prox = futuros[0];
  moldura('inicio', esc(AREA ? AREAS[AREA].nome : 'Resumo'), `
    <div class="stats">
      <a class="stat" href="#/admin/agenda" style="text-decoration:none"><b>${futuros.length}</b><span>Próximos eventos</span></a>
      <a class="stat" href="#/admin/contatos" style="text-decoration:none"><b>${r.contatos}</b><span>Contatos</span></a>
      <button class="stat ${pendentes ? 'alerta' : ''}" type="button" data-pagamentos="pendentes"><b>${pendentes}</b><span>Pagamentos pendentes</span></button>
      ${PARTE_PUBLICA ? `<a class="stat" href="#/admin/contatos" style="text-decoration:none"><b>${r.interesses}</b><span>Na espera da consultoria</span></a>`
        : `<button class="stat ${soma('pagas') ? 'ok' : ''}" type="button" data-pagamentos="pagas"><b>${soma('pagas')}</b><span>Pagamentos recebidos</span></button>`}
    </div>
    ${prox ? `<section class="secao"><div class="secao-titulo"><h2>Próximo encontro</h2></div>
      ${cartaoEventoAdmin(prox)}</section>` : ''}
    <section class="secao pilha">
      <button class="btn bloco" id="novo-ev">${ic('mais')}Criar evento</button>
      <div class="linha-btns"><button class="btn sec" id="novo-ct">${ic('mais')}Contato</button>${PARTE_PUBLICA ? '<a class="btn sec" href="#/">Ver app como visitante</a>' : ''}</div>
    </section>`,
  '');
  ligarCartoes(eventos);
  app.querySelectorAll('[data-pagamentos]').forEach((b) => { b.onclick = () => pagamentosPorEvento(eventos, b.dataset.pagamentos); });
  $('#novo-ev').onclick = () => formEvento();
  $('#novo-ct').onclick = () => formContato(AREA ? { comunidade: AREA } : {});
}

// Toque em "Pagamentos pendentes/recebidos": eventos com essas inscrições, cada um levando aos detalhes
// (onde ela confirma o pagamento). Usa as contagens que já vieram com os eventos: nenhuma leitura extra.
function pagamentosPorEvento(eventos, campo) {
  const pend = campo === 'pendentes';
  const lista = eventos.filter((e) => Number(e[campo] || 0) > 0);
  abrirSheet(`<h2>${pend ? 'Pagamentos pendentes' : 'Pagamentos recebidos'}</h2>
    ${lista.length ? `<div class="lista">${lista.map((e) => `
      <a class="item item-link" href="#/admin/evento/${e.id}" data-fechar>
        <div class="corpo"><strong>${esc(e.titulo)}</strong><small>${dataCurta(e.data)}${e.hora ? ` às ${esc(horaBR(e.hora))}` : ''}</small></div>
        <span class="tag ${pend ? 'alerta' : 'ok'}">${Number(e[campo])}</span><span class="seta">${ic('seta', 'p')}</span>
      </a>`).join('')}</div>
      <p class="pequeno suave" style="margin-top:10px">${pend ? 'Toque no evento para ver quem falta pagar e confirmar o pagamento.' : 'Toque no evento para ver quem já pagou.'}</p>`
    : `<p class="suave">${pend ? 'Nenhum pagamento pendente.' : 'Nenhum pagamento recebido ainda.'}</p>`}`);
}

// ----- agenda -----
function cartaoEventoAdmin(e) {
  const pct = e.vagas ? Math.min(100, Math.round((e.inscritas / e.vagas) * 100)) : 0;
  return `<div class="card pilha">
    <div class="evento">${seloData(e)}<div class="info">
      <h3>${esc(e.titulo)}</h3>
      <p>${e.hora ? esc(horaBR(e.hora)) + ' · ' : ''}${esc(e.local_nome || 'Sem local')} · ${preco(e)}${prazoTexto(e) ? ` · ${prazoTexto(e)}` : ''}</p>
    </div></div>
    <div class="pequeno suave">${esc(comunidade(e.comunidade).nome)} · ${e.inscritas || 0}${e.vagas ? ` de ${e.vagas}` : ''} inscritas
      ${e.publicado ? '' : ' · <span class="tag cinza">rascunho</span>'}
      ${Number(e.tarefas_total) ? ` · <span class="tag ${Number(e.tarefas_feitas) === Number(e.tarefas_total) ? 'ok' : 'alerta'}">Checklist ${Number(e.tarefas_feitas)}/${Number(e.tarefas_total)}</span>` : ''}</div>
    ${e.vagas ? `<div class="barra"><i style="width:${pct}%"></i></div>` : ''}
    <div class="linha-btns">
      <button class="btn mini" data-link="${e.id}">${PARTE_PUBLICA ? `${ic('link')}Gerar link` : `${ic('mensagem')}Convite`}</button>
      <a class="btn mini sec" href="#/admin/evento/${e.id}">Detalhes</a>
      <button class="btn mini sec" data-editar="${e.id}">Editar</button>
    </div>
  </div>`;
}
function ligarCartoes(eventos) {
  app.querySelectorAll('[data-link]').forEach((b) => { b.onclick = () => gerarLink(eventos.find((e) => e.id == b.dataset.link)); });
  app.querySelectorAll('[data-editar]').forEach((b) => { b.onclick = () => formEvento(eventos.find((e) => e.id == b.dataset.editar)); });
}

let verAntigos = false;
let calendarioVoltaParaAgenda = false; // calendário aberto pela Agenda: o "‹" volta para a Agenda da mesma área
let antigosAntes = null; // quantos "já aconteceram" havia antes de tocar em "Ver eventos mais antigos"
async function painelAgenda() {
  const eventos = (await api('GET', verAntigos ? 'admin/eventos?desde=2000-01-01' : 'admin/eventos')).filter(daArea);
  const futuros = eventos.filter((e) => e.data >= hojeISO());
  const passados = eventos.filter((e) => e.data < hojeISO()).reverse();
  moldura('agenda', 'Agenda', `
    <h2 class="so-leitor">Próximos</h2>
    <div class="pilha">${futuros.length ? futuros.map(cartaoEventoAdmin).join('') : '<div class="card vazio">Nenhum evento marcado. Que tal criar o próximo café? ☕</div>'}</div>
    ${passados.length ? `<section class="secao"><div class="secao-titulo"><h2>Já aconteceram</h2></div>
      <div class="pilha">${passados.map(cartaoEventoAdmin).join('')}</div></section>` : ''}
    ${verAntigos ? (() => {
      // Em vez de o botão só sumir, diz o que aconteceu.
      const novos = antigosAntes === null ? null : passados.length - antigosAntes;
      return `<p class="pequeno suave secao" id="aviso-antigos" style="text-align:center">${novos === 0 ? 'Não há eventos mais antigos.'
        : novos > 0 ? `Mais ${novos} evento${novos > 1 ? 's' : ''} antigo${novos > 1 ? 's' : ''} em "Já aconteceram".` : 'Mostrando todos os eventos.'}</p>`;
    })() : '<button class="btn sec bloco secao" id="ver-antigos">Ver eventos mais antigos</button>'}`,
  `<div class="acoes-topo"><a class="btn mini sec" href="#/admin/calendario" id="ir-calendario">${ic('calendario')}Calendário</a>
    ${botaoNovo('novo-ev', 'Novo evento')}</div>`);
  ligarCartoes(eventos);
  $('#novo-ev').onclick = () => formEvento();
  $('#ir-calendario').onclick = () => { calendarioVoltaParaAgenda = true; };
  $('#ver-antigos')?.addEventListener('click', () => { verAntigos = true; antigosAntes = passados.length; rotear(); });
}

function textoConvite(e) {
  // Evento publicado na agenda do site: o convite leva para a página de inscrição dele.
  const naAgenda = e.publicado && e.slug && !MODO_DEMO ? `${location.origin}/agenda/?evento=${encodeURIComponent(e.slug)}` : '';
  return `✨ *${arrumarTitulo(e.titulo)}* com ${CAROL.nome}\n📅 ${dataLonga(e.data)}${e.hora ? ` às ${horaBR(e.hora)}` : ''}\n📍 ${e.local_nome || 'Local a confirmar'}\n💛 ${preco(e)}${prazoTexto(e) ? ` · ${prazoTexto(e)}` : ''}${PARTE_PUBLICA ? `\n\nGaranta sua vaga: ${linkEvento(e)}`
    : naAgenda ? `\n\nInscrições: ${naAgenda}`
    : `${e.link_hotmart ? `\n\nGaranta sua vaga: ${e.link_hotmart}` : ''}${e.pix_chave ? `\n\nPix: ${e.pix_chave}` : ''}\nResponda esta mensagem para confirmar 💛`}`;
}
async function compartilhar(e) {
  const texto = textoConvite(e);
  if (navigator.share) { try { await navigator.share({ title: e.titulo, text: texto }); return; } catch (err) { if (err.name === 'AbortError') return; } }
  copiar(texto, 'Convite copiado!');
}
function gerarLink(e) {
  if (!PARTE_PUBLICA) return gerarConvite(e);
  const url = linkEvento(e);
  abrirSheet(`
    <h2>Link do evento</h2>
    <p class="suave">Mande este link para as mulheres. Elas veem os detalhes e já fazem a inscrição.</p>
    <div class="pix secao" style="margin-top:14px"><span style="flex:1">${esc(url)}</span></div>
    <div class="pilha secao" style="margin-top:16px">
      <a class="btn bloco verde" target="_blank" rel="noopener" href="${linkZap('', textoConvite(e))}">Enviar no WhatsApp</a>
      <div class="linha-btns">
        <button class="btn sec" id="copiar-link">Copiar link</button>
        <button class="btn sec" id="copiar-convite">Copiar convite</button>
      </div>
      ${navigator.share ? '<button class="btn sec bloco" id="share">Compartilhar (Instagram, etc.)</button>' : ''}
      <a class="btn sec bloco" href="#/e/${e.slug}" data-fechar>Ver página do evento</a>
    </div>`, (s) => {
    $('#copiar-link', s).onclick = () => copiar(url, 'Link copiado!');
    $('#copiar-convite', s).onclick = () => copiar(textoConvite(e), 'Convite copiado!');
    $('#share', s)?.addEventListener('click', () => compartilhar(e));
  });
}

function gerarConvite(e) {
  const texto = textoConvite(e);
  abrirSheet(`
    <h2>Convite do evento</h2>
    <p class="suave">Mensagem pronta para mandar no WhatsApp ou colar no Instagram.</p>
    <div class="pix secao" style="margin-top:14px;white-space:pre-line;font-family:var(--sans);word-break:normal;overflow-wrap:anywhere">${esc(texto)}</div>
    <div class="pilha secao" style="margin-top:16px">
      <a class="btn bloco verde" target="_blank" rel="noopener" href="${linkZap('', texto)}">Enviar no WhatsApp</a>
      <button class="btn sec bloco" id="copiar-convite">Copiar convite</button>
      ${navigator.share ? '<button class="btn sec bloco" id="share">Compartilhar</button>' : ''}
    </div>`, (s) => {
    $('#copiar-convite', s).onclick = () => copiar(texto, 'Convite copiado!');
    $('#share', s)?.addEventListener('click', () => compartilhar(e));
  });
}

async function formEvento(e = {}) {
  // A agenda pública diz se está ligada sem ler o banco; sem resposta, conta como desligada.
  const [locais, agenda] = await Promise.all([api('GET', 'admin/locais'),
    api('GET', 'public/agenda').catch(() => ({ ativa: false }))]);
  const mostrarPublicar = PARTE_PUBLICA || agenda?.ativa === true;
  const novo = !e.id;
  abrirSheet(`
    <h2>${novo ? 'Novo evento' : 'Editar evento'}</h2>
    <form id="f-ev" class="pilha form-agrupado">
      <fieldset class="grupo"><legend>O evento</legend>
        <label class="campo"><span>Comunidade</span><select name="comunidade">
          ${[...Object.entries(COMUNIDADES), ['proposito', { nome: 'Mulheres de Propósito (evento especial)' }]].map(([id, c]) => `<option value="${id}" ${(e.comunidade || AREA) === id ? 'selected' : ''}>${c.nome}</option>`).join('')}
        </select></label>
        <label class="campo"><span>Nome do evento</span><input name="titulo" required value="${esc(e.titulo || ({ prosperas: 'Encontro Prósperas', conexao: 'Encontro Conexão', proposito: 'Encontro especial Mulheres de Propósito' }[e.comunidade || AREA] || 'Café Mais perto de Deus'))}"></label>
        <label class="campo"><span>Descrição</span><textarea name="descricao">${esc(e.descricao || '')}</textarea></label>
      </fieldset>
      <fieldset class="grupo"><legend>Quando e onde</legend>
        <div class="grade-2">
          <label class="campo"><span>Data</span><input type="date" name="data" required value="${esc(e.data || '')}"></label>
          <label class="campo"><span>Horário</span><input type="time" name="hora" value="${esc(e.hora || '09:00')}"></label>
        </div>
        <label class="campo"><span>Local</span><select name="local_id">
          <option value="">A confirmar</option>
          ${locais.map((l) => `<option value="${l.id}" ${e.local_id == l.id ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}
          <option value="novo">+ Cadastrar novo local</option>
        </select></label>
        <div class="pilha novo-local" id="novo-local" hidden>
          <p class="pequeno suave">O local fica salvo na lista e já entra neste evento. O que você preencheu no evento continua aqui.</p>
          <label class="campo"><span>Nome do lugar</span><input id="nl-nome" autocomplete="off"></label>
          <label class="campo"><span>Endereço</span><input id="nl-endereco" autocomplete="off"></label>
          <label class="campo"><span>Cidade</span><input id="nl-cidade" autocomplete="off"></label>
          <label class="campo"><span>Link do Google Maps (opcional)</span><input id="nl-maps" type="url" autocomplete="off"></label>
          <div class="linha-btns"><button type="button" class="btn mini" id="nl-salvar">Salvar local</button>
            <button type="button" class="btn mini sec" id="nl-cancelar">Cancelar</button></div>
        </div>
      </fieldset>
      <fieldset class="grupo"><legend>Valor e vagas</legend>
        <label class="campo"><span>Tipo de valor</span><select name="modalidade">
          <option value="custo" ${e.modalidade !== 'especial' ? 'selected' : ''}>Valor de custo</option>
          <option value="especial" ${e.modalidade === 'especial' ? 'selected' : ''}>Experiência especial</option>
        </select></label>
        <div class="grade-2">
          <label class="campo"><span>Valor (R$)</span><input name="valor" inputmode="decimal" value="${esc(valorCampo(e.valor))}" placeholder="0,00"></label>
          <label class="campo"><span>Vagas</span><input name="vagas" inputmode="numeric" value="${esc(e.vagas ?? '')}" placeholder="Sem limite"></label>
        </div>
        <label class="campo"><span>Pagamento até (opcional)</span><input type="date" name="pagamento_ate" value="${esc(e.pagamento_ate || '')}"></label>
        <p class="pequeno suave">Depois dessa data a inscrição pelo site fecha. Vazio: fica aberta até o dia do evento.</p>
      </fieldset>
      <details class="grupo-mais"${e.pix_chave || e.link_hotmart ? ' open' : ''}>
        <summary>Pagamento por Pix ou Hotmart${ic('seta', 'seta')}</summary>
        <p class="pequeno suave">Opcional. Entra na mensagem de convite pelo WhatsApp.</p>
        <label class="campo"><span>Chave Pix</span><input name="pix_chave" value="${esc(e.pix_chave || '')}"></label>
        <label class="campo"><span>Link de pagamento Hotmart</span><input name="link_hotmart" type="url" value="${esc(e.link_hotmart || '')}" placeholder="https://pay.hotmart.com/..."></label>
      </details>
      <label class="check" ${mostrarPublicar ? '' : 'hidden'}><input type="checkbox" name="publicado" ${e.publicado === 0 ? '' : 'checked'}> Aparecer na agenda do site</label>
      ${novo ? '' : '<button type="button" class="btn-texto perigo" id="apagar">Apagar evento</button>'}
      <div class="acao-fixa"><button class="btn bloco">${novo ? 'Criar evento' : 'Salvar'}</button></div>
    </form>`, (s) => {
    const f = $('#f-ev', s);
    const rascunho = rascunhoFormulario(f, novo && AREA ? 'evento-' + AREA : 'evento', e.id);
    ligarNovoLocal(s, f, locais);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = dadosForm(f);
      const valor = lerValor(d.valor);
      if (Number.isNaN(valor)) { toast(VALOR_INVALIDO); return; }
      if (d.local_id === 'novo') { toast('Salve o local novo ou escolha outro.'); $('#nl-nome', s).focus(); return; }
      if (d.pagamento_ate && d.data && d.pagamento_ate > d.data) { toast('O prazo do pagamento é depois do evento. Confira as datas.'); return; }
      const dados = { ...d, titulo: arrumarTitulo(d.titulo), valor, vagas: d.vagas ? Number(d.vagas) : null, pagamento_ate: d.pagamento_ate || null,
        especial: d.comunidade === 'proposito' ? 1 : 0,
        local_id: d.local_id ? Number(d.local_id) : null, publicado: d.publicado ? 1 : 0 };
      try {
        const salvo = await rascunho.enviar(() => novo ? api('POST', 'admin/eventos', dados) : api('PUT', `admin/eventos/${e.id}`, dados));
        fecharSheet(); toast(novo ? 'Evento criado!' : 'Evento salvo');
        await rotear();
        if (novo) gerarLink({ ...salvo, ...dados, slug: salvo.slug, local_nome: locais.find((l) => l.id == dados.local_id)?.nome });
      } catch (err) { toast(err.message); }
    };
    $('#apagar', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Apagar este evento e as inscrições dele?'))) return;
      await api('DELETE', `admin/eventos/${e.id}`); fecharSheet(); toast('Evento apagado'); location.hash = '#/admin/agenda'; rotear();
    });
  });
}

// Cadastro de local dentro do formulário do evento: não abre outra janela, então o evento em edição não se perde.
function ligarNovoLocal(s, f, locais) {
  const sel = f.elements.local_id;
  const caixa = $('#novo-local', s);
  let anterior = sel.value === 'novo' ? '' : sel.value;
  const fechar = (valor) => { caixa.hidden = true; sel.value = valor; anterior = valor; };
  sel.addEventListener('change', () => {
    if (sel.value !== 'novo') { caixa.hidden = true; anterior = sel.value; return; }
    caixa.hidden = false; $('#nl-nome', s).focus();
  });
  if (sel.value === 'novo') caixa.hidden = false; // rascunho restaurado com o local novo aberto
  $('#nl-cancelar', s).onclick = () => fechar(anterior);
  $('#nl-salvar', s).onclick = async (ev) => {
    const botao = ev.currentTarget;
    const local = { nome: $('#nl-nome', s).value.trim(), endereco: $('#nl-endereco', s).value.trim() || null,
      cidade: $('#nl-cidade', s).value.trim() || null, maps_url: $('#nl-maps', s).value.trim() || null };
    if (!local.nome) { toast('Escreva o nome do lugar.'); $('#nl-nome', s).focus(); return; }
    botao.disabled = true;
    try {
      const salvo = await api('POST', 'admin/locais', local);
      locais.push(salvo);
      const opcao = new Option(salvo.nome, salvo.id);
      sel.insertBefore(opcao, sel.querySelector('option[value="novo"]'));
      caixa.querySelectorAll('input').forEach((i) => { i.value = ''; });
      fechar(String(salvo.id));
      sel.dispatchEvent(new Event('input', { bubbles: true })); // o rascunho guarda a escolha
      toast('Local salvo e escolhido');
    } catch (err) { toast(err.message); } finally { botao.disabled = false; }
  };
}

// ----- detalhes de um evento: checklist e inscritas -----
let editandoChecklist = false;
// Checklist recolhido numa linha; aberto ou fechado fica lembrado por evento enquanto o app está aberto.
const checklistAberto = new Set();
function blocoChecklist(tarefas, idEvento) {
  const feitas = tarefas.filter((t) => Number(t.feito) === 1).length;
  const aberto = editandoChecklist || checklistAberto.has(String(idEvento));
  return `<section class="secao checklist${aberto ? ' aberto' : ''}" id="checklist">
    <h2 class="lista"><button class="item" type="button" id="abrir-checklist" aria-expanded="${aberto}" aria-controls="checklist-corpo">
      <span class="rotulo-checklist">Checklist · ${feitas}/${tarefas.length}</span>${ic('seta', 'seta abre')}</button></h2>
    <div id="checklist-corpo"${aberto ? '' : ' hidden'}>
    <div class="checklist-acoes"><button class="btn mini sec" id="editar-checklist">${editandoChecklist ? 'Pronto' : 'Editar'}</button></div>
    <div class="lista">
      ${tarefas.map((t) => `<div class="item tarefa${Number(t.feito) === 1 ? ' feita' : ''}">
        <button class="marcar" type="button" data-tarefa="${t.id}" aria-pressed="${Number(t.feito) === 1}">
          <span class="bolinha" aria-hidden="true">${Number(t.feito) === 1 ? ic('check', 'p') : ''}</span>
          <span class="titulo-tarefa">${esc(t.titulo)}</span>
        </button>
        ${editandoChecklist ? `<button class="icone-btn apagar" type="button" data-apagar-tarefa="${t.id}" aria-label="Apagar ${esc(t.titulo)}">${ic('lixo')}</button>` : ''}
      </div>`).join('') || '<div class="vazio pequeno">Nenhum item. Acrescente o que precisa ser feito.</div>'}
      ${editandoChecklist ? `<form class="item nova-tarefa" id="f-tarefa">
        <input name="titulo" required maxlength="80" placeholder="Novo item (ex.: Comprar flores)" aria-label="Novo item do checklist">
        <button class="btn mini">${ic('mais')}Acrescentar</button>
      </form>` : ''}
    </div>
    </div>
  </section>`;
}
function ligarChecklist(e, tarefas) {
  // Abre e fecha no lugar, sem redesenhar a tela.
  const abrir = $('#abrir-checklist');
  abrir.onclick = () => {
    const aberto = abrir.getAttribute('aria-expanded') !== 'true';
    abrir.setAttribute('aria-expanded', String(aberto));
    $('#checklist-corpo').hidden = !aberto;
    $('#checklist').classList.toggle('aberto', aberto);
    if (aberto) checklistAberto.add(String(e.id)); else checklistAberto.delete(String(e.id));
  };
  $('#editar-checklist').onclick = () => { editandoChecklist = !editandoChecklist; rotear(); };
  app.querySelectorAll('[data-tarefa]').forEach((b) => {
    b.onclick = async () => {
      // Marca na hora e no lugar, sem redesenhar a tela (assim ela não pula para o topo).
      const t = tarefas.find((x) => x.id == b.dataset.tarefa);
      const mostrar = (feito) => {
        t.feito = feito;
        b.closest('.tarefa').classList.toggle('feita', feito === 1);
        b.setAttribute('aria-pressed', String(feito === 1));
        $('.bolinha', b).innerHTML = feito === 1 ? ic('check', 'p') : '';
        const feitas = tarefas.filter((x) => Number(x.feito) === 1).length;
        $('#checklist .rotulo-checklist').textContent = `Checklist · ${feitas}/${tarefas.length}`;
      };
      const antes = Number(t.feito) === 1 ? 1 : 0;
      mostrar(1 - antes);
      try { await api('PUT', `admin/evento_tarefas/${t.id}`, { feito: 1 - antes }); } catch (err) { mostrar(antes); toast(err.message); }
    };
  });
  app.querySelectorAll('[data-apagar-tarefa]').forEach((b) => {
    b.onclick = async () => {
      try { await api('DELETE', `admin/evento_tarefas/${b.dataset.apagarTarefa}`); rotear(); } catch (err) { toast(err.message); }
    };
  });
  const f = $('#f-tarefa');
  if (f) f.onsubmit = async (ev) => {
    ev.preventDefault();
    const titulo = dadosForm(f).titulo.trim();
    if (!titulo) return;
    const ordem = tarefas.reduce((m, t) => Math.max(m, Number(t.ordem) || 0), 0) + 1;
    try { await api('POST', 'admin/evento_tarefas', { evento_id: e.id, titulo, ordem }); rotear(); } catch (err) { toast(err.message); }
  };
}
async function painelInscritas(id) {
  if (!/^\d+$/.test(id || '')) return telaNaoEncontrada();
  const [e, insc, tarefas, agendaAtiva] = await Promise.all([api('GET', `admin/eventos/${id}`).catch(() => null), api('GET', `admin/inscricoes?evento_id=${id}`),
    api('GET', `admin/evento_tarefas?evento_id=${id}`),
    !MODO_DEMO && fetch('/api/public/agenda', { signal: AbortSignal.timeout?.(3000) })
      .then((resposta) => resposta.json()).then((agenda) => agenda.ativa, () => false)]);
  if (!e) return telaNaoEncontrada();
  const comChecklist = tarefas.length || Number(e.especial) || !SEM_CHECKLIST.includes(e.comunidade);
  const pagas = insc.filter((i) => i.status === 'pago');
  const etiqueta = { pago: 'ok', confirmado: 'ok', pendente: 'alerta', cancelado: 'cinza' };
  const onde = e.local_nome ? esc(e.local_nome) : (e.link_online ? 'Online' : 'Local a confirmar');
  moldura('agenda', esc(e.titulo), `
    <div class="info-evento">
      <p>${ic('calendario', 'p')}<span>${e.data === hojeISO() ? 'Hoje' : dataLonga(e.data)}${e.hora ? ` · ${esc(horaBR(e.hora))}` : ''}</span></p>
      <p>${ic('local', 'p')}<span>${onde}</span></p>
      ${prazoTexto(e) ? `<p>${ic('dinheiro', 'p')}<span>${brl(e.valor)} · ${prazoTexto(e)}</span></p>` : ''}
    </div>
    <div class="stats">
      <a class="stat" href="#participantes-titulo" id="ir-participantes"><b>${insc.filter((i) => i.status !== 'cancelado').length}${e.vagas ? `<small class="pequeno suave">/${e.vagas}</small>` : ''}</b><span>Inscritas</span></a>
      <div class="stat ok"><b>${pagas.length}</b><span>Pagas · ${brl(pagas.reduce((s, i) => s + Number(i.valor || 0), 0))}</span></div>
    </div>
    <section class="secao">
      <div class="secao-titulo"><h2 id="participantes-titulo">Participantes</h2>${botaoNovo('add-insc', 'Adicionar participante')}</div>
      <div class="lista participantes">${insc.length ? insc.map((i) => `
        <div class="item">
          <button class="corpo" type="button" data-insc="${i.id}"><strong>${esc(i.nome)}</strong>
            <small><span class="tag ${etiqueta[i.status] || ''}">${esc(i.status)}</span> ${i.forma ? esc(i.forma) + ' · ' : ''}${brl(i.valor)}</small></button>
          ${i.telefone ? `<a class="icone-btn zap" target="_blank" rel="noopener" href="${linkZap(i.telefone, `Oi ${i.nome.split(' ')[0]}! Aqui é a Carol, sobre o ${e.titulo} 💛`)}" aria-label="Abrir conversa no WhatsApp">${ic('mensagem')}</a>` : ''}
          <span class="seta-toque" data-insc="${i.id}" aria-hidden="true">${ic('seta', 'seta')}</span>
        </div>`).join('') : '<div class="vazio">Ainda ninguém. Mande o convite!</div>'}</div>
    </section>
    ${agendaAtiva ? '<section class="secao"><button class="btn sec bloco" id="fotos-inscricao">Fotos da inscrição</button></section>' : ''}
    ${comChecklist ? blocoChecklist(tarefas, e.id) : ''}`,
  `<button class="btn mini" id="link-ev">${PARTE_PUBLICA ? `${ic('link')}Link` : `${ic('mensagem')}Convite`}</button>`,
  { href: '#/admin/agenda', rotulo: 'Agenda' });
  // Card "Inscritas": rola até a lista (sem mudar o endereço, que o roteador usa para as telas).
  $('#ir-participantes').onclick = (ev) => {
    ev.preventDefault();
    $('#participantes-titulo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  $('#link-ev').onclick = () => gerarLink(e);
  if (agendaAtiva) $('#fotos-inscricao').onclick = () => fotosDaInscricao(e).catch((err) => toast(err.message));
  if (comChecklist) ligarChecklist(e, tarefas);
  $('#add-insc').onclick = () => formInscricao(e);
  app.querySelectorAll('[data-insc]').forEach((d) => { d.onclick = () => formInscricao(e, insc.find((i) => i.id == d.dataset.insc), agendaAtiva); });
}

function formInscricao(e, i = {}, agendaAtiva = false) {
  const novo = !i.id;
  abrirSheet(`
    <h2>${novo ? 'Adicionar participante' : esc(i.nome)}</h2>
    <form id="f-i" class="pilha">
      <label class="campo"><span>Nome</span><input name="nome" required value="${esc(i.nome || '')}"></label>
      <label class="campo"><span>WhatsApp</span><input name="telefone" inputmode="tel" value="${esc(formatarTelefone(i.telefone))}"></label>
      <div class="grade-2">
        <label class="campo"><span>Situação</span><select name="status">
          ${['pendente', 'pago', 'confirmado', 'cancelado'].map((s) => `<option ${i.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select></label>
        <label class="campo"><span>Pagou com</span><select name="forma">
          ${[['', '—'], ['pix', 'Pix'], ['hotmart', 'Hotmart'], ['dinheiro', 'Dinheiro']].map(([v, n]) => `<option value="${v}" ${i.forma === v ? 'selected' : ''}>${n}</option>`).join('')}
        </select></label>
      </div>
      <label class="campo"><span>Valor (R$)</span><input name="valor" inputmode="decimal" value="${esc(valorCampo(i.valor ?? e.valor ?? 0))}" placeholder="0,00"></label>
      <button class="btn bloco">Salvar</button>
      ${novo ? '' : '<button type="button" class="btn perigo bloco" id="apagar">Remover</button>'}
    </form>
    ${agendaAtiva && e.publicado && !novo && i.status !== 'cancelado' ? `<div class="pilha secao">
      ${i.telefone ? '<button class="btn sec bloco" type="button" id="enviar-link-inscricao">Enviar link da inscrição</button>' : ''}
      <button class="btn sec bloco" type="button" id="desativar-link-inscricao">Desativar link</button>
    </div>` : ''}`, (s) => {
    const f = $('#f-i', s);
    const rascunho = rascunhoFormulario(f, i.id ? 'inscricao' : 'inscricao-evento-' + e.id, i.id);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = dadosForm(f);
      const valor = lerValor(d.valor);
      if (Number.isNaN(valor)) { toast(VALOR_INVALIDO); return; }
      const dados = { ...d, evento_id: e.id, valor };
      try {
        await rascunho.enviar(() => novo ? api('POST', 'admin/inscricoes', dados) : api('PUT', `admin/inscricoes/${i.id}`, dados));
        fecharSheet(); toast('Salvo'); rotear();
      } catch (err) { toast(err.message); }
    };
    $('#enviar-link-inscricao', s)?.addEventListener('click', () => enviarLinkDaInscricao(i).catch((err) => toast(err.message)));
    $('#desativar-link-inscricao', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Desativar o link pessoal e os lembretes desta inscrição?', 'Desativar link'))) return;
      fecharSheet();
      try { await api('DELETE', 'admin/links/' + i.id); toast('Link desativado'); }
      catch (err) { toast(err.message); }
    });
    $('#apagar', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Remover esta participante?'))) return;
      await api('DELETE', `admin/inscricoes/${i.id}`); fecharSheet(); rotear();
    });
  });
}

async function enviarLinkDaInscricao(i) {
  if (!(await confirmar('Gerar um novo link desativa o link e os lembretes anteriores desta inscrição.', 'Gerar novo link'))) return;
  fecharSheet();
  const { caminho } = await api('POST', 'admin/links/' + i.id, {});
  const link = new URL(caminho, location.origin).href;
  const whatsapp = linkZap(i.telefone, `Oi ${i.nome.trim().split(/\s+/)[0]}! Aqui é a Carol. Veja sua inscrição: ${link}`);
  abrirSheet(`<h2>Link da inscrição</h2><div class="pilha">
    <a class="btn bloco" href="${esc(whatsapp)}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
    <button class="btn sec bloco" type="button" id="copiar-link-inscricao">Copiar link</button>
  </div>`, (s) => { $('#copiar-link-inscricao', s).onclick = () => copiar(link, 'Link copiado!'); });
}

async function fotosDaInscricao(e) {
  const rota = 'admin/fotos/' + e.id;
  const fotos = await api('GET', rota);
  abrirSheet(`<h2>Fotos da inscrição</h2>
    <form id="instagram-evento" class="pilha">
      <label class="campo"><span>Link do post no Instagram</span><input name="link_instagram" type="url" value="${esc(e.link_instagram)}"></label>
      <button class="btn sec bloco">Salvar link</button>
    </form>
    ${[['antes', 'Como vai ser'], ['depois', 'Como foi']].map(([momento, titulo]) => `
      <section class="secao pilha"><h3>${titulo}</h3>${[1, 2].map((ordem) => {
        const ocupada = fotos.some((foto) => foto.momento === momento && foto.ordem === ordem);
        return `<label class="campo"><span>${ocupada ? 'Substituir' : 'Enviar'} foto ${ordem}</span>
          <input type="file" accept="image/*" data-foto="${momento}/${ordem}"></label>
          ${ocupada ? `<button class="btn sec bloco" type="button" data-remover-foto="${momento}/${ordem}">Remover foto ${ordem}</button>` : ''}`;
      }).join('')}</section>`).join('')}`, (s) => {
    const form = $('#instagram-evento', s);
    form.onsubmit = async (evento) => {
      evento.preventDefault();
      const dados = dadosForm(form);
      try {
        const salvo = await api('PUT', 'admin/eventos/' + e.id, dados);
        e.link_instagram = salvo?.link_instagram ?? dados.link_instagram;
        toast('Link salvo');
      } catch (err) { toast(err.message); }
    };
    async function atualizar(campo, acao) {
      campo.disabled = true;
      try {
        await acao();
        if (s.isConnected) await fotosDaInscricao(e);
      } catch (err) { toast(err.message); }
      finally { campo.disabled = false; }
    }
    s.querySelectorAll('[data-foto]').forEach((campo) => {
      campo.onchange = () => {
        if (campo.files.length) atualizar(campo, async () => {
          const jpeg = await prepararFotoEvento(campo.files[0]);
          await api('POST', rota + '/' + campo.dataset.foto, { jpeg });
        });
      };
    });
    s.querySelectorAll('[data-remover-foto]').forEach((campo) => {
      campo.onclick = () => atualizar(campo, () => api('DELETE', rota + '/' + campo.dataset.removerFoto));
    });
  });
}

// ----- contatos -----
async function painelContatos() {
  const [contatos, interesses] = await Promise.all([api('GET', 'admin/contatos'), PARTE_PUBLICA ? api('GET', 'admin/interesses') : []]);
  let todas = !AREA;
  const desenhar = (filtro = $('#busca')?.value || '') => {
    const q = filtro.toLowerCase();
    const lista = contatos.filter((c) => (todas || !c.comunidade || c.comunidade === AREA)
      && (!q || `${c.nome} ${c.telefone} ${c.instagram}`.toLowerCase().includes(q)));
    const bt = $('#todas-areas');
    if (bt) bt.textContent = todas ? `Só ${AREAS[AREA].nome}` : 'Ver contatos de todas as áreas';
    $('#lista-ct').innerHTML = lista.length ? lista.map((c) => `
      <div class="item">
        <div class="corpo" data-ct="${c.id}"><strong>${esc(c.nome)}</strong>
          <small>${esc(c.telefone ? formatarTelefone(c.telefone) : 'sem telefone')}${c.comunidade ? ' · ' + esc(comunidade(c.comunidade).nome) : ''}</small></div>
        ${c.telefone ? `<a class="icone-btn zap" target="_blank" rel="noopener" href="${linkZap(c.telefone)}" aria-label="Abrir conversa no WhatsApp">${ic('mensagem')}</a>` : ''}
      </div>`).join('') : '<div class="vazio">Nenhum contato encontrado.</div>';
    app.querySelectorAll('[data-ct]').forEach((d) => { d.onclick = () => formContato(contatos.find((c) => c.id == d.dataset.ct)); });
  };
  moldura('contatos', 'Contatos', `
    <input class="busca" type="search" id="busca" placeholder="Buscar por nome, telefone ou @">
    ${AREA ? '<button class="btn mini sec" id="todas-areas" style="margin-bottom:12px"></button>' : ''}
    <div class="lista" id="lista-ct"></div>
    <div class="linha-btns secao">
      <button class="btn sec" id="importar-contatos">${ic('mais')}Importar contatos</button>
      <button class="btn sec" id="csv">${ic('baixar')}Exportar planilha</button>
    </div>
    <section class="secao" ${PARTE_PUBLICA ? '' : 'hidden'}>
      <div class="secao-titulo"><h2>Lista de espera · Consultoria</h2></div>
      <div class="lista">${interesses.length ? interesses.map((i) => `
        <div class="item"><div class="corpo"><strong>${esc(i.nome)}</strong><small>${esc(i.mensagem || formatarTelefone(i.telefone))}</small></div>
        ${i.telefone ? `<a class="icone-btn zap" target="_blank" rel="noopener" href="${linkZap(i.telefone)}" aria-label="Abrir conversa no WhatsApp">${ic('mensagem')}</a>` : ''}</div>`).join('')
        : '<div class="vazio">Ninguém ainda. Quem se inscrever pela página "Consultoria" aparece aqui.</div>'}</div>
    </section>`,
  botaoNovo('novo-ct', 'Novo contato'));
  desenhar();
  $('#busca').oninput = (ev) => desenhar(ev.target.value);
  $('#novo-ct').onclick = () => formContato(AREA ? { comunidade: AREA } : {});
  $('#todas-areas')?.addEventListener('click', () => { todas = !todas; desenhar(); });
  $('#importar-contatos').onclick = () => abrirImportacao(contatos);
  $('#csv').onclick = () => {
    const cols = ['nome', 'telefone', 'email', 'instagram', 'cidade', 'comunidade', 'origem', 'observacoes'];
    baixarCsv(`contatos-${hojeISO()}.csv`, cols, contatos.map((c) => cols.map((k) => textoCsv(c[k] ?? ''))));
  };
}

function abrirImportacao(cadastrados) {
  // O seletor de contatos do Android só funciona com o app aberto direto (não dentro de outra página, como a prévia).
  let noTopo = true;
  try { noTopo = window.top === window; } catch (e) { noTopo = false; }
  const apiContatos = typeof navigator.contacts?.select === 'function';
  const temSeletor = apiContatos && noTopo;
  const dica = ehIOS() ? 'No iPhone, abra Contatos, toque e segure uma lista, escolha Exportar e salve em Arquivos.'
    : temSeletor ? 'Toque em "Escolher dos contatos" e marque quem quer trazer. Ou envie um arquivo vCard ou CSV.'
      : 'No Android, abra Contatos, use Exportar (arquivo .vcf) e escolha o arquivo aqui.';
  abrirSheet(`
    <h2>Importar contatos</h2>
    <p class="suave">${dica}</p>
    ${apiContatos && !noTopo ? '<p class="pequeno suave">Nesta prévia o botão "Escolher dos contatos" não aparece; no app instalado ele funciona.</p>' : ''}
    <label class="campo secao"><span>Arquivo vCard ou CSV</span>
      <input id="arquivo-contatos" type="file" accept=".vcf,.vcard,.csv,text/vcard,text/csv">
    </label>
    ${temSeletor ? '<button class="btn sec bloco" id="escolher-contatos" type="button">Escolher dos contatos</button>' : ''}
    <p id="importacao-status" class="pequeno suave secao" role="status"></p>
    <form id="importacao-previa" hidden>
      <label class="campo"><span>Comunidade</span><select name="comunidade">
        <option value="">Nenhuma</option>
        ${COMUNIDADES_IMPORTACAO.map((id) => `<option value="${id}" ${id === AREA ? 'selected' : ''}>${AREAS[id].nome}</option>`).join('')}
      </select></label>
      <input class="busca" type="search" id="buscar-importacao" aria-label="Buscar por nome na prévia" placeholder="Buscar por nome">
      <div class="lista importacao-lista" id="lista-importacao"></div>
      <button class="btn bloco secao" id="confirmar-importacao" disabled>Confirmar importação</button>
    </form>`, (s) => {
    const arquivo = $('#arquivo-contatos', s);
    const escolher = $('#escolher-contatos', s);
    const status = $('#importacao-status', s);
    const form = $('#importacao-previa', s);
    const busca = $('#buscar-importacao', s);
    const lista = $('#lista-importacao', s);
    const confirmar = $('#confirmar-importacao', s);
    const porNome = (nome) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const existentes = new Set(cadastrados.map((c) => normalizarTelefone(c.telefone)).filter(Boolean));
    let previa = [];
    let selecao = 0;
    let envio;

    function atualizarSelecao() {
      const total = previa.filter((c) => c.marcado).length;
      status.textContent = `${total} de ${previa.length} contatos selecionados.`;
      confirmar.disabled = !total;
    }

    function desenharPrevia() {
      const filtro = porNome(busca.value.trim());
      lista.innerHTML = previa.filter((c) => porNome(c.nome).includes(filtro)).map((c) => `
        <label class="item">
          <input type="checkbox" data-indice="${c.indice}" ${c.marcado ? 'checked' : ''} ${c.aviso ? 'disabled' : ''}>
          <span class="corpo"><strong>${esc(c.nome)}</strong>
          <small>${esc([(c.telefone && formatarTelefone(c.telefone)) || c.email, c.aviso].filter(Boolean).join(' · '))}</small></span>
        </label>`).join('') || '<div class="vazio pequeno">Nenhum contato encontrado.</div>';
    }

    async function preparar(obter) {
      const atual = ++selecao;
      form.hidden = true;
      status.textContent = 'Lendo contatos…';
      try {
        const lidos = await obter();
        if (atual !== selecao || !s.isConnected) return;
        if (lidos.length > LIMITE_IMPORTACAO) throw new Error('Escolha até 2.000 contatos por importação.');
        const vistos = new Set();
        previa = lidos.flatMap((c, indice) => {
          const telefone = normalizarTelefone(c.telefone);
          const email = c.email?.trim() || '';
          const nome = c.nome?.trim() || email || telefone;
          if (!nome) return [];
          let aviso = '';
          if (nome.length > 300 || email.length > 320) aviso = 'Dados muito longos';
          else if (telefone && existentes.has(telefone)) aviso = 'Já cadastrada';
          else if (telefone && vistos.has(telefone)) aviso = 'Repetida na seleção';
          if (telefone && !aviso) vistos.add(telefone);
          return [{ nome, telefone, email, indice, aviso, marcado: !aviso }];
        });
        if (!previa.length) throw new Error('Nenhum contato encontrado.');
        busca.value = '';
        desenharPrevia();
        atualizarSelecao();
        form.hidden = false;
      } catch (err) {
        if (atual === selecao) status.textContent = err.name === 'AbortError' ? '' : err.message;
      }
    }

    arquivo.onchange = () => {
      const escolhido = arquivo.files[0];
      if (!escolhido) return;
      preparar(async () => {
        const texto = decodificarArquivo(new Uint8Array(await escolhido.arrayBuffer()));
        return /\.csv$/i.test(escolhido.name) ? lerCsv(texto) : lerVCard(texto);
      });
    };
    if (escolher) escolher.onclick = () => preparar(async () => {
      const escolhidos = await navigator.contacts.select(['name', 'tel', 'email'], { multiple: true });
      return escolhidos.map((c) => ({
        nome: c.name?.find(Boolean), telefone: c.tel?.map(normalizarTelefone).find(Boolean), email: c.email?.find(Boolean),
      }));
    });
    busca.oninput = desenharPrevia;
    lista.onchange = (ev) => {
      const c = previa.find(({ indice }) => indice === Number(ev.target.dataset.indice));
      if (!c || c.aviso) return;
      c.marcado = ev.target.checked;
      atualizarSelecao();
    };
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      if (confirmar.disabled) return;
      if (!envio) {
        envio = { comunidade: form.elements.comunidade.value || null, processados: 0, importados: 0, repetidos: 0,
          contatos: previa.filter((c) => c.marcado).map(({ nome, telefone, email }) =>
            ({ nome, telefone, email, chave: crypto.randomUUID() })) };
      }
      confirmar.disabled = true;
      [arquivo, escolher, busca, form.elements.comunidade, ...lista.querySelectorAll('input')]
        .filter(Boolean).forEach((el) => { el.disabled = true; });
      try {
        const { contatos, comunidade } = envio;
        while (s.isConnected && envio.processados < contatos.length) {
          status.textContent = `Importando: ${envio.processados} de ${contatos.length} processados…`;
          const lote = contatos.slice(envio.processados, envio.processados + TAMANHO_LOTE);
          const resultado = await api('POST', 'admin/contatos/importar', { contatos: lote, comunidade });
          envio.processados += lote.length;
          envio.importados += resultado.importados;
          envio.repetidos += resultado.repetidos;
        }
        if (!s.isConnected) return;
        fecharSheet();
        toast(`${envio.importados} importados · ${envio.repetidos} já existentes ou processados`);
        rotear();
      } catch {
        if (!s.isConnected) return;
        status.textContent = `Importação interrompida. ${envio.processados} processados. Tente novamente para continuar.`;
        confirmar.textContent = 'Tentar novamente';
        confirmar.disabled = false;
      }
    };
  });
}

// Texto que começa com = + - @ viraria fórmula na planilha: prefixa com apóstrofo.
const textoCsv = (valor) => (/^(?:\s*[=+@-]|[\t\r\n])/.test(String(valor)) ? `'${valor}` : valor);

function baixarCsv(nome, colunas, linhas) {
  const linhaCsv = (linha) => linha.map((valor) => `"${String(valor ?? '').replace(/"/g, '""')}"`).join(';');
  const csv = [colunas.join(';'), ...linhas.map(linhaCsv)].join('\r\n');
  baixarArquivo(nome, new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
}

function baixarArquivo(nome, arquivo) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function formContato(c = {}) {
  const novo = !c.id;
  abrirSheet(`
    <h2>${novo ? 'Novo contato' : esc(c.nome)}</h2>
    <form id="f-ct" class="pilha">
      <label class="campo"><span>Nome</span><input name="nome" required value="${esc(c.nome || '')}"></label>
      <label class="campo"><span>WhatsApp</span><input name="telefone" inputmode="tel" value="${esc(formatarTelefone(c.telefone))}"></label>
      <div class="grade-2">
        <label class="campo"><span>Instagram</span><input name="instagram" value="${esc(c.instagram || '')}" placeholder="@"></label>
        <label class="campo"><span>Cidade</span><input name="cidade" value="${esc(c.cidade || '')}"></label>
      </div>
      <label class="campo"><span>E-mail</span><input name="email" type="email" value="${esc(c.email || '')}"></label>
      <label class="campo"><span>Comunidade</span><select name="comunidade">
        <option value="">—</option>
        ${[...Object.entries(COMUNIDADES), ['proposito', AREAS.proposito]].map(([id, x]) => `<option value="${id}" ${c.comunidade === id ? 'selected' : ''}>${x.nome}</option>`).join('')}
      </select></label>
      <label class="campo"><span>Anotações</span><textarea name="observacoes">${esc(c.observacoes || '')}</textarea></label>
      <button class="btn bloco">Salvar</button>
      ${novo ? '' : '<button type="button" class="btn perigo bloco" id="apagar">Apagar contato</button>'}
    </form>`, (s) => {
    const f = $('#f-ct', s);
    const rascunho = rascunhoFormulario(f, 'contato', c.id);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        await rascunho.enviar(() => novo ? api('POST', 'admin/contatos', { ...dadosForm(f), origem: 'manual' })
          : api('PUT', `admin/contatos/${c.id}`, dadosForm(f)));
        fecharSheet(); toast('Contato salvo'); rotear();
      } catch (err) { toast(err.message); }
    };
    $('#apagar', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Apagar este contato?'))) return;
      await api('DELETE', `admin/contatos/${c.id}`); fecharSheet(); rotear();
    });
  });
}

// ----- locais -----
async function painelLocais() {
  const locais = await api('GET', 'admin/locais');
  moldura('locais', 'Locais', `
    <h2 class="so-leitor">Locais cadastrados</h2>
    <div class="pilha">${locais.length ? locais.map((l) => `
      <div class="card pilha">
        <div><h3>${esc(l.nome)}</h3><p class="suave pequeno">${esc([l.endereco, l.cidade].filter(Boolean).join(', ') || 'Sem endereço')}${l.capacidade ? ` · até ${l.capacidade} pessoas` : ''}</p>
        ${l.observacoes ? `<p class="pequeno" style="margin-top:4px">${esc(l.observacoes)}</p>` : ''}</div>
        <div class="linha-btns">
          ${l.endereco || l.maps_url ? `<a class="btn mini sec" target="_blank" rel="noopener" href="${mapaUrl(l)}">${ic('mapa')}Mapa</a>` : ''}
          <button class="btn mini sec" data-local="${l.id}">Editar</button>
        </div>
      </div>`).join('') : '<div class="card vazio">Cadastre os lugares onde acontecem os encontros.</div>'}</div>`,
  botaoNovo('novo-lc', 'Novo local'));
  $('#novo-lc').onclick = () => formLocal();
  app.querySelectorAll('[data-local]').forEach((b) => { b.onclick = () => formLocal(locais.find((l) => l.id == b.dataset.local)); });
}

function formLocal(l = {}) {
  const novo = !l.id;
  abrirSheet(`
    <h2>${novo ? 'Novo local' : 'Editar local'}</h2>
    <form id="f-lc" class="pilha">
      <label class="campo"><span>Nome do lugar</span><input name="nome" required value="${esc(l.nome || '')}"></label>
      <label class="campo"><span>Endereço</span><input name="endereco" value="${esc(l.endereco || '')}"></label>
      <div class="grade-2">
        <label class="campo"><span>Cidade</span><input name="cidade" value="${esc(l.cidade || '')}"></label>
        <label class="campo"><span>Capacidade</span><input name="capacidade" inputmode="numeric" value="${esc(l.capacidade ?? '')}"></label>
      </div>
      <label class="campo"><span>Link do Google Maps (opcional)</span><input name="maps_url" type="url" value="${esc(l.maps_url || '')}"></label>
      <label class="campo"><span>Observações (contato do lugar, valor, estrutura...)</span><textarea name="observacoes">${esc(l.observacoes || '')}</textarea></label>
      <button class="btn bloco">Salvar</button>
      ${novo ? '' : '<button type="button" class="btn perigo bloco" id="apagar">Apagar local</button>'}
    </form>`, (s) => {
    const f = $('#f-lc', s);
    const rascunho = rascunhoFormulario(f, 'local', l.id);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = dadosForm(f); d.capacidade = d.capacidade ? Number(d.capacidade) : null;
      try {
        await rascunho.enviar(() => novo ? api('POST', 'admin/locais', d) : api('PUT', `admin/locais/${l.id}`, d));
        fecharSheet(); toast('Local salvo'); rotear();
      } catch (err) { toast(err.message); }
    };
    $('#apagar', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Apagar este local?'))) return;
      await api('DELETE', `admin/locais/${l.id}`); fecharSheet(); rotear();
    });
  });
}

// ----- financeiro -----
let anoFin = new Date().getFullYear();
let anoFinEscolhido = false; // vira true quando a Carol troca o ano nas setas
// Sem escolha dela, abre no ano atual se a área tiver evento nele; senão, no ano do próximo evento.
function anoInicialFinanceiro(eventos) {
  const atual = new Date().getFullYear();
  if (eventos.some((e) => Number(e.data.slice(0, 4)) === atual)) return atual;
  const prox = eventos.filter((e) => e.data >= hojeISO()).sort((a, b) => a.data.localeCompare(b.data))[0];
  return prox ? Number(prox.data.slice(0, 4)) : atual;
}
function exportarFinanceiro(ano, area, eventos, gerais) {
  const moeda = (valor) => Number(valor).toFixed(2).replace('.', ',');
  const texto = textoCsv;
  const colunas = ['Tipo', 'Data', 'Descrição', 'Área', 'Inscrições pagas', 'Receita de inscrições',
    'Outras entradas', 'Custos', 'Resultado'];
  const linhas = [
    ...eventos.map((e) => ['Evento', e.data, texto(e.titulo), comunidade(e.comunidade).nome,
      e.pagas, moeda(e.receita_inscricoes), moeda(e.outras_receitas), moeda(e.despesas), moeda(e.saldo)]),
    ...gerais.map((l) => {
      const entrada = l.tipo === 'receita';
      return [entrada ? 'Entrada geral' : 'Saída geral', l.data, texto(l.descricao), 'Todas as áreas',
        '', '', entrada ? moeda(l.valor) : '', entrada ? '' : moeda(l.valor), moeda(entrada ? l.valor : -l.valor)];
    }),
  ];
  baixarCsv(`financeiro-${area || 'todas-as-areas'}-${ano}.csv`, colunas, linhas);
}

async function painelFinanceiro() {
  // Os eventos (com a contagem de pendentes) já costumam estar na memória das consultas.
  const todos = (await api('GET', 'admin/eventos')).filter(daArea);
  if (!anoFinEscolhido) anoFin = anoInicialFinanceiro(todos);
  const ano = anoFin;
  const [r, lanc] = await Promise.all([api('GET', `admin/resumo?ano=${ano}`), api('GET', `admin/lancamentos?ano=${ano}`)]);
  const area = AREA;
  r.eventos = r.eventos.filter(daArea);
  const ev = r.eventos.map((e) => {
    const receitas = Number(e.receita_inscricoes) + Number(e.outras_receitas);
    return { ...e, receitas, saldo: receitas - Number(e.despesas) };
  });
  const gerais = lanc.filter((l) => !l.evento_id);
  const somaGeral = (t) => gerais.filter((l) => l.tipo === t).reduce((s, l) => s + Number(l.valor), 0);
  const totRec = ev.reduce((s, e) => s + e.receitas, 0) + somaGeral('receita');
  const totDesp = ev.reduce((s, e) => s + Number(e.despesas), 0) + somaGeral('despesa');
  // A receber: inscrições pendentes dos eventos do ano escolhido (contagem feita no servidor, com índice).
  // A lista padrão de eventos só traz os últimos 60 dias em diante, então não serve para somar anos.
  const comPendentes = r.eventos.filter((e) => Number(e.pendentes || 0) > 0);
  const nPendentes = comPendentes.reduce((t, e) => t + Number(e.pendentes), 0);
  const aReceber = comPendentes.reduce((t, e) => t + Number(e.pendentes) * Number(e.valor || 0), 0);
  const outroAno = !ev.length && todos.filter((e) => e.data >= hojeISO()).sort((a, b) => a.data.localeCompare(b.data))[0];
  moldura('financeiro', 'Financeiro', `
    <div class="seletor-ano">
      <button class="btn-redondo" id="ano-ant" aria-label="Ano anterior">${ic('voltar')}</button>
      <strong>${ano}</strong>
      <button class="btn-redondo" id="ano-prox" aria-label="Próximo ano" ${ano >= new Date().getFullYear() + 1 ? 'disabled' : ''}>${ic('seta')}</button>
    </div>
    <div class="stats dinheiro">
      <div class="stat ${totRec ? 'ok' : ''}"><b>${brl(totRec)}</b><span>Entradas</span></div>
      <div class="stat ${totDesp ? 'perigo' : ''}"><b>${brl(totDesp)}</b><span>Saídas</span></div>
      <div class="stat"><b class="${totRec - totDesp > 0 ? 'pos' : totRec - totDesp < 0 ? 'neg' : ''}">${brl(totRec - totDesp)}</b><span>Saldo</span></div>
      <button class="stat" type="button" id="ver-pendentes"><b>${brl(aReceber)}</b><span>A receber em ${ano}${nPendentes ? ` · ${nPendentes} inscriç${nPendentes === 1 ? 'ão' : 'ões'}` : ''}</span></button>
    </div>
    <div class="linha-btns secao"><button class="btn sec" id="csv-financeiro">${ic('baixar')}Exportar planilha</button></div>
    <section class="secao"><div class="secao-titulo"><h2>Por evento</h2></div>
      <div class="pilha">${ev.length ? ev.map((e) => `
        <div class="card" data-fin="${e.id}" style="cursor:pointer">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">
            <h3>${esc(e.titulo)}</h3><span class="pequeno suave">${dataCurta(e.data)}</span></div>
          <div class="fin-linha"><span>Inscrições pagas (${e.pagas})</span><span class="pos">${brl(e.receita_inscricoes)}</span></div>
          ${Number(e.outras_receitas) ? `<div class="fin-linha"><span>Outras entradas</span><span class="pos">${brl(e.outras_receitas)}</span></div>` : ''}
          <div class="fin-linha"><span>Custos</span><span class="neg">− ${brl(e.despesas)}</span></div>
          <div class="fin-linha total"><span>Resultado</span><span class="${e.saldo >= 0 ? 'pos' : 'neg'}">${brl(e.saldo)}</span></div>
        </div>`).join('') : outroAno ? `<div class="card vazio">Nenhum evento em ${ano}.
          <button class="btn sec bloco" type="button" id="ir-ano" data-ano="${outroAno.data.slice(0, 4)}" style="margin-top:12px">Ver ${outroAno.data.slice(0, 4)} · ${esc(outroAno.titulo)}, ${dataCurta(outroAno.data)}</button></div>`
          : `<div class="card vazio">${todos.length ? `Nenhum evento em ${ano}.` : 'Crie um evento para acompanhar o financeiro.'}</div>`}</div>
    </section>
    <section class="secao"><div class="secao-titulo"><h2>Lançamentos gerais</h2><span class="pequeno suave" style="flex:1">todas as áreas</span><button class="btn-redondo" id="add-geral" aria-label="Novo lançamento geral">${ic('mais')}</button></div>
      <div class="lista">${gerais.length ? gerais.map(linhaLanc).join('') : '<div class="vazio pequeno">Gastos e entradas que não são de um evento específico.</div>'}</div>
    </section>`,
  botaoNovo('add-lanc', 'Novo lançamento'));
  $('#csv-financeiro').onclick = () => exportarFinanceiro(ano, area, ev, gerais);
  $('#ano-ant').onclick = () => { anoFin -= 1; anoFinEscolhido = true; rotear(); };
  $('#ano-prox').onclick = () => { anoFin += 1; anoFinEscolhido = true; rotear(); };
  $('#ver-pendentes').onclick = () => pagamentosPorEvento(r.eventos, 'pendentes');
  const irAno = $('#ir-ano');
  if (irAno) irAno.onclick = () => { anoFin = Number(irAno.dataset.ano); anoFinEscolhido = true; rotear(); };
  $('#add-lanc').onclick = () => formLancamento({}, r.eventos);
  $('#add-geral').onclick = () => formLancamento({ evento_id: '' }, r.eventos);
  app.querySelectorAll('[data-fin]').forEach((c) => {
    c.onclick = async () => {
      const id = c.dataset.fin;
      detalheFinanceiro(r.eventos.find((e) => e.id == id), await api('GET', `admin/lancamentos?evento_id=${id}`), r.eventos);
    };
  });
  ligarLanc(lanc, r.eventos);
}
function linhaLanc(l) {
  return `<div class="item"><div class="corpo" data-lanc="${l.id}"><strong>${esc(l.descricao)}</strong><small>${dataCurta(l.data)} · ${l.tipo === 'receita' ? 'entrada' : 'saída'}</small></div>
    <span class="${l.tipo === 'receita' ? 'pos' : 'neg'}" style="font-weight:600">${l.tipo === 'receita' ? '' : '− '}${brl(l.valor)}</span></div>`;
}
function ligarLanc(lanc, eventos, raiz = app) {
  raiz.querySelectorAll('[data-lanc]').forEach((d) => { d.onclick = () => formLancamento(lanc.find((l) => l.id == d.dataset.lanc), eventos); });
}
function detalheFinanceiro(e, lanc, eventos) {
  const meus = lanc.filter((l) => l.evento_id == e.id);
  abrirSheet(`
    <h2>${esc(e.titulo)}</h2>
    <p class="suave pequeno" style="margin:-8px 0 12px">${e.pagas} pagas de ${e.inscritas} inscritas · ${brl(e.valor)} por pessoa</p>
    <div class="lista">${meus.length ? meus.map(linhaLanc).join('') : '<div class="vazio pequeno">Nenhum custo lançado ainda (buffet, local, decoração...).</div>'}</div>
    <div class="pilha secao" style="margin-top:16px">
      <button class="btn bloco" id="add">${ic('mais')}Lançar custo ou entrada</button>
      <a class="btn sec bloco" href="#/admin/evento/${e.id}" data-fechar>Ver inscritas</a>
    </div>`, (s) => {
    $('#add', s).onclick = () => formLancamento({ evento_id: e.id, tipo: 'despesa' }, eventos);
    ligarLanc(lanc, eventos, s);
  });
}
function formLancamento(l = {}, eventos = []) {
  const novo = !l.id;
  abrirSheet(`
    <h2>${novo ? 'Novo lançamento' : 'Editar lançamento'}</h2>
    <form id="f-l" class="pilha">
      <div class="grade-2">
        <label class="campo"><span>Tipo</span><select name="tipo">
          <option value="despesa" ${l.tipo !== 'receita' ? 'selected' : ''}>Saída</option>
          <option value="receita" ${l.tipo === 'receita' ? 'selected' : ''}>Entrada</option>
        </select></label>
        <label class="campo"><span>Valor (R$)</span><input name="valor" required inputmode="decimal" value="${esc(valorCampo(l.valor))}" placeholder="0,00"></label>
      </div>
      <label class="campo"><span>Descrição</span><input name="descricao" required value="${esc(l.descricao || '')}" placeholder="Ex.: Buffet, aluguel do salão, brindes"></label>
      <label class="campo"><span>Data</span><input type="date" name="data" value="${esc(l.data || hojeISO())}"></label>
      <label class="campo"><span>Evento</span><select name="evento_id">
        <option value="">Geral (todas as áreas)</option>
        ${eventos.map((e) => `<option value="${e.id}" ${l.evento_id == e.id ? 'selected' : ''}>${esc(e.titulo)} (${dataCurta(e.data)})</option>`).join('')}
      </select></label>
      <button class="btn bloco">Salvar</button>
      ${novo ? '' : '<button type="button" class="btn perigo bloco" id="apagar">Apagar</button>'}
    </form>`, (s) => {
    const f = $('#f-l', s);
    const rascunho = rascunhoFormulario(f, novo && l.evento_id ? 'lancamento-evento-' + l.evento_id : 'lancamento', l.id);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = dadosForm(f);
      const valor = lerValor(d.valor);
      if (Number.isNaN(valor)) { toast(VALOR_INVALIDO); return; }
      const dados = { ...d, valor, evento_id: d.evento_id ? Number(d.evento_id) : null };
      try {
        await rascunho.enviar(() => novo ? api('POST', 'admin/lancamentos', dados) : api('PUT', `admin/lancamentos/${l.id}`, dados));
        fecharSheet(); toast('Lançado!'); rotear();
      } catch (err) { toast(err.message); }
    };
    $('#apagar', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Apagar este lançamento?'))) return;
      await api('DELETE', `admin/lancamentos/${l.id}`); fecharSheet(); rotear();
    });
  });
}

// ================= as 5 áreas =================
// "Esta semana" na tela inicial: encontros dos próximos 7 dias de todas as áreas e o total a receber.
// Usa só os eventos que a tela já carregou: nenhuma leitura extra no banco.
function diaSemanaCurto(d) {
  const t = dataObj(d).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function blocoSemana(eventos, hoje) {
  const fim = new Date(dataObj(hoje)); fim.setDate(fim.getDate() + 6);
  const ate = isoLocal(fim);
  const itens = eventos.filter((e) => !encontroSegunda(e) && e.data >= hoje && e.data <= ate)
    .map((e) => ({ data: e.data, hora: e.hora || '', titulo: e.titulo, area: AREAS[e.comunidade]?.nome || '', comunidade: e.comunidade,
      href: `#/admin/evento/${e.id}`, pend: Number(e.pendentes || 0) }));
  proximosEncontros(2).filter((d) => d <= ate).forEach((d) => itens.push({ data: d, hora: PROPOSITO.hora, titulo: PROPOSITO.nome, area: 'Online',
    comunidade: 'proposito', href: `#/admin/proposito/${d}`, pend: 0 }));
  itens.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const proximo = !itens.length && eventos.filter((e) => !encontroSegunda(e) && e.data > ate).sort((a, b) => a.data.localeCompare(b.data))[0];
  const totalPend = eventos.reduce((t, e) => t + Number(e.pendentes || 0), 0);
  const linha = (i) => `<a class="item" href="${i.href}">
      ${seloData({ data: i.data, comunidade: i.comunidade })}
      <span class="corpo"><strong>${esc(i.titulo)}</strong>
        <small>${i.data === hoje ? 'Hoje' : diaSemanaCurto(i.data)}${i.hora ? ` · ${esc(horaBR(i.hora))}` : ''}${i.area ? ` · ${esc(i.area)}` : ''}</small></span>
      ${i.pend ? `<span class="tag alerta">${i.pend} a receber</span>` : ''}${ic('seta', 'seta')}</a>`;
  return `<section class="secao semana">
    <div class="secao-titulo"><h2>Esta semana</h2></div>
    <div class="lista">
      ${itens.length ? itens.slice(0, 4).map(linha).join('') : `<div class="item"><span class="corpo"><strong>Nenhum encontro nos próximos 7 dias</strong>
        ${proximo ? `<small>Próximo: ${esc(proximo.titulo)}, ${dataCurta(proximo.data)}</small>` : ''}</span></div>`}
      ${totalPend ? `<button class="item" type="button" id="semana-receber">${ic('dinheiro')}<span class="corpo"><strong>Pagamentos a receber</strong>
        <small>Quem falta pagar</small></span><span class="tag alerta">${totalPend}</span>${ic('seta', 'seta')}</button>` : ''}
    </div>
  </section>`;
}

async function painelAreas() {
  const [eventos, { total: interessadas }, acessoDev] = await Promise.all([
    api('GET', 'admin/eventos'), api('GET', 'admin/interesses/total'),
    sessaoDev() && chamarApi('GET', 'dev/estado').then(() => true, () => false),
  ]);
  const hoje = hojeISO();
  const info = (id) => {
    if (id === 'proposito') {
      const prox = proximosEncontros(1)[0];
      return { texto: `<b>${prox === hoje ? 'Hoje' : dataCurta(prox)} · ${horaBR(PROPOSITO.hora)}</b>${frequenciaTexto()}, online`, tag: '' };
    }
    if (id === 'consultoria') return { texto: 'Espaço reservado para o que vem aí', tag: `<span class="tag ouro">Em breve</span>${interessadas ? ` <span class="tag">${interessadas} interessada${interessadas > 1 ? 's' : ''}</span>` : ''}` };
    const evs = eventos.filter((e) => e.comunidade === id);
    const prox = evs.find((e) => e.data >= hoje);
    const pend = evs.reduce((t, e) => t + Number(e.pendentes || 0), 0);
    return {
      texto: prox ? `<b>${prox.data === hoje ? 'Hoje' : dataCurta(prox.data)}${prox.hora ? ` · ${esc(horaBR(prox.hora))}` : ''}</b>${esc(prox.titulo)}` : 'Nenhum evento marcado',
      tag: pend ? `<span class="tag alerta">${pend} a receber</span>` : '',
    };
  };
  app.innerHTML = `
    ${avisoDemo()}
    <section class="hero" style="padding-top:8px;position:relative">
      <button class="tema" type="button" id="tema" aria-label="Alternar modo claro e escuro">${ic('sol', 'sol')}${ic('lua', 'lua')}</button>
      ${avatarCarol()}
      <h1>Olá, Carol 💛</h1>
      <p class="bio">Por onde vamos começar hoje?</p>
    </section>
    <button class="palavra-card secao" id="abrir-palavra">
      <span class="eyebrow">${ic('brilho', 'p')}Palavra de hoje</span>
      <span class="frase-mini">${esc(palavraDoDia().frase)}</span>
      <span class="ref-mini">${esc(palavraDoDia().ref)}</span>
    </button>
    ${blocoSemana(eventos, hoje)}
    <h2 class="so-leitor">Suas áreas</h2>
    <div class="areas secao">
      ${Object.entries(AREAS).map(([id, a]) => { const i = info(id); return `
        <a class="area" href="${a.href}">
          ${seloArea(id)}
          <h3>${esc(a.nome)}</h3>
          <p>${i.texto}</p>
          ${i.tag ? `<div>${i.tag}</div>` : ''}
        </a>`; }).join('')}
    </div>
    <section class="secao pilha">
      <div class="lista atalhos">
        <a class="item" href="#/admin/calendario">${ic('calendario')}<span class="corpo">Calendário</span>${ic('seta', 'seta')}</a>
        <a class="item" href="#/admin/locais">${ic('local')}<span class="corpo">Locais dos eventos</span>${ic('seta', 'seta')}</a>
        <button class="item" type="button" id="ver-tour">${ic('ajuda')}<span class="corpo">Como usar o app</span>${ic('seta', 'seta')}</button>
      </div>
      <div id="controles-push" hidden></div>
      ${acessoDev ? `<div class="lista"><a class="item item-dev" href="#/dev">Desenvolvedor${ic('seta', 'p')}</a></div>` : ''}
      <div class="lista"><button class="item item-sair" type="button" id="sair">Sair</button></div>
    </section>`;
  ligarDemo();
  definirArea(null);
  const sair = $('#sair');
  const desligar = MODO_DEMO ? null : ligarNotificacoes($('#controles-push'), sair, api, toast, token.get());
  sair.onclick = async () => {
    const n = contarRascunhos();
    if (n) {
      const ok = await confirmar(`Sair apaga ${n === 1 ? 'o rascunho guardado' : `os ${n} rascunhos guardados`} neste aparelho. Sair mesmo assim?`, 'Sim, sair');
      if (!ok) return;
      fecharSheet();
    }
    sair.disabled = true;
    await desligar?.();
    apagarTodosRascunhos();
    token.set(null); memoria.clear(); rotear();
  };
  $('#abrir-palavra').onclick = mostrarPalavra;
  const aReceber = $('#semana-receber');
  if (aReceber) aReceber.onclick = () => pagamentosPorEvento(eventos, 'pendentes');
  $('#tema').onclick = alternarTema;
  $('#ver-tour').onclick = () => iniciarTour();
  // Primeira entrada neste aparelho: Palavra do dia (se for a primeira do dia) e depois o tour guiado.
  const querTour = !tourVisto.get() && !navigator.webdriver;
  if (palavraVista.get() !== hojeISO()) {
    mostrarPalavra();
    if (querTour) depoisDaFolha = () => { if (location.hash === '#/admin') setTimeout(iniciarTour, 250); };
  } else if (querTour) setTimeout(iniciarTour, 300);
}

// ----- Tour guiado (primeira entrada) -----
const tourVisto = {
  mem: false,
  get: () => { try { return localStorage.getItem('carol-tour-visto') === '1'; } catch (e) { return tourVisto.mem; } },
  marcar: () => { tourVisto.mem = true; try { localStorage.setItem('carol-tour-visto', '1'); } catch (e) { /* ok */ } },
};
const PASSOS_TOUR = [
  { alvo: '.hero', titulo: 'Bem-vinda ao seu app!', texto: 'Vou te mostrar rapidinho como ele funciona. Leva menos de um minuto.' },
  { alvo: '#abrir-palavra', titulo: 'Palavra de hoje', texto: 'Todo dia uma frase nova da Bíblia. Toque para ler de novo, copiar ou mandar no WhatsApp.' },
  { alvo: '.areas', titulo: 'Suas áreas', texto: 'Toque em uma área para ver a agenda, as inscritas, os pagamentos, os contatos e o financeiro dela.' },
  { alvo: 'a[href="#/admin/calendario"]', titulo: 'Calendário', texto: 'Todos os encontros num só lugar. Toque em um dia para anotar um lembrete.' },
  { alvo: '#tema', titulo: 'Claro ou escuro', texto: 'Escolha o visual mais confortável para os seus olhos.' },
  { alvo: null, titulo: 'Dicas rápidas', texto: 'A seta ‹ no alto volta para a tela anterior. O X fecha as janelas. Se fechar sem salvar, o app guarda um rascunho para você continuar depois.' },
];
function iniciarTour() {
  if (!$('#tema')) return; // só na tela das áreas
  fecharTour();
  let i = 0;
  const raiz = document.createElement('div');
  raiz.id = 'tour';
  raiz.innerHTML = `<div class="tour-fundo"></div><div class="tour-cartao" role="dialog" aria-modal="true" aria-labelledby="tour-titulo">
      <span class="tour-passo pequeno suave"></span>
      <h2 id="tour-titulo"></h2>
      <p class="tour-texto"></p>
      <div class="linha-btns"><button class="btn sec" type="button" id="tour-pular">Pular</button>
        <button class="btn" type="button" id="tour-proximo">Próximo</button></div>
    </div>`;
  document.body.append(raiz);
  travarFundo();
  const mostrar = () => {
    const passo = PASSOS_TOUR[i];
    document.querySelectorAll('.tour-destaque').forEach((el) => el.classList.remove('tour-destaque'));
    const alvo = passo.alvo && $(passo.alvo);
    if (alvo) {
      // Rola até o destaque ficar no terço de cima, acima do cartão do tour.
      soltarFundo();
      scrollTo(0, Math.max(0, alvo.getBoundingClientRect().top + scrollY - innerHeight * 0.16));
      travarFundo();
      alvo.classList.add('tour-destaque');
    }
    // Destaque na metade de baixo (a página não rola mais): o cartão vai para o alto da tela.
    const caixa = alvo?.getBoundingClientRect();
    $('.tour-cartao', raiz).classList.toggle('no-alto', Boolean(caixa && caixa.bottom > innerHeight * 0.55));
    $('.tour-passo', raiz).textContent = `${i + 1} de ${PASSOS_TOUR.length}`;
    $('#tour-titulo', raiz).textContent = passo.titulo;
    $('.tour-texto', raiz).textContent = passo.texto;
    const ultimo = i === PASSOS_TOUR.length - 1;
    $('#tour-proximo', raiz).textContent = ultimo ? 'Começar' : 'Próximo';
    $('#tour-pular', raiz).hidden = ultimo;
    $('#tour-proximo', raiz).focus();
  };
  $('#tour-proximo', raiz).onclick = () => { if (++i < PASSOS_TOUR.length) mostrar(); else fecharTour(); };
  $('#tour-pular', raiz).onclick = fecharTour;
  mostrar();
}
function fecharTour() {
  const raiz = $('#tour');
  if (!raiz) return;
  tourVisto.marcar();
  document.querySelectorAll('.tour-destaque').forEach((el) => el.classList.remove('tour-destaque'));
  raiz.remove();
  soltarFundo();
  scrollTo(0, 0);
}

// Tema claro/escuro: segue o iPhone até a Carol tocar no botão; a escolha fica guardada no aparelho.
function temaAtual() {
  return document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}
function aplicarTema(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (!t) return;
    m.content = t === 'dark' ? '#000000' : '#f2f1f4'; m.removeAttribute('media');
  });
}
function alternarTema() {
  const novo = temaAtual() === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('carol-tema', novo); } catch (e) { /* ok */ }
  aplicarTema(novo);
}
try { aplicarTema(localStorage.getItem('carol-tema')); } catch (e) { /* ok */ }

// ----- Calendário e anotações -----
const LEMBRETES_ANOTACAO = [['', 'Nenhum'], [0, 'Na hora'], [60, '1 hora antes'], [1440, '1 dia antes']];
const TIPOS_CALENDARIO = {
  'mais-perto-de-deus': ['rosa', 'Mais perto de Deus'],
  prosperas: ['ouro', 'Prósperas'],
  conexao: ['terracota', 'Conexão'],
  proposito: ['roxo', 'Mulheres de Propósito'],
  anotacao: ['cinza', 'Anotação'],
};
let diaCalendario;
let pedidoCalendario = 0;

async function painelCalendario() {
  const hash = location.hash;
  const pedido = ++pedidoCalendario;
  const atual = () => location.hash === hash && pedido === pedidoCalendario;
  const hoje = hojeISO();
  const selecionada = diaCalendario || hoje;
  const data = dataObj(selecionada);
  const [ano, mes] = [data.getFullYear(), data.getMonth()];
  const primeiro = new Date(ano, mes, 1, 12);
  const ultimo = new Date(ano, mes + 1, 0, 12);
  const desde = isoLocal(primeiro);
  const ate = isoLocal(ultimo);
  const janela = `desde=${desde}&ate=${ate}`;
  let eventos, anotacoes;
  try {
    [eventos, anotacoes] = await Promise.all([
      api('GET', `admin/eventos?${janela}`), api('GET', `admin/anotacoes?${janela}`),
    ]);
  } catch (err) {
    if (atual()) throw err;
    return;
  }
  if (!atual()) return;

  const dias = new Map();
  function incluir(dataItem, item) {
    if (!dias.has(dataItem)) dias.set(dataItem, []);
    dias.get(dataItem).push(item);
  }
  for (const e of eventos) {
    const proposito = encontroSegunda(e);
    incluir(e.data, { ...e, tipo: e.comunidade, titulo: proposito ? PROPOSITO.nome : e.titulo,
      detalhe: proposito ? e.descricao : e.local_nome, hora: e.hora || (proposito ? PROPOSITO.hora : ''),
      href: proposito ? `#/admin/proposito/${e.data}` : `#/admin/evento/${e.id}` });
  }
  // Mesma regra da tela da comunidade (toda segunda, quinzenal ou só algumas segundas do mês), de hoje em diante.
  const encontro = dataObj(proximosEncontros(1)[0] || isoLocal(ultimo));
  if (encontro < primeiro) encontro.setTime(dataObj(isoLocal(primeiro)).getTime());
  for (; encontro <= ultimo; encontro.setDate(encontro.getDate() + 1)) {
    const dia = isoLocal(encontro);
    if (!ehSegundaDeEncontro(dia)) continue;
    if (!dias.get(dia)?.some((item) => item.tipo === 'proposito' && !Number(item.especial))) {
      incluir(dia, { tipo: 'proposito', titulo: PROPOSITO.nome, hora: PROPOSITO.hora, href: `#/admin/proposito/${dia}` });
    }
  }
  for (const a of anotacoes) incluir(a.data, { ...a, tipo: 'anotacao', detalhe: a.texto });

  const titulo = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(primeiro);
  const tipo = (chave) => TIPOS_CALENDARIO[chave] || ['cinza', 'Evento'];
  const ponto = (chave) => `<i class="calendario-ponto ${tipo(chave)[0]}" data-tipo="${esc(chave)}" aria-hidden="true"></i>`;
  const celulas = Array.from({ length: ultimo.getDate() }, (_, i) => {
    const dia = `${desde.slice(0, 8)}${String(i + 1).padStart(2, '0')}`;
    const tipos = [...new Set((dias.get(dia) || []).map((item) => item.tipo))];
    const rotulo = [dataLonga(dia), ...tipos.map((chave) => tipo(chave)[1])].join(' · ');
    return `<button class="calendario-dia" type="button" data-dia="${dia}" aria-label="${esc(rotulo)}"
      aria-pressed="false"${dia === hoje ? ' aria-current="date"' : ''}>
      <span>${i + 1}</span><span class="calendario-pontos">${tipos.map(ponto).join('')}</span>
    </button>`;
  }).join('');
  app.innerHTML = `
    ${avisoDemo()}
    ${calendarioVoltaParaAgenda ? `<a class="voltar" href="#/admin/agenda">${ic('voltar')}Agenda</a>` : `<a class="voltar" href="#/admin">${ic('voltar')}Início</a>`}
    <div class="topo-painel"><h1>Calendário</h1></div>
    <section class="card calendario-mes" aria-labelledby="calendario-titulo">
      <div class="seletor-ano">
        <button type="button" class="btn-redondo" id="calendario-anterior" aria-label="Mês anterior">${ic('voltar')}</button>
        <h2 id="calendario-titulo">${esc(titulo.charAt(0).toUpperCase() + titulo.slice(1))}</h2>
        <button type="button" class="btn-redondo" id="calendario-seguinte" aria-label="Próximo mês">${ic('seta')}</button>
      </div>
      <div class="calendario-grade">
        ${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => `<span class="calendario-semana" aria-hidden="true">${d}</span>`).join('')}
        ${'<span aria-hidden="true"></span>'.repeat(primeiro.getDay())}${celulas}
      </div>
      <ul class="calendario-legenda" aria-label="Legenda das cores">
        ${Object.entries(TIPOS_CALENDARIO).map(([chave, [, nome]]) => `<li>${ponto(chave)}${esc(nome)}</li>`).join('')}
      </ul>
    </section>
    <section class="secao" aria-labelledby="calendario-data">
      <div class="secao-titulo"><h2 id="calendario-data"></h2>
        ${botaoNovo('nova-anotacao', 'Nova anotação')}</div>
      <div class="lista" id="calendario-itens"></div>
    </section>`;
  ligarDemo();
  function selecionar(dia) {
    diaCalendario = dia;
    app.querySelectorAll('[data-dia]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dia === dia)));
    $('#calendario-data').textContent = dataLonga(dia);
    const lista = $('#calendario-itens');
    const itens = [...(dias.get(dia) || [])].sort((a, b) => (a.hora || '24:00').localeCompare(b.hora || '24:00'));
    lista.innerHTML = itens.map((item) => {
      const corpo = `${ponto(item.tipo)}<span class="corpo"><strong>${esc(item.titulo)}</strong>
        <small>${esc([horaBR(item.hora), tipo(item.tipo)[1], item.detalhe].filter(Boolean).join(' · '))}</small></span>
        <span class="seta">${ic('seta', 'p')}</span>`;
      return item.href
        ? `<a class="item calendario-item" href="${item.href}">${corpo}</a>`
        : `<button type="button" class="item calendario-item" data-anotacao="${item.id}">${corpo}</button>`;
    }).join('') || '<p class="vazio">Nada marcado para este dia.</p>';
    lista.querySelectorAll('[data-anotacao]').forEach((b) => {
      b.onclick = () => formAnotacao(dia, anotacoes.find((a) => a.id === Number(b.dataset.anotacao)));
    });
  }
  function mudarMes(delta) {
    const destino = isoLocal(new Date(ano, mes + delta, 1, 12));
    diaCalendario = hoje.slice(0, 7) === destino.slice(0, 7) ? hoje : destino;
    rotear();
  }
  $('#calendario-anterior').onclick = () => mudarMes(-1);
  $('#calendario-seguinte').onclick = () => mudarMes(1);
  $('#nova-anotacao').onclick = () => formAnotacao(diaCalendario);
  app.querySelectorAll('[data-dia]').forEach((b) => { b.onclick = () => selecionar(b.dataset.dia); });
  selecionar(selecionada);
}

function formAnotacao(data, anotacao = {}) {
  abrirSheet(`
    <h2>${anotacao.id ? 'Editar anotação' : 'Nova anotação'}</h2>
    <p class="suave">${esc(dataLonga(data))}</p>
    <form class="pilha secao" id="form-anotacao">
      <label class="campo"><span>Título</span><input name="titulo" required value="${esc(anotacao.titulo)}"></label>
      <label class="campo"><span>Hora (opcional)</span><input type="time" name="hora" value="${esc(anotacao.hora)}"></label>
      <label class="campo"><span>Texto (opcional)</span><textarea name="texto" rows="3">${esc(anotacao.texto)}</textarea></label>
      <label class="campo"><span>Lembrete</span><select name="lembrete_minutos">
        ${LEMBRETES_ANOTACAO.map(([v, nome]) => `<option value="${v}" ${v === (anotacao.lembrete_minutos ?? '') ? 'selected' : ''}>${nome}</option>`).join('')}
      </select></label>
      <button class="btn bloco">Salvar</button>
      ${anotacao.id ? '<button class="btn perigo bloco" type="button" id="apagar-anotacao">Apagar anotação</button>' : ''}
    </form>`, (s) => {
    const form = $('#form-anotacao', s);
    const rascunho = rascunhoFormulario(form, anotacao.id ? 'anotacao' : 'anotacao-' + data, anotacao.id);
    const rota = anotacao.id ? `admin/anotacoes/${anotacao.id}` : 'admin/anotacoes';
    const apagar = $('#apagar-anotacao', s);
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const botao = form.querySelector('button');
      if (botao.disabled) return;
      const dados = dadosForm(form);
      const titulo = dados.titulo.trim();
      if (!titulo) { toast('Informe o título.'); return; }
      botao.disabled = true;
      if (apagar) apagar.disabled = true;
      try {
        await rascunho.enviar(() => api(anotacao.id ? 'PUT' : 'POST', rota, { data, titulo, hora: dados.hora || null,
          texto: dados.texto || null, lembrete_minutos: dados.lembrete_minutos === '' ? null : Number(dados.lembrete_minutos) }));
        if (s.isConnected) { fecharSheet(); rotear(); }
      } catch (err) {
        if (s.isConnected) toast(err.message);
        botao.disabled = false;
        if (apagar) apagar.disabled = false;
      }
    };
    apagar?.addEventListener('click', async () => {
      if (!(await confirmar('Apagar esta anotação?'))) return;
      try {
        await api('DELETE', rota);
        fecharSheet(); rotear();
      } catch (err) {
        fecharSheet();
        toast(err.message);
      }
    });
  });
}

// ----- Diagnóstico do desenvolvedor -----
async function painelDesenvolvedor() {
  let estado;
  try {
    // Confirme o papel no servidor a cada entrada, mesmo se houver dados em memória.
    estado = await chamarApi('GET', 'dev/estado');
  } catch (err) {
    if (err.status !== 401 && err.status !== 403) throw err;
    location.hash = '#/admin';
    return;
  }
  const tabelas = await api('GET', 'dev/tabelas');
  if (location.hash.replace(/^#\/?/, '').split('/')[0] !== 'dev' || !sessaoDev()) return;

  const linha = (rotulo, valor, detalhe = '') => `<div class="item dev-dado"><div><strong>${esc(rotulo)}</strong>
    ${detalhe ? `<small class="suave">${esc(detalhe)}</small>` : ''}</div><span>${esc(valor)}</span></div>`;
  const grupo = (titulo, linhas) => `<section class="secao"><div class="secao-titulo"><h2>${titulo}</h2></div>
    <div class="lista">${linhas}</div></section>`;
  const hora = estado.hora_servidor ? new Date(estado.hora_servidor).toLocaleString('pt-BR') : 'Indisponível na demonstração';
  const numero = (n) => n.toLocaleString('pt-BR');
  app.innerHTML = `
    <div class="barra-area"><a class="voltar" href="#/admin">${ic('voltar')}Início</a></div>
    <h1>Desenvolvedor</h1>
    ${grupo('Estado', linha('Versão', VERSAO_APP) + linha('Banco', MODO_DEMO ? 'Modo demonstração' : 'D1')
      + linha('Hora do servidor', hora))}
    ${grupo('Leituras do D1 nesta sessão', [...leiturasD1].sort(([a], [b]) => a.localeCompare(b)).map(([rota, total]) =>
      linha(rota, numero(total), orcamentosD1[rota] ? `Orçamento por chamada: ${orcamentosD1[rota]}` : '')).join('')
      || '<p class="item suave">Nenhuma leitura registrada.</p>')}
    ${grupo('Tamanho aproximado das tabelas', Object.entries(tabelas).map(([nome, max]) =>
      linha(nome, numero(max), 'Maior ID')).join(''))}
    ${grupo('Ferramentas', `
      <button class="item item-dev" id="dev-limpar" type="button">Limpar memória das consultas</button>
      <button class="item item-dev" id="dev-atualizar" type="button">Atualizar o app</button>
      <button class="item item-dev" id="dev-copia" type="button">${ic('baixar', 'p')}Baixar cópia de segurança</button>
      <button class="item item-dev" id="dev-push-teste" type="button">Testar notificação agora</button>
      <p id="dev-push-status" class="item pequeno suave" role="status" hidden></p>
      <button class="item item-dev" id="dev-push-limpar" type="button">Remover aparelhos antigos do desenvolvedor</button>
      <button class="item item-dev" id="dev-revogar" type="button">Sair de todos os aparelhos</button>
      <p id="dev-copia-status" class="item pequeno suave" role="status" hidden></p>
      <button class="item item-dev" id="dev-palavras" type="button">Navegar pelas Palavras do dia</button>`)}
    ${grupo('Erros recentes de JavaScript', errosJs.length
      ? errosJs.map((erro) => `<p class="item pequeno">${esc(erro)}</p>`).join('')
        + '<button class="item item-dev" id="dev-copiar-erros" type="button">Copiar erros</button>'
      : '<p class="item suave">Nenhum erro nesta sessão.</p>')}`;

  $('#dev-limpar').onclick = () => { memoria.clear(); toast('Memória das consultas limpa.'); };
  $('#dev-atualizar').onclick = async () => {
    // Atualização forçada: apaga as cópias guardadas, baixa o código de novo sem usar o cache do navegador
    // e reinstala o service worker. O login e as notificações continuam (ficam fora dessas cópias).
    try {
      if ('caches' in window) {
        const nomes = (await caches.keys()).filter((nome) => /^carol-v\d+$/.test(nome));
        await Promise.all(nomes.map((nome) => caches.delete(nome)));
      }
      await Promise.all(['./', 'index.html', 'css/app.css', 'sw.js', ...['app', 'demo', 'contatos-importacao', 'palavras', 'checklist',
        'proposito-config', 'titulo', 'notificacoes', 'fotos-evento', 'rascunhos'].map((nome) => `js/${nome}.js`)]
        .map((arquivo) => fetch(arquivo, { cache: 'reload' }).catch(() => {})));
      const registro = await navigator.serviceWorker?.getRegistration();
      await registro?.update().catch(() => {});
      if (registro?.waiting) registro.waiting.postMessage({ tipo: 'atualizar' });
      location.reload();
    } catch {
      toast('Não foi possível atualizar o app.');
    }
  };
  $('#dev-push-teste').onclick = async (ev) => {
    const botao = ev.currentTarget;
    const status = $('#dev-push-status');
    botao.disabled = true;
    status.hidden = false;
    status.textContent = 'Enviando…';
    try {
      const { aparelhos } = await api('POST', 'dev/push-teste');
      const explicar = (a) => a.ok ? 'entregue ao serviço de notificações'
        : a.status === 403 ? 'recusado: as chaves VAPID do Pages e do agendador são diferentes'
          : [404, 410].includes(a.status) ? 'inscrição vencida: toque em Ativar notificações de novo'
            : `falhou (${a.status || a.erro || 'sem resposta'})`;
      status.innerHTML = aparelhos.length
        ? aparelhos.map((a, i) => `Aparelho ${i + 1} (${esc(a.papel)}, ${esc(a.servico)}): ${esc(explicar(a))}`).join('<br>')
          + '<br>Se foi entregue e não apareceu, confira as permissões de notificação do app no celular.'
        : 'Nenhum aparelho com notificações ativadas. No app instalado, toque em "Ativar notificações" na tela inicial.';
    } catch (err) {
      status.textContent = err.message;
    } finally {
      botao.disabled = false;
    }
  };
  // Tira das notificações as inscrições do desenvolvedor, menos a deste aparelho. As da Carol ficam.
  $('#dev-push-limpar').onclick = async (ev) => {
    const botao = ev.currentTarget;
    const status = $('#dev-push-status');
    botao.disabled = true;
    try {
      const registro = await navigator.serviceWorker?.getRegistration();
      const atual = await registro?.pushManager?.getSubscription().catch(() => null);
      const { removidos } = await api('POST', 'dev/push-limpar', { manter: atual?.endpoint || '' });
      status.hidden = false;
      status.textContent = removidos === 1 ? '1 aparelho antigo removido.' : `${removidos} aparelhos antigos removidos.`;
    } catch (err) {
      toast(err.message);
    } finally {
      botao.disabled = false;
    }
  };
  $('#dev-revogar').onclick = async (ev) => {
    const botao = ev.currentTarget;
    if (!await confirmar('Todas as sessões do painel serão encerradas, inclusive esta. Entre novamente nos aparelhos em uso.', 'Sair de todos')) return;
    fecharSheet();
    botao.disabled = true;
    try {
      await api('POST', 'dev/revogar-sessoes');
      token.set(null);
      apagarTodosRascunhos();
      location.hash = '#/admin';
      toast('Sessões encerradas. Entre novamente.');
    } catch (err) {
      toast(err.message);
      botao.disabled = false;
    }
  };
  $('#dev-copia').onclick = (ev) => baixarCopiaSeguranca(ev.currentTarget, $('#dev-copia-status'));
  $('#dev-palavras').onclick = () => navegarPalavras(0);
  $('#dev-copiar-erros')?.addEventListener('click', () => copiar(errosJs.join('\n')));
}

async function baixarCopiaSeguranca(botao, status) {
  const sessao = token.get();
  const emTela = () => botao.isConnected && sessao === token.get();
  const inicio = new Date();
  botao.disabled = true;
  status.hidden = false;
  status.textContent = 'Preparando cópia…';
  try {
    const { tabelas, ultima_migracao } = await chamarApi('GET', 'dev/copia');
    const copia = { exportado_em: inicio.toISOString(), ultima_migracao, tabelas: {} };
    let total = 0;
    for (const [indice, tabela] of tabelas.entries()) {
      const busca = new URLSearchParams({ tabela, limite: '500' });
      const registros = [];
      do {
        if (!emTela()) return;
        status.textContent = `Tabela ${indice + 1} de ${tabelas.length}: ${tabela} · ${total} registros lidos`;
        const pagina = await chamarApi('GET', `dev/copia?${busca}`);
        registros.push(...pagina.registros);
        total += pagina.registros.length;
        if (pagina.proximo_cursor === null) break;
        busca.set('depois_de', pagina.proximo_cursor);
      } while (true);
      copia.tabelas[tabela] = registros;
    }
    if (!emTela()) return;
    baixarArquivo(`app-carol-copia-${isoLocal(inicio)}.json`,
      new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' }));
    status.textContent = `Cópia pronta · ${total} registros`;
  } catch {
    if (emTela()) status.textContent = 'Não foi possível concluir a cópia. Tente novamente.';
  } finally {
    botao.disabled = false;
  }
}

function navegarPalavras(indice) {
  const p = PALAVRAS[indice];
  abrirSheet(`
    <div class="palavra">
      <span class="eyebrow">Palavra ${indice + 1} de ${PALAVRAS.length}</span>
      <p class="frase">${esc(p.frase)}</p>
      <blockquote><p>“${esc(p.texto)}”</p><cite>${esc(p.ref)} · ${esc(TRADUCAO)}</cite></blockquote>
    </div>
    <div class="linha-btns secao">
      <button class="btn sec" type="button" id="palavra-anterior" ${indice === 0 ? 'disabled' : ''}>Anterior</button>
      <button class="btn sec" type="button" id="palavra-proxima" ${indice === PALAVRAS.length - 1 ? 'disabled' : ''}>Próxima</button>
      <button class="btn sec" type="button" data-fechar>Fechar</button>
    </div>`, (s) => {
    $('#palavra-anterior', s).onclick = () => navegarPalavras(indice - 1);
    $('#palavra-proxima', s).onclick = () => navegarPalavras(indice + 1);
  });
}

// ----- Palavra do dia: aparece uma vez por dia ao abrir o app -----
const palavraVista = {
  get: () => { try { return localStorage.getItem('carol-palavra-vista'); } catch (e) { return palavraVista.mem; } },
  set: (v) => { palavraVista.mem = v; try { localStorage.setItem('carol-palavra-vista', v); } catch (e) { /* ok */ } },
};
function textoPalavra(p) {
  return `✨ *Palavra do dia*\n\n${p.frase}\n\n“${p.texto}”\n${p.ref} (${TRADUCAO})\n\nCom carinho, Carol 💛`;
}
function mostrarPalavra() {
  const p = palavraDoDia();
  palavraVista.set(hojeISO());
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  abrirSheet(`
    <div class="palavra">
      <span class="eyebrow">${ic('brilho', 'p')}Palavra do dia · ${esc(hoje)}</span>
      <p class="frase">${esc(p.frase)}</p>
      <blockquote>
        <p>“${esc(p.texto)}”</p>
        <cite>${esc(p.ref)} <span>· ${esc(TRADUCAO)}</span></cite>
      </blockquote>
    </div>
    <div class="pilha secao" style="margin-top:22px">
      <button class="btn bloco" data-fechar>Amém</button>
      <div class="linha-btns">
        <a class="btn sec" target="_blank" rel="noopener" href="${linkZap('', textoPalavra(p))}">${ic('mensagem')}WhatsApp</a>
        <button class="btn sec" id="copiar-palavra">Copiar</button>
      </div>
      <button class="link-discreto" id="sobre-traducao" type="button">Sobre a tradução</button>
    </div>`, (s) => {
    $('#copiar-palavra', s).onclick = () => copiar(textoPalavra(p), 'Palavra copiada!');
    $('#sobre-traducao', s).onclick = mostrarAtribuicao;
  });
}
function mostrarAtribuicao() {
  abrirSheet(`
    <h2>Sobre a tradução</h2>
    <p class="atribuicao">${esc(ATRIBUICAO)}</p>
    <div class="pilha secao" style="margin-top:18px"><button class="btn sec bloco" data-fechar>Fechar</button></div>`);
}

// ----- Comunidade Mulheres de Propósito: segundas, online e gratuita -----
const frequenciaTexto = () => frequenciaProposito();
function proximosEncontros(n) { return proximasSegundas(n); }
// Lista: eventos da janela (com o número de presenças já contado no servidor).
// Dia: só as presenças daquela segunda e, para marcar, a lista de contatos.
async function dadosProposito(data = null) {
  const pedidos = [api('GET', 'admin/eventos')];
  if (data) pedidos.push(api('GET', `admin/eventos?desde=${data}&ate=${data}`), api('GET', 'admin/contatos'));
  const [eventos, doDia = [], contatos = []] = await Promise.all(pedidos);
  const linhas = [...eventos, ...doDia].filter(encontroSegunda);
  const especiais = eventos.filter((e) => e.comunidade === 'proposito' && Number(e.especial));
  const porData = Object.fromEntries(linhas.map((e) => [e.data, e]));
  const linkPadrao = [...linhas].sort((a, b) => b.data.localeCompare(a.data)).find((e) => e.link_online)?.link_online || '';
  const linha = data ? porData[data] : null;
  const pres = linha ? await api('GET', `admin/inscricoes?evento_id=${linha.id}`) : [];
  return { linhas, especiais, porData, linkPadrao, contatos, pres };
}
async function garantirSegunda(data, d) {
  if (d.porData[data]) return d.porData[data];
  const novo = await api('POST', 'admin/eventos', { comunidade: 'proposito', titulo: PROPOSITO.nome, data, hora: PROPOSITO.hora, valor: 0,
    modalidade: 'custo', publicado: 0, link_online: d.linkPadrao || null });
  d.porData[data] = novo; d.linhas.push(novo);
  return novo;
}
function textoLembrete(data, e, link) {
  const quando = data === hojeISO() ? 'Hoje' : `Segunda (${dataCurta(data)})`;
  return `💛 ${quando} às ${horaBR(PROPOSITO.hora)} tem *${PROPOSITO.nome}*!${e?.descricao ? `\nTema: ${e.descricao}` : ''}${link ? `\n\nEntre pelo link: ${link}` : ''}\n\nTe espero lá!\nCarol`;
}
function itemSegunda(data, e, n) {
  return `<a class="item" href="#/admin/proposito/${data}" style="text-decoration:none;color:inherit">
    ${seloData({ data, comunidade: 'proposito' })}
    <div class="corpo"><strong>${e?.descricao ? esc(e.descricao) : 'Tema a definir'}</strong>
      <small>${data === hojeISO() ? 'Hoje · ' : ''}20h · ${n} presença${n === 1 ? '' : 's'}</small></div>
    <span class="seta">${ic('seta', 'p')}</span></a>`;
}
async function painelProposito() {
  const d = await dadosProposito();
  const proximas = proximosEncontros(6);
  const passadas = d.linhas.filter((e) => e.data < hojeISO()).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  app.innerHTML = `
    ${avisoDemo()}
    <a class="voltar" href="#/admin">${ic('voltar')}Início</a>
    <div class="banner-evento proposito">
      <span class="tag">Comunidade · online · gratuito</span>
      <h1 style="margin-top:10px">${PROPOSITO.nome}</h1>
      <p style="opacity:.9;margin-top:4px">${frequenciaTexto()} às ${horaBR(PROPOSITO.hora)}</p>
    </div>
    <div class="card pilha">
      <strong>Link da reunião</strong>
      <div class="pix"><span style="flex:1">${d.linkPadrao ? esc(d.linkPadrao) : 'Nenhum link cadastrado ainda'}</span>
        ${d.linkPadrao ? '<button class="btn mini" id="copiar-link">Copiar</button>' : ''}</div>
      <button class="btn mini sec" id="alterar-link" style="align-self:flex-start">${d.linkPadrao ? `${ic('link')}Trocar link` : `${ic('mais')}Cadastrar link (Meet, Zoom...)`}</button>
    </div>
    <section class="secao"><div class="secao-titulo"><h2>Eventos especiais</h2>${botaoNovo('novo-especial', 'Novo evento especial')}</div>
      ${d.especiais.filter((e) => e.data >= hojeISO()).map(cartaoEventoAdmin).join('')
        || '<p class="pequeno suave">Encontro presencial ou pago, fora das segundas. Aparece também na Agenda.</p>'}</section>
    <section class="secao"><div class="secao-titulo"><h2>Próximos encontros</h2></div>
      <div class="lista">${proximas.map((x) => itemSegunda(x, d.porData[x], Number(d.porData[x]?.inscritas || 0))).join('')}</div></section>
    ${passadas.length ? `<section class="secao"><div class="secao-titulo"><h2>Já aconteceram</h2></div>
      <div class="lista">${passadas.map((e) => itemSegunda(e.data, e, Number(e.inscritas || 0))).join('')}</div></section>` : ''}`;
  ligarDemo();
  ligarCartoes(d.especiais);
  $('#novo-especial').onclick = () => formEvento({ comunidade: 'proposito', especial: 1 });
  $('#copiar-link')?.addEventListener('click', () => copiar(d.linkPadrao, 'Link copiado!'));
  $('#alterar-link').onclick = () => abrirSheet(`
    <h2>Link da reunião</h2>
    <p class="suave" style="margin-bottom:12px">Vale para este e para os próximos encontros.</p>
    <form id="f-link" class="pilha">
      <label class="campo"><span>Link (Google Meet, Zoom...)</span><input name="link" type="url" required value="${esc(d.linkPadrao)}" placeholder="https://meet.google.com/..."></label>
      <button class="btn bloco">Salvar</button>
    </form>`, (s) => {
    const f = $('#f-link', s);
    const rascunho = rascunhoFormulario(f, 'link-proposito');
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const link = dadosForm(f).link;
      try {
        await rascunho.enviar(async () => {
          await garantirSegunda(proximas[0], d);
          const futuras = d.linhas.filter((e) => e.data >= proximas[0]);
          await Promise.all(futuras.map((e) => api('PUT', `admin/eventos/${e.id}`, { link_online: link })));
        });
        fecharSheet(); toast('Link salvo'); rotear();
      } catch (err) { toast(err.message); }
    };
  });
}
async function painelPropositoDia(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return telaNaoEncontrada();
  const d = await dadosProposito(data);
  const e = d.porData[data];
  const link = e?.link_online || d.linkPadrao;
  const { pres } = d;
  const presentes = new Set(pres.map((i) => i.contato_id));
  const lembrete = textoLembrete(data, e, link);
  app.innerHTML = `
    ${avisoDemo()}
    <a class="voltar" href="#/admin/proposito">${ic('voltar')}Mulheres de Propósito</a>
    <div class="topo-painel"><div><h1>Encontro</h1><p class="suave">${dataLonga(data)} · ${horaBR(PROPOSITO.hora)} · online</p></div></div>
    <form id="f-tema" class="card pilha">
      <label class="campo"><span>Tema do encontro</span><input name="descricao" value="${esc(e?.descricao || '')}" placeholder="Ex.: Recomeços e o tempo de Deus"></label>
      <label class="campo"><span>Link da reunião</span><input name="link_online" type="url" value="${esc(link)}" placeholder="https://meet.google.com/..."></label>
      <button class="btn bloco">Salvar</button>
    </form>
    <section class="secao card pilha">
      <h3>Lembrete</h3>
      <div class="pix" style="white-space:pre-line;font-family:var(--sans);word-break:normal;overflow-wrap:anywhere">${esc(lembrete)}</div>
      <a class="btn bloco verde" target="_blank" rel="noopener" href="${linkZap('', lembrete)}">Enviar no WhatsApp</a>
      <button class="btn sec bloco" id="copiar-lembrete">Copiar lembrete</button>
    </section>
    <section class="secao">
      <div class="secao-titulo"><h2>Presenças · ${pres.length}</h2><button class="btn mini" id="nova-pessoa">${ic('mais')}Nova pessoa</button></div>
      <input class="busca" type="search" id="busca" placeholder="Buscar contato">
      <div class="lista" id="lista-pres"></div>
    </section>`;
  ligarDemo();
  const desenhar = (q = '') => {
    const lista = d.contatos.filter((c) => !q || `${c.nome} ${c.telefone}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (presentes.has(b.id) - presentes.has(a.id)) || a.nome.localeCompare(b.nome));
    $('#lista-pres').innerHTML = lista.length ? lista.map((c) => `
      <div class="item"><div class="corpo"><strong>${esc(c.nome)}</strong><small>${esc(formatarTelefone(c.telefone))}</small></div>
        <button class="btn mini ${presentes.has(c.id) ? 'verde' : 'sec'}" data-pres="${c.id}">${presentes.has(c.id) ? `${ic('check')}Participou` : 'Marcar'}</button></div>`).join('')
      : '<div class="vazio">Nenhum contato encontrado.</div>';
    app.querySelectorAll('[data-pres]').forEach((b) => { b.onclick = () => alternar(d.contatos.find((c) => c.id == b.dataset.pres)); });
  };
  const alternar = async (c) => {
    try {
      const linha = await garantirSegunda(data, d);
      const ja = pres.find((i) => i.contato_id === c.id);
      if (ja) await api('DELETE', `admin/inscricoes/${ja.id}`);
      else await api('POST', 'admin/inscricoes', { evento_id: linha.id, contato_id: c.id, nome: c.nome, telefone: c.telefone, status: 'confirmado', valor: 0 });
      rotear();
    } catch (err) { toast(err.message); }
  };
  desenhar();
  $('#busca').oninput = (ev) => desenhar(ev.target.value);
  $('#copiar-lembrete').onclick = () => copiar(lembrete, 'Lembrete copiado!');
  const f = $('#f-tema');
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const linha = await garantirSegunda(data, d);
      await api('PUT', `admin/eventos/${linha.id}`, dadosForm(f));
      toast('Salvo'); rotear();
    } catch (err) { toast(err.message); }
  };
  $('#nova-pessoa').onclick = () => abrirSheet(`
    <h2>Nova pessoa</h2>
    <form id="f-np" class="pilha">
      <label class="campo"><span>Nome</span><input name="nome" required></label>
      <label class="campo"><span>WhatsApp</span><input name="telefone" inputmode="tel"></label>
      <button class="btn bloco">Salvar e marcar presença</button>
    </form>`, (s) => {
    const fp = $('#f-np', s);
    const rascunho = rascunhoFormulario(fp, 'presenca-proposito-' + data);
    fp.onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        const c = await rascunho.enviar(() => api('POST', 'admin/contatos', { ...dadosForm(fp), origem: 'proposito' }));
        d.contatos.push(c); await alternar(c);
      } catch (err) { toast(err.message); }
    };
  });
}

// ----- Consultoria: em breve, só lista de interessadas -----
async function painelConsultoria() {
  const lista = await api('GET', 'admin/interesses');
  app.innerHTML = `
    ${avisoDemo()}
    <a class="voltar" href="#/admin">${ic('voltar')}Início</a>
    <section class="hero">
      <div style="display:flex;justify-content:center;margin-bottom:12px">${seloArea('consultoria', true)}</div>
      <span class="tag ouro">Em breve</span>
      <h1 style="margin-top:8px">Consultoria</h1>
      <p class="bio">Espaço reservado para o acompanhamento individual que você está preparando. Por enquanto, anote aqui quem demonstrou interesse, para avisar quando abrir.</p>
    </section>
    <section class="secao">
      <div class="secao-titulo"><h2>Interessadas · ${lista.length}</h2><button class="btn mini" id="add-int">${ic('mais')}Anotar</button></div>
      <div class="lista">${lista.length ? lista.map((i) => `
        <div class="item"><div class="corpo" data-int="${i.id}"><strong>${esc(i.nome)}</strong><small>${esc(i.mensagem || formatarTelefone(i.telefone))}</small></div>
        ${i.telefone ? `<a class="icone-btn zap" target="_blank" rel="noopener" href="${linkZap(i.telefone)}" aria-label="Abrir conversa no WhatsApp">${ic('mensagem')}</a>` : ''}</div>`).join('')
        : '<div class="vazio">Ninguém anotado ainda.</div>'}</div>
    </section>`;
  ligarDemo();
  $('#add-int').onclick = () => formInteresse();
  app.querySelectorAll('[data-int]').forEach((x) => { x.onclick = () => formInteresse(lista.find((i) => i.id == x.dataset.int)); });
}
function formInteresse(i = {}) {
  const novo = !i.id;
  abrirSheet(`
    <h2>${novo ? 'Anotar interessada' : esc(i.nome)}</h2>
    <form id="f-int" class="pilha">
      <label class="campo"><span>Nome</span><input name="nome" required value="${esc(i.nome || '')}"></label>
      <label class="campo"><span>WhatsApp</span><input name="telefone" inputmode="tel" value="${esc(formatarTelefone(i.telefone))}"></label>
      <label class="campo"><span>O que ela busca</span><textarea name="mensagem">${esc(i.mensagem || '')}</textarea></label>
      <button class="btn bloco">Salvar</button>
      ${novo ? '' : '<button type="button" class="btn perigo bloco" id="apagar">Apagar</button>'}
    </form>`, (s) => {
    const f = $('#f-int', s);
    const rascunho = rascunhoFormulario(f, 'interesse', i.id);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      try {
        await rascunho.enviar(() => novo ? api('POST', 'admin/interesses', { ...dadosForm(f), produto: 'consultoria' })
          : api('PUT', `admin/interesses/${i.id}`, dadosForm(f)));
        fecharSheet(); toast('Salvo'); rotear();
      } catch (err) { toast(err.message); }
    };
    $('#apagar', s)?.addEventListener('click', async () => {
      if (!(await confirmar('Apagar esta anotação?'))) return;
      await api('DELETE', `admin/interesses/${i.id}`); fecharSheet(); rotear();
    });
  });
}

// ================= roteador =================
let telaDesenhada = null; // redesenhar a mesma tela (depois de salvar algo) mantém a rolagem
async function rotear() {
  depoisDaFolha = null;
  fecharSheet();
  fecharTour();
  const mesmaTela = location.hash === telaDesenhada;
  const rolagem = scrollY;
  telaDesenhada = location.hash;
  if (!/^#\/admin\/calendario/.test(location.hash)) calendarioVoltaParaAgenda = false;

  app.classList.remove('com-abas');
  const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b, c] = partes;
  try {
    if (!PARTE_PUBLICA && ['c', 'e', 'consultoria'].includes(a || '')) { location.hash = '#/admin'; return; }
    if (!a) {
      if (PARTE_PUBLICA) await telaInicio();
      else { location.hash = '#/admin'; return; }
    }
    else if (a === 'c') await telaComunidade(b);
    else if (a === 'e') await telaEvento(b);
    else if (a === 'consultoria') telaConsultoria();
    else if (a === 'dev') {
      if (!sessaoDev()) { location.hash = '#/admin'; return; }
      await painelDesenvolvedor();
    }
    else if (a === 'admin') {
      if (!token.get()) return telaLogin();
      if (!b) await painelAreas();
      else if (b === 'area') { definirArea(c); await painelInicio(); }
      else if (b === 'proposito') await (c ? painelPropositoDia(c) : painelProposito());
      else if (b === 'consultoria') await painelConsultoria();
      else if (b === 'agenda') await painelAgenda();
      else if (b === 'calendario') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(c) && isoLocal(dataObj(c)) === c) {
          diaCalendario = c;
          history.replaceState(history.state, '', '#/admin/calendario');
        }
        if (!calendarioVoltaParaAgenda) definirArea(null);
        await painelCalendario();
      }
      else if (b === 'contatos') await painelContatos();
      else if (b === 'locais') await painelLocais();
      else if (b === 'financeiro') await painelFinanceiro();
      else if (b === 'evento') await painelInscritas(c);
      else telaNaoEncontrada();
    } else telaNaoEncontrada();
  } catch (err) {
    app.innerHTML = `<div class="card vazio"><h3>Não foi possível carregar</h3><p>${esc(err.message)}</p>
      <button class="btn secao" onclick="location.reload()">Tentar de novo</button></div>`;
  }
  scrollTo(0, mesmaTela ? rolagem : 0);
}

async function acompanharAtualizacao() {
  const workers = navigator.serviceWorker;
  let tinhaControlador = Boolean(workers.controller);
  workers.addEventListener('controllerchange', () => {
    if (!workers.controller) return;
    if (tinhaControlador) location.reload();
    tinhaControlador = true;
  });

  const registro = await workers.register('sw.js', { updateViaCache: 'none' });
  let aviso;
  function mostrarAviso() {
    if (aviso || !registro.active || !registro.waiting) return;
    aviso = document.createElement('div');
    aviso.className = 'aviso-atualizacao';
    aviso.innerHTML = `<div class="aviso-atualizacao-conteudo">
      <span role="status">Nova versão do app disponível</span>
      <button type="button" class="btn mini sec">${ic('baixar')}Atualizar</button>
    </div>`;
    aviso.querySelector('button').onclick = () => {
      if (!registro.waiting) return;
      tinhaControlador = true;
      registro.waiting.postMessage({ tipo: 'atualizar' });
    };
    app.before(aviso);
  }

  function acompanharInstalacao() {
    registro.installing?.addEventListener('statechange', mostrarAviso);
  }
  registro.addEventListener('updatefound', acompanharInstalacao);
  acompanharInstalacao();
  mostrarAviso();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) registro.update().catch(() => {});
  });
}

addEventListener('hashchange', rotear);
limparRascunhosVencidos();
const conectado = await detectarBackend();
// A abertura (foto + carregando) fica pelo menos 2 segundos na tela ao abrir o app, para dar tempo de ver.
// performance.now() conta desde o início do carregamento da página. Nos testes automáticos não espera.
const ABERTURA_MS = 2000;
if ($('.splash') && !navigator.webdriver) await new Promise((ok) => setTimeout(ok, Math.max(0, ABERTURA_MS - performance.now())));
if (conectado) rotear(); else telaSemConexao();
if (isSecureContext && 'serviceWorker' in navigator) acompanharAtualizacao().catch(() => {});
