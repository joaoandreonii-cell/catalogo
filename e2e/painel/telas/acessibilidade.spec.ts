import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarNoPainel, ipDeTeste } from './apoio-telas';

// Estes testes só mexem no rascunho (no navegador): nada vai para o repositório de mentira, que os outros arquivos usam.
test.use({ extraHTTPHeaders: ipDeTeste(31) });

const COLEIRA = '/admin/produto?id=coleira-dupla-de-polipropileno';
const NOME_LONGO = 'Coleira Dupla de Polipropileno com um Nome Comprido Demais para Caber em Duas Linhas do PDF';

async function semViolacoes(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test('o editor com avisos na tela: nome acima do limite do PDF, lembrete da grade, foto recusada e pontos de anatomia abertos', async ({ page }) => {
  await entrarNoPainel(page, COLEIRA);
  await page.getByLabel('Nome', { exact: true }).fill(NOME_LONGO);
  await expect(page.getByText('acima de 90 o produto pode ocupar 2 páginas no PDF').first()).toBeVisible();
  await page.getByLabel('Nome do eixo principal').fill('');
  await expect(page.getByText('Dê um nome ao eixo principal.')).toBeVisible();
  const fotos = page.getByRole('region', { name: 'Fotos' });
  await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'lista.txt', mimeType: 'text/plain', buffer: Buffer.from('não é uma foto') });
  await expect(fotos.getByText('Este arquivo não é uma imagem.', { exact: false })).toBeVisible();
  await fotos.getByText(/^Pontos de anatomia/).first().click();
  await semViolacoes(page);
});

test('o diálogo de publicar com um erro (descrição vazia) e um aviso (a revisar)', async ({ page }) => {
  await entrarNoPainel(page, COLEIRA);
  await page.getByLabel(/^Descrição/).fill('');
  await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('region', { name: 'Corrija antes de publicar' })).toBeVisible();
  await semViolacoes(page);
});

test('o diálogo de excluir produto, com as fotos que saem junto', async ({ page }) => {
  await entrarNoPainel(page);
  const linha = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Coleira Dupla de Polipropileno', exact: true }) });
  await linha.getByRole('button', { name: 'Excluir' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Excluir "Coleira Dupla de Polipropileno"?' });
  await expect(dialogo).toBeVisible();
  await semViolacoes(page);
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toHaveCount(0);
});
