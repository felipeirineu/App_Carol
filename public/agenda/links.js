const CHAVE = 'carol-minhas-inscricoes';
const TOKEN = /^[A-Za-z0-9_-]{22}$/;
let memoria = [];
let gravacaoDisponivel = true;

export function linkPessoal(valor) {
  if (typeof valor !== 'string' || !valor) return null;
  try {
    const url = new URL(valor, location.origin);
    const token = url.searchParams.get('t');
    return url.origin === location.origin && url.pathname === '/agenda/minha/' && TOKEN.test(token || '') ? token : null;
  } catch { return null; }
}

export function linksGuardados() {
  if (!gravacaoDisponivel) return memoria;
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(lista)) memoria = lista.filter((i) => TOKEN.test(i?.token || ''));
  } catch { /* preserva a sessão atual */ }
  return memoria;
}

function guardar(lista) {
  memoria = lista;
  try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch { gravacaoDisponivel = false; }
}

export function guardarLink(token, id, slug) {
  const lista = linksGuardados();
  const anterior = lista.find((i) => i.token === token);
  const outros = lista.filter((i) => i.token !== token && (!id || i.id !== id));
  guardar([{ token, id: id ?? anterior?.id, slug: slug ?? anterior?.slug }, ...outros].slice(0, 100));
}

// Inscrição já feita neste aparelho para o evento (pelo slug), para avisar antes de inscrever de novo.
export function inscricaoNoEvento(slug) {
  return linksGuardados().find((i) => i.slug === slug) || null;
}

export function esquecerLink(token) {
  guardar(linksGuardados().filter((i) => i.token !== token));
}

export function iniciarPwa() {
  if ('serviceWorker' in navigator && isSecureContext) {
    return navigator.serviceWorker.register('/agenda/sw.js', { scope: '/agenda/' }).catch(() => null);
  }
}
