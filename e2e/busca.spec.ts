import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const nomeDoCampo = 'Buscar produto ou referência';

test.describe('busca', () => {
  test('"/" abre a busca; a ref. 1596 leva à coleira com o Nº 05 destacado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'atalho de teclado');
    await page.goto('/');
    const campo = page.getByRole('searchbox', { name: nomeDoCampo });
    // O atalho só existe depois da hidratação: repete a tecla até o painel abrir.
    await expect(async () => {
      await page.keyboard.press('/');
      await expect(campo).toBeFocused({ timeout: 500 });
    }).toPass();
    await campo.fill('1596');
    const resultado = page.getByRole('link', { name: /Nº 05 · Ref\. 1596/ });
    await expect(resultado).toBeVisible();
    await resultado.click();
    await expect(page).toHaveURL(/\/p\/coleira-dupla-de-polipropileno\?ref=1596$/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const linha = page.getByRole('table', { name: 'Medidas' }).locator('tr[aria-current="true"]');
    await expect(linha.getByRole('rowheader')).toHaveText('Nº 05');
  });

  test('no celular, a lupa abre a busca e o resultado leva ao produto', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'botão do celular');
    await page.goto('/linha/pet');
    await page.getByRole('button', { name: 'Buscar produto ou REF' }).click();
    await page.getByRole('searchbox', { name: nomeDoCampo }).fill('bainha esquerda');
    await page.getByRole('link', { name: /Bainha para Facão em Couro · Esquerda/ }).click();
    await expect(page).toHaveURL(/\/p\/bainha-de-facao-esquerda$/);
  });

  test('ignora acentos e maiúsculas, passa no axe e fecha com Esc', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Buscar produto ou REF' }).click();
    await page.getByRole('searchbox', { name: nomeDoCampo }).fill('FACÃO');
    await expect(page.getByRole('link', { name: /Bainha para Facão em Couro/ })).toHaveCount(2);
    const resultado = await new AxeBuilder({ page }).include('dialog').analyze();
    const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
});
