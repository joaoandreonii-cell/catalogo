import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test.describe('início', () => {
  test('mostra a abertura, o destaque e as duas linhas com 4 cartões cada', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/feito para o/i);
    await expect(page.getByText('REF. 1727').first()).toBeVisible();
    await expect(page.getByRole('region', { name: /linha profissional/i }).getByRole('article')).toHaveCount(4);
    await expect(page.getByRole('region', { name: /linha pet/i }).getByRole('article')).toHaveCount(4);
    await semViolacoesGraves(page);
  });

  test('no desktop, o menu numera as linhas e marca Pecuária como "em breve"', async ({ page, isMobile }) => {
    test.skip(isMobile, 'menu de desktop');
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Linhas de produtos', exact: true });
    await expect(nav.getByText('em breve')).toBeVisible();
    await nav.getByRole('link', { name: '02 Pet' }).click();
    await expect(page).toHaveURL(/\/linha\/pet$/);
  });

  test('no celular, o menu "Linhas" abre e leva para a linha', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'menu do celular');
    await page.goto('/');
    await page.getByText('Linhas', { exact: true }).click();
    await page.getByRole('navigation', { name: 'Linhas de produtos (menu)' }).getByRole('link', { name: '01 Profissional' }).click();
    await expect(page).toHaveURL(/\/linha\/profissional$/);
  });
});

test.describe('linha', () => {
  test('Linha Profissional filtra por categoria e mantém o filtro ao recarregar', async ({ page }) => {
    await page.goto('/linha/profissional');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/linha profissional/i);
    await expect(page.getByRole('article')).toHaveCount(10);
    await page.getByRole('button', { name: 'Bainhas para Facão' }).click();
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page).toHaveURL(/\?categoria=bainhas$/);
    await page.reload();
    await expect(page.getByRole('article')).toHaveCount(2);
  });

  test('Linha Pet não tem chips e mostra a coleira de polipropileno com a grade', async ({ page }) => {
    await page.goto('/linha/pet');
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.getByRole('group', { name: 'Filtrar por categoria' })).toHaveCount(0);
    const cartao = page.getByRole('article').filter({ hasText: 'Coleira Dupla de Polipropileno' });
    await expect(cartao.getByText('REFS. 1593–1782')).toBeVisible();
    await expect(cartao.getByRole('link', { name: '+ Montar grade' })).toHaveAttribute(
      'href',
      '/p/coleira-dupla-de-polipropileno#grade',
    );
    await semViolacoesGraves(page);
  });

  test('na página de linha, os nomes dos produtos são h2 logo abaixo do h1', async ({ page }) => {
    await page.goto('/linha/pet');
    const principal = page.getByRole('main');
    await expect(principal.getByRole('heading', { level: 2 })).toHaveCount(6);
    await expect(principal.getByRole('heading', { level: 3 })).toHaveCount(0);
  });

  test('linha "em breve" não tem página', async ({ page }) => {
    const resposta = await page.goto('/linha/pecuaria');
    expect(resposta?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Produto não encontrado' })).toBeVisible();
  });
});
