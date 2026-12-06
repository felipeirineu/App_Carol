import { COMUNIDADES_IMPORTACAO, normalizarTelefone, TAMANHO_LOTE } from './contatos-importacao.js';
import { CHECKLIST_PADRAO, SEM_CHECKLIST } from './checklist.js';

// Modo demonstração: imita a API usando o armazenamento do próprio aparelho.
// É usado automaticamente quando o app roda sem o backend Cloudflare (ex.: prévia).
const CHAVE = 'carol-demo-v6';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function hoje(mais = 0) {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + mais);
  return iso(d);
}
function segunda(semanas = 0) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7) + 7 * semanas);
  return iso(d);
}

function semente() {
  return {
    seq: 100,
    locais: [
      { id: 1, nome: 'Salão de Eventos (exemplo)', endereco: 'Rua Exemplo, 123', cidade: 'Sua cidade', maps_url: '', capacidade: 80, observacoes: 'Mesas redondas, projetor' },
      { id: 2, nome: 'Café Jardim (exemplo)', endereco: 'Av. das Flores, 45', cidade: 'Sua cidade', maps_url: '', capacidade: 30, observacoes: '' },
    ],
    eventos: [
      { id: 1, slug: 'cafe-mais-perto-de-deus', comunidade: 'mais-perto-de-deus', titulo: 'Café Mais perto de Deus', descricao: 'Uma manhã de palavra, louvor, testemunhos e comunhão entre mulheres. Valor de custo: cobre o café e o espaço.', data: hoje(19), hora: '09:00', local_id: 1, modalidade: 'custo', valor: 60, vagas: 80, link_hotmart: '', pix_chave: 'carol@exemplo.com', publicado: 1 },
      { id: 2, slug: 'encontro-prosperas', comunidade: 'prosperas', titulo: 'Encontro Prósperas', descricao: 'Experiência especial em grupo menor: mentoria, propósito e prosperidade com fé.', data: hoje(33), hora: '15:00', local_id: 2, modalidade: 'especial', valor: 180, vagas: 30, link_hotmart: 'https://hotmart.com/', pix_chave: '', publicado: 1 },
      { id: 3, slug: 'proposito-proximo', comunidade: 'proposito', titulo: 'Mulheres de Propósito', descricao: 'Recomeços: confiar no tempo de Deus (exemplo)', data: segunda(0), hora: '20:00', local_id: null, modalidade: 'custo', valor: 0, vagas: null, link_hotmart: '', pix_chave: '', link_online: 'https://meet.google.com/exemplo', publicado: 0 },
      { id: 5, slug: 'encontro-conexao', comunidade: 'conexao', titulo: 'Encontro Conexão', descricao: 'Encontro do projeto Conexão (exemplo).', data: hoje(26), hora: '19:30', local_id: 2, modalidade: 'especial', valor: 90, vagas: 25, link_hotmart: '', pix_chave: '', publicado: 1 },
      { id: 4, slug: 'proposito-anterior', comunidade: 'proposito', titulo: 'Mulheres de Propósito', descricao: 'Gratidão nos dias comuns (exemplo)', data: segunda(-1), hora: '20:00', local_id: null, modalidade: 'custo', valor: 0, vagas: null, link_hotmart: '', pix_chave: '', link_online: 'https://meet.google.com/exemplo', publicado: 0 },
    ],
    contatos: [
      { id: 1, nome: 'Ana Paula (exemplo)', telefone: '(11) 99999-0001', email: '', instagram: '@anapaula', cidade: '', comunidade: 'mais-perto-de-deus', origem: 'inscricao', observacoes: 'Veio no último café' },
      { id: 2, nome: 'Juliana (exemplo)', telefone: '(11) 99999-0002', email: '', instagram: '', cidade: '', comunidade: 'prosperas', origem: 'manual', observacoes: '' },
    ],
    inscricoes: [
      { id: 1, evento_id: 1, contato_id: 1, nome: 'Ana Paula (exemplo)', telefone: '(11) 99999-0001', status: 'pago', forma: 'pix', valor: 60, criado_em: hoje(-2) },
      { id: 2, evento_id: 2, contato_id: 2, nome: 'Juliana (exemplo)', telefone: '(11) 99999-0002', status: 'pendente', forma: '', valor: 180, criado_em: hoje(-1) },
      { id: 3, evento_id: 4, contato_id: 1, nome: 'Ana Paula (exemplo)', telefone: '(11) 99999-0001', status: 'confirmado', forma: '', valor: 0, criado_em: segunda(-1) },
      { id: 4, evento_id: 4, contato_id: 2, nome: 'Juliana (exemplo)', telefone: '(11) 99999-0002', status: 'confirmado', forma: '', valor: 0, criado_em: segunda(-1) },
    ],
    lancamentos: [
      { id: 1, evento_id: 1, tipo: 'despesa', descricao: 'Buffet do café (exemplo)', valor: 1500, data: hoje(-3) },
      { id: 2, evento_id: 1, tipo: 'despesa', descricao: 'Decoração (exemplo)', valor: 300, data: hoje(-3) },
    ],
    // Checklist de exemplo: o Café já tem alguns itens feitos.
    evento_tarefas: [1, 2, 5].flatMap((ev) => CHECKLIST_PADRAO.map((titulo, i) => ({
      id: 10000 + ev * 100 + i, evento_id: ev, titulo, ordem: i + 1, feito: ev === 1 && i < 3 ? 1 : 0 }))),
    anotacoes: [
      { id: 10100, data: hoje(), hora: null, titulo: 'Revisar os próximos encontros (exemplo)', texto: null, lembrete_minutos: null, criado_em: hoje() },
      { id: 10101, data: hoje(3), hora: '14:00', titulo: 'Conferir materiais (exemplo)', texto: 'Ver o que falta separar.', lembrete_minutos: 60, criado_em: hoje() },
    ],
    interesses: [
      { id: 1, produto: 'consultoria', nome: 'Fernanda (exemplo)', telefone: '(11) 99999-0003', mensagem: 'Quer organizar a vida financeira da família', criado_em: hoje(-4) },
    ],
  };
}

function ler() {
  try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && s.eventos) return { evento_tarefas: [], anotacoes: [], ...s }; } catch (e) { /* sem storage */ }
  return semente();
}
let memoria = null;
function banco() { if (!memoria) memoria = ler(); return memoria; }
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(memoria)); } catch (e) { /* ok */ } }

function comLocal(db, e) {
  const l = db.locais.find((x) => x.id == e.local_id) || {};
  const ins = db.inscricoes.filter((i) => i.evento_id == e.id);
  return { ...e, local_nome: l.nome, local_endereco: l.endereco, local_cidade: l.cidade, local_maps_url: l.maps_url,
    inscritas: ins.filter((i) => i.status !== 'cancelado').length,
    pendentes: ins.filter((i) => i.status === 'pendente').length, pagas: ins.filter((i) => i.status === 'pago').length,
    tarefas_total: (db.evento_tarefas || []).filter((t) => t.evento_id == e.id).length,
    tarefas_feitas: (db.evento_tarefas || []).filter((t) => t.evento_id == e.id && Number(t.feito) === 1).length };
}
const porData = (a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''));
function slugify(t, d) {
  return `${t}-${(d || '').slice(5).replace('-', '')}`.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function falha(msg) { const e = new Error(msg); throw e; }

export function resetDemo() { memoria = semente(); salvar(); }

export async function demoApi(metodo, caminho, corpo = {}, sessao) {
  const db = banco();
  const [rota, consulta = ''] = caminho.replace(/^\/api\//, '').split('?');
  const [area, rec, id] = rota.split('/');
  const busca = new URLSearchParams(consulta);
  if (area === 'login') {
    const papel = corpo.senha === 'dev' ? 'dev' : 'carol';
    return { token: `demo.${papel}`, papel };
  }

  if (area === 'dev') {
    if (sessao !== 'demo.dev') falha('Acesso restrito.');
    if (rec === 'revogar-sessoes' && metodo === 'POST') return { ok: true };
    if (rec === 'estado') return { hora_servidor: null };
    const tabelas = ['locais', 'eventos', 'contatos', 'inscricoes', 'lancamentos', 'interesses', 'evento_tarefas', 'anotacoes'];
    if (rec === 'copia') {
      if (busca.size === 0) return { tabelas, ultima_migracao: null };
      const tabela = busca.get('tabela');
      if (!tabelas.includes(tabela)) falha('Tabela da cópia não encontrada.');
      const cursor = busca.get('depois_de');
      const limite = Number(busca.get('limite') ?? 500);
      const registros = db[tabela].filter((r) => cursor === null || r.id > Number(cursor))
        .sort((a, b) => a.id - b.id).slice(0, limite);
      return { registros, proximo_cursor: registros.length === limite ? registros.at(-1).id : null };
    }
    if (rec === 'tabelas') {
      return Object.fromEntries(tabelas.map(
        (nome) => [nome, db[nome].reduce((maior, item) => Math.max(maior, item.id), 0)],
      ));
    }
    falha('Rota não encontrada.');
  }

  if (area === 'public') {
    // Na demonstração a agenda do site fica desligada (como em produção até o Felipe ligar).
    if (rec === 'agenda' && !id) return { ativa: false, sitekey: null };
    if (rec === 'eventos' && !id) return db.eventos.filter((e) => e.publicado && e.data >= hoje(-1)).sort(porData).map((e) => comLocal(db, e));
    if (rec === 'eventos') { const e = db.eventos.find((x) => x.slug === id && x.publicado); return e ? comLocal(db, e) : falha('Evento não encontrado.'); }
    if (rec === 'inscricoes') {
      const ev = db.eventos.find((x) => x.slug === corpo.slug);
      if (!ev) falha('Evento não encontrado.');
      if (!corpo.nome || !corpo.telefone) falha('Informe nome e WhatsApp.');
      if (ev.vagas && comLocal(db, ev).inscritas >= ev.vagas) falha('As vagas deste evento esgotaram.');
      let c = db.contatos.find((x) => x.telefone === corpo.telefone);
      if (!c) { c = { id: ++db.seq, nome: corpo.nome, telefone: corpo.telefone, comunidade: ev.comunidade, origem: 'inscricao' }; db.contatos.push(c); }
      const i = { id: ++db.seq, evento_id: ev.id, contato_id: c.id, nome: corpo.nome, telefone: corpo.telefone, status: Number(ev.valor) > 0 ? 'pendente' : 'confirmado', forma: '', valor: ev.valor || 0, criado_em: hoje() };
      db.inscricoes.push(i); salvar();
      return { inscricao: i, pagamento: { link_hotmart: ev.link_hotmart, pix_chave: ev.pix_chave, valor: ev.valor } };
    }
    if (rec === 'interesses') {
      if (!corpo.nome) falha('Informe seu nome.');
      db.interesses.push({ id: ++db.seq, produto: corpo.produto || 'consultoria', nome: corpo.nome, telefone: corpo.telefone, mensagem: corpo.mensagem, criado_em: hoje() });
      salvar(); return { ok: true };
    }
  }

  if (area === 'admin') {
    if (rec === 'interesses' && id === 'total' && metodo === 'GET') return { total: db.interesses.length };
    if (rec === 'contatos' && id === 'importar') {
      if (metodo !== 'POST') falha('Método não suportado.');
      const { contatos, comunidade = null } = corpo;
      if (!Array.isArray(contatos) || !contatos.length || contatos.length > TAMANHO_LOTE) falha('Lote inválido.');
      if (comunidade !== null && !COMUNIDADES_IMPORTACAO.includes(comunidade)) falha('Comunidade inválida.');
      const telefones = new Set(db.contatos.map((c) => normalizarTelefone(c.telefone)).filter(Boolean));
      const chaves = new Set(db.contatos.map((c) => c.importacao_id).filter(Boolean));
      let importados = 0;
      for (const { nome, telefone, email, chave } of contatos) {
        const normalizado = normalizarTelefone(telefone);
        if ((normalizado && telefones.has(normalizado)) || (chave && chaves.has(chave))) continue;
        db.contatos.push({ id: ++db.seq, nome, telefone: normalizado || null, email: email || null, comunidade,
          criado_em: hoje(), origem: 'importacao', importacao_id: chave || null });
        if (normalizado) telefones.add(normalizado);
        if (chave) chaves.add(chave);
        importados++;
      }
      salvar();
      return { importados, repetidos: contatos.length - importados };
    }
    if (rec === 'resumo') {
      const soma = (arr) => arr.reduce((s, x) => s + Number(x.valor || 0), 0);
      const ano = busca.get('ano') || String(new Date().getFullYear());
      return {
        eventos: [...db.eventos].filter((e) => (e.comunidade !== 'proposito' || Number(e.especial)) && e.data.startsWith(ano)).sort(porData).reverse().map((e) => {
          const ins = db.inscricoes.filter((i) => i.evento_id == e.id);
          const lan = db.lancamentos.filter((l) => l.evento_id == e.id);
          return { id: e.id, titulo: e.titulo, data: e.data, comunidade: e.comunidade, vagas: e.vagas, valor: e.valor,
            inscritas: ins.filter((i) => i.status !== 'cancelado').length, pagas: ins.filter((i) => i.status === 'pago').length,
            pendentes: ins.filter((i) => i.status === 'pendente').length,
            receita_inscricoes: soma(ins.filter((i) => i.status === 'pago')), outras_receitas: soma(lan.filter((l) => l.tipo === 'receita')),
            despesas: soma(lan.filter((l) => l.tipo === 'despesa')) };
        }),
      };
    }
    const lista = db[rec];
    if (!lista) falha('Rota não encontrada.');
    if (metodo === 'GET') {
      if (rec === 'eventos' && id) { const e = lista.find((x) => x.id == id); return e ? comLocal(db, e) : falha('Evento não encontrado.'); }
      if (rec === 'eventos') {
        const desde = busca.get('desde') || hoje(-60), ate = busca.get('ate') || '9999-12-31';
        return lista.filter((e) => e.data >= desde && e.data <= ate).sort(porData).map((e) => comLocal(db, e));
      }
      if (rec === 'inscricoes') {
        if (!busca.get('evento_id')) falha('Informe o evento (evento_id).');
        return lista.filter((i) => i.evento_id == busca.get('evento_id')).reverse();
      }
      if (rec === 'anotacoes') {
        const desde = busca.get('desde');
        const ate = busca.get('ate');
        const dias = (Date.parse(ate) - Date.parse(desde)) / 86_400_000;
        if (id || !(dias >= 0 && dias < 62)) falha('Informe desde e ate com uma janela de até 62 dias.');
        return lista.filter((a) => a.data >= desde && a.data <= ate)
          .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')) || a.id - b.id);
      }
      if (rec === 'evento_tarefas') {
        if (!busca.get('evento_id')) falha('Informe o evento (evento_id).');
        return lista.filter((t) => t.evento_id == busca.get('evento_id')).sort((a, b) => a.ordem - b.ordem || a.id - b.id);
      }
      if (rec === 'lancamentos') {
        const ev = busca.get('evento_id'), ano = busca.get('ano') || String(new Date().getFullYear());
        return lista.filter((l) => (ev ? l.evento_id == ev : (l.data || '').startsWith(ano)))
          .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
      }
      if (rec === 'contatos') return [...lista].sort((a, b) => a.nome.localeCompare(b.nome));
      return [...lista].reverse();
    }
    if (metodo === 'DELETE') {
      db[rec] = lista.filter((x) => x.id != id);
      if (rec === 'eventos') db.evento_tarefas = db.evento_tarefas.filter((t) => t.evento_id != id);
      salvar(); return { ok: true };
    }
    const dados = { ...corpo };
    if (rec === 'eventos' && !dados.slug && dados.titulo && metodo === 'POST') {
      let s = slugify(dados.titulo, dados.data), b = s, n = 2;
      while (lista.some((e) => e.slug === s)) s = `${b}-${n++}`;
      dados.slug = s;
    }
    if (metodo === 'POST') {
      const novo = { id: ++db.seq, criado_em: hoje(), ...(rec === 'evento_tarefas' ? { feito: 0, ordem: 0 } : {}), ...dados };
      lista.push(novo);
      if (rec === 'eventos' && (Number(novo.especial) || !SEM_CHECKLIST.includes(novo.comunidade))) {
        CHECKLIST_PADRAO.forEach((titulo, i) => db.evento_tarefas.push({ id: ++db.seq, evento_id: novo.id, titulo, ordem: i + 1, feito: 0 }));
      }
      salvar(); return novo;
    }
    if (metodo === 'PUT') { const x = lista.find((y) => y.id == id); if (!x) falha('Registro não encontrado.'); Object.assign(x, dados); salvar(); return x; }
  }
  falha('Rota não encontrada.');
}
