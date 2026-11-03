import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { interceptarSaidas, linksAbertos, semearPedido } from './apoio-pedido';

// O site estático com a área do cliente ligada (a chave de teste do Turnstile no build de teste), sem API: o que o visitante vê.

/** O acesso do cliente: na barra do computador, ou dentro do "Menu" no celular (que é aberto aqui). */
async function acesso(page: Page) {
  const menu = page.getByText('Menu', { exact: true });
  if (await menu.isVisible()) await menu.click();
  return page.getByRole('banner');
}

test('o visitante anônimo não faz nenhuma chamada à API, nem na página do produto nem no pedido', async ({ page }) => {
  const chamadas: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) chamadas.push(r.url());
  });
  for (const caminho of ['/', '/p/coleira-dupla-de-polipropileno', '/pedido']) {
    await page.goto(caminho);
    await expect((await acesso(page)).getByRole('link', { name: 'Entrar' }).filter({ visible: true })).toBeVisible();
  }
  expect(chamadas).toEqual([]);
});

test('o visitante anônimo não vê preço nenhum, nem "sob consulta", nem a coluna de preços (produto com grade, sem eixos e pedido)', async ({ page }) => {
  for (const caminho of ['/p/coleira-dupla-de-polipropileno', '/p/cinto-para-carpinteiro-couro-cromo', '/p/cinto-para-eletricista-em-couro-cromo', '/pedido']) {
    await page.goto(caminho);
    await expect(page.getByRole('main')).toBeVisible();
    // Espera hidratar: a página do produto carrega a grade; a do pedido, o aviso de pedido vazio.
    await expect(page.getByRole('link', { name: /^Pedido/ }).first()).toBeVisible();
    const texto = await page.locator('body').innerText();
    expect(texto, caminho).not.toMatch(/R\$|sob consulta|Preço un\./);
    expect(await page.getByRole('columnheader', { name: 'Valor' }).count(), caminho).toBe(0);
  }
});

test('"Entrar" leva a /entrar, voltando para a página de onde saiu', async ({ page }) => {
  await page.goto('/p/coleira-dupla-de-polipropileno');
  await (await acesso(page)).getByRole('link', { name: 'Entrar' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fp%2Fcoleira-dupla-de-polipropileno$/);
  await expect(page.getByRole('heading', { name: 'Entrar', level: 1 })).toBeVisible();
});

for (const largura of [320, 360]) {
  test(`em ${largura} px, o cabeçalho cabe; o nome de quem entrou aparece no menu, que cabe na tela`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 740 });
    await page.goto('/');
    const mede = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await mede()).toBeLessThanOrEqual(largura);
    await page.evaluate(() => localStorage.setItem('pc-cliente-v1', JSON.stringify({ nome: 'Agropecuária Boa Vista do Sul Comércio de Rações' })));
    await page.reload();
    // A página já leu o sinal (o botão da conta, escondido no celular, está no HTML): o menu aberto antes disso fecharia.
    await expect(page.getByRole('banner').getByLabel(/^Conta de /)).toHaveCount(1);
    const banner = await acesso(page);
    await expect(banner.getByText('Agropecuária Boa Vista do Sul Comércio de Rações').filter({ visible: true })).toBeVisible();
    for (const alvo of [banner.getByRole('link', { name: 'Minha conta' }), banner.getByRole('button', { name: 'Sair' })].map((l) => l.filter({ visible: true }))) {
      const caixa = (await alvo.boundingBox())!;
      expect(caixa.height).toBeGreaterThanOrEqual(44);
      expect(caixa.x).toBeGreaterThanOrEqual(0);
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(largura);
    }
    expect(await mede()).toBeLessThanOrEqual(largura);
  });
}

for (const caminho of ['/entrar', '/cadastro', '/privacidade']) {
  test(`${caminho}: sem violações do axe, e fora dos buscadores quando é página pessoal`, async ({ page }) => {
    await page.goto(caminho);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const robots = page.locator('meta[name="robots"]');
    if (caminho === '/privacidade') await expect(robots).toHaveCount(0);
    else await expect(robots).toHaveAttribute('content', /noindex/);
  });
}

test('quem não entrou manda o pedido pelo WhatsApp sem nenhuma chamada à API e sem guardar envio no navegador', async ({ page }) => {
  await interceptarSaidas(page);
  await semearPedido(page, [{ produtoId: 'cinto-para-carpinteiro-couro-cromo', nome: 'Cinto para Carpinteiro em Couro Cromo', quantidades: { couro: 6 } }]);
  const chamadas: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) chamadas.push(r.url());
  });
  await page.goto('/pedido');
  await page.getByRole('textbox', { name: 'Nome da loja ou razão social' }).fill('Pet Shop Exemplo Ltda');
  await page.getByRole('textbox', { name: 'Cidade' }).fill('Chapecó');
  await page.getByRole('combobox', { name: 'UF' }).selectOption('SC');
  await page.getByRole('textbox', { name: 'Contato' }).fill('Maria');
  await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
  await expect.poll(async () => (await linksAbertos(page)).length).toBe(1);
  await expect(page.getByRole('dialog', { name: 'Conseguiu enviar?' })).toBeVisible();
  expect(chamadas).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('pc-envios-v1'))).toBeNull();
});

test('o rodapé leva à Política de Privacidade', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Política de privacidade' }).click();
  await expect(page.getByRole('heading', { name: 'Política de privacidade', level: 1 })).toBeVisible();
});
