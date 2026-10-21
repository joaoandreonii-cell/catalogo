import { expect, test } from '@playwright/test';

const COLEIRA = '/p/coleira-dupla-de-polipropileno';

test.describe('SEO e índices', () => {
  test.skip(({ isMobile }) => isMobile, 'o conteúdo é o mesmo no celular');

  test('página de produto tem título, descrição, canônico e Open Graph com a foto', async ({ page, request }) => {
    await page.goto(COLEIRA);
    await expect(page).toHaveTitle('Coleira Dupla de Polipropileno | Pacce Coleiras');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Coleira em polipropileno de camada dupla/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'http://localhost:4173/p/coleira-dupla-de-polipropileno');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Coleira Dupla de Polipropileno');
    const imagem = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(imagem).toMatch(/^http:\/\/localhost:4173\/img\/coleira-dupla-de-polipropileno-[0-9a-f]{8}-og\.jpg$/);
    const resposta = await request.get(imagem!);
    expect(resposta.status()).toBe(200);
    expect(resposta.headers()['content-type']).toBe('image/jpeg');
  });

  test('início e linha também têm Open Graph', async ({ page }) => {
    await page.goto('/linha/pet');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Linha Pet');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /-og\.jpg$/);
    await page.goto('/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /cinto-para-carpinteiro-couro-cromo-e-polipropileno-[0-9a-f]{8}-og\.jpg$/,
    );
  });

  test('sitemap.xml lista o início, as linhas e os 16 produtos, sem a linha "em breve"', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    expect(xml.match(/<loc>/g)).toHaveLength(19);
    expect(xml).toContain('<loc>http://localhost:4173/p/coleira-dupla-de-polipropileno</loc>');
    expect(xml).toContain('<loc>http://localhost:4173/linha/pet</loc>');
    expect(xml).not.toContain('pecuaria');
  });

  test('o site tem ícone: as páginas apontam para ele, e /favicon.ico existe para quem pede direto', async ({ page, request }) => {
    await page.goto('/');
    const icone = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href');
    expect(icone).toMatch(/^\/icon\.svg/);
    const svg = await request.get(icone!);
    expect(svg.status()).toBe(200);
    expect(svg.headers()['content-type']).toBe('image/svg+xml');
    const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    expect(apple).toMatch(/^\/apple-icon\.png/);
    expect((await request.get(apple!)).headers()['content-type']).toBe('image/png');
    const ico = await request.get('/favicon.ico');
    expect(ico.status()).toBe(200);
    expect(ico.headers()['content-type']).toBe('image/x-icon');
  });

  test('robots.txt libera o site e aponta o sitemap', async ({ request }) => {
    const texto = await (await request.get('/robots.txt')).text();
    expect(texto).toContain('Allow: /');
    expect(texto).toContain('Sitemap: http://localhost:4173/sitemap.xml');
  });

  test('catalogo.json e versao.json saem no build, com os PDFs gerados antes', async ({ request }) => {
    const catalogo = await (await request.get('/catalogo.json')).json();
    expect(catalogo.produtos).toHaveLength(16);
    const coleira = catalogo.produtos.find((p: { id: string }) => p.id === 'coleira-dupla-de-polipropileno');
    // 13 tamanhos × (8 cores + as Sortidas).
    expect(coleira.celulas).toHaveLength(117);
    expect(catalogo.pdfs.map((p: { arquivo: string }) => p.arquivo)).toEqual([
      'catalogo-completo.pdf',
      'linha-profissional.pdf',
      'linha-pet.pdf',
    ]);
    // Spec §4: o PDF completo com os 16 produtos iniciais tem no máximo 8 MB.
    expect(catalogo.pdfs[0].bytes).toBeLessThanOrEqual(8 * 1024 * 1024);
    expect(catalogo.pdfs[0].atualizadoEm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    const versao = await (await request.get('/versao.json')).json();
    expect(versao.geradoEm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
