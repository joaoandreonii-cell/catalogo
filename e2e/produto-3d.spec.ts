import { expect, test, type Locator, type Page } from '@playwright/test';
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

type Cor = (r: number, g: number, b: number) => boolean;
const couroVermelho: Cor = (r, g, b) => r > 90 && r > g * 1.6 && r > b * 1.6;
const couroNatural: Cor = (r, g, b) => r > 110 && r >= g && g > b && r - b > 20;
const fitaPreta: Cor = (r, g, b) => Math.max(r, g, b) < 75 && Math.max(r, g, b) - Math.min(r, g, b) < 25;

const COLEIRAS = [
  { nome: 'cromo', daTira: 'Couro cromo', daGuia: 'Meia argola', pagina: '/p/coleira-de-couro-cromo-sem-destorcedor', cor: couroVermelho },
  { nome: 'atanado', daTira: 'Couro atanado', daGuia: 'Meia argola', pagina: '/p/coleira-de-couro-natural-sem-destorcedor', cor: couroNatural },
  { nome: 'cromo com destorcedor', daTira: 'Couro cromo', daGuia: 'Destorcedor', pagina: '/p/coleira-de-couro-cromo-com-destorcedor', cor: couroVermelho },
  { nome: 'atanado com destorcedor', daTira: 'Couro atanado', daGuia: 'Destorcedor', pagina: '/p/coleira-de-couro-natural-atanado-com-destorcedor', cor: couroNatural },
  { nome: 'dupla', daTira: 'Couro duplo', daGuia: 'Destorcedor', pagina: '/p/coleira-de-couro-dupla-com-destorcedor', cor: couroVermelho },
  { nome: 'de polipropileno', daTira: 'Fita dupla', daGuia: 'Meia argola', fim: ['Ilhoses', 'Ponta costurada'], pagina: '/p/coleira-dupla-de-polipropileno', cor: fitaPreta },
];

/** Quanto do quadro tem a cor do couro: zero quer dizer que o modelo não foi desenhado. */
async function partesDeCouro(page: Page, daCor: Cor = couroVermelho): Promise<number> {
  const { data, info } = await sharp(await quadro(page).screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let couro = 0;
  for (let i = 0; i < data.length; i += 3) if (daCor(data[i], data[i + 1], data[i + 2])) couro++;
  return couro / (info.width * info.height);
}

const giro = (page: Page) => page.evaluate(() => (document.querySelector('model-viewer') as unknown as { getCameraOrbit(): { theta: number } }).getCameraOrbit().theta);

const marcador = (page: Page, letra: string) => page.getByTestId(`marcador-${letra}`);
const cartaoAberto = (page: Page) => quadro(page).getByRole('button', { name: 'Fechar' }).locator('xpath=ancestor::div[2]');

/** Põe a câmera de um lado do cinto, sem esperar a animação. */
const olharDe = (page: Page, graus: number) =>
  page.evaluate((g) => {
    const mv = document.querySelector('model-viewer') as unknown as { cameraOrbit: string; updateComplete: Promise<boolean>; jumpCameraToGoal(): void };
    mv.cameraOrbit = `${g}deg 74deg 1.05m`;
    return mv.updateComplete.then(() => mv.jumpCameraToGoal());
  }, graus);

/** Um dedo que desce no quadro, abaixo do cinto (ou no meio de `onde`), e anda `dx` e `dy` pixels. */
async function arrastar(page: Page, dx: number, dy: number, onde?: Locator) {
  const caixa = (await (onde ?? quadro(page)).boundingBox())!;
  const [x, y] = [caixa.x + caixa.width / 2, caixa.y + caixa.height * (onde ? 0.5 : 0.85)];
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

  for (const { nome, daTira, daGuia, fim = ['Furos de ajuste', 'Número do tamanho'], pagina, cor } of COLEIRAS) test(`a coleira ${nome}: abre a partir da capa, que não diz o tamanho, e cada destaque chega perto sem o cartão cobrir o marcador`, async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(pagina);
    await verEm3D(page).click();
    await expect(partes(page).getByRole('button')).toHaveText([`A${daTira}`, 'BFivela', `C${daGuia}`, 'DPassador', `E${fim[0]}`, `F${fim[1]}`]);
    await expect(partes(page).getByRole('button', { name: 'Fivela' })).toBeEnabled({ timeout: 30_000 });
    expect(await partesDeCouro(page, cor)).toBeGreaterThan(0.02);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    for (const [i, letra] of ['A', 'B', 'C', 'D', 'E', 'F'].entries()) {
      await partes(page).getByRole('button').nth(i).click();
      const cartao = cartaoAberto(page);
      await expect(cartao).toBeVisible();
      await expect(async () => {
        const [m, c, q] = [(await marcador(page, letra).boundingBox())!, (await cartao.boundingBox())!, (await quadro(page).boundingBox())!];
        expect(m.y + m.height - 8, `marcador ${letra}`).toBeLessThanOrEqual(c.y);
        expect(m.y, `marcador ${letra}`).toBeGreaterThanOrEqual(q.y);
        expect(m.x, `marcador ${letra}`).toBeGreaterThanOrEqual(q.x);
        expect(m.x + m.width, `marcador ${letra}`).toBeLessThanOrEqual(q.x + q.width);
      }).toPass({ timeout: 8_000 });
      await expect(marcador(page, letra)).toHaveCSS('opacity', '1');
    }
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
      const cartao = cartaoAberto(page);
      await expect(cartao).toBeVisible();
      await expect(async () => {
        const [m, c, q] = [await marcador(page, letra).boundingBox(), await cartao.boundingBox(), await quadro(page).boundingBox()];
        expect(m!.y + m!.height - 8, `marcador ${letra}`).toBeLessThanOrEqual(c!.y);
        expect(m!.y).toBeGreaterThanOrEqual(q!.y);
      }).toPass({ timeout: 8_000 });
    }
  });

  test('o marcador da peça que está atrás do cinto fica apagado, e volta quando ela vem para a frente', async ({ page }) => {
    await abrir3D(page);
    const pregos = marcador(page, 'D');
    await expect(pregos).toHaveCSS('opacity', '1');
    await olharDe(page, 180);
    await expect(pregos).toHaveCSS('opacity', '0.25');
    await olharDe(page, -20);
    await expect(pregos).toHaveCSS('opacity', '1');
  });

  for (const [nome, width, height] of [
    ['notebook', 1366, 650],
    ['celular deitado', 844, 390],
  ] as const) {
    test.describe(`${nome}, janela baixa`, () => {
      test.skip(({ isMobile }) => isMobile !== (nome === 'celular deitado'), 'tela do outro aparelho');
      test.use({ viewport: { width, height } });
      const alturaDoTopo = async (page: Page) => (await page.locator('header').first().boundingBox())!.height;

      test('o 3D aberto pela miniatura vem para a tela', async ({ page }) => {
        await page.goto(CINTO);
        await page.getByRole('button', { name: 'Modelo em 3D: Polipropileno' }).click();
        await expect(partes(page).getByRole('button', { name: 'Porta-pregos' })).toBeEnabled({ timeout: 30_000 });
        const [topo, q] = [await alturaDoTopo(page), (await quadro(page).boundingBox())!];
        const naTela = Math.min(q.y + q.height, height) - Math.max(q.y, topo);
        expect(naTela, 'pixels do quadro na tela').toBeGreaterThan(Math.min(q.height, height - topo) - 2);
      });

      test('o cartão aberto pelo marcador aparece inteiro, junto com a peça', async ({ page }) => {
        await abrir3D(page);
        await marcador(page, 'D').click();
        await expect(async () => {
          const [topo, m, c] = [await alturaDoTopo(page), (await marcador(page, 'D').boundingBox())!, (await cartaoAberto(page).boundingBox())!];
          expect(c.y + c.height, 'fim do cartão').toBeLessThanOrEqual(height);
          expect(m.y, 'marcador').toBeGreaterThanOrEqual(topo);
          expect(m.y + m.height - 8, 'marcador').toBeLessThanOrEqual(c.y);
        }).toPass({ timeout: 8_000 });
      });
    });
  }

  test('o aparelho perde o vídeo no meio: volta a foto, com um aviso, e o cinto aparece quando a pessoa abre de novo', async ({ playwright, baseURL, isMobile }) => {
    test.skip(isMobile, 'uma vez basta');
    // Num navegador só deste teste: derrubar o vídeo dele atrapalharia os outros.
    const navegador = await playwright.chromium.launch();
    try {
      const page = await navegador.newPage({ baseURL, reducedMotion: 'reduce' });
      await abrir3D(page);
      const controle = await navegador.newBrowserCDPSession();
      await controle.send('Browser.crashGpuProcess').catch(() => {});
      await expect(page.getByText('O 3D parou.')).toBeVisible({ timeout: 10_000 });
      await page.waitForTimeout(1_200);
      await verEm3D(page).click();
      await expect(partes(page).getByRole('button', { name: 'Porta-pregos' })).toBeEnabled({ timeout: 30_000 });
      await expect.poll(() => partesDeCouro(page)).toBeGreaterThan(0.02);
    } finally {
      await navegador.close();
    }
  });

  test('com a letra do aparelho no dobro do tamanho, o cartão cabe no quadro, abaixo do botão, e o "×" continua à mão', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tela estreita');
    await abrir3D(page);
    for (const [largura, letra] of [[390, '200%'], [320, '150%']] as const) {
      await page.setViewportSize({ width: largura, height: 740 });
      await page.evaluate((tamanho) => (document.documentElement.style.fontSize = tamanho), letra);
      for (const i of [0, 2, 5]) {
        await partes(page).getByRole('button').nth(i).click();
        const [c, b, q] = [(await cartaoAberto(page).boundingBox())!, (await page.getByRole('button', { name: 'Voltar à foto' }).boundingBox())!, (await quadro(page).boundingBox())!];
        expect(c.y, `${largura} px, destaque ${i}: topo do cartão`).toBeGreaterThanOrEqual(b.y + b.height);
        expect(c.y + c.height).toBeLessThanOrEqual(q.y + q.height);
        const titulo = cartaoAberto(page).locator('p').first();
        expect(await titulo.evaluate((el) => el.scrollWidth - el.clientWidth), `${largura} px, destaque ${i}: o título passa por baixo do "×"`).toBeLessThanOrEqual(0);
        // O texto que não couber rola dentro do cartão, e o título com o "×" fica no lugar.
        await cartaoAberto(page).evaluate((el) => (el.scrollTop = el.scrollHeight));
        const x = (await quadro(page).getByRole('button', { name: 'Fechar' }).boundingBox())!;
        expect(x.y).toBeGreaterThanOrEqual(c.y);
        expect(x.y + x.height).toBeLessThanOrEqual(c.y + c.height + 1);
      }
    }
  });

  test('um toque no couro não tira o cinto do lugar', async ({ page, isMobile }) => {
    await abrir3D(page);
    const alvo = () => page.evaluate(() => (document.querySelector('model-viewer') as unknown as { getCameraTarget(): object }).getCameraTarget());
    const antes = await alvo();
    const caixa = (await quadro(page).boundingBox())!;
    const couro = [caixa.x + caixa.width * 0.73, caixa.y + caixa.height * 0.68] as const;
    if (isMobile) await page.touchscreen.tap(...couro);
    else await page.mouse.click(...couro);
    await page.waitForTimeout(600);
    expect(await alvo()).toEqual(antes);
  });

  test('arrastar a partir de um marcador também gira o cinto; um toque nele abre o cartão', async ({ page, isMobile }) => {
    await abrir3D(page);
    const antes = await giro(page);
    if (isMobile) await arrastar(page, -120, 0, marcador(page, 'B'));
    else {
      const m = (await marcador(page, 'B').boundingBox())!;
      await page.mouse.move(m.x + m.width / 2, m.y + m.height / 2);
      await page.mouse.down();
      await page.mouse.move(m.x + m.width / 2 - 120, m.y + m.height / 2, { steps: 8 });
      await page.mouse.up();
    }
    await expect.poll(async () => Math.abs((await giro(page)) - antes)).toBeGreaterThan(0.3);
    await expect(cartaoAberto(page)).toHaveCount(0);

    await olharDe(page, -20);
    if (isMobile) await marcador(page, 'B').tap();
    else await marcador(page, 'B').click();
    await expect(cartaoAberto(page)).toBeVisible();
  });
});
