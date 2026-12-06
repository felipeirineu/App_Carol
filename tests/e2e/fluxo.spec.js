// Fluxo principal da área da Carol, no modo demonstração.
import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { CHECKLIST_PADRAO } from '../../public/app/js/checklist.js';

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.erros = erros;
});
test.afterEach(async ({ page }) => { expect(page.erros, 'erros de JavaScript na página').toEqual([]); });

async function entrar(page, senha = 'demo') {
  await page.goto('/app/#/admin');
  await page.getByLabel('Senha', { exact: true }).fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
  // Palavra do dia aparece no primeiro acesso do dia
  await expect(page.locator('.palavra .frase')).toBeVisible();
  await page.getByRole('button', { name: 'Amém' }).click();
  await expect(page.locator('.palavra')).toHaveCount(0);
}

test('primeiro acesso vai direto ao login (sem tela de presente)', async ({ page }) => {
  await page.goto('/app/');
  await expect(page.getByRole('heading', { name: 'Parabéns, Carol!' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
});

test('as 4 áreas aparecem depois do login', async ({ page }) => {
  await entrar(page);
  for (const nome of ['Mais perto de Deus', 'Prósperas', 'Conexão', 'Mulheres de Propósito', 'Consultoria']) {
    await expect(page.locator('a.area h3', { hasText: nome })).toBeVisible();
  }
});

test('área filtra a agenda e cria evento com convite', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await expect(page.locator('.card h3', { hasText: 'Encontro Prósperas' })).toBeVisible();
  await expect(page.locator('.card h3', { hasText: 'Café Mais perto de Deus' })).toHaveCount(0);
  await page.locator('#novo-ev').click();
  await page.locator('#f-ev input[name=data]').fill('2030-03-10');
  await page.locator('#f-ev input[name=valor]').fill('150');
  await page.locator('#f-ev button:not([type])').click();
  await expect(page.getByRole('heading', { name: 'Convite do evento' })).toBeVisible();
  await expect(page.locator('.sheet .pix')).toContainText('R$ 150,00');
  // "voltar" do celular fecha o convite e mantém a agenda na tela
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Convite do evento' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible();
});

test('Mulheres de Propósito: evento especial com prazo de pagamento e local novo sem perder o formulário', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mulheres de Propósito' }).click();
  await page.locator('#novo-especial').click();
  const f = page.locator('#f-ev');
  await expect(f.locator('select[name=comunidade]')).toHaveValue('proposito');
  await f.locator('input[name=titulo]').fill('Encerramento do ano (exemplo)');
  await f.locator('input[name=data]').fill('2030-12-12');
  await f.locator('input[name=valor]').fill('80');
  await f.locator('input[name=pagamento_ate]').fill('2030-12-10');
  await f.locator('select[name=local_id]').selectOption('novo');
  await expect(page.locator('#novo-local')).toBeVisible();
  // Criar o evento com "novo local" aberto pede para salvar o local antes.
  await f.locator('button:not([type])').click();
  await expect(page.locator('#novo-local')).toBeVisible();
  await page.locator('#nl-nome').fill('Salão de teste (exemplo)');
  await page.locator('#nl-salvar').click();
  await expect(page.locator('#novo-local')).toBeHidden();
  await expect(f.locator('select[name=local_id] option:checked')).toHaveText('Salão de teste (exemplo)');
  await expect(f.locator('input[name=titulo]')).toHaveValue('Encerramento do ano (exemplo)');
  await expect(f.locator('input[name=valor]')).toHaveValue('80,00');
  await f.locator('button:not([type])').click();
  await expect(page.getByRole('heading', { name: 'Convite do evento' })).toBeVisible();
  await expect(page.locator('.sheet .pix')).toContainText('R$ 80,00 · Pagamento até 10/12');
  await expect(page.locator('.sheet .pix')).toContainText('Salão de teste (exemplo)');
  await page.goBack();
  await expect(page.locator('.card h3', { hasText: 'Encerramento do ano (exemplo)' })).toBeVisible();
  // Também aparece na Agenda geral e o local novo ficou na lista de locais.
  await page.goto('/app/#/admin/agenda');
  await expect(page.locator('.card h3', { hasText: 'Encerramento do ano (exemplo)' })).toBeVisible();
  await page.goto('/app/#/admin/locais');
  await expect(page.getByText('Salão de teste (exemplo)')).toBeVisible();
});

test('Mulheres de Propósito: tema e presença', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mulheres de Propósito' }).click();
  await page.locator('.lista a.item').nth(1).click();
  await page.locator('#f-tema input[name=descricao]').fill('Tema de teste');
  await page.locator('#f-tema button').click();
  await expect(page.locator('.pix')).toContainText('Tema: Tema de teste');
  await page.locator('[data-pres]').first().click();
  await expect(page.locator('[data-pres].verde')).toHaveCount(1);
});

test('Consultoria: anotar interessada', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Consultoria' }).click();
  await page.locator('#add-int').click();
  await page.locator('#f-int input[name=nome]').fill('Pessoa de teste');
  await page.locator('#f-int button:not([type])').click();
  await expect(page.locator('[data-int]', { hasText: 'Pessoa de teste' })).toBeVisible();
});

test('Palavra do dia: uma vez por dia e reabre pelo cartão', async ({ page }) => {
  await entrar(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
  await expect(page.locator('.palavra')).toHaveCount(0);
  await page.locator('#abrir-palavra').click();
  await expect(page.locator('.palavra cite')).toContainText(':');
});

for (const colorScheme of ['light', 'dark']) {
  test(`Financeiro exporta a área e o ano selecionados (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
    await entrar(page);
    await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
    await page.getByRole('link', { name: 'Financeiro', exact: true }).click();

    await page.getByRole('button', { name: 'Novo lançamento geral' }).click();
    await page.getByLabel('Valor (R$)').fill('12,50');
    await page.getByLabel('Descrição').fill('Gasto de teste; "extra"');
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(page.getByText('Gasto de teste; "extra"')).toBeVisible();

    const botao = page.getByRole('button', { name: 'Exportar planilha' });
    await expect(botao).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent('download'), botao.click()]);
    expect(download.suggestedFilename()).toBe('financeiro-mais-perto-de-deus-2026.csv');
    const arquivo = await readFile(await download.path());
    expect([...arquivo.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const cabecalho = 'Tipo;Data;Descrição;Área;Inscrições pagas;Receita de inscrições;Outras entradas;Custos;Resultado';
    expect(arquivo.subarray(3).toString('utf8').split('\r\n')).toEqual([
      cabecalho,
      '"Evento";"2026-07-04";"Café Mais perto de Deus";"Mais perto de Deus";"1";"60,00";"0,00";"1800,00";"-1740,00"',
      '"Saída geral";"2026-06-15";"Gasto de teste; ""extra""";"Todas as áreas";"";"";"";"12,50";"-12,50"',
    ]);

    await page.getByRole('button', { name: 'Ano anterior' }).click();
    await expect(page.getByText('2025', { exact: true })).toBeVisible();
    const [anterior] = await Promise.all([page.waitForEvent('download'), botao.click()]);
    expect(anterior.suggestedFilename()).toBe('financeiro-mais-perto-de-deus-2025.csv');
    expect((await readFile(await anterior.path(), 'utf8')).slice(1)).toBe(cabecalho);
  });
}

test('Financeiro: abre no ano do próximo evento e o "a receber" é do ano escolhido', async ({ page }) => {
  // Em 1º de dezembro, o encontro Prósperas (hoje + 33 dias) cai no ano seguinte.
  await page.clock.setFixedTime(new Date(2026, 11, 1, 12));
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await expect(page.locator('button.stat', { hasText: 'Pagamentos pendentes' }).locator('b')).toHaveText('1');
  await page.getByRole('link', { name: 'Financeiro', exact: true }).click();
  await expect(page.locator('.seletor-ano strong')).toHaveText('2027');
  await expect(page.getByRole('heading', { name: 'Encontro Prósperas' })).toBeVisible();
  const aReceber = page.locator('#ver-pendentes');
  await expect(aReceber).toContainText('R$ 180,00');
  await expect(aReceber).toContainText('1 inscrição');
  await expect(aReceber).toContainText('A receber em 2027');
  // Voltando para 2026: sem evento nesse ano, o app aponta o próximo em vez de mandar criar um.
  await page.getByRole('button', { name: 'Ano anterior' }).click();
  await expect(page.locator('.seletor-ano strong')).toHaveText('2026');
  await expect(page.getByText('Nenhum evento em 2026.')).toBeVisible();
  await expect(aReceber).toContainText('R$ 0,00');
  await page.getByRole('button', { name: /Ver 2027/ }).click();
  await expect(page.locator('.seletor-ano strong')).toHaveText('2027');
});

test('Financeiro: valores em reais não quebram linha no iPhone', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.getByRole('link', { name: 'Financeiro', exact: true }).click();
  const valores = page.locator('.stats.dinheiro .stat b');
  await expect(valores).toHaveCount(4);
  for (const valor of await valores.all()) {
    const altura = (await valor.boundingBox()).height;
    const linha = await valor.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    expect(altura, await valor.textContent()).toBeLessThan(linha * 1.5);
  }
});

test('Conexão é um projeto com agenda própria', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Conexão' }).click();
  await expect(page.locator('.chip-area')).toHaveText('Conexão');
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await expect(page.locator('.card h3', { hasText: 'Encontro Conexão' })).toBeVisible();
  await expect(page.locator('.card h3', { hasText: 'Encontro Prósperas' })).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark']) {
  test(`Carol não vê nem abre a área do desenvolvedor (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await entrar(page);
    const entrada = page.getByRole('link', { name: 'Desenvolvedor' });
    await expect(entrada).toHaveCount(0);
    await page.evaluate(() => { location.hash = '#/dev'; });
    await expect(page).toHaveURL(/#\/admin$/);
    await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
    await expect(entrada).toHaveCount(0);
  });

  test(`desenvolvedor confirma a saída em todos os aparelhos (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await entrar(page, 'dev');
    await expect(page.locator('a.area', { hasText: 'Consultoria' })).toContainText(/interessada/);
    await page.getByRole('link', { name: 'Desenvolvedor' }).click();
    await page.getByRole('button', { name: 'Sair de todos os aparelhos' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Sair de todos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('carol-token'))).toBeNull();
  });

  test(`desenvolvedor acessa diagnóstico e Palavras do dia (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await entrar(page, 'dev');
    await page.getByRole('link', { name: 'Desenvolvedor' }).click();
    await expect(page).toHaveURL(/#\/dev$/);
    await expect(page.getByRole('heading', { name: 'Desenvolvedor' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tamanho aproximado das tabelas' })).toBeVisible();
    await expect(page.getByText('Modo demonstração', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Limpar memória das consultas' }).click();
    await expect(page.locator('#toast')).toContainText('Memória das consultas limpa.');
    await page.getByRole('button', { name: 'Navegar pelas Palavras do dia' }).click();
    const folha = page.getByRole('dialog');
    await expect(folha.getByText(/^Palavra 1 de \d+$/)).toBeVisible();
    await folha.getByRole('button', { name: 'Próxima' }).click();
    await expect(folha.getByText(/^Palavra 2 de \d+$/)).toBeVisible();
    await folha.getByRole('button', { name: 'Fechar' }).click();
    await page.getByRole('link', { name: 'Início', exact: true }).click();
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Desenvolvedor' })).toHaveCount(0);
  });
}

for (const colorScheme of ['light', 'dark']) {
  test(`desenvolvedor baixa a cópia de segurança (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
    await entrar(page, 'dev');
    await page.getByRole('link', { name: 'Desenvolvedor' }).click();
    const botao = page.getByRole('button', { name: 'Baixar cópia de segurança' });
    await expect(botao).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent('download'), botao.click()]);
    expect(download.suggestedFilename()).toBe('app-carol-copia-2026-06-15.json');
    const copia = JSON.parse(await readFile(await download.path(), 'utf8'));
    expect(copia.ultima_migracao).toBeNull();
    expect(Object.keys(copia.tabelas).sort()).toEqual(
      ['anotacoes', 'contatos', 'evento_tarefas', 'eventos', 'inscricoes', 'interesses', 'lancamentos', 'locais'],
    );
    expect(copia.tabelas.contatos[0].nome).toContain('(exemplo)');
    await expect(page.getByRole('status').filter({ hasText: 'Cópia pronta' })).toHaveText(/^Cópia pronta · \d+ registros$/);
  });
}

test('Palavra do dia mostra a sigla BLIVRE e a atribuição da tradução', async ({ page }) => {
  await page.goto('/app/#/admin');
  await page.getByLabel('Senha', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.locator('.palavra cite')).toContainText('BLIVRE');
  await page.getByRole('button', { name: 'Sobre a tradução' }).click();
  await expect(page.locator('.atribuicao')).toContainText('Creative Commons Atribuição 3.0 Brasil');
});

const arquivosContatos = [
  {
    nome: 'lista.vcf',
    mimeType: 'text/vcard',
    texto: [
      'BEGIN:VCARD', 'VERSION:3.0', 'FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Jo=C3=',
      '=A3o Sintético (exemplo)', 'TEL;TYPE=CELL:+55 (00) 90000-0001',
      'EMAIL:joao@example.invalid', 'PHOTO;ENCODING=b:AAAB', ' AAAB', 'END:VCARD',
      'BEGIN:VCARD', 'VERSION:4.0', 'FN:Já cadastrada (exemplo)', 'item1.TEL;VALUE=uri:tel:+55-11-99999-0001', 'END:VCARD',
      'BEGIN:VCARD', 'VERSION:4.0', 'N:Sintética;Isabel;;;', 'EMAIL:isabel@example.invalid', 'END:VCARD',
    ].join('\r\n'),
    salvo: 'João Sintético (exemplo)',
  },
  {
    nome: 'lista.csv',
    mimeType: 'text/csv',
    texto: '\uFEFFNome;Sobrenome;Telefone 1 - Valor;E-mail 1 - Valor\r\n"Ana; ""Bia""";Sintética (exemplo);(00) 90000-0002;ana@example.invalid\r\nJá cadastrada (exemplo);;5511999990001;\r\nIsabel;Sintética;;isabel@example.invalid',
    salvo: 'Ana; "Bia" Sintética (exemplo)',
  },
];
for (const colorScheme of ['light', 'dark']) {
  for (const arquivo of arquivosContatos) {
    test('importa ' + arquivo.nome + ' com prévia (' + colorScheme + ')', async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await entrar(page);
      await page.locator('a.area', { hasText: 'Prósperas' }).click();
      await page.getByRole('link', { name: 'Contatos', exact: true }).last().click();
      await page.getByRole('button', { name: 'Importar contatos' }).click();
      const folha = page.getByRole('dialog');
      await folha.getByLabel('Arquivo vCard ou CSV').setInputFiles({
        name: arquivo.nome, mimeType: arquivo.mimeType, buffer: Buffer.from(arquivo.texto),
      });
      const salvo = folha.getByRole('checkbox', { name: arquivo.salvo });
      await expect(salvo).toBeChecked();
      const repetido = folha.getByRole('checkbox', { name: /Já cadastrada/ });
      await expect(repetido).toBeDisabled();
      await expect(repetido).not.toBeChecked();
      const busca = folha.getByLabel('Buscar por nome na prévia');
      await busca.fill('isabel');
      await expect(salvo).toHaveCount(0);
      await folha.getByRole('checkbox', { name: /Isabel/ }).uncheck();
      await busca.clear();
      await expect(salvo).toBeChecked();

      const contatoSalvo = page.locator('#lista-ct [data-ct]').filter({ hasText: arquivo.salvo });
      await expect(contatoSalvo).toHaveCount(0);
      await folha.getByLabel('Comunidade').selectOption('prosperas');
      await folha.getByRole('button', { name: 'Confirmar importação' }).click();
      await expect(folha).toHaveCount(0);
      await expect(contatoSalvo).toBeVisible();
      await expect(contatoSalvo).toContainText('Prósperas');
      await expect(contatoSalvo).toContainText(arquivo.nome.endsWith('.vcf') ? '(00) 90000-0001' : '(00) 90000-0002');
      await expect(page.locator('#lista-ct').getByText('Isabel Sintética')).toHaveCount(0);
    });
  }
}

test('limita a prévia e oferece o seletor nativo quando disponível', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'contacts', {
      value: { select: async () => [{ name: ['Pessoa do seletor (exemplo)'], email: ['seletor@example.invalid'] }] },
    });
  });
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.getByRole('link', { name: 'Contatos', exact: true }).last().click();
  await page.getByRole('button', { name: 'Importar contatos' }).click();
  const folha = page.getByRole('dialog');
  const texto = ['Nome', ...Array.from({ length: 2001 }, (_, i) => 'Contato sintético ' + i)].join('\n');
  await folha.getByLabel('Arquivo vCard ou CSV').setInputFiles({
    name: 'limite.csv', mimeType: 'text/csv', buffer: Buffer.from(texto),
  });
  await expect(folha.getByRole('status')).toContainText('Escolha até 2.000 contatos por importação.');
  await expect(folha.getByRole('button', { name: 'Confirmar importação' })).toHaveCount(0);
  await folha.getByRole('button', { name: 'Escolher dos contatos' }).click();
  await expect(folha.getByRole('checkbox', { name: /Pessoa do seletor/ })).toBeChecked();
});

test('checklist do evento: marcar, acrescentar e apagar itens', async ({ page }) => {
  const N = CHECKLIST_PADRAO.length;
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  const cartao = page.locator('.card', { hasText: 'Café Mais perto de Deus' });
  await expect(cartao.locator('.tag', { hasText: 'Checklist' })).toHaveText(`Checklist 3/${N}`);
  await cartao.getByRole('link', { name: 'Detalhes' }).click();
  await expect(page.getByRole('heading', { name: `Checklist · 3/${N}` })).toBeVisible();
  // O checklist vem recolhido numa linha, abaixo das participantes.
  const abrir = page.getByRole('button', { name: `Checklist · 3/${N}` });
  await expect(abrir).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: 'Brindes e lembrancinhas' })).toBeHidden();
  await abrir.click();
  await expect(abrir).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Brindes e lembrancinhas' }).click();
  await expect(page.getByRole('heading', { name: `Checklist · 4/${N}` })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Brindes e lembrancinhas' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Editar', exact: true }).first().click();
  await page.getByLabel('Novo item do checklist').fill('Comprar flores');
  await page.getByRole('button', { name: 'Acrescentar' }).click();
  await expect(page.getByRole('heading', { name: `Checklist · 4/${N + 1}` })).toBeVisible();
  await page.getByRole('button', { name: 'Apagar Comprar flores' }).click();
  await expect(page.getByRole('heading', { name: `Checklist · 4/${N}` })).toBeVisible();
});

test('voltar do celular fecha a folha aberta sem sair da tela', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible();
  await page.locator('#novo-ev').click();
  await expect(page.getByRole('heading', { name: 'Novo evento' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Novo evento' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/admin\/agenda$/);
  // fechar pelo fundo e depois voltar: volta para a tela anterior normalmente
  await page.locator('#novo-ev').click();
  await page.locator('.fundo-sheet').click({ position: { x: 10, y: 10 } });
  await expect(page.getByRole('heading', { name: 'Novo evento' })).toHaveCount(0);
  await page.goBack();
  await expect(page).not.toHaveURL(/#\/admin\/agenda$/);
});

test('campos lado a lado não cortam o texto no iPhone', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await page.locator('#novo-ev').click();
  const tipo = page.locator('select[name=modalidade]');
  await expect(tipo.locator('option:checked')).toHaveText('Valor de custo');
  const cabe = await tipo.evaluate((el) => {
    const medida = document.createElement('span');
    medida.style.cssText = `font:${getComputedStyle(el).font};position:absolute;visibility:hidden;white-space:nowrap`;
    medida.textContent = 'Experiência especial';
    document.body.append(medida);
    const largura = medida.offsetWidth; medida.remove();
    return largura + 52 <= el.clientWidth; // texto + recuo + seta
  });
  expect(cabe).toBe(true);
});

for (const colorScheme of ['light', 'dark']) {
  test(`calendário mostra compromissos e permite editar anotações (${colorScheme})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme });
    await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
    await entrar(page);
    await page.getByRole('link', { name: 'Calendário' }).click();
    await expect(page.getByRole('heading', { name: 'Calendário' })).toBeVisible();
    const dia = (iso) => page.locator(`[data-dia="${iso}"]`);
    const itens = page.locator('#calendario-itens');
    await expect(dia('2026-06-15')).toHaveAttribute('aria-current', 'date');
    await expect(dia('2026-06-15').locator('[data-tipo="anotacao"]')).toBeVisible();
    await expect(dia('2026-06-15').locator('[data-tipo="proposito"]')).toHaveCount(1);
    await expect(dia('2026-06-08').locator('[data-tipo="proposito"]')).toBeVisible();
    await expect(dia('2026-06-22').locator('[data-tipo="proposito"]')).toBeVisible();
    await expect(itens.getByRole('link', { name: /Mulheres de Propósito/ })).toHaveAttribute('href', '#/admin/proposito/2026-06-15');

    await dia('2026-06-16').click();
    await page.getByRole('button', { name: 'Nova anotação', exact: true }).click();
    const folha = page.getByRole('dialog');
    await folha.getByRole('button', { name: 'Salvar' }).click();
    await expect(folha.getByLabel('Título')).toBeVisible();
    await folha.getByLabel('Título').fill('Separar materiais de teste');
    await folha.getByLabel('Hora (opcional)').fill('10:15');
    await folha.getByLabel('Texto (opcional)').fill('Itens de teste');
    await folha.getByLabel('Lembrete').selectOption('60');
    await folha.getByRole('button', { name: 'Salvar' }).click();

    const nota = itens.getByRole('button', { name: /Separar materiais de teste/ });
    await expect(nota).toContainText('10:15');
    await expect(dia('2026-06-16').locator('[data-tipo="anotacao"]')).toBeVisible();
    await nota.click();
    await expect(folha.getByLabel('Lembrete')).toHaveValue('60');
    await folha.getByLabel('Título').fill('Materiais separados');
    await folha.getByLabel('Lembrete').selectOption('0');
    await folha.getByRole('button', { name: 'Salvar' }).click();
    await itens.getByRole('button', { name: /Materiais separados/ }).click();
    await expect(folha.getByLabel('Lembrete')).toHaveValue('0');
    await folha.getByRole('button', { name: 'Apagar anotação' }).click();
    await folha.getByRole('button', { name: 'Sim, apagar' }).click();
    await expect(itens.getByText('Nada marcado para este dia.')).toBeVisible();
    await expect(dia('2026-06-16').locator('[data-tipo="anotacao"]')).toHaveCount(0);

    await page.getByRole('button', { name: 'Mês anterior' }).click();
    await expect(page.getByRole('heading', { name: 'Maio de 2026', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Próximo mês' }).click();
    await expect(page.getByRole('heading', { name: 'Junho de 2026', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Próximo mês' }).click();
    await expect(page.getByRole('heading', { name: 'Julho de 2026', exact: true })).toBeVisible();
    await expect(dia('2026-07-04').locator('[data-tipo="mais-perto-de-deus"]')).toBeVisible();
    await expect(dia('2026-07-11').locator('[data-tipo="conexao"]')).toBeVisible();
    await expect(dia('2026-07-18').locator('[data-tipo="prosperas"]')).toBeVisible();
    await dia('2026-07-04').click();
    await itens.getByRole('link', { name: /Café Mais perto de Deus/ }).click();
    await expect(page).toHaveURL(/#\/admin\/evento\/1$/);
    await expect(page.getByRole('heading', { name: 'Café Mais perto de Deus' })).toBeVisible();
  });
}

test('folha aberta trava a rolagem da tela de trás e fecha pelo X', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible();
  await page.evaluate(() => { document.querySelector('#app').style.minHeight = '3000px'; scrollTo(0, 200); });
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(200);
  const antes = 200;
  await page.locator('#novo-ev').evaluate((b) => b.click()); // sem rolar até o botão
  const folha = page.getByRole('dialog');
  await expect(folha.getByRole('heading', { name: 'Novo evento' })).toBeVisible();
  await page.evaluate(() => scrollBy(0, 600)); // tentativa de rolar a página por trás (roda do mouse não existe no WebKit móvel)
  await page.waitForTimeout(150);
  const fundo = await page.evaluate(() => ({ fixo: getComputedStyle(document.body).position, topo: document.body.getBoundingClientRect().top }));
  expect(fundo.fixo).toBe('fixed');
  expect(Math.round(fundo.topo)).toBe(-antes); // continua parada onde estava
  await folha.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.body).position)).not.toBe('fixed');
  expect(await page.evaluate(() => scrollY)).toBe(antes);
});

test('botão de tema alterna claro e escuro e lembra a escolha', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await entrar(page);
  const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const claro = await fundo();
  await page.getByRole('button', { name: 'Alternar modo claro e escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await fundo()).not.toBe(claro);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Alternar modo claro e escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('cards de pagamentos do início da área abrem a lista por evento', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.getByRole('button', { name: /Pagamentos pendentes/ }).click();
  const folha = page.getByRole('dialog');
  await expect(folha.getByRole('heading', { name: 'Pagamentos pendentes' })).toBeVisible();
  const evento = folha.locator('a.item').first();
  await expect(evento).toBeVisible();
  await evento.click();
  await expect(page).toHaveURL(/#\/admin\/evento\/\d+$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await page.getByRole('button', { name: /Pagamentos recebidos/ }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Pagamentos recebidos' })).toBeVisible();
});

test('marcar item do checklist não rola a tela e vale para qualquer item', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await entrar(page);
  await page.goto('/app/#/admin/evento/2');
  const titulo = page.getByRole('heading', { name: /^Checklist · / });
  await expect(titulo).toBeVisible();
  await page.locator('#abrir-checklist').click();
  const itens = page.locator('[data-tarefa]');
  const total = await itens.count();
  expect(total).toBeGreaterThan(10);
  for (const n of [0, total - 1]) {
    const item = itens.nth(n);
    // centraliza o item (inteiro na tela) para o clique não precisar rolar; espera a rolagem suave parar
    await item.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction(() => new Promise((ok) => { const y = scrollY; setTimeout(() => ok(scrollY === y), 150); }));
    const antes = await page.evaluate(() => scrollY);
    await item.click();
    await expect(item).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => scrollY)).toBe(antes);
  }
  await expect(titulo).toHaveText(`Checklist · 2/${total}`);
  await page.reload();
  await expect(page.getByRole('heading', { name: `Checklist · 2/${total}` })).toBeVisible();
  await page.locator('#abrir-checklist').click();
  await expect(page.locator('[data-tarefa]').first()).toHaveAttribute('aria-pressed', 'true');
});

test('links do WhatsApp usam o endereço direto e preservam emojis', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.goto('/app/#/admin/evento/2');
  const zap = page.locator('a.zap').first();
  const href = await zap.getAttribute('href');
  expect(href).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?phone=55\d+&text=/);
  expect(new URL(href).searchParams.get('text')).toContain('💛');
  const convite = await page.evaluate(() => [...document.querySelectorAll('a[href*="whatsapp"]')].every((a) => !a.href.includes('wa.me')));
  expect(convite).toBe(true);
});

test('tela do evento: quando e onde no topo, participantes antes do checklist e um só voltar', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.goto('/app/#/admin/evento/1');
  await expect(page.locator('.info-evento')).toContainText('09:00');
  await expect(page.locator('.info-evento')).toContainText('Salão de Eventos (exemplo)');
  const voltar = page.locator('a.voltar');
  await expect(voltar).toHaveCount(1);
  await expect(voltar).toHaveText('Agenda');
  const ordem = await page.evaluate(() => {
    const p = document.getElementById('participantes-titulo');
    const c = document.getElementById('checklist');
    return Boolean(p.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(ordem).toBe(true);
  // Tocar na participante abre a ficha dela (agora é um botão de verdade).
  await page.getByRole('button', { name: /Ana Paula \(exemplo\)/ }).click();
  await expect(page.getByRole('heading', { name: 'Ana Paula (exemplo)' })).toBeVisible();
  // O telefone aparece no formato do Brasil.
  await expect(page.getByRole('dialog').getByLabel('WhatsApp')).toHaveValue(/^\(\d{2}\) \d{4,5}-\d{4}$/);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // A seta (>) da linha abre a mesma ficha.
  await page.locator('.participantes .seta-toque').first().click();
  await expect(page.getByRole('dialog').getByRole('heading')).toBeVisible();
});

test('formulário de evento: salvar sempre à vista, pagamento recolhido e sem opção da parte pública', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.locator('#novo-ev').click();
  const folha = page.getByRole('dialog');
  await expect(folha.getByRole('button', { name: 'Criar evento' })).toBeInViewport();
  await expect(folha.getByRole('group', { name: 'Quando e onde' })).toBeVisible();
  await expect(folha.getByRole('option', { name: 'Experiência especial' })).toHaveCount(1);
  await expect(folha.getByLabel('Chave Pix')).toBeHidden();
  await folha.getByText('Pagamento por Pix ou Hotmart').click();
  await expect(folha.getByLabel('Chave Pix')).toBeVisible();
  await expect(folha.getByText('Aparecer na agenda do site')).toBeHidden(); // agenda do site desligada
});

test('card Inscritas rola até Participantes sem trocar de tela', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await entrar(page);
  await page.goto('/app/#/admin/evento/2');
  const titulo = page.getByRole('heading', { name: 'Participantes' });
  await expect(titulo).toBeVisible();
  await page.getByRole('link', { name: /Inscritas/ }).click();
  // As participantes vêm logo abaixo dos números: o toque só traz a lista para a tela.
  await expect(titulo).toBeInViewport();
  await expect(page).toHaveURL(/#\/admin\/evento\/2$/);
});

test('voltar de dentro de uma área (depois de abrir e fechar folhas) volta para Áreas', async ({ page }) => {
  await entrar(page);
  await page.locator('#abrir-palavra').click();
  await page.getByRole('button', { name: 'Amém' }).click();
  await page.locator('a.area', { hasText: 'Consultoria' }).click();
  await page.getByRole('button', { name: /Anotar/ }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('heading', { name: 'Consultoria' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
  await expect(page).toHaveURL(/#\/admin$/);
});

test('foto da Carol aparece sem piscar as iniciais; sem foto, mostra CV', async ({ page }) => {
  await entrar(page);
  const avatar = page.locator('.avatar').first();
  await expect(avatar.locator('img')).toHaveClass(/pronta/);
  await expect(avatar.locator('.iniciais')).toBeHidden();
});

test.describe('sem a foto', () => {
  test.use({ serviceWorkers: 'block' });
  test('mostra as iniciais CV quando a foto não carrega', async ({ page }) => {
    await page.route('**/assets/carol.jpg', (r) => r.abort());
    await entrar(page);
    await expect(page.locator('.avatar').first().locator('.iniciais')).toBeVisible();
  });
});

test('ver eventos mais antigos troca o botão por um aviso do resultado', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Mais perto de Deus' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await page.getByRole('button', { name: 'Ver eventos mais antigos' }).click();
  await expect(page.getByRole('button', { name: 'Ver eventos mais antigos' })).toHaveCount(0);
  await expect(page.locator('#aviso-antigos')).toHaveText(/Não há eventos mais antigos\.|Mais \d+ eventos? antigos? em "Já aconteceram"\./);
});

test('agenda tem atalho para o calendário, que volta para a agenda da mesma área', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await page.getByRole('link', { name: 'Calendário' }).click();
  await expect(page.getByRole('heading', { name: 'Calendário' })).toBeVisible();
  await page.getByRole('link', { name: 'Agenda' }).click();
  await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible();
  await expect(page.locator('.chip-area')).toHaveText('Prósperas');
  const cabe = await page.locator('.topo-painel').evaluate((el) => el.scrollWidth <= el.clientWidth);
  expect(cabe).toBe(true);
});

test('dentro de outra página (prévia), o seletor de contatos não aparece e explica o motivo', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'contacts', { value: { select: async () => [] } });
  });
  await page.goto('/app/');
  await page.evaluate(() => { document.body.innerHTML = '<iframe src="/app/#/admin" style="width:390px;height:800px"></iframe>'; });
  const f = page.frameLocator('iframe');
  await f.getByLabel('Senha', { exact: true }).fill('demo');
  await f.getByRole('button', { name: 'Entrar' }).click();
  await f.getByRole('button', { name: 'Amém' }).click();
  await f.locator('a.area', { hasText: 'Prósperas' }).click();
  await f.getByRole('link', { name: 'Contatos', exact: true }).last().click();
  await f.getByRole('button', { name: 'Importar contatos' }).click();
  await expect(f.getByRole('button', { name: 'Escolher dos contatos' })).toHaveCount(0);
  await expect(f.getByText('Nesta prévia o botão "Escolher dos contatos" não aparece')).toBeVisible();
});

test('login: mostrar/ocultar a senha e ajuda para quem esqueceu', async ({ page }) => {
  await page.goto('/app/#/admin');
  const senha = page.getByLabel('Senha', { exact: true });
  await senha.fill('segredo-teste');
  await expect(senha).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(senha).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Ocultar senha' }).click();
  await expect(senha).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Esqueci a senha' }).click();
  await expect(page.getByRole('dialog').getByText('fale com o Felipe', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Entendi' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('primeira entrada: Palavra do dia e depois o tour guiado, que não volta a aparecer', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/#/admin');
  await page.getByLabel('Senha', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('button', { name: 'Amém' }).click();
  const tour = page.locator('#tour');
  await expect(tour.getByRole('heading', { name: 'Bem-vinda ao seu app!' })).toBeVisible();
  for (let i = 0; i < 5; i++) await tour.getByRole('button', { name: 'Próximo' }).click();
  await expect(tour.getByRole('heading', { name: 'Dicas rápidas' })).toBeVisible();
  await tour.getByRole('button', { name: 'Começar' }).click();
  await expect(tour).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.locator('#tour')).toHaveCount(0);
  await page.getByRole('button', { name: 'Como usar o app' }).click();
  await expect(tour.getByRole('heading', { name: 'Bem-vinda ao seu app!' })).toBeVisible();
  await tour.getByRole('button', { name: 'Pular' }).click();
  await expect(tour).toHaveCount(0);
});

test('login ensina a instalar quando o app não está instalado', async ({ page }) => {
  await page.goto('/app/');
  await expect(page.getByText('Instale o app no seu celular')).toBeVisible();
  await expect(page.getByText(/Adicionar à (tela inicial|Tela de Início)/).first()).toBeVisible(); // texto muda entre Android e iPhone
});

test('valor 1.200,00 é salvo como mil e duzentos; valor inválido não salva', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
  await page.locator('#novo-ev').click();
  await page.locator('#f-ev input[name=data]').fill('2030-03-10');
  await page.locator('#f-ev input[name=valor]').fill('abc');
  await page.locator('#f-ev button:not([type])').click();
  await expect(page.locator('#toast')).toContainText('Valor inválido');
  await expect(page.getByRole('heading', { name: 'Novo evento' })).toBeVisible();
  // Ao sair do campo, o valor ganha os centavos: 80 vira 80,00.
  await page.locator('#f-ev input[name=valor]').fill('80');
  await page.locator('#f-ev input[name=valor]').blur();
  await expect(page.locator('#f-ev input[name=valor]')).toHaveValue('80,00');
  await page.locator('#f-ev input[name=valor]').fill('1200');
  await page.locator('#f-ev input[name=valor]').blur();
  await expect(page.locator('#f-ev input[name=valor]')).toHaveValue('1.200,00');
  await page.locator('#f-ev button:not([type])').click();
  await expect(page.locator('.sheet .pix')).toContainText(/R\$\s*1\.200,00/);
});

test('no site de verdade, sem conexão com o servidor, não entra no modo demonstração', async ({ page }) => {
  let servidorFora = true;
  await page.route('http://app-carol.pages.dev/**', async (rota) => {
    const caminho = new URL(rota.request().url()).pathname;
    if (caminho === '/api/saude') return servidorFora ? rota.abort() : rota.fulfill({ json: { ok: true } });
    if (caminho.startsWith('/api/')) return rota.fulfill({ status: 401, json: { erro: 'Faça login novamente.' } });
    return rota.fulfill({ response: await page.request.fetch('http://localhost:8765' + caminho) });
  });
  await page.goto('http://app-carol.pages.dev/app/#/admin');
  await expect(page.getByRole('heading', { name: 'Sem conexão' })).toBeVisible();
  await expect(page.getByText('Modo demonstração')).toHaveCount(0);
  servidorFora = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
  await expect(page.getByText('Demonstração: qualquer senha entra.')).toHaveCount(0);
});
