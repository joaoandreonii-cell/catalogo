import { expect, test, type Page } from '@playwright/test';
import { semViolacoesGraves } from './apoio-pedido';

type PdfPublicado = { arquivo: string; titulo: string; bytes: number; atualizadoEm: string };

const TITULOS = ['Catálogo completo', 'Linha Profissional', 'Linha Pet'];

const menuPdf = (page: Page) => page.locator('details').filter({ has: page.locator('summary', { hasText: 'PDF' }) });

test.describe('catálogos em PDF', () => {
  test('o menu "PDF ↓" da abertura lista os 3 PDFs com tamanho e data, e cada link entrega o arquivo', async ({ page, request }) => {
    const { pdfs } = (await (await request.get('/catalogo.json')).json()) as { pdfs: PdfPublicado[] };
    expect(pdfs.map((p) => p.titulo)).toEqual(TITULOS);

    await page.goto('/');
    const menu = menuPdf(page);
    await menu.locator('summary').click();
    await expect(menu).toHaveAttribute('open', '');
    for (const pdf of pdfs) {
      const link = menu.getByRole('link', { name: new RegExp(`^${pdf.titulo} `) });
      await expect(link).toHaveAttribute('href', `/pdf/${pdf.arquivo}`);
      await expect(link).toContainText(/\d+(,\d)? (KB|MB) · \d{2}\/\d{2}\/\d{4}$/);
      const resposta = await request.get(`/pdf/${pdf.arquivo}`);
      expect(resposta.status()).toBe(200);
      expect(resposta.headers()['content-type']).toBe('application/pdf');
      expect((await resposta.body()).length).toBe(pdf.bytes);
    }
    await semViolacoesGraves(page);
  });

  test('o menu fecha com Esc e com um clique fora', async ({ page }) => {
    await page.goto('/');
    const menu = menuPdf(page);
    await expect(async () => {
      // Antes da hidratação o <details> já abre, mas o Esc só fecha depois: repete até o efeito estar ativo.
      await menu.locator('summary').click();
      await expect(menu).toHaveAttribute('open', '', { timeout: 1000 });
      await page.keyboard.press('Escape');
      await expect(menu).not.toHaveAttribute('open', /.*/, { timeout: 1000 });
    }).toPass();
    await expect(menu.locator('summary')).toBeFocused();
    await menu.locator('summary').click();
    await page.getByRole('heading', { level: 1 }).click();
    await expect(menu).not.toHaveAttribute('open', /.*/);
  });

  test('o rodapé de qualquer página tem os links dos PDFs', async ({ page }) => {
    await page.goto('/linha/pet');
    const rodape = page.getByRole('contentinfo');
    await expect(rodape.getByRole('heading', { name: 'Catálogo em PDF' })).toBeVisible();
    for (const titulo of TITULOS) {
      await expect(rodape.getByRole('link', { name: new RegExp(`^${titulo} \\d`) })).toHaveAttribute('href', /^\/pdf\/[a-z-]+\.pdf$/);
    }
  });
});
