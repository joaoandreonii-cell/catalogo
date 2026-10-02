import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { gerarFotoPdf, gerarLogoPdf, prepararFotosPdf } from './fotos-pdf';

async function criarJpg(arquivo: string, largura: number, altura: number, cor: { r: number; g: number; b: number }) {
  await sharp({ create: { width: largura, height: altura, channels: 3, background: cor } }).jpeg({ quality: 100 }).toFile(arquivo);
}

async function corDoCentro(arquivo: string): Promise<number[]> {
  const { data, info } = await sharp(arquivo).raw().toBuffer({ resolveWithObject: true });
  const i = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels;
  return [data[i], data[i + 1], data[i + 2]];
}

const perto = (atual: number[], esperado: number[]) => atual.forEach((v, i) => expect(Math.abs(v - esperado[i])).toBeLessThanOrEqual(3));

describe('gerarFotoPdf', () => {
  it('pré-compõe em multiply: o branco vira o fundo das fotos (#E3E1DB) e as cores escurecem na proporção', async () => {
    const dir = criarDiretorioTemporario('fotos-pdf-');
    await criarJpg(path.join(dir, 'branca.jpg'), 400, 300, { r: 255, g: 255, b: 255 });
    await criarJpg(path.join(dir, 'caramelo.jpg'), 400, 300, { r: 200, g: 100, b: 50 });
    await gerarFotoPdf(path.join(dir, 'branca.jpg'), path.join(dir, 'branca-pdf.jpg'));
    await gerarFotoPdf(path.join(dir, 'caramelo.jpg'), path.join(dir, 'caramelo-pdf.jpg'));
    perto(await corDoCentro(path.join(dir, 'branca-pdf.jpg')), [0xe3, 0xe1, 0xdb]);
    perto(await corDoCentro(path.join(dir, 'caramelo-pdf.jpg')), [Math.round((200 * 0xe3) / 255), Math.round((100 * 0xe1) / 255), Math.round((50 * 0xdb) / 255)]);
  });

  it('reduz para 1200 px de largura e não amplia foto pequena', async () => {
    const dir = criarDiretorioTemporario('fotos-pdf-');
    await criarJpg(path.join(dir, 'grande.jpg'), 2000, 1000, { r: 120, g: 120, b: 120 });
    await criarJpg(path.join(dir, 'pequena.jpg'), 600, 800, { r: 120, g: 120, b: 120 });
    await gerarFotoPdf(path.join(dir, 'grande.jpg'), path.join(dir, 'grande-pdf.jpg'));
    await gerarFotoPdf(path.join(dir, 'pequena.jpg'), path.join(dir, 'pequena-pdf.jpg'));
    const grande = await sharp(path.join(dir, 'grande-pdf.jpg')).metadata();
    const pequena = await sharp(path.join(dir, 'pequena-pdf.jpg')).metadata();
    expect([grande.width, grande.height, grande.format]).toEqual([1200, 600, 'jpeg']);
    expect([pequena.width, pequena.height]).toEqual([600, 800]);
  });
});

describe('prepararFotosPdf', () => {
  it('prepara a pasta inteira e não refaz as fotos que já estão em dia', async () => {
    const dir = criarDiretorioTemporario('fotos-pdf-');
    const fotos = path.join(dir, 'fotos');
    fs.mkdirSync(fotos);
    await criarJpg(path.join(fotos, 'a-00000001.jpg'), 300, 300, { r: 90, g: 60, b: 30 });
    const destino = path.join(dir, 'cache');
    expect(await prepararFotosPdf(fotos, destino)).toEqual(['a-00000001.jpg']);
    const antes = fs.statSync(path.join(destino, 'a-00000001.jpg')).mtimeMs;
    await prepararFotosPdf(fotos, destino);
    expect(fs.statSync(path.join(destino, 'a-00000001.jpg')).mtimeMs).toBe(antes);
  });

  it('funciona sem a pasta de fotos', async () => {
    const dir = criarDiretorioTemporario('fotos-pdf-');
    expect(await prepararFotosPdf(path.join(dir, 'nao-existe'), path.join(dir, 'cache'))).toEqual([]);
  });
});

describe('gerarLogoPdf', () => {
  it('rasteriza o SVG do logo num PNG de 600 px', async () => {
    const dir = criarDiretorioTemporario('logo-pdf-');
    const svg = path.join(dir, 'logo.svg');
    fs.writeFileSync(svg, '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60"><rect width="120" height="60" fill="#F4F1EA"/></svg>');
    await gerarLogoPdf(svg, path.join(dir, 'saida', 'logo.png'));
    const meta = await sharp(path.join(dir, 'saida', 'logo.png')).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['png', 600, 300]);
  });
});
