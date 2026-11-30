import { createECDH } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { unstable_readConfig } from 'wrangler';
import { chavePublicaPush } from '../functions/_lib/push.js';

const [config, segredos] = process.argv.slice(2);
const { D1_DATABASE_ID, PUSH_ORIGEM, VAPID_PUBLICA, VAPID_PRIVADA } = process.env;

try {
  const banco = unstable_readConfig({ config: 'wrangler.toml' }).d1_databases.find(({ binding }) => binding === 'DB');
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(D1_DATABASE_ID || '')
    || banco?.database_name !== 'app-carol' || banco.database_id !== D1_DATABASE_ID) {
    throw new Error('O D1 deve ser o mesmo banco app-carol configurado para o Pages no main.');
  }
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(PUSH_ORIGEM || '')) throw new Error('Configure a origem HTTPS do Pages, sem caminhos.');
  if (!chavePublicaPush(VAPID_PUBLICA) || !/^[A-Za-z0-9_-]{43}$/.test(VAPID_PRIVADA || '')) {
    throw new Error('Confira o formato das duas chaves VAPID.');
  }
  const curva = createECDH('prime256v1');
  try { curva.setPrivateKey(Buffer.from(VAPID_PRIVADA, 'base64url')); }
  catch { throw new Error('A chave VAPID privada é inválida.'); }
  if (curva.getPublicKey('base64url') !== VAPID_PUBLICA) throw new Error('As chaves VAPID precisam ser do mesmo par.');
  const modelo = await readFile('agendador/wrangler.toml', 'utf8');
  await writeFile(config, modelo.replace('COLOQUE-AQUI-O-ID-DO-D1', D1_DATABASE_ID));
  await writeFile(segredos, JSON.stringify({ VAPID_PUBLICA, VAPID_PRIVADA }), { mode: 0o600 });
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
