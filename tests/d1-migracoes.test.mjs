import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const script = join(raiz, 'scripts/d1-migracoes.mjs');
const wrangler = join(raiz, 'node_modules/wrangler/bin/wrangler.js');

test('valida os três modos em D1 descartável', () => {
  const projeto = mkdtempSync(join(tmpdir(), 'carol-teste-migracoes-'));
  const banco = join(projeto, 'banco');
  const ambiente = { ...process.env, XDG_CONFIG_HOME: projeto, WRANGLER_SEND_METRICS: 'false' };
  delete ambiente.CLOUDFLARE_API_TOKEN;
  delete ambiente.CLOUDFLARE_ACCOUNT_ID;
  delete ambiente.D1_DATABASE_ID;

  function executar(entrada, args, acrescimos = {}, codigo = 0) {
    const r = spawnSync(process.execPath, [entrada, ...args], {
      cwd: projeto, env: { ...ambiente, ...acrescimos }, encoding: 'utf8', timeout: 60_000,
    });
    assert.equal(r.status, codigo, r.error?.message || r.stderr || r.stdout);
    return codigo === 0 ? r.stdout : r.stdout + r.stderr;
  }
  function modo(nome, confirmacao = '', codigo = 0) {
    return executar(script, [nome, '--local', banco], { D1_CONFIRMACAO: confirmacao }, codigo);
  }
  function d1(opcao, valor, destino = banco) {
    return JSON.parse(executar(wrangler,
      ['d1', 'execute', 'DB', '--local', '--persist-to', destino, '--json', opcao, valor]));
  }
  function sql(comando, destino) {
    return d1('--command', comando, destino)[0].results;
  }

  try {
    const arquivo = 'database/migrations/0001_inicial.sql';
    mkdirSync(join(projeto, 'database/migrations'), { recursive: true });
    copyFileSync(join(raiz, 'wrangler.toml'), join(projeto, 'wrangler.toml'));
    copyFileSync(join(raiz, arquivo), join(projeto, arquivo));
    writeFileSync(join(projeto, 'database/migrations/0002_teste.sql'),
      'ALTER TABLE contatos ADD COLUMN campo_teste TEXT;');

    const remotoBloqueado = executar(script, ['PRE_CHECAGEM', '--remote'], {
      GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/teste',
    }, 1);
    assert.match(remotoBloqueado, /somente o despacho manual pelo main/);
    assert.match(modo('PRE_CHECAGEM'), /Pendentes: 0001_inicial\.sql, 0002_teste\.sql/);
    assert.match(modo('REGISTRAR_INICIAL', 'REGISTRAR 0001', 1), /esquema existente diverge[\s\S]*falta no banco: table contatos/);
    assert.deepEqual(sql("SELECT name FROM sqlite_schema WHERE name = 'd1_migrations'"), []);

    // Como no banco real: tabelas criadas colando no Console a versão sem comentários (database/painel).
    d1('--file', join(raiz, 'database/painel/0001_para_colar.sql'));
    sql("INSERT INTO contatos (nome) VALUES ('Contato sintético')");
    assert.match(modo('APLICAR_PENDENTES', 'APLICAR PENDENTES', 1), /tabelas sem histórico/);
    assert.match(modo('REGISTRAR_INICIAL', 'incorreta', 1), /confirmação digitada/);
    assert.match(modo('PRE_CHECAGEM'), /Aplicadas: \(nenhuma\)/);
    assert.deepEqual(sql("SELECT name FROM sqlite_schema WHERE name = 'd1_migrations'"), []);

    assert.match(modo('REGISTRAR_INICIAL', 'REGISTRAR 0001'), /Registrada no histórico: 0001_inicial\.sql/);
    assert.match(modo('REGISTRAR_INICIAL', 'REGISTRAR 0001'), /já está registrada/);
    assert.deepEqual(sql('SELECT name FROM d1_migrations ORDER BY id'), [{ name: '0001_inicial.sql' }]);
    assert.deepEqual(sql('SELECT nome FROM contatos'), [{ nome: 'Contato sintético' }]);
    assert.deepEqual(sql("SELECT name FROM pragma_table_info('contatos') WHERE name = 'campo_teste'"), []);
    assert.match(modo('APLICAR_PENDENTES', '', 1), /confirmação digitada/);
    modo('APLICAR_PENDENTES', 'APLICAR PENDENTES');
    assert.match(modo('PRE_CHECAGEM'), /Pendentes: \(nenhuma\)/);
    assert.deepEqual(sql('SELECT name FROM d1_migrations ORDER BY id'), [
      { name: '0001_inicial.sql' }, { name: '0002_teste.sql' },
    ]);
    assert.deepEqual(sql('SELECT nome, campo_teste FROM contatos'), [{ nome: 'Contato sintético', campo_teste: null }]);
    modo('APLICAR_PENDENTES', 'APLICAR PENDENTES');

    const vazio = join(projeto, 'banco-novo');
    executar(script, ['APLICAR_PENDENTES', '--local', vazio], { D1_CONFIRMACAO: 'APLICAR PENDENTES' });
    assert.deepEqual(sql('SELECT name FROM d1_migrations ORDER BY id', vazio), [
      { name: '0001_inicial.sql' }, { name: '0002_teste.sql' },
    ]);
  } finally {
    rmSync(projeto, { recursive: true, force: true });
  }
});
