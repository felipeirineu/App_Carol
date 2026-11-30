import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';

const [scriptApp, scriptWorker] = await Promise.all([
  readFile(new URL('../../public/app/js/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../../public/app/sw.js', import.meta.url), 'utf8'),
]);
const versaoApp = scriptApp.match(/^const VERSAO_APP = '([^']+)';$/m)?.[1];
const versaoWorker = scriptWorker.match(/^const VERSAO = '([^']+)';$/m)?.[1];

test('app e service worker declaram a mesma versão', () => {
  expect(versaoWorker).toBeTruthy();
  expect(versaoApp).toBe(versaoWorker);
});

for (const colorScheme of ['light', 'dark']) {
  test(`avisa e recarrega quando o service worker é atualizado (${colorScheme})`, async ({ page, baseURL }) => {
    const proximaVersao = `${versaoWorker}-teste`;
    let publicado = scriptWorker;
    const servidor = createServer(async (req, res) => {
      try {
        if (req.url === '/app/sw.js') {
          res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
          res.end(publicado);
          return;
        }
        const origem = await fetch(new URL(req.url, baseURL));
        res.writeHead(origem.status, { 'content-type': origem.headers.get('content-type') || 'text/plain' });
        res.end(Buffer.from(await origem.arrayBuffer()));
      } catch {
        res.writeHead(502).end();
      }
    });
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    try {
      await page.emulateMedia({ colorScheme });
      await page.goto(`http://127.0.0.1:${servidor.address().port}/app/#/admin`);
      await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
      const aviso = page.getByText('Nova versão do app disponível', { exact: true });
      await expect(aviso).toHaveCount(0);
      expect(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type)).toBe('navigate');

      publicado = scriptWorker.replace(`'${versaoWorker}'`, `'${proximaVersao}'`);
      await page.evaluate(async () => {
        const registro = await navigator.serviceWorker.ready;
        await registro.update();
      });
      await expect(aviso).toBeVisible();
      expect(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type)).toBe('navigate');

      const recarga = page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() });
      await page.getByRole('button', { name: 'Atualizar', exact: true }).click();
      await recarga;
      await expect(page.getByRole('heading', { name: 'Área da Carol' })).toBeVisible();
      expect(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type)).toBe('reload');
      await expect(aviso).toHaveCount(0);
      expect(await page.evaluate(() => caches.keys())).toEqual([proximaVersao]);
    } finally {
      servidor.close();
      servidor.closeAllConnections();
    }
  });
}
