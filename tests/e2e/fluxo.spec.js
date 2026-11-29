// Fluxo principal da área da Carol, no modo demonstração.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.erros = erros;
});
test.afterEach(async ({ page }) => { expect(page.erros, 'erros de JavaScript na página').toEqual([]); });

async function entrar(page) {
  await page.goto('/#/admin');
  await page.getByLabel('Senha').fill('demo');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { name: /Olá, Carol/ })).toBeVisible();
  // Palavra do dia aparece no primeiro acesso do dia
  await expect(page.locator('.palavra .frase')).toBeVisible();
  await page.getByRole('button', { name: 'Amém' }).click();
  await expect(page.locator('.palavra')).toHaveCount(0);
}

test('primeiro acesso mostra o presente e leva ao login', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Parabéns, Carol!' })).toBeVisible();
  await page.getByRole('link', { name: 'Abrir meu app' }).click();
  await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
});

test('as 4 áreas aparecem depois do login', async ({ page }) => {
  await entrar(page);
  for (const nome of ['Mais perto de Deus', 'Prósperas', 'Conexão', 'Consultoria']) {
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
});

test('Conexão: tema e presença', async ({ page }) => {
  await entrar(page);
  await page.locator('a.area', { hasText: 'Conexão' }).click();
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
