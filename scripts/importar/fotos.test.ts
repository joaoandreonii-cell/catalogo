import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { converterFoto } from './fotos';

describe('converterFoto', () => {
  it('converte PNG transparente em JPG com fundo branco, sem ampliar', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
    const origem = path.join(dir, 'coleira.png');
    await sharp({ create: { width: 40, height: 30, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .png()
      .toFile(origem);
    const destino = path.join(dir, 'coleira-0a1b2c3d.jpg');

    await converterFoto(origem, destino);

    const { data, info } = await sharp(destino).raw().toBuffer({ resolveWithObject: true });
    expect(info.format).toBe('raw');
    expect([info.width, info.height]).toEqual([40, 30]);
    expect([data[0], data[1], data[2]].every((canal) => canal > 245)).toBe(true);
    expect((await sharp(destino).metadata()).format).toBe('jpeg');
  });

  it('reduz fotos maiores que 2000 px no lado maior', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
    const origem = path.join(dir, 'grande.jpg');
    await sharp({ create: { width: 3000, height: 1500, channels: 3, background: { r: 10, g: 20, b: 30 } } }).jpeg().toFile(origem);
    const destino = path.join(dir, 'grande-0a1b2c3d.jpg');

    await converterFoto(origem, destino);

    const meta = await sharp(destino).metadata();
    expect([meta.width, meta.height]).toEqual([2000, 1000]);
  });
});
