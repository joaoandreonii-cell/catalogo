import { expect, test, type Locator, type Page } from '@playwright/test';
import { interceptarSaidas, linksAbertos, preencherAteValer, semearPedido, semViolacoesGraves } from './apoio-pedido';

const CINTO = 'Cinto para Carpinteiro em Couro Cromo';
const COLEIRA = 'Coleira Dupla de Polipropileno';
const COLEIRA_COURO = 'Coleira de Couro Natural Atanado sem Destorcedor';

const MENSAGEM = [
  '*PEDIDO · Pacce Coleiras*',
  'Gerado em 01/10/2026 14:32 pelo catálogo online',
  'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
  'Cidade: Chapecó/SC · Contato: Maria',
  '',
  `*1) ${CINTO}*`,
  'Couro (Ref. 1690): 6 un.',
  'Subtotal: 6 un.',
  '',
  `*2) ${COLEIRA}*`,
  'Nº 05 (Ref. 1596): Preto 10 · Vermelho 5',
  'Nº 06 (Ref. 1597): Preto 10 · Azul 6',
  'Nº 08 (Ref. 1599): Rosa 4 · Sortidas 10',
  'Subtotal: 45 un.',
  '',
  `*3) ${COLEIRA_COURO}* (Ref. 12)`,
  'Nº 08: 4 un.',
  'Subtotal: 4 un.',
  '',
  '*Total: 55 un. em 3 produtos*',
  'Obs.: entregar junto com o pedido anterior',
].join('\n');

const gradeDe = (page: Page) => page.getByRole('region', { name: 'Grade de pedido' });

/** Computador: a planilha com o teclado (Enter, setas, Tab, Backspace e digitar por cima). */
async function montarColeiraNaPlanilha(page: Page, grade: Locator) {
  const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
  const celula = (nome: string) => planilha.getByRole('textbox', { name: nome, exact: true });
  await celula('Nº 05, Preto').click();
  await page.keyboard.type('10');
  await page.keyboard.press('Enter');
  await expect(celula('Nº 06, Preto')).toBeFocused();
  await page.keyboard.type('10');
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await expect(celula('Nº 06, Azul')).toBeFocused();
  await page.keyboard.type('8');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(celula('Nº 05, Vermelho')).toBeFocused();
  await page.keyboard.type('5');
  await page.keyboard.press('Tab');
  await expect(celula('Nº 05, Lilás')).toBeFocused();
  await celula('Nº 08, Rosa').click();
  await page.keyboard.type('7');
  await page.keyboard.press('Backspace');
  await expect(celula('Nº 08, Rosa')).toHaveValue('');
  await page.keyboard.type('4');
  // A última coluna é a das Sortidas (spec da 7b, §3.2).
  await celula('Nº 08, Sortidas').click();
  await page.keyboard.type('10');
  // Clicar numa célula preenchida e digitar substitui o valor (8 → 6).
  await celula('Nº 06, Azul').click();
  await page.keyboard.type('6');
  await expect(celula('Nº 06, Azul')).toHaveValue('6');
}

/** Celular: a sanfona, uma faixa por cor. */
async function montarColeiraNaSanfona(grade: Locator) {
  const faixa = (cor: string) => grade.getByRole('button', { name: new RegExp(`^${cor},`) });
  const campo = (nome: string) => grade.getByRole('textbox', { name: nome, exact: true });
  await expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
  await campo('Nº 05, Preto').fill('10');
  await campo('Nº 06, Preto').fill('10');
  await expect(faixa('Preto')).toHaveAccessibleName('Preto, 20 un.');
  await faixa('Vermelho').click();
  await campo('Nº 05, Vermelho').fill('5');
  await faixa('Azul').click();
  await campo('Nº 06, Azul').fill('5');
  await grade.getByRole('button', { name: 'Aumentar Nº 06, Azul' }).click();
  await expect(campo('Nº 06, Azul')).toHaveValue('6');
  await faixa('Rosa').click();
  await campo('Nº 08, Rosa').fill('4');
  // A última faixa é a das Sortidas (spec da 7b, §3.2).
  await faixa('Sortidas').click();
  await campo('Nº 08, Sortidas').fill('10');
}

test.describe('pedido do lojista', () => {
  test.use({ timezoneId: 'America/Sao_Paulo' });

  test('início → grade de três produtos → pedido → mensagem e link do WhatsApp', async ({ page, isMobile }) => {
    await page.clock.setFixedTime(new Date('2026-10-01T14:32:00-03:00'));
    await interceptarSaidas(page);

    // Início → Linha Profissional → cinto com a cinta como variante (Polipropileno ou Couro).
    await page.goto('/');
    await page.getByRole('link', { name: 'Montar pedido →' }).click();
    await expect(page).toHaveURL(/\/linha\/profissional$/);
    await page.getByRole('article').filter({ hasText: CINTO }).getByRole('link', { name: '+ Montar grade' }).click();
    await expect(page).toHaveURL(/\/p\/cinto-para-carpinteiro-couro-cromo#grade$/);
    let grade = gradeDe(page);
    const adicionarCinto = grade.getByRole('button', { name: 'Adicionar ao pedido (6 un.)' });
    await preencherAteValer(grade.getByRole('textbox', { name: 'Couro' }), '6', adicionarCinto);
    await adicionarCinto.click();
    await expect(grade.getByRole('status')).toContainText('Adicionado ✓');
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();

    // Coleira de polipropileno: planilha no computador, sanfona no celular.
    await page.goto('/p/coleira-dupla-de-polipropileno');
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible(); // hidratou
    grade = gradeDe(page);
    if (isMobile) await montarColeiraNaSanfona(grade);
    else await montarColeiraNaPlanilha(page, grade);
    await grade.getByRole('button', { name: 'Adicionar ao pedido (45 un.)' }).click();
    await expect(grade.getByRole('button', { name: 'Atualizar pedido' })).toBeDisabled();

    // Coleira de couro com um eixo: Nº 08 pelo botão "+".
    await page.goto('/p/coleira-de-couro-natural-sem-destorcedor');
    await expect(page.getByRole('link', { name: 'Pedido, 2 produtos', exact: true })).toBeVisible(); // hidratou
    grade = gradeDe(page);
    for (let i = 0; i < 4; i += 1) await grade.getByRole('button', { name: 'Aumentar Nº 08' }).click();
    await grade.getByRole('button', { name: 'Adicionar ao pedido (4 un.)' }).click();

    // Página do pedido.
    await page.getByRole('link', { name: 'Pedido, 3 produtos', exact: true }).click();
    await expect(page).toHaveURL(/\/pedido$/);
    await expect(page.getByRole('heading', { level: 3 })).toHaveText([CINTO, COLEIRA, COLEIRA_COURO]);
    await expect(page.getByText('3 produtos · 55 un.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Nome da loja ou razão social' }).fill('Pet Shop Exemplo Ltda');
    await page.getByRole('textbox', { name: /^CNPJ/ }).fill('11.222.333/0001-81');
    await page.getByRole('textbox', { name: 'Cidade' }).fill('Chapecó');
    await page.getByRole('combobox', { name: 'UF' }).selectOption('SC');
    await page.getByRole('textbox', { name: 'Contato' }).fill('Maria');
    await page.getByRole('textbox', { name: /^Observações/ }).fill('entregar junto com o pedido anterior');
    await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();

    await expect.poll(() => linksAbertos(page)).toEqual([`https://wa.me/554935552636?text=${encodeURIComponent(MENSAGEM)}`]);
    const dialogo = page.getByRole('dialog', { name: 'Conseguiu enviar?' });
    await dialogo.getByRole('button', { name: 'Sim, limpar pedido' }).click();
    await expect(page.getByText('Seu pedido está vazio.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pedido, vazio' })).toBeVisible();
  });

  test('o pedido e os dados da loja sobrevivem a uma recarga, e a grade começa pelo pedido', async ({ page }) => {
    await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
    const grade = gradeDe(page);
    const adicionar = grade.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
    await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '3', adicionar);
    await adicionar.click();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();
    await expect(grade.getByRole('textbox', { name: 'Quantidade' })).toHaveValue('3');
    await expect(grade.getByRole('button', { name: 'Atualizar pedido' })).toBeDisabled();

    await page.goto('/pedido');
    await page.getByRole('textbox', { name: 'Contato' }).fill('Maria');
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Contato' })).toHaveValue('Maria');
  });

  test('trocar de layout preserva o que foi digitado e ainda não foi adicionado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a troca parte da planilha do computador');
    await page.goto('/p/coleira-dupla-de-polipropileno');
    const grade = gradeDe(page);
    const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
    await expect(planilha).toBeVisible(); // a planilha só aparece depois da hidratação
    await planilha.getByRole('textbox', { name: 'Nº 05, Azul', exact: true }).fill('12');
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(planilha).toHaveCount(0);
    await expect(grade.getByRole('button', { name: 'Azul, 12 un.' })).toHaveAttribute('aria-expanded', 'true');
    await expect(grade.getByRole('textbox', { name: 'Nº 05, Azul', exact: true })).toHaveValue('12');
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(planilha.getByRole('textbox', { name: 'Nº 05, Azul', exact: true })).toHaveValue('12');
    await expect(grade.getByRole('button', { name: 'Adicionar ao pedido (12 un.)' })).toBeEnabled();
  });

  test('pedido salvo com produto que saiu do catálogo e combinação inválida é corrigido ao abrir o site', async ({ page }) => {
    await semearPedido(page, [
      { produtoId: 'guia-antiga', nome: 'Guia Antiga', quantidades: { _: 3 } },
      { produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10, 'n-05|laranja': 2, 'n-99|preto': 1 } },
    ]);
    await page.goto('/linha/pet');
    const aviso = page.getByRole('status').filter({ hasText: 'Atualizamos seu pedido' });
    await expect(aviso).toContainText('Guia Antiga foi removido porque saiu do catálogo.');
    await expect(aviso).toContainText(`${COLEIRA}: 2 variações saíram do catálogo.`);
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();
    const cartao = page.getByRole('article').filter({ hasText: COLEIRA });
    await expect(cartao.getByText('No pedido · 10 un.')).toBeVisible();
    const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('ra-pedido-v1') ?? 'null'));
    expect(salvo.itens).toEqual([{ produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10 } }]);
    await aviso.getByRole('button', { name: 'Fechar' }).click();
    await expect(aviso).toHaveCount(0);
  });

  test('a página do pedido passa no axe, com itens e com os erros do formulário à vista', async ({ page }) => {
    await semearPedido(page, [
      { produtoId: 'cinto-para-carpinteiro-couro-cromo', nome: CINTO, quantidades: { couro: 6 } },
      { produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10, 'n-06|azul': 6 } },
    ]);
    await page.goto('/pedido');
    await expect(page.getByRole('heading', { level: 3 })).toHaveText([CINTO, COLEIRA]);
    await semViolacoesGraves(page);
    await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
    // O Next também tem um role="alert" (o anunciador de rotas): filtra pelo texto.
    await expect(page.getByRole('alert').filter({ hasText: 'Confira os campos destacados.' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toBeFocused();
    await semViolacoesGraves(page);
  });
});

test.describe('foco na planilha', () => {
  test('descer com o Enter não deixa a célula focada sob o cabeçalho nem sob a barra de total', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a planilha só existe a partir de 900 px');
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/p/coleira-dupla-de-polipropileno');
    const grade = gradeDe(page);
    const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
    await expect(planilha).toBeVisible(); // a planilha só aparece depois da hidratação
    const barra = grade.getByText('Total desta grade:').locator('xpath=ancestor::div[contains(@class,"sticky")][1]');
    const cabecalho = page.locator('header').first();
    const livre = async () => {
      const focada = await page.evaluate(() => {
        const r = document.activeElement!.getBoundingClientRect();
        return { topo: r.top, base: r.bottom };
      });
      const alturaCabecalho = (await cabecalho.boundingBox())!.height;
      const topoBarra = (await barra.boundingBox())!.y;
      expect(focada.topo).toBeGreaterThanOrEqual(alturaCabecalho);
      expect(focada.base).toBeLessThanOrEqual(topoBarra);
    };
    await planilha.getByRole('textbox', { name: 'Nº 02, Preto', exact: true }).focus();
    await livre();
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Enter');
      await livre();
    }
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('ArrowUp');
      await livre();
    }
  });
});
