import { expect, test } from '@playwright/test';

test.describe('celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'só no aparelho celular');

  for (const largura of [320, 360]) {
    for (const rota of ['/', '/linha/profissional', '/linha/pet']) {
      test(`${rota} não rola na horizontal com ${largura} px`, async ({ page }) => {
        await page.setViewportSize({ width: largura, height: 740 });
        await page.goto(rota);
        // Na emulação móvel o innerWidth cresce junto com o conteúdo largo: compara com a largura pedida.
        const rolagem = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(rolagem).toBeLessThanOrEqual(largura);
      });
    }
  }

  test('o menu "Linhas" fecha depois de navegar para uma linha', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Linhas', { exact: true }).click();
    await page.getByRole('navigation', { name: 'Linhas de produtos (menu)' }).getByRole('link', { name: '02 Pet' }).click();
    await expect(page).toHaveURL(/\/linha\/pet$/);
    await expect(page.locator('header details')).not.toHaveAttribute('open', /.*/);
  });

  test('links do rodapé e "ver todos" têm alvo de toque de pelo menos 44 px', async ({ page }) => {
    await page.goto('/');
    const links = [
      page.getByRole('link', { name: /^WhatsApp/ }),
      page.getByRole('link', { name: /@realacessoriosloja/ }),
      page.getByRole('link', { name: 'Instagram' }),
      page.getByRole('link', { name: 'Facebook' }),
      page.getByRole('link', { name: /ver todos/ }).first(),
    ];
    for (const link of links) {
      const caixa = await link.boundingBox();
      expect(caixa?.height ?? 0, await link.innerText()).toBeGreaterThanOrEqual(44);
    }
  });
});
