import { expect, type Page } from '@playwright/test';
import sharp from 'sharp';
import { SENHA_DO_PAINEL } from '../apoio';

/** Cada arquivo de teste usa um IP próprio no limite de tentativas de senha, para um não bloquear o outro. */
export function ipDeTeste(final: number) {
  return { 'cf-connecting-ip': `10.20.30.${final}` };
}

/** Entra no painel pela tela de entrada, como a pessoa faria, e espera a lista de produtos. */
export async function entrarNoPainel(page: Page, destino = '/admin') {
  await page.goto(destino === '/admin' ? '/admin/entrar' : `/admin/entrar?voltar=${encodeURIComponent(destino)}`);
  await page.getByLabel('Senha').fill(SENHA_DO_PAINEL);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('navigation', { name: 'Telas do painel' })).toBeVisible();
}

/**
 * Uma foto JPEG de verdade para enviar. `orientacao` é o valor do EXIF (6 = o celular tirou a foto em pé): o arquivo é
 * `largura × altura` nos pixels, mas deve ser mostrado girado. A esquerda é vermelha e a direita, azul, para a rotação ser visível.
 */
export async function jpegDeTeste({ largura, altura, orientacao }: { largura: number; altura: number; orientacao?: number }): Promise<Buffer> {
  const metade = Buffer.alloc(Math.floor(largura / 2) * altura * 3);
  const esquerda = Buffer.from(metade);
  for (let i = 0; i < esquerda.length; i += 3) esquerda.writeUIntBE(0xd02020, i, 3);
  const direita = Buffer.from(metade);
  for (let i = 0; i < direita.length; i += 3) direita.writeUIntBE(0x2040d0, i, 3);
  const metadeLargura = Math.floor(largura / 2);
  const imagem = sharp({ create: { width: largura, height: altura, channels: 3, background: '#d02020' } }).composite([
    { input: direita, raw: { width: metadeLargura, height: altura, channels: 3 }, left: metadeLargura, top: 0 },
  ]);
  return (orientacao ? imagem.withMetadata({ orientation: orientacao }) : imagem).jpeg({ quality: 90 }).toBuffer();
}
