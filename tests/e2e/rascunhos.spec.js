import { expect, test } from '@playwright/test';

const chaveEvento = 'carol-rascunho:demo-evento-prosperas:novo';
const tituloNovo = 'Encontro Prósperas';

async function entrar(page) {
  await page.goto('/app/#/admin');
  await page.getByLabel('Senha', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('button', { name: 'Amém' }).click();
}

async function agenda(page) {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Prósperas' }).click();
  await page.locator('.abas a', { hasText: 'Agenda' }).click();
}

const ler = (page, chave) => page.evaluate((id) => JSON.parse(localStorage.getItem(id)), chave);

for (const colorScheme of ['light', 'dark']) {
  test.describe(`Rascunhos (${colorScheme})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
    });

    test('restaura evento novo, descarta e limpa depois de salvar', async ({ page }) => {
      await agenda(page);
      const abrir = page.locator('#novo-ev');
      const folha = page.getByRole('dialog');
      const nome = folha.getByLabel('Nome do evento');
      const continuar = folha.getByRole('button', { name: 'Continuar', exact: true });
      await abrir.click();
      await expect(continuar).toHaveCount(0);
      expect(await ler(page, chaveEvento)).toBeNull();

      // Campos ocultos ficam fora mesmo se receberem eventos programáticos.
      await folha.locator('[name=publicado]').evaluate((campo) => {
        campo.checked = false;
        campo.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await nome.fill('Café (rascunho de teste)');
      await folha.getByLabel('Data', { exact: true }).fill('2030-03-10');
      await folha.getByRole('button', { name: 'Cancelar' }).click();
      await expect(page.locator('#toast')).toHaveText('Rascunho guardado');
      expect((await ler(page, chaveEvento)).campos).toEqual([
        ['titulo', null, 'Café (rascunho de teste)'], ['data', null, '2030-03-10'],
      ]);

      await abrir.click();
      await expect(folha.locator('.rascunho-aviso')).toContainText('Você tinha um rascunho');
      await expect(nome).toHaveValue(tituloNovo);
      await continuar.click();
      await expect(nome).toHaveValue('Café (rascunho de teste)');
      await expect(folha.getByLabel('Data', { exact: true })).toHaveValue('2030-03-10');
      await expect(folha.locator('[name=publicado]')).toBeChecked();

      await folha.getByRole('button', { name: 'Cancelar' }).click();
      await abrir.click();
      await folha.getByRole('button', { name: 'Descartar' }).click();
      expect(await ler(page, chaveEvento)).toBeNull();
      await expect(nome).toHaveValue(tituloNovo);

      await nome.fill('Café salvo (exemplo)');
      await folha.getByLabel('Data', { exact: true }).fill('2030-03-10');
      await expect.poll(() => ler(page, chaveEvento)).not.toBeNull();
      await folha.getByRole('button', { name: 'Criar evento' }).click();
      await expect(folha.getByRole('heading', { name: 'Convite do evento' })).toBeVisible();
      expect(await ler(page, chaveEvento)).toBeNull();
      await folha.getByRole('button', { name: 'Cancelar', exact: true }).click();
      await abrir.click();
      await expect(continuar).toHaveCount(0);
    });

    test('separa rascunhos de anotações por ID e guarda ao voltar', async ({ page }) => {
      await entrar(page);
      await page.getByRole('link', { name: 'Calendário' }).click();
      const itens = page.locator('#calendario-itens');
      const nota = itens.getByRole('button', { name: /Revisar os próximos encontros/ });
      const folha = page.getByRole('dialog');
      await nota.click();
      await folha.getByLabel('Título').fill('Título novo (exemplo)');
      await folha.getByLabel('Lembrete').selectOption('60');
      await page.goBack();
      await expect(folha).toHaveCount(0);

      await page.locator('[data-dia="2026-06-18"]').click();
      await itens.getByRole('button', { name: /Conferir materiais/ }).click();
      await expect(folha.getByRole('button', { name: 'Continuar' })).toHaveCount(0);
      await expect(folha.getByLabel('Título')).toHaveValue('Conferir materiais (exemplo)');
      await folha.getByRole('button', { name: 'Cancelar' }).click();

      await page.locator('[data-dia="2026-06-15"]').click();
      await nota.click();
      await folha.getByRole('button', { name: 'Continuar' }).click();
      await expect(folha.getByLabel('Título')).toHaveValue('Título novo (exemplo)');
      await expect(folha.getByLabel('Lembrete')).toHaveValue('60');
      await folha.getByRole('button', { name: 'Salvar' }).click();
      await expect(itens.getByRole('button', { name: /Título novo/ })).toBeVisible();
      expect(await ler(page, 'carol-rascunho:demo-anotacao:10100')).toBeNull();
    });

    test('preserva os campos ao recarregar sem aguardar o temporizador', async ({ page }) => {
      await agenda(page);
      await page.locator('#novo-ev').click();
      const recarga = page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() });
      await page.locator('#f-ev [name=titulo]').evaluate((campo) => {
        campo.value = 'Evento após recarregar (exemplo)';
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        location.reload();
      });
      await recarga;
      await page.locator('#novo-ev').click();
      const folha = page.getByRole('dialog');
      await folha.getByRole('button', { name: 'Continuar' }).click();
      await expect(folha.getByLabel('Nome do evento')).toHaveValue('Evento após recarregar (exemplo)');
    });
  });
}

test('apaga rascunho com sete dias e mantém chaves de outras funções', async ({ page }) => {
  await page.addInitScript((chave) => {
    localStorage.setItem(chave, JSON.stringify({ guardadoEm: Date.now() - 7 * 86_400_000, campos: [['titulo', null, 'Vencido']] }));
    localStorage.setItem('outra-chave', 'exemplo');
  }, chaveEvento);
  await agenda(page);
  await page.locator('#novo-ev').click();
  await expect(page.getByRole('button', { name: 'Continuar' })).toHaveCount(0);
  expect(await ler(page, chaveEvento)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('outra-chave'))).toBe('exemplo');
});

test('deixa criar evento quando o armazenamento do rascunho falha', async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (chave, dado) {
      if (chave.startsWith('carol-rascunho:')) throw new DOMException('Sem espaço', 'QuotaExceededError');
      setItem.call(this, chave, dado);
    };
  });
  await agenda(page);
  await page.locator('#novo-ev').click();
  const folha = page.getByRole('dialog');
  await folha.getByLabel('Nome do evento').fill('Evento sem rascunho (exemplo)');
  await folha.getByLabel('Data', { exact: true }).fill('2030-03-10');
  await folha.getByRole('button', { name: 'Criar evento' }).click();
  await expect(folha.getByRole('heading', { name: 'Convite do evento' })).toBeVisible();
  expect(await ler(page, chaveEvento)).toBeNull();
});

test('guarda um rascunho ao tocar fora da folha', async ({ page }) => {
  await agenda(page);
  await page.locator('#novo-ev').click();
  const folha = page.getByRole('dialog');
  await folha.getByLabel('Nome do evento').fill('Evento antes de fechar (exemplo)');
  await page.locator('.fundo-sheet').click({ position: { x: 8, y: 8 } });
  await expect(folha).toHaveCount(0);
  await expect(page.locator('#toast')).toHaveText('Rascunho guardado');
  expect(await ler(page, chaveEvento)).not.toBeNull();
});

test('sair da conta apaga os rascunhos do aparelho', async ({ page }) => {
  await page.goto('/app/#/admin');
  await page.getByLabel('Senha', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('button', { name: 'Amém' }).click();
  await page.evaluate(() => localStorage.setItem('carol-rascunho:demo-contato:novo', JSON.stringify({ guardadoEm: Date.now(), campos: [['nome', null, 'Teste (exemplo)']] })));
  // Com rascunho guardado, sair pede confirmação; cancelar mantém a sessão e o rascunho.
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('heading', { name: 'Sair apaga o rascunho guardado neste aparelho. Sair mesmo assim?' })).toBeVisible();
  await page.locator('#nao').click();
  await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('carol-rascunho:')).length)).toBe(1);
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('button', { name: 'Sim, sair' }).click();
  await expect(page.getByLabel('Senha', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('carol-rascunho:')).length)).toBe(0);
});
