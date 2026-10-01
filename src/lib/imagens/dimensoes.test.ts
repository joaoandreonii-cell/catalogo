import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { dimensoesDe, lerDimensoes } from './dimensoes';

describe('dimensões das fotos', () => {
  it('lê o arquivo gerado pelo pipeline', () => {
    const arquivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dims-')), 'dimensoes.json');
    fs.writeFileSync(arquivo, JSON.stringify({ 'a-00000001.jpg': { largura: 800, altura: 600 } }));
    expect(lerDimensoes(arquivo)).toEqual({ 'a-00000001.jpg': { largura: 800, altura: 600 } });
  });

  it('devolve objeto vazio quando o arquivo não existe', () => {
    expect(lerDimensoes(path.join(os.tmpdir(), 'nao-existe', 'dimensoes.json'))).toEqual({});
  });

  it('usa 1000 × 1000 quando a foto não está registrada', () => {
    expect(dimensoesDe('x.jpg', {})).toEqual({ largura: 1000, altura: 1000 });
    expect(dimensoesDe('a.jpg', { 'a.jpg': { largura: 300, altura: 500 } })).toEqual({ largura: 300, altura: 500 });
  });
});
