import { expect, test } from '@playwright/test';
import { entrarNoPainel, ipDeTeste, jpegDeTeste } from './apoio-telas';

test.use({ extraHTTPHeaders: ipDeTeste(31) });

const PRODUTO = '/admin/produto?id=coleira-dupla-de-polipropileno';

test.describe('o rascunho fica neste navegador', () => {
  test('recarregar a página logo depois de editar não perde a alteração', async ({ page }) => {
    await entrarNoPainel(page, PRODUTO);
    await page.getByLabel('Nome', { exact: true }).fill('Coleira Dupla Editada');
    await expect(page.getByRole('banner').getByText('1 alteração não publicada')).toBeVisible();
    // O IndexedDB não conclui uma escrita enquanto a página é descarregada: o que vale é ter gravado antes (rascunho leve: 50 ms).
    await page.waitForTimeout(150);
    await page.reload();
    await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Coleira Dupla Editada');
    await expect(page.getByRole('banner').getByText('1 alteração não publicada')).toBeVisible();
    await expect(page.getByText('O rascunho tem 1 alteração, guardada neste navegador.')).toBeVisible();
  });

  test('uma foto nova também sobrevive a recarregar, e a miniatura volta a aparecer', async ({ page }) => {
    await entrarNoPainel(page, PRODUTO);
    const fotos = page.getByRole('region', { name: 'Fotos' });
    const antes = await fotos.getByRole('listitem').count();
    await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'nova.jpg', mimeType: 'image/jpeg', buffer: await jpegDeTeste({ largura: 900, altura: 600 }) });
    await expect(fotos.getByText('Nova, ainda não publicada')).toBeVisible();
    await page.waitForTimeout(700); // com foto nova a gravação espera 300 ms
    await page.reload();
    await expect(fotos.getByRole('listitem')).toHaveCount(antes + 1);
    await expect(fotos.getByText('Nova, ainda não publicada')).toBeVisible();
    const miniatura = fotos.getByRole('listitem').last().locator('img').first();
    await expect.poll(() => miniatura.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  });

  test('descartar o rascunho pede confirmação e traz o catálogo publicado de volta', async ({ page }) => {
    await entrarNoPainel(page, PRODUTO);
    await page.getByLabel('Nome', { exact: true }).fill('Outro nome');
    await page.getByRole('button', { name: 'Descartar rascunho' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Descartar o rascunho?' });
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Outro nome');
    await page.getByRole('button', { name: 'Descartar rascunho' }).click();
    await dialogo.getByRole('button', { name: 'Descartar rascunho' }).click();
    await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Coleira Dupla de Polipropileno');
    await expect(page.getByRole('banner').getByText('Nada para publicar')).toBeVisible();
  });
});
