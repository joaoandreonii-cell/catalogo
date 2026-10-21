import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const CINTO = '/p/cinto-para-carpinteiro-couro-cromo';
const COLEIRA = '/p/coleira-dupla-de-polipropileno';
/** Os textos alternativos das fotos das duas variantes do cinto mesclado (na cópia fixa). */
const FOTO_POLIPROPILENO = 'Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno';
const FOTO_COURO = 'Cinto para Carpinteiro Rebitado em Couro Vermelho';

test.describe('produto', () => {
  test('cinto mesclado (REFs 1727 e 1690): trilha, REFs, ficha, tabela de referências e pontos que destacam a legenda', async ({ page }) => {
    await page.goto(CINTO);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo');
    const trilha = page.getByRole('navigation', { name: 'Trilha' });
    await expect(trilha.getByRole('link', { name: 'Linha Profissional' })).toHaveAttribute('href', '/linha/profissional');
    await expect(trilha.getByRole('link', { name: 'Cintos para Carpinteiro' })).toHaveAttribute(
      'href',
      '/linha/profissional?categoria=cintos-carpinteiro',
    );
    await expect(page.getByRole('main').getByText('REFS. 1727 · 1690')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Ficha técnica' }).getByRole('row', { name: /Porta-pregos/ })).toBeVisible();
    const referencias = page.getByRole('table', { name: 'Referências' });
    await expect(referencias.getByRole('columnheader')).toHaveText(['Cinta', 'Ref.']);
    await expect(referencias.getByRole('rowheader')).toHaveText(['Polipropileno', 'Couro']);

    const ponto = page.getByRole('button', { name: /^Ponto A:/ });
    await ponto.click();
    await expect(ponto).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('li[aria-current="true"]')).toHaveText(/Porta-pregos/);
    await semViolacoesGraves(page);
  });

  test('variantes: a foto leva o nome e a REF, a grade mostra a miniatura e mexer numa variante leva a galeria à foto dela', async ({ page }) => {
    await page.goto(CINTO);
    const principal = page.getByRole('main');
    await expect(principal.getByRole('img', { name: FOTO_POLIPROPILENO })).toBeVisible();
    await expect(principal.getByText('Polipropileno · Ref. 1727')).toBeVisible();
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    const lista = grade.getByRole('list', { name: 'Cinta' });
    await expect(lista.locator('img')).toHaveCount(2);
    await grade.getByRole('button', { name: 'Aumentar Couro' }).click();
    await expect(principal.getByRole('img', { name: FOTO_COURO })).toBeVisible();
    await expect(principal.getByText('Couro · Ref. 1690')).toBeVisible();
    await semViolacoesGraves(page);
  });

  test('quem chega pela busca com ?ref= da variante abre na foto dela, com a linha da grade destacada', async ({ page }) => {
    await page.goto(`${CINTO}?ref=1690`);
    await expect(page.getByRole('main').getByRole('img', { name: FOTO_COURO })).toBeVisible();
    await expect(page.getByRole('main').getByText('Couro · Ref. 1690')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Grade de pedido' }).locator('[aria-current="true"]:visible')).toContainText('Couro');
  });

  test('os endereços antigos dos cintos levam ao produto mesclado', async ({ page }) => {
    await page.goto('/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro');
    await expect(page).toHaveURL(/\/p\/cinto-para-carpinteiro-couro-cromo$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo');
  });

  test('a descrição formatada: subtítulos no estilo do site e listas', async ({ page }) => {
    await page.goto('/p/bainha-couro-para-facao');
    const principal = page.getByRole('main');
    await expect(principal.getByRole('heading', { level: 2, name: 'Características' })).toBeVisible();
    await expect(principal.getByRole('listitem').filter({ hasText: 'Costurada com linha sintética' })).toBeVisible();
  });

  test('coleira de polipropileno: tabela Tamanho · Ref. · Medida e ?ref= destaca a linha', async ({ page }) => {
    await page.goto(`${COLEIRA}?ref=1596`);
    const tabela = page.getByRole('table', { name: 'Medidas' });
    await expect(tabela.getByRole('columnheader')).toHaveText(['Tamanho', 'Ref.', 'Medida']);
    await expect(tabela.getByRole('row')).toHaveCount(14);
    const linha = tabela.locator('tr[aria-current="true"]');
    await expect(linha).toHaveCount(1);
    await expect(linha.getByRole('rowheader')).toHaveText('Nº 05');
    await expect(linha).toBeInViewport();
    // A grade também destaca o Nº 05: a linha da planilha no computador, a da faixa aberta no celular.
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    await expect(grade.locator('[aria-current="true"]:visible')).toHaveCount(1);
    await expect(grade.locator('[aria-current="true"]:visible')).toContainText('Nº 05');
    await semViolacoesGraves(page);
  });

  test('bainha: sem tabela de medidas e com um controle de quantidade por tamanho na grade de pedido', async ({ page }) => {
    await page.goto('/p/bainha-couro-para-facao');
    await expect(page.getByRole('table', { name: 'Medidas' })).toHaveCount(0);
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    await expect(grade.getByRole('list', { name: 'Tamanho do facão' }).getByRole('listitem')).toHaveCount(6);
    await expect(grade.getByRole('textbox', { name: '10"', exact: true })).toHaveValue('0');
    await expect(grade.getByRole('link', { name: /WhatsApp/ })).toHaveCount(0);
  });

  test('"+ Montar grade" no cartão leva à grade de pedido do produto', async ({ page }) => {
    await page.goto('/linha/pet');
    await page
      .getByRole('article')
      .filter({ hasText: 'Coleira Dupla de Polipropileno' })
      .getByRole('link', { name: '+ Montar grade' })
      .click();
    await expect(page).toHaveURL(/\/p\/coleira-dupla-de-polipropileno#grade$/);
    await expect(page.getByRole('region', { name: 'Grade de pedido' })).toBeInViewport();
  });

  test('tocar na foto do cartão abre a página do produto, no topo e sem a âncora da grade', async ({ page }) => {
    await page.goto('/linha/pet');
    const foto = page.getByRole('article').filter({ hasText: 'Coleira Dupla de Polipropileno' }).locator('img').first();
    await foto.scrollIntoViewIfNeeded();
    const caixa = (await foto.boundingBox())!;
    await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
    await expect(page).toHaveURL(/\/p\/coleira-dupla-de-polipropileno$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coleira Dupla de Polipropileno');
  });

  test('"Mesma categoria" mostra até 4 outras coleiras', async ({ page }) => {
    await page.goto(COLEIRA);
    const secao = page.getByRole('region', { name: 'Mesma categoria' });
    await expect(secao.getByRole('article')).toHaveCount(4);
    await expect(secao.getByText('Coleira Dupla de Polipropileno', { exact: true })).toHaveCount(0);
  });

  test('a categoria da trilha abre a linha já filtrada', async ({ page }) => {
    await page.goto('/p/bainha-couro-para-facao');
    await page.getByRole('navigation', { name: 'Trilha' }).getByRole('link', { name: 'Bainhas para Facão' }).click();
    await expect(page).toHaveURL(/\/linha\/profissional\?categoria=bainhas$/);
    await expect(page.getByRole('article')).toHaveCount(2);
  });

  test('produto que não existe cai no 404 "Produto não encontrado"', async ({ page }) => {
    const resposta = await page.goto('/p/nao-existe');
    expect(resposta?.status()).toBe(404);
    await expect(page).toHaveTitle('Produto não encontrado | Pacce Coleiras');
    await expect(page.getByRole('heading', { level: 1, name: 'Produto não encontrado' })).toBeVisible();
  });
});
