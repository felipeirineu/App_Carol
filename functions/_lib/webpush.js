// Web Push (RFC 8291 aes128gcm + VAPID RFC 8292) só com WebCrypto, sem dependências externas.
// Adaptado de @block65/webcrypto-web-push 2.0.0 (licença MIT). Fica no repositório porque a publicação
// do Pages não instala pacotes do npm: o site e o agendador usam este mesmo arquivo.
const texto = (s) => new TextEncoder().encode(s);
const deBase64 = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const paraBase64Url = (v) => btoa(String.fromCharCode(...new Uint8Array(v instanceof ArrayBuffer ? v : v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength))))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function garantir(condicao, mensagem) { if (!condicao) throw new Error(mensagem); }

const TAMANHO_REGISTRO = 4096;
const CABECALHO = 21 + 65;
const MAX_TEXTO = TAMANHO_REGISTRO - CABECALHO - 17;

function hmac(chave) {
  const k = crypto.subtle.importKey('raw', chave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return async (dados) => new Uint8Array(await crypto.subtle.sign('HMAC', await k, dados));
}
async function hkdf(sal, ikm) {
  const prk = await hmac(sal)(ikm);
  const expandir = hmac(prk);
  return async (info, tamanho) => {
    let anterior = new Uint8Array(0);
    const saida = [];
    for (let i = 0; saida.length < tamanho; i++) {
      anterior = await expandir(new Uint8Array([...anterior, ...info, i + 1]));
      saida.push(...anterior);
    }
    return new Uint8Array(saida.slice(0, tamanho));
  };
}

export async function cifrarNotificacao(assinatura, conteudo) {
  garantir(conteudo.byteLength <= MAX_TEXTO, 'Notificação grande demais.');
  const clientePublica = deBase64(assinatura.keys.p256dh);
  const segredoAuth = deBase64(assinatura.keys.auth);
  garantir(clientePublica.byteLength === 65 && clientePublica[0] === 4, 'Chave p256dh inválida.');
  garantir(segredoAuth.byteLength === 16, 'Segredo auth inválido.');
  const chaveCliente = await crypto.subtle.importKey('raw', clientePublica, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const localPublica = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const compartilhado = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: chaveCliente }, local.privateKey, 256));
  const infoChave = new Uint8Array([...texto('WebPush: info\0'), ...clientePublica, ...localPublica]);
  const ikm = await (await hkdf(segredoAuth, compartilhado))(infoChave, 32);
  const derivar = await hkdf(sal, ikm);
  const cek = await derivar(texto('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await derivar(texto('Content-Encoding: nonce\0'), 12);
  const chaveAes = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM', length: 128 }, false, ['encrypt']);
  // Sem enchimento extra: o corpo fica do tamanho da mensagem (o serviço da Apple aceita no máximo 4 KB).
  const preenchido = new Uint8Array(conteudo.byteLength + 1);
  preenchido.set(conteudo);
  preenchido[conteudo.byteLength] = 2;
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, chaveAes, preenchido));
  const tamanho = new Uint8Array(4);
  new DataView(tamanho.buffer).setUint32(0, TAMANHO_REGISTRO);
  return new Uint8Array([...sal, ...tamanho, localPublica.byteLength, ...localPublica, ...cifrado]);
}

export async function cabecalhosVapid(assinatura, vapid) {
  garantir(vapid.subject && vapid.privateKey && vapid.publicKey, 'Chaves VAPID incompletas.');
  const destino = new URL(assinatura.endpoint);
  garantir(destino.protocol === 'https:', 'Endereço de notificação inválido.');
  const publica = deBase64(vapid.publicKey);
  const chave = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256', x: paraBase64Url(publica.slice(1, 33)), y: paraBase64Url(publica.slice(33, 65)), d: vapid.privateKey,
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const parte = (obj) => paraBase64Url(texto(JSON.stringify(obj)));
  const dados = parte({ typ: 'JWT', alg: 'ES256' }) + '.' + parte({
    iat: Math.floor(Date.now() / 1000), aud: destino.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: vapid.subject,
  });
  const assinaturaJwt = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, texto(dados));
  return { authorization: `vapid t=${dados}.${paraBase64Url(assinaturaJwt)}, k=${vapid.publicKey}` };
}

export async function buildPushPayload(mensagem, assinatura, vapid) {
  const headers = await cabecalhosVapid(assinatura, vapid);
  const dados = typeof mensagem.data === 'string' || typeof mensagem.data === 'number' ? String(mensagem.data) : JSON.stringify(mensagem.data);
  const body = await cifrarNotificacao(assinatura, texto(dados));
  return {
    headers: { ...headers, ttl: String(mensagem.options?.ttl || 60), 'content-encoding': 'aes128gcm',
      'content-length': String(body.byteLength), 'content-type': 'application/octet-stream' },
    method: 'post',
    body,
  };
}
