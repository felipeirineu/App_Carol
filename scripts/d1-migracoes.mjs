import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unstable_readConfig } from 'wrangler';

const inicial = '0001_inicial.sql';
const confirmacoes = {
  PRE_CHECAGEM: '',
  APLICAR_PENDENTES: 'APLICAR PENDENTES',
  REGISTRAR_INICIAL: 'REGISTRAR 0001',
};
const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const sqlEsquema = `SELECT type, name, sql FROM sqlite_schema
  WHERE type IN ('table', 'index') AND sql IS NOT NULL AND name NOT GLOB 'sqlite_*' AND name <> '_cf_KV'
  ORDER BY type, name`;

function executar(args, opcoes = {}) {
  return execFileSync(process.execPath, [wrangler, ...args, '--config', 'wrangler.toml'], {
    encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, ...opcoes,
  });
}

function sql(alvo, origem) {
  const resultados = JSON.parse(executar(['d1', 'execute', 'DB', ...alvo, '--json', ...origem]));
  if (!resultados.every((resultado) => resultado.success)) throw new Error('A consulta D1 falhou.');
  return resultados[0].results;
}

// O texto guardado pelo SQLite repete o que foi digitado: a 0001 colada no Console (sem comentários, numa
// linha só) e a 0001 do arquivo têm o mesmo esquema com formatação diferente. Compare sem comentários e espaços.
function normalizarSql(texto) {
  return String(texto || '').replace(/--[^\n]*/g, ' ').replace(/\s+/g, ' ')
    .replace(/\s*([(),])\s*/g, '$1').trim().toLowerCase();
}
function comparavel(esquema) {
  return esquema.map(({ type, name, sql: texto }) => ({ type, name, sql: normalizarSql(texto) }))
    .sort((a, b) => (a.type + a.name).localeCompare(b.type + b.name));
}
function diferencas(atual, esperado) {
  const chave = ({ type, name }) => type + ' ' + name;
  const a = new Map(comparavel(atual).map((o) => [chave(o), o.sql]));
  const e = new Map(comparavel(esperado).map((o) => [chave(o), o.sql]));
  return [
    ...[...e.keys()].filter((k) => !a.has(k)).map((k) => 'falta no banco: ' + k),
    ...[...a.keys()].filter((k) => !e.has(k)).map((k) => 'a mais no banco: ' + k),
    ...[...e.keys()].filter((k) => a.has(k) && a.get(k) !== e.get(k)).map((k) => 'definição diferente: ' + k),
  ];
}

function esquemaInicial(arquivoInicial) {
  const pasta = mkdtempSync(resolve(tmpdir(), 'carol-esquema-d1-'));
  const alvo = ['--local', '--persist-to', pasta];
  try {
    sql(alvo, ['--file', arquivoInicial]);
    return sql(alvo, ['--command', sqlEsquema]);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

function principal() {
  const [modo, ambiente, pasta] = process.argv.slice(2);
  if (!Object.hasOwn(confirmacoes, modo)) throw new Error('Modo de migração inválido.');
  if (confirmacoes[modo] && process.env.D1_CONFIRMACAO !== confirmacoes[modo]) {
    throw new Error('A confirmação digitada não corresponde ao modo escolhido.');
  }

  const remoto = ambiente === '--remote';
  if (remoto) {
    if (pasta || process.env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || process.env.GITHUB_REF !== 'refs/heads/main') {
      throw new Error('O banco remoto aceita somente o despacho manual pelo main.');
    }
    const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, D1_DATABASE_ID } = process.env;
    const banco = unstable_readConfig({ config: 'wrangler.toml' }).d1_databases.find(({ binding }) => binding === 'DB');
    // Diz qual item falta, sem nunca mostrar os valores.
    const problemas = [
      !CLOUDFLARE_API_TOKEN && 'D1_API_TOKEN (secret do ambiente d1-producao) está vazio',
      !CLOUDFLARE_ACCOUNT_ID ? 'CLOUDFLARE_ACCOUNT_ID (variable do ambiente d1-producao) está vazio'
        : !/^[0-9a-f]{32}$/i.test(CLOUDFLARE_ACCOUNT_ID) && 'CLOUDFLARE_ACCOUNT_ID não tem o formato de Account ID (32 letras e números)',
      !D1_DATABASE_ID ? 'D1_DATABASE_ID (variable do ambiente d1-producao) está vazio'
        : !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(D1_DATABASE_ID) && 'D1_DATABASE_ID não tem o formato de Database ID',
      D1_DATABASE_ID && (banco?.database_name !== 'app-carol' || banco.database_id !== D1_DATABASE_ID)
        && 'D1_DATABASE_ID é diferente do database_id do app-carol em wrangler.toml',
    ].filter(Boolean);
    if (problemas.length) {
      throw new Error('Confira as variáveis do ambiente e o ID do banco app-carol do binding DB em wrangler.toml:\n- ' + problemas.join('\n- '));
    }
  } else if (ambiente !== '--local' || !pasta) {
    throw new Error('Informe --local seguido do diretório descartável.');
  }

  const alvo = remoto ? ['--remote'] : ['--local', '--persist-to', pasta];
  const diretorio = 'database/migrations';
  const arquivos = readdirSync(diretorio, { withFileTypes: true })
    .filter((entrada) => entrada.isFile() && entrada.name.endsWith('.sql')).map(({ name }) => name).sort();
  if (arquivos[0] !== inicial || arquivos.some((nome) => !/^\d{4}_[a-zA-Z0-9_-]+\.sql$/.test(nome))) {
    throw new Error('Confira os arquivos versionados em database/migrations.');
  }

  // A listagem do Wrangler pode inicializar a tabela de migrações. Consulte
  // o histórico existente diretamente para manter a pré-checagem só leitura.
  const esquema = sql(alvo, ['--command', sqlEsquema]);
  const historicoExiste = esquema.some(({ type, name }) => type === 'table' && name === 'd1_migrations');
  const aplicadas = historicoExiste
    ? sql(alvo, ['--command', 'SELECT name FROM d1_migrations ORDER BY id']).map(({ name }) => name)
    : [];
  console.log('Aplicadas:', aplicadas.join(', ') || '(nenhuma)');
  console.log('Pendentes:', arquivos.filter((nome) => !aplicadas.includes(nome)).join(', ') || '(nenhuma)');
  if (modo === 'PRE_CHECAGEM') return;
  if (aplicadas.some((nome, indice) => nome !== arquivos[indice])) {
    throw new Error('O histórico diverge da ordem dos arquivos. Confira o banco antes de continuar.');
  }

  const esquemaApp = esquema.filter(({ name }) => name !== 'd1_migrations');
  if (modo === 'APLICAR_PENDENTES') {
    if (aplicadas.length === arquivos.length) return;
    if (!aplicadas.length && esquemaApp.length) {
      throw new Error('O banco contém tabelas sem histórico. Confira o esquema e use REGISTRAR_INICIAL quando corresponder à 0001.');
    }
    executar(['d1', 'migrations', 'apply', 'DB', ...alvo], { stdio: 'inherit' });
    return;
  }

  if (aplicadas.includes(inicial)) {
    console.log('A migração inicial já está registrada.');
    return;
  }
  // Monte a referência só no D1 descartável. O alvo recebe apenas o histórico.
  const esperado = esquemaInicial(resolve(diretorio, inicial));
  const divergencias = diferencas(esquemaApp, esperado);
  if (divergencias.length) {
    throw new Error('O esquema existente diverge da migração 0001. Nenhum registro foi alterado.\n- ' + divergencias.join('\n- '));
  }

  sql(alvo, ['--command', `
    CREATE TABLE IF NOT EXISTS d1_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
    );
    INSERT INTO d1_migrations (name) VALUES ('${inicial}') ON CONFLICT(name) DO NOTHING;
  `]);
  console.log(`Registrada no histórico: ${inicial}`);
}

try {
  principal();
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
