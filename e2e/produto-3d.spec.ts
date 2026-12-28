import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { semViolacoesGraves } from './apoio-pedido';

const CINTO = '/p/cinto-para-carpinteiro-couro-cromo';
const FOTO_COURO = 'Cinto para Carpinteiro Rebitado em Couro Vermelho';
const DO_3D = /\/modelos\/.+\.(glb|hdr)/;

const quadro = (page: Page) => page.locator('.aspect-square').first();
const partes = (page: Page) => page.getByRole('list', { name: 'Partes do produto' });
const verEm3D = (page: Page) => page.getByRole('button', { name: 'Ver em 3D', exact: true });

async function abrir3D(page: Page) {
  await page.goto(CINTO);
  await verEm3D(page).click();
  await expect(partes(page).getByRole('button', { name: 'Porta-pregos' })).toBeEnabled({ timeout: 30_000 });
}

/** Quanto do quadro tem a cor do couro: zero quer dizer que o modelo não foi desenhado. */
async function partesDeCouro(page: Page): Promise<number> {
  const { data, info } = await sharp(await quadro(page).screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let couro = 0;
  for (let i = 0; i < data.length; i += 3) if (data[i] > 90 && data[i] > data[i + 1] * 1.6 && data[i] > data[i + 2] * 1.6) couro++;
  return couro / (info.width * info.height);
}

const giro = (page: Page) => page.evaluate(() => (document.querySelector('model-viewer') as unknown as { getCameraOrbit(): { theta: number } }).getCameraOrbit().theta);

/** Um dedo que desce no quadro, abaixo do cinto, e anda `dx` e `dy` pixels. */
async function arrastar(page: Page, dx: number, dy: number) {
  const caixa = (await quadro(page).boundingBox())!;
  const [x, y] = [caixa.x + caixa.width / 2, caixa.y + caixa.height * 0.85];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test.describe('produto em 3D', () => {
  // Aqui quem desenha é o processador, e não a placa de vídeo. Por isso, um teste de cada vez e sem o giro automático: com ele, a página fica a 3 quadros por segundo.
  test.describe.configure({ mode: 'default', timeout: 90_000 });
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('só baixa no toque, desenha o cinto, abre um destaque e volta à foto', async ({ page }) => {
    const pedidos: string[] = [];
    page.on('request', (r) => DO_3D.test(r.url()) && pedidos.push(r.url()));
    await page.goto(CINTO);
    await page.waitForLoadState('networkidle');
    expect(pedidos).toEqual([]);

    await verEm3D(page).click();
    await expect(partes(page).getByRole('button')).toHaveText(['APorta-martelo e esquadro', 'BPorta-trena e lápis', 'CCinta de polipropileno', 'DPorta-pregos', 'EFivela e passador', 'FRebites']);
    const pregos = partes(page).getByRole('button', { name: 'Porta-pregos' });
    await expect(pregos).toBeEnabled({ timeout: 30_000 });
    expect(pedidos).toHaveLength(2);
    expect(await partesDeCouro(page)).toBeGreaterThan(0.02);

    await pregos.click();
    await expect(quadro(page).getByText('A bolsa maior, reforçada com rebites nas laterais. Suporta mais de 1 kg.')).toBeVisible();
    await semViolacoesGraves(page);
    await page.keyboard.press('Escape');
    await expect(quadro(page).getByText('A bolsa maior')).toHaveCount(0);
    await page.getByRole('button', { name: 'Voltar à foto' }).click();
    await expect(verEm3D(page)).toBeVisible();
    await expect(page.locator('model-viewer')).toHaveCount(0);
  });

  test('a grade de pedido leva de volta à foto do couro', async ({ page }) => {
    await abrir3D(page);
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    await grade.getByRole('button', { name: 'Aumentar Polipropileno' }).click();
    await expect(page.locator('model-viewer')).toHaveCount(1);
    await grade.getByRole('button', { name: 'Aumentar Couro' }).click();
    await expect(page.getByRole('main').getByRole('img', { name: FOTO_COURO })).toBeVisible();
    await expect(page.locator('model-viewer')).toHaveCount(0);
  });

  test('a conexão cai no meio: fica a foto, com um aviso, e tocar de novo abre', async ({ page }) => {
    await page.route(DO_3D, (rota) => rota.abort('connectionreset'), { times: 1 });
    await page.goto(CINTO);
    await verEm3D(page).click();
    await expect(page.getByText('O 3D não abriu.')).toBeVisible({ timeout: 20_000 });
    await verEm3D(page).click();
    await expect(partes(page).getByRole('button', { name: 'Porta-pregos' })).toBeEnabled({ timeout: 30_000 });
    expect(await partesDeCouro(page)).toBeGreaterThan(0.02);
  });

  test('no celular, arrastar para cima rola a página e arrastar para o lado gira o cinto', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'gesto de toque');
    await abrir3D(page);
    const antes = await giro(page);
    await arrastar(page, -150, 0);
    await expect.poll(async () => Math.abs((await giro(page)) - antes)).toBeGreaterThan(0.3);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await arrastar(page, 0, -200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  });

  test('na tela de 320 px, nada passa da largura e o cartão de cada destaque não cobre o marcador dele', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tela estreita');
    await page.setViewportSize({ width: 320, height: 640 });
    await abrir3D(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    for (const [i, letra] of ['A', 'B', 'C', 'D', 'E', 'F'].entries()) {
      await partes(page).getByRole('button').nth(i).click();
      const cartao = quadro(page).getByRole('button', { name: 'Fechar' }).locator('xpath=ancestor::div[2]');
      await expect(cartao).toBeVisible();
      await expect(async () => {
        const [m, c, q] = [await page.getByTestId(`marcador-${letra}`).boundingBox(), await cartao.boundingBox(), await quadro(page).boundingBox()];
        expect(m!.y + m!.height - 8, `marcador ${letra}`).toBeLessThanOrEqual(c!.y);
        expect(m!.y).toBeGreaterThanOrEqual(q!.y);
      }).toPass({ timeout: 8_000 });
    }
  });
});
