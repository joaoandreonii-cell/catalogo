import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import sharp from 'sharp';
import { commitExterno, repositorio } from '../apoio';
import { entrarNoPainel, ipDeTeste, jpegDeTeste } from './apoio-telas';
import { COLUNAS_DA_PLANILHA } from '../../../src/lib/precos/planilha';
import { escreverXlsx } from '../../../src/lib/precos/xlsx';
import { lerZip } from '../../../src/lib/precos/zip';

// Estes testes publicam no mesmo repositório de mentira, e o "No ar" de uma publicação só vale se nenhuma outra vier depois dela:
// por isso rodam um de cada vez, na ordem.
test.describe.configure({ mode: 'serial' });
test.use({ extraHTTPHeaders: ipDeTeste(21) });

const ID = 'guia-reforcada';
const CAMINHO_DO_PRODUTO = `content/produtos/${ID}.json`;

type ProdutoPublicado = { nome: string; resumo: string; linha: string; categoria: string; ativo: boolean; fotos: { arquivo: string; alt: string; pontos: { x: number; y: number; texto: string }[] }[]; grade: { principal: { nome: string; valores: { id: string; rotulo?: string }[] } | null } };

async function produtoNoRepositorio(request: APIRequestContext): Promise<ProdutoPublicado> {
  const { arquivos } = await repositorio(request);
  return JSON.parse(arquivos[CAMINHO_DO_PRODUTO]) as ProdutoPublicado;
}

/** Publica pelo botão da barra de cima e espera o "No ar ✓" (o site de mentira atualiza `/versao.json` 300 ms depois). */
async function publicar(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  await dialogo.getByRole('button', { name: 'Publicar agora' }).click();
  await expect(dialogo.getByText('No ar ✓ (site e PDFs atualizados)')).toBeVisible({ timeout: 45_000 });
  await dialogo.getByRole('button', { name: 'Fechar' }).click();
  // Fechado o aviso, a barra volta ao normal: nada para publicar.
  await expect(page.getByRole('banner').getByRole('button', { name: 'Publicar', exact: true })).toBeDisabled();
}

test('cria um produto com fotos de verdade, ponto de anatomia arrastado e grade, e publica', async ({ page, request }) => {
  await entrarNoPainel(page);

  // Novo produto
  await page.getByRole('button', { name: 'Novo produto' }).click();
  const novo = page.getByRole('dialog', { name: 'Novo produto' });
  await novo.getByLabel('Nome do produto').fill('Guia Reforçada');
  await novo.getByLabel('Linha', { exact: true }).selectOption({ label: 'Linha Pet' });
  await novo.getByLabel('Categoria').selectOption({ label: 'Coleiras' });
  await novo.getByRole('button', { name: 'Criar produto' }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/produto\\?id=${ID}$`));
  await expect(page.getByRole('heading', { name: 'Guia Reforçada', level: 1 })).toBeVisible();

  // Textos obrigatórios
  await page.getByLabel('Resumo (aparece nos cartões e no PDF)').fill('Guia de couro reforçada com costura dupla.');
  await page.getByLabel(/^Descrição/).fill('Guia reforçada para cães de porte médio e grande.\n\nCostura dupla nas pontas.');

  // Fotos: uma em pé (EXIF 6, 3000×1500 nos pixels) e uma comum
  const fotos = page.getByRole('region', { name: 'Fotos' });
  await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'em-pe.jpg', mimeType: 'image/jpeg', buffer: await jpegDeTeste({ largura: 3000, altura: 1500, orientacao: 6 }) });
  await expect(fotos.getByLabel('Texto alternativo da foto 1')).toHaveValue('Guia Reforçada');
  await fotos.getByLabel('Escolher fotos').setInputFiles({ name: 'comum.jpg', mimeType: 'image/jpeg', buffer: await jpegDeTeste({ largura: 800, altura: 600 }) });
  await expect(fotos.getByLabel('Texto alternativo da foto 2')).toHaveValue('Guia Reforçada, foto 2');
  await expect(fotos.getByText('Nova, ainda não publicada')).toHaveCount(2);
  await fotos.getByLabel('Texto alternativo da foto 1').fill('Guia reforçada vista de frente');

  // A segunda sobe e passa a ser a capa; sobe de volta para a ordem original
  await fotos.getByRole('button', { name: 'Subir a foto 2' }).click();
  await expect(fotos.getByLabel('Texto alternativo da foto 1')).toHaveValue('Guia Reforçada, foto 2');
  await fotos.getByRole('button', { name: 'Descer a foto 1' }).click();
  await expect(fotos.getByLabel('Texto alternativo da foto 1')).toHaveValue('Guia reforçada vista de frente');

  // Ponto de anatomia na foto 2 (a horizontal, que cabe inteira na janela): toca para criar e arrasta com o mouse
  const primeira = fotos.getByRole('listitem').nth(1);
  await primeira.getByText('Pontos de anatomia (0/6)').click();
  const imagem = primeira.getByRole('img', { name: /^Foto para marcar os pontos/ });
  await expect(imagem).toBeVisible();
  await expect.poll(async () => (await imagem.boundingBox())?.height ?? 0).toBeGreaterThan(50);
  const caixa = (await imagem.boundingBox())!;
  await imagem.click({ position: { x: caixa.width * 0.5, y: caixa.height * 0.5 } });
  await expect(primeira.getByLabel('Legenda do ponto A')).toBeFocused();
  await primeira.getByLabel('Legenda do ponto A').fill('Argola de metal');
  await expect(primeira.getByText('Pontos de anatomia (1/6)')).toBeVisible();
  const marcador = primeira.getByRole('button', { name: /^Ponto A: Argola de metal/ });
  // As medidas valem para a rolagem de agora (o foco na legenda rolou a página): trago a foto de volta à janela e meço de novo.
  await imagem.scrollIntoViewIfNeeded();
  const centro = (await marcador.boundingBox())!;
  const atual = (await imagem.boundingBox())!;
  await page.mouse.move(centro.x + centro.width / 2, centro.y + centro.height / 2);
  await page.mouse.down();
  await page.mouse.move(atual.x + atual.width * 0.75, atual.y + atual.height * 0.25, { steps: 8 });
  await page.mouse.up();
  const x = Number(await primeira.getByLabel('Horizontal do ponto A (%)').inputValue());
  const y = Number(await primeira.getByLabel('Vertical do ponto A (%)').inputValue());
  expect(x).toBeGreaterThan(70);
  expect(x).toBeLessThan(80);
  expect(y).toBeGreaterThan(20);
  expect(y).toBeLessThan(30);

  // Grade com um eixo (dois tamanhos)
  await page.getByLabel('Um eixo').check();
  await page.getByLabel(/^Nome do eixo principal/).fill('Tamanho');
  await page.getByLabel(/^Colar lista de valores do eixo principal/).fill('Nº 02, Nº 03');
  await page.getByRole('button', { name: 'Criar valores da lista' }).click();
  await expect(page.getByRole('button', { name: 'Remover o valor 2 do eixo principal' })).toBeVisible();

  // A pré-visualização acompanha: o cartão mostra o nome e o resumo da grade
  const previa = page.getByRole('complementary', { name: 'Pré-visualização' });
  await expect(previa.getByRole('heading', { name: 'Guia Reforçada' })).toBeVisible();
  await expect(previa.getByText('Nº 02 · Nº 03')).toBeVisible();

  // Publicar
  await expect(page.getByRole('banner').getByText(/alterações não publicadas|alteração não publicada/)).toBeVisible();
  await publicar(page);
  await expect(page.getByRole('banner').getByText('Nada para publicar')).toBeVisible();

  // No repositório: o commit, o produto e as fotos
  const { historico } = await repositorio(request);
  expect(historico[0].mensagem).toMatch(/^Painel: cria Guia Reforçada \(\+2 alterações\)$/);
  const produto = await produtoNoRepositorio(request);
  expect(produto).toMatchObject({ nome: 'Guia Reforçada', linha: 'pet', categoria: 'coleiras', ativo: true });
  expect(produto.fotos.map((f) => f.alt)).toEqual(['Guia reforçada vista de frente', 'Guia Reforçada, foto 2']);
  expect(produto.fotos[0].pontos).toEqual([]);
  expect(produto.fotos[1].pontos).toHaveLength(1);
  expect(produto.fotos[1].pontos[0].texto).toBe('Argola de metal');
  expect(produto.fotos[1].pontos[0].x).toBeCloseTo(x, 1);
  expect(produto.fotos[1].pontos[0].y).toBeCloseTo(y, 1);
  expect(produto.grade.principal?.valores.map((v) => v.rotulo)).toEqual(['Nº 02', 'Nº 03']);

  const bytes = async (arquivo: string) => Buffer.from(await (await request.get(`/__teste/arquivo?caminho=${encodeURIComponent(`content/fotos/${arquivo}`)}`)).body());
  const emPe = sharp(await bytes(produto.fotos[0].arquivo));
  const metadadosEmPe = await emPe.metadata();
  // 3000×1500 com EXIF 6 é uma foto em pé de 1500×3000: reduzida a 2000 de lado maior, sem EXIF, já girada (vermelho em cima, azul embaixo)
  expect(metadadosEmPe).toMatchObject({ format: 'jpeg', width: 1000, height: 2000 });
  expect(metadadosEmPe.orientation ?? 1).toBe(1);
  const { data, info } = await emPe.raw().toBuffer({ resolveWithObject: true });
  const pixel = (px: number, py: number) => [...data.subarray((py * info.width + px) * info.channels, (py * info.width + px) * info.channels + 3)];
  const [rCima, , bCima] = pixel(500, 150);
  const [rBaixo, , bBaixo] = pixel(500, 1850);
  expect(rCima).toBeGreaterThan(bCima + 60);
  expect(bBaixo).toBeGreaterThan(rBaixo + 60);
  expect(await sharp(await bytes(produto.fotos[1].arquivo)).metadata()).toMatchObject({ format: 'jpeg', width: 800, height: 600 });

  // Enquanto o build não gera as imagens do site, a lista mostra a foto como "processando"
  await page.getByRole('link', { name: 'Produtos', exact: true }).first().click();
  const linha = page.getByRole('link', { name: 'Guia Reforçada', exact: true }).locator('xpath=ancestor::li');
  await expect(linha.getByRole('img', { name: /\(processando\)$/ })).toBeVisible();
});

test('uma alteração de outra pessoa no mesmo produto vira conflito, resolvido ao abrir', async ({ page, request }) => {
  await entrarNoPainel(page, `/admin/produto?id=${ID}`);
  await page.getByLabel('Nome', { exact: true }).fill('Guia Reforçada Plus');
  await expect(page.getByRole('banner').getByText('1 alteração não publicada')).toBeVisible();
  // O rascunho leve é gravado em 50 ms; só então alguém publica a mesma ficha por outro caminho.
  await page.waitForTimeout(150);
  const atual = await produtoNoRepositorio(request);
  await commitExterno(request, { [CAMINHO_DO_PRODUTO]: `${JSON.stringify({ ...atual, resumo: 'Resumo mudado por outra pessoa.' }, null, 2)}\n` }, 'Ajuste feito por fora');

  await page.reload();
  const conflitos = page.getByRole('region', { name: /mudou no catálogo publicado|mudaram no catálogo publicado/ });
  await expect(conflitos).toBeVisible();
  await expect(conflitos.getByText('Outra publicação também alterou este item.')).toBeVisible();
  // Com o conflito na tela, acima do título dela, o axe não acha nada.
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await conflitos.getByRole('button', { name: 'Manter a minha versão' }).click();
  await expect(conflitos).toHaveCount(0);
  await publicar(page);

  const produto = await produtoNoRepositorio(request);
  expect(produto.nome).toBe('Guia Reforçada Plus');
});

test('o histórico desfaz a última publicação e o catálogo volta ao que era', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/historico');
  await expect(page.getByRole('heading', { name: 'Histórico', level: 1 })).toBeVisible();
  await expect(page.getByText('Versão atual')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer a última publicação' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Desfazer a última publicação?' });
  await expect(dialogo).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dialogo.getByRole('button', { name: 'Desfazer publicação' }).click();
  await expect(page.getByRole('main').getByText('No ar ✓ (site e PDFs atualizados)')).toBeVisible({ timeout: 45_000 });

  // Volta ao catálogo de antes: o nome de antes, e o resumo que a outra pessoa tinha posto
  const produto = await produtoNoRepositorio(request);
  expect(produto).toMatchObject({ nome: 'Guia Reforçada', resumo: 'Resumo mudado por outra pessoa.' });
  const { historico } = await repositorio(request);
  expect(historico[0].mensagem).toMatch(/^Painel: volta o catálogo para/);
});

test('digita, cola uma coluna do Excel, reajusta só o Atacado e publica os preços', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/precos');
  await expect(page.getByRole('heading', { name: 'Preços', level: 1 })).toBeVisible();
  const campo = (rotulo: string, categoria: 'Lojista' | 'Atacado') => page.getByLabel(`Coleira Dupla de Polipropileno, ${rotulo}, preço ${categoria}`);

  await campo('Nº 07', 'Lojista').fill('11,20');
  await campo('Nº 07', 'Lojista').press('Enter');
  // O Excel copia uma coluna com uma quebra de linha no fim; o evento de colar leva o texto como na área de transferência.
  await campo('Nº 07', 'Atacado').evaluate((el, texto) => {
    const dados = new DataTransfer();
    dados.setData('text/plain', texto);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dados, bubbles: true, cancelable: true }));
  }, '9,90\r\n10,50\r\n11,00\r\n');
  await expect(page.getByText('3 preços colados em Atacado.')).toBeVisible();
  await expect(campo('Nº 09', 'Atacado')).toHaveValue('11,00');

  await page.getByRole('button', { name: 'Reajustar preços…' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Reajustar preços' });
  await dialogo.getByRole('checkbox', { name: 'Lojista' }).uncheck();
  await dialogo.getByLabel('Percentual (%)').fill('10');
  await dialogo.getByRole('button', { name: 'Aplicar reajuste' }).click();
  await expect(page.getByText(/^Reajuste de \+10% aplicado em Atacado: 10 preços mudaram\./)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await publicar(page);

  const { arquivos, historico } = await repositorio(request);
  const publicados = JSON.parse(arquivos['content/precos.json']) as { precos: Record<string, Record<string, { lojista?: number; atacado?: number }>> };
  expect(publicados.precos['coleira-dupla-de-polipropileno']).toMatchObject({
    'n-02': { lojista: 780, atacado: 759 },
    'n-07': { lojista: 1120, atacado: 1089 },
    'n-08': { atacado: 1155 },
    'n-09': { atacado: 1210 },
  });
  expect(publicados.precos['cinto-para-carpinteiro-couro-cromo']).toEqual({ polipropileno: { lojista: 7900, atacado: 7700 }, couro: { lojista: 8900, atacado: 8690 } });
  expect(historico[0].mensagem).toBe('Painel: altera Preços');
});

test('baixa a planilha de preços, importa uma versão mudada e publica', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/precos');
  await expect(page.getByRole('heading', { name: 'Preços', level: 1 })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar planilha (Excel)' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^precos-pacce-\d{4}-\d{2}-\d{2}\.xlsx$/);
  const baixada = await lerZip(new Uint8Array(fs.readFileSync(await download.path())));
  expect(new TextDecoder().decode(baixada.get('xl/worksheets/sheet1.xml'))).toContain('coleira-dupla-de-polipropileno/n-02');

  // A planilha que volta, feita pelo mesmo gravador do painel: o Nº 02 da coleira com os dois preços novos.
  const mudada = escreverXlsx({
    aba: 'Preços',
    colunas: COLUNAS_DA_PLANILHA,
    linhas: [[null, null, null, null, null, 8.5, 7.5, 'coleira-dupla-de-polipropileno/n-02']],
  });
  await page.getByLabel('Planilha de preços para importar').setInputFiles({ name: 'precos.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(mudada) });
  const dialogo = page.getByRole('dialog', { name: 'Importar planilha' });
  await expect(dialogo.getByText('2 preços mudam:')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dialogo.getByRole('button', { name: 'Aplicar 2 mudanças' }).click();
  await expect(page.getByText(/^Planilha importada: 2 preços mudaram\./)).toBeVisible();
  await publicar(page);

  const { arquivos } = await repositorio(request);
  const publicados = JSON.parse(arquivos['content/precos.json']) as { precos: Record<string, Record<string, { lojista?: number; atacado?: number }>> };
  expect(publicados.precos['coleira-dupla-de-polipropileno']['n-02']).toEqual({ lojista: 850, atacado: 750 });
});
