import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { SENHA_DO_PAINEL } from '../apoio';
import { entrarNoPainel, ipDeTeste } from './apoio-telas';

test.use({ extraHTTPHeaders: ipDeTeste(11) });

const TELAS = [
  { caminho: '/admin', titulo: 'Produtos' },
  { caminho: '/admin/produto?id=coleira-dupla-de-polipropileno', titulo: 'Coleira Dupla de Polipropileno' },
  { caminho: '/admin/precos', titulo: 'Preços' },
  { caminho: '/admin/clientes', titulo: 'Clientes' },
  { caminho: '/admin/linhas', titulo: 'Linhas e categorias' },
  { caminho: '/admin/cores', titulo: 'Cores' },
  { caminho: '/admin/configuracoes', titulo: 'Configurações' },
  { caminho: '/admin/historico', titulo: 'Histórico' },
];

test.describe('o painel não herda o molde do site', () => {
  test('a tela de entrada não tem cabeçalho, aviso do pedido nem rodapé do site, e pede para não ser indexada', async ({ page }) => {
    await page.goto('/admin/entrar');
    await expect(page.getByRole('heading', { name: /Painel|Entrar/ }).first()).toBeVisible();
    await expect(page.getByRole('banner')).toHaveCount(0);
    await expect(page.getByRole('contentinfo')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Catálogo completo|PDF/i })).toHaveCount(0);
    await expect(page.getByText(/itens? no pedido/i)).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('o site público continua com o molde dele', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });

  test('uma página que não existe continua com o molde do site', async ({ page }) => {
    await page.goto('/nao-existe-mesmo');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
  });
});

test.describe('entrar', () => {
  test('a senha errada avisa e não entra; a certa leva para a lista de produtos', async ({ page }) => {
    await page.goto('/admin/entrar');
    await page.getByLabel('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('#erro-de-entrada')).toContainText('Senha incorreta');
    await expect(page).toHaveURL(/\/admin\/entrar/);
    await page.getByLabel('Senha').fill(SENHA_DO_PAINEL);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('heading', { name: 'Produtos', level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('abrir uma tela de dentro sem sessão leva para a entrada e, depois de entrar, volta para ela', async ({ page }) => {
    await page.goto('/admin/linhas');
    await expect(page).toHaveURL(/\/admin\/entrar\?voltar=%2Fadmin%2Flinhas/);
    await page.getByLabel('Senha').fill(SENHA_DO_PAINEL);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('heading', { name: 'Linhas e categorias', level: 1 })).toBeVisible();
  });

  test('sair volta para a entrada, e a lista deixa de abrir', async ({ page }) => {
    await entrarNoPainel(page);
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/admin\/entrar/);
    await page.goto('/admin/cores');
    await expect(page).toHaveURL(/\/admin\/entrar/);
  });
});

test.describe('acessibilidade e celular', () => {
  test('a tela de entrada não tem violações do axe', async ({ page }) => {
    await page.goto('/admin/entrar');
    await expect(page.getByLabel('Senha')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  for (const tela of TELAS) {
    test(`${tela.caminho}: sem violações do axe`, async ({ page }) => {
      await entrarNoPainel(page, tela.caminho);
      await expect(page.getByRole('heading', { name: tela.titulo, level: 1 })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });

    // 304 px: uma janela de 320 px com a barra de rolagem clássica (a do Windows) ocupando 16.
    test(`${tela.caminho}: em 304 px não rola para os lados`, async ({ page }) => {
      await page.setViewportSize({ width: 304, height: 700 });
      await entrarNoPainel(page, tela.caminho);
      await expect(page.getByRole('heading', { name: tela.titulo, level: 1 })).toBeVisible();
      const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
      expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
    });
  }

  test('no celular, os 7 rótulos do menu de baixo cabem na largura de cada tela, de 304 a 390 px', async ({ page }) => {
    await page.setViewportSize({ width: 304, height: 700 });
    await entrarNoPainel(page);
    for (const largura of [304, 320, 360, 390]) {
      await page.setViewportSize({ width: largura, height: 700 });
      const medidas = await page.getByRole('navigation', { name: 'Telas do painel' }).evaluate((menu) =>
        [...menu.querySelectorAll('a')].map((link) => {
          const rotulo = [...link.querySelectorAll('span')].find((s) => getComputedStyle(s).display !== 'none');
          return { texto: rotulo?.textContent, sobra: Math.floor(link.getBoundingClientRect().width - (rotulo?.getBoundingClientRect().width ?? 0)) };
        }),
      );
      expect(medidas, `${largura} px`).toHaveLength(7);
      expect(medidas.filter((m) => m.sobra < 0), `${largura} px`).toEqual([]);
    }
  });

  test('no computador, ao lado da pré-visualização, a legenda do ponto de anatomia tem largura para escrever', async ({ page }) => {
    await entrarNoPainel(page, '/admin/produto?id=cinto-para-carpinteiro-couro-cromo');
    const foto = page.getByRole('region', { name: 'Fotos' }).getByRole('listitem').first();
    await foto.getByText(/^Pontos de anatomia/).click();
    const legenda = foto.getByLabel('Legenda do ponto A');
    await expect(legenda).toBeVisible();
    expect((await legenda.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(200);
    const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
    expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
  });

  test('no celular, os alvos de toque têm pelo menos 44 px de altura: logo, nome na lista, "← Produtos" e os links dos problemas', async ({ page }) => {
    const altura = async (alvo: Locator) => (await alvo.boundingBox())?.height ?? 0;
    await page.setViewportSize({ width: 390, height: 844 });
    await entrarNoPainel(page);
    expect(await altura(page.getByRole('link', { name: 'Painel do catálogo, página inicial' }))).toBeGreaterThanOrEqual(44);
    const nome = page.getByRole('link', { name: 'Coleira Dupla de Polipropileno', exact: true });
    expect(await altura(nome)).toBeGreaterThanOrEqual(44);

    await nome.click();
    await expect(page.getByRole('heading', { name: 'Coleira Dupla de Polipropileno', level: 1 })).toBeVisible();
    expect(await altura(page.getByRole('link', { name: '← Produtos' }))).toBeGreaterThanOrEqual(44);

    // Sem descrição o produto não publica: o diálogo lista o erro (e o aviso "a revisar" que ele já tinha) com links para o produto.
    await page.getByLabel(/^Descrição/).fill('');
    await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
    const dialogo = page.getByRole('dialog');
    for (const lista of ['Corrija antes de publicar', 'Atenção (não impede de publicar)']) {
      const link = dialogo.getByRole('region', { name: lista }).getByRole('link', { name: 'Coleira Dupla de Polipropileno' });
      await expect(link).toBeVisible();
      expect(await altura(link), lista).toBeGreaterThanOrEqual(44);
    }
  });

  test('no celular, os botões da descrição (B, I, Subtítulo e Lista) têm pelo menos 44 px de largura e de altura', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrarNoPainel(page);
    await page.getByRole('link', { name: 'Coleira Dupla de Polipropileno', exact: true }).click();
    const barra = page.getByRole('group', { name: 'Formatação da descrição' });
    await expect(barra).toBeVisible();
    for (const nome of ['B (negrito)', 'I (itálico)', 'Subtítulo', 'Lista']) {
      const caixa = await barra.getByRole('button', { name: nome }).boundingBox();
      expect(caixa?.width ?? 0, `${nome}: largura`).toBeGreaterThanOrEqual(44);
      expect(caixa?.height ?? 0, `${nome}: altura`).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('preços: Atacado maior que o Lojista', () => {
  const campo = (page: Page, rotulo: string, categoria: 'Lojista' | 'Atacado') => page.getByLabel(`Coleira Dupla de Polipropileno, ${rotulo}, preço ${categoria}`);

  async function atacadoMaior(page: Page) {
    await entrarNoPainel(page, '/admin/precos');
    await expect(page.getByRole('heading', { name: 'Preços', level: 1 })).toBeVisible();
    await campo(page, 'Nº 02', 'Lojista').fill('7,00');
    await campo(page, 'Nº 02', 'Lojista').press('Enter');
    await campo(page, 'Nº 02', 'Atacado').fill('9,00');
    await campo(page, 'Nº 02', 'Atacado').press('Enter');
    await expect(page.getByText(/1 item está com o preço de Atacado maior que o de Lojista: Coleira Dupla de Polipropileno, Nº 02\./)).toBeVisible();
  }

  test('o aviso do alto e a nota da linha cabem em 304 px, sem rolar para os lados, e não têm violações do axe', async ({ page }) => {
    await page.setViewportSize({ width: 304, height: 700 });
    await atacadoMaior(page);
    await expect(page.getByText('Atacado maior que o Lojista. Confira.')).toBeVisible();
    const medidas = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
    expect(medidas.rolagem).toBeLessThanOrEqual(medidas.janela);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('o diálogo Publicar repete o aviso, com o link da tela Preços, e deixa publicar', async ({ page }) => {
    await atacadoMaior(page);
    await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
    const avisos = page.getByRole('dialog').getByRole('region', { name: 'Atenção (não impede de publicar)' });
    await expect(avisos.getByText(/1 item está com o preço de Atacado maior que o de Lojista/)).toBeVisible();
    await expect(avisos.getByRole('link', { name: 'Preços' })).toHaveAttribute('href', '/admin/precos');
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Publicar agora' })).toBeEnabled();
  });
});
