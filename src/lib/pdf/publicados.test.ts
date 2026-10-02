import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { criarDiretorioTemporario } from '../conteudo/teste-disco';
import { lerPdfsPublicados } from './publicados';

const PDF = { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 4_400_000, atualizadoEm: '2026-10-02T11:00:00.000Z' };

describe('lerPdfsPublicados', () => {
  it('lê a lista de PDFs do catalogo.json', () => {
    const arquivo = path.join(criarDiretorioTemporario('publicados-'), 'catalogo.json');
    fs.writeFileSync(arquivo, JSON.stringify({ versao: 1, geradoEm: PDF.atualizadoEm, produtos: [], pdfs: [PDF] }));
    expect(lerPdfsPublicados(arquivo)).toEqual([PDF]);
  });

  it('sem catalogo.json, ou com ele inválido, a lista fica vazia', () => {
    const dir = criarDiretorioTemporario('publicados-');
    expect(lerPdfsPublicados(path.join(dir, 'nao-existe.json'))).toEqual([]);
    fs.writeFileSync(path.join(dir, 'quebrado.json'), '{');
    expect(lerPdfsPublicados(path.join(dir, 'quebrado.json'))).toEqual([]);
    fs.writeFileSync(path.join(dir, 'sem-pdfs.json'), '{"produtos":[]}');
    expect(lerPdfsPublicados(path.join(dir, 'sem-pdfs.json'))).toEqual([]);
  });
});
