import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const CINTO = '/p/cinto-para-carpinteiro-couro-cromo-e-polipropileno';
const COLEIRA = '/p/coleira-dupla-de-polipropileno';

test.describe('produto', () => {
  test('cinto da ref. 1727: trilha, REF, ficha e pontos de anatomia que destacam a legenda', async ({ page }) => {
    await page.goto(CINTO);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinto para Carpinteiro em Couro Cromo com Cinta de Polipropileno');
    const trilha = page.getByRole('navigation', { name: 'Trilha' });
    await expect(trilha.getByRole('link', { name: 'Linha Profissional' })).toHaveAttribute('href', '/linha/profissional');
    await expect(trilha.getByRole('link', { name: 'Cintos para Carpinteiro' })).toHaveAttribute(
      'href',
      '/linha/profissional?categoria=cintos-carpinteiro',
    );
    await expect(page.getByRole('main').getByText('REF. 1727')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Ficha técnica' }).getByRole('row', { name: /Porta-pregos/ })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Medidas' })).toHaveCount(0);

    const ponto = page.getByRole('button', { name: /^Ponto A:/ });
    await ponto.click();
    await expect(ponto).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('li[aria-current="true"]')).toHaveText(/Porta-pregos/);
    await semViolacoesGraves(page);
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
    await expect(page).toHaveTitle('Produto não encontrado | Real Acessórios');
    await expect(page.getByRole('heading', { level: 1, name: 'Produto não encontrado' })).toBeVisible();
  });
});
