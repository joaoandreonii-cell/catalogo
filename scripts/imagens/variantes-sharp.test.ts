import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { gerarTodas, gerarVariantes } from './variantes-sharp';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'imagens-'));

async function criarJpg(arquivo: string, largura: number, altura: number) {
  await sharp({ create: { width: largura, height: altura, channels: 3, background: { r: 200, g: 120, b: 60 } } })
    .jpeg()
    .toFile(arquivo);
}

async function tamanho(arquivo: string): Promise<[number | undefined, number | undefined]> {
  const meta = await sharp(arquivo).metadata();
  return [meta.width, meta.height];
}

describe('gerarVariantes', () => {
  it('gera WebP em 400, 800 e 1200 px e um JPG de compartilhamento', async () => {
    const dir = tmp();
    const origem = path.join(dir, 'cinto-0a1b2c3d.jpg');
    await criarJpg(origem, 1600, 1200);
    const saida = path.join(dir, 'img');

    const resultado = await gerarVariantes(origem, saida);

    expect(resultado).toMatchObject({ largura: 1600, altura: 1200 });
    expect(resultado.gerados).toHaveLength(4);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-400.webp'))).toEqual([400, 300]);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-800.webp'))).toEqual([800, 600]);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-1200.webp'))).toEqual([1200, 900]);
    expect(await tamanho(path.join(saida, 'cinto-0a1b2c3d-og.jpg'))).toEqual([1200, 900]);
  });

  it('não amplia foto pequena nem distorce foto em pé', async () => {
    const dir = tmp();
    const origem = path.join(dir, 'retrato-0a1b2c3d.jpg');
    await criarJpg(origem, 300, 500);

    const resultado = await gerarVariantes(origem, path.join(dir, 'img'));

    expect(resultado).toMatchObject({ largura: 300, altura: 500 });
    for (const sufixo of ['400.webp', '800.webp', '1200.webp', 'og.jpg']) {
      expect(await tamanho(path.join(dir, 'img', `retrato-0a1b2c3d-${sufixo}`))).toEqual([300, 500]);
    }
  });
});

describe('gerarTodas', () => {
  it('processa a pasta, grava dimensoes.json e não refaz fotos já processadas', async () => {
    const dir = tmp();
    const fotos = path.join(dir, 'fotos');
    fs.mkdirSync(fotos);
    await criarJpg(path.join(fotos, 'a-00000001.jpg'), 800, 600);
    const saida = path.join(dir, 'img');

    const dims = await gerarTodas(fotos, saida);

    expect(dims).toEqual({ 'a-00000001.jpg': { largura: 800, altura: 600 } });
    expect(JSON.parse(fs.readFileSync(path.join(saida, 'dimensoes.json'), 'utf8'))).toEqual(dims);
    const antes = fs.statSync(path.join(saida, 'a-00000001-400.webp')).mtimeMs;
    await gerarTodas(fotos, saida);
    expect(fs.statSync(path.join(saida, 'a-00000001-400.webp')).mtimeMs).toBe(antes);
  });

  it('funciona com a pasta de fotos vazia ou ausente', async () => {
    const dir = tmp();
    expect(await gerarTodas(path.join(dir, 'nao-existe'), path.join(dir, 'img'))).toEqual({});
    expect(fs.existsSync(path.join(dir, 'img', 'dimensoes.json'))).toBe(true);
  });
});
