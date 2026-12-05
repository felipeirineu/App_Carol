export const LIMITE_IMPORTACAO = 2000;
export const TAMANHO_LOTE = 200;
export const COMUNIDADES_IMPORTACAO = ['mais-perto-de-deus', 'prosperas', 'conexao', 'proposito'];

export function normalizarTelefone(valor) {
  // O iPhone envolve o número copiado de Contatos/WhatsApp em marcas invisíveis de direção do texto.
  const texto = String(valor ?? '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim()
    .replace(/^'?tel:/i, '').replace(/^'(?=\+)/, '').split(';')[0];
  if (!/^[+\d ()./\t\u00a0\u202f-]+$/.test(texto)) return '';
  let digitos = texto.replace(/\D/g, '');
  if (texto.startsWith('00')) digitos = digitos.slice(2);
  else if (!texto.startsWith('+')) {
    // DDD com zero: (011) 99999-8888 ou 015 11 99999-8888 (com código de operadora).
    if (/^0[1-9]/.test(digitos)) {
      if ([13, 14].includes(digitos.length)) digitos = digitos.slice(3); // 0 + operadora + DDD + número
      else if ([11, 12].includes(digitos.length)) digitos = digitos.slice(1); // 0 + DDD + número
    }
    if ([10, 11].includes(digitos.length)) digitos = '55' + digitos;
    else if (digitos.length < 10) return ''; // sem DDD não dá para saber de onde é
  }
  return /^[1-9]\d{7,14}$/.test(digitos) ? '+' + digitos : '';
}

// Para mostrar: celular ou fixo do Brasil como (67) 98800-1234; o banco e o WhatsApp continuam com +5567988001234.
export function formatarTelefone(valor) {
  const m = normalizarTelefone(valor).match(/^\+55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : String(valor ?? '');
}

export function decodificarArquivo(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

function desvincularVCard(valor) {
  return valor.replace(/\\([nN,;\\])/g, (_, c) => /n/i.test(c) ? '\n' : c);
}

function partesDoNome(valor) {
  const partes = [];
  let inicio = 0;
  for (let i = 0; i < valor.length; i++) {
    if (valor[i] === '\\') i++;
    else if (valor[i] === ';') {
      partes.push(valor.slice(inicio, i));
      inicio = i + 1;
    }
  }
  return [...partes, valor.slice(inicio)].map(desvincularVCard);
}

function valorVCard(valor, parametros) {
  if (!/;ENCODING="?QUOTED-PRINTABLE"?(?:;|$)/i.test(parametros)) return valor;
  const charset = parametros.match(/;CHARSET="?([^;"\s]+)/i)?.[1] || 'utf-8';
  return valor.replace(/(?:=[0-9a-f]{2})+/gi, (trecho) => {
    const bytes = Uint8Array.from(trecho.match(/[0-9a-f]{2}/gi), (hex) => parseInt(hex, 16));
    try { return new TextDecoder(charset, { fatal: true }).decode(bytes); }
    catch { return new TextDecoder('windows-1252').decode(bytes); }
  });
}

export function lerVCard(texto) {
  const contatos = [];
  const linhas = texto.split(/\r\n|\n|\r/);
  let contato;
  for (let i = 0; i < linhas.length; i++) {
    let linha = linhas[i];
    const qp = /^[^:]*;ENCODING="?QUOTED-PRINTABLE"?(?:;|:)/i.test(linha);
    while (i + 1 < linhas.length && ((qp && linha.endsWith('=')) || /^[ \t]/.test(linhas[i + 1]))) {
      const seguinte = linhas[++i].replace(/^[ \t]/, '');
      linha = (qp && linha.endsWith('=') ? linha.slice(0, -1) : linha) + seguinte;
    }
    if (/^BEGIN:VCARD$/i.test(linha)) { contato = {}; continue; }
    if (!contato) continue;
    if (/^END:VCARD$/i.test(linha)) {
      contatos.push({ nome: contato.fn || contato.n, telefone: contato.tel, email: contato.email });
      contato = null;
      continue;
    }
    const campo = linha.match(/^(?:[\w-]+\.)?(FN|N|TEL|EMAIL)((?:;[^:]*)?):(.*)$/i);
    if (!campo) continue;
    const [, propriedade, parametros, bruto] = campo;
    const chave = propriedade.toLowerCase();
    if (contato[chave]) continue;
    const valor = valorVCard(bruto, parametros);
    if (chave === 'n') {
      const [sobrenome, nome, outros, prefixo, sufixo] = partesDoNome(valor);
      contato.n = [prefixo, nome, outros, sobrenome, sufixo].filter(Boolean).join(' ');
    } else if (chave === 'tel') {
      contato.tel = normalizarTelefone(desvincularVCard(valor));
    } else {
      const limpo = desvincularVCard(valor).trim();
      contato[chave] = chave === 'email' ? limpo.replace(/^mailto:/i, '') : limpo;
    }
  }
  return contatos;
}

function linhasCsv(texto, separador) {
  const linhas = [];
  let linha = [], campo = '', entreAspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '"' && entreAspas && texto[i + 1] === '"') { campo += '"'; i++; }
    else if (c === '"' && (entreAspas || !campo)) entreAspas = !entreAspas;
    else if (!entreAspas && c === separador) { linha.push(campo); campo = ''; }
    else if (!entreAspas && (c === '\r' || c === '\n')) {
      linhas.push([...linha, campo]);
      linha = [];
      campo = '';
      if (c === '\r' && texto[i + 1] === '\n') i++;
    } else campo += c;
  }
  if (entreAspas) throw new Error('O CSV contém um campo com aspas abertas.');
  return [...linhas, [...linha, campo]].filter((valores) => valores.some((valor) => valor.trim()));
}

const chaveCsv = (valor) => valor.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function lerCsv(texto) {
  const declarado = texto.match(/^\uFEFF?sep=([;,\t])\r?\n/i);
  texto = declarado ? texto.slice(declarado[0].length) : texto.replace(/^\uFEFF/, '');
  const cabecalho = texto.split(/\r\n|\n|\r/, 1)[0].replace(/"(?:[^"]|"")*"/g, '');
  const separador = declarado?.[1] || [',', ';', '\t'].sort((a, b) => cabecalho.split(b).length - cabecalho.split(a).length)[0];
  const [colunas = [], ...linhas] = linhasCsv(texto, separador);
  const chaves = colunas.map(chaveCsv);
  const nome = chaves.findIndex((c) => /^(nome|nomecompleto|name|fullname|displayname)$/.test(c));
  const primeiro = chaves.findIndex((c) => /^(firstname|givenname|primeironome)$/.test(c));
  const meio = chaves.findIndex((c) => /^(middlename|nomedomeio|segundonome)$/.test(c));
  const ultimo = chaves.findIndex((c) => /^(lastname|familyname|sobrenome)$/.test(c));
  const telefones = chaves.map((c, i) => /^(telefone|celular|whatsapp|phone|mobile|mobilephone|phonemobile|telefonecelular|homephone|workphone|telefoneresidencial|telefonecomercial|(phone|telefone)\d+(value|valor))$/.test(c) ? i : -1).filter((i) => i >= 0);
  const emails = chaves.map((c, i) => /^(email|emailaddress|enderecodeemail|email\d*(value|valor|address|endereco)?)$/.test(c) ? i : -1).filter((i) => i >= 0);
  if ([nome, primeiro, meio, ultimo].every((i) => i < 0) && !telefones.length && !emails.length) {
    throw new Error('O CSV precisa ter colunas de nome, telefone ou e-mail.');
  }
  const nomeSeparado = chaves[nome] === 'nome' && primeiro < 0 && (meio >= 0 || ultimo >= 0);
  return linhas.map((linha) => ({
    nome: (!nomeSeparado && linha[nome]?.trim())
      || [nomeSeparado ? nome : primeiro, meio, ultimo].map((i) => linha[i]?.trim()).filter(Boolean).join(' '),
    telefone: telefones.map((i) => normalizarTelefone(linha[i])).find(Boolean),
    email: emails.map((i) => linha[i]?.trim()).find(Boolean),
  }));
}
