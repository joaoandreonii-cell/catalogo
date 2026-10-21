import { expect, test } from '@playwright/test';
import { semearPedido, type ItemSalvo } from './apoio-pedido';

/** Um pedido com itens: o botão "Pedido" do cabeçalho ganha a contagem e fica mais largo. */
const ITENS_DO_PEDIDO: ItemSalvo[] = [
  {
    produtoId: 'coleira-dupla-de-polipropileno',
    nome: 'Coleira Dupla de Polipropileno',
    quantidades: { 'n-05|preto': 10, 'n-05|vermelho': 5, 'n-06|azul': 6 },
  },
  {
    produtoId: 'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
    nome: 'Cinto para Eletricista',
    quantidades: { _: 2 },
  },
];

test.describe('celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'só no aparelho celular');

  for (const largura of [320, 360]) {
    for (const rota of [
      '/',
      '/linha/profissional',
      '/linha/pet',
      '/p/coleira-dupla-de-polipropileno?ref=1596',
      '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno',
      '/p/cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
      '/pedido',
    ]) {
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
      page.getByRole('link', { name: /@pacce\.com\.br/ }),
      page.getByRole('link', { name: /ver todos/ }).first(),
      page.getByRole('link', { name: /^Ver todos os/ }).first(),
    ];
    for (const link of links) {
      const caixa = await link.boundingBox();
      expect(caixa?.height ?? 0, await link.innerText()).toBeGreaterThanOrEqual(44);
    }
  });

  for (const largura of [320, 360]) {
    for (const comItens of [false, true]) {
      const quando = comItens ? `${largura} px e o pedido com itens` : `${largura} px`;
      test(`com ${quando}, o logo cabe antes dos botões do cabeçalho, continua visível e o link dele tem 44 px de altura`, async ({ page }) => {
        if (comItens) await semearPedido(page, ITENS_DO_PEDIDO);
        await page.setViewportSize({ width: largura, height: 740 });
        await page.goto('/');
        const link = page.getByRole('link', { name: /, página inicial$/ });
        const logo = await link.boundingBox();
        const oval = await link.locator('img').boundingBox();
        const busca = await page.getByRole('button', { name: 'Buscar produto ou REF' }).boundingBox();
        expect(logo!.height).toBeGreaterThanOrEqual(44);
        expect(logo!.x + logo!.width).toBeLessThan(busca!.x);
        // O oval encolhe para dar lugar aos botões, mas não some: o `min-w-0` do link nunca deixa o cabeçalho rolar, então só isto o prova.
        expect(oval!.width).toBeGreaterThanOrEqual(48);
      });
    }
  }

  test('na página de produto, trilha, pontos, busca, pedido e grade têm alvo de pelo menos 44 px', async ({ page }) => {
    await page.goto('/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno');
    const trilha = page.getByRole('navigation', { name: 'Trilha' });
    const alvos = [
      trilha.getByRole('link', { name: 'Linha Profissional' }),
      trilha.getByRole('link', { name: 'Cintos para Carpinteiro' }),
      page.getByRole('button', { name: /^Ponto A:/ }),
      page.getByRole('button', { name: 'Buscar produto ou REF' }),
      page.getByRole('link', { name: /^Pedido,/ }),
      page.getByRole('button', { name: 'Diminuir Quantidade' }),
      page.getByRole('textbox', { name: 'Quantidade' }),
      page.getByRole('button', { name: 'Aumentar Quantidade' }),
      page.getByRole('button', { name: /^Adicionar ao pedido/ }),
    ];
    for (const alvo of alvos) {
      const caixa = await alvo.boundingBox();
      const nome = (await alvo.getAttribute('aria-label')) ?? (await alvo.innerText());
      expect(caixa?.height ?? 0, nome).toBeGreaterThanOrEqual(44);
      expect(caixa?.width ?? 0, nome).toBeGreaterThanOrEqual(44);
    }
  });

  test('o menu "PDF ↓" aberto cabe em 320 px e tem alvos de pelo menos 44 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/');
    const resumo = page.locator('summary', { hasText: 'PDF' });
    await resumo.click();
    const links = page.locator('details[open] a');
    await expect(links).toHaveCount(3);
    const rolagem = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(rolagem).toBeLessThanOrEqual(320);
    for (const alvo of [resumo, ...(await links.all())]) {
      const caixa = await alvo.boundingBox();
      const nome = await alvo.innerText();
      expect(caixa?.height ?? 0, nome).toBeGreaterThanOrEqual(44);
      expect((caixa?.x ?? 0) + (caixa?.width ?? 0), nome).toBeLessThanOrEqual(320);
    }
  });

  test('o painel da busca cabe em 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Buscar produto ou REF' }).click();
    await page.getByRole('searchbox', { name: 'Buscar produto ou referência' }).fill('cinto para eletricista');
    const largura = await page.locator('dialog[open]').evaluate((d) => d.scrollWidth);
    expect(largura).toBeLessThanOrEqual(320);
  });

  test('o pedido com itens cabe em 320 px e os controles têm alvo de pelo menos 44 px', async ({ page }) => {
    await semearPedido(page, ITENS_DO_PEDIDO);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/pedido');
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(2);
    const rolagem = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(rolagem).toBeLessThanOrEqual(320);
    const alvos = [
      page.getByRole('link', { name: 'Editar grade de Coleira Dupla de Polipropileno' }),
      page.getByRole('button', { name: 'Remover Coleira Dupla de Polipropileno do pedido' }),
      page.getByRole('textbox', { name: 'Cidade' }),
      page.getByRole('combobox', { name: 'UF' }),
      page.getByRole('button', { name: 'Enviar pelo WhatsApp' }),
      page.getByRole('button', { name: 'Copiar pedido' }),
      page.getByRole('button', { name: 'Limpar pedido' }),
    ];
    for (const alvo of alvos) {
      const caixa = await alvo.boundingBox();
      const nome = (await alvo.getAttribute('aria-label')) ?? (await alvo.innerText());
      expect(caixa?.height ?? 0, nome).toBeGreaterThanOrEqual(44);
      expect(caixa?.width ?? 0, nome).toBeGreaterThanOrEqual(44);
    }
  });
});
