import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../../src/lib/conteudo/exemplo';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { pdfsPublicados } from './pdfs';

const DATA = new Date('2026-10-02T11:00:00.000Z');

function gravarPdf(dir: string, arquivo: string, bytes: number) {
  const caminho = path.join(dir, arquivo);
  fs.writeFileSync(caminho, Buffer.alloc(bytes));
  fs.utimesSync(caminho, DATA, DATA);
}

describe('pdfsPublicados', () => {
  it('lista os PDFs da pasta na ordem do menu, com título, bytes e a data do arquivo', () => {
    const dir = criarDiretorioTemporario('pdfs-publicados-');
    gravarPdf(dir, 'linha-pet.pdf', 300);
    gravarPdf(dir, 'catalogo-completo.pdf', 1200);
    gravarPdf(dir, 'linha-profissional.pdf', 900);
    expect(pdfsPublicados(dir, conteudoExemplo())).toEqual([
      { arquivo: 'catalogo-completo.pdf', titulo: 'Catálogo completo', bytes: 1200, atualizadoEm: DATA.toISOString() },
      { arquivo: 'linha-profissional.pdf', titulo: 'Linha Profissional', bytes: 900, atualizadoEm: DATA.toISOString() },
      { arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', bytes: 300, atualizadoEm: DATA.toISOString() },
    ]);
  });

  it('ignora PDF que não foi gerado e arquivo que não pertence ao catálogo', () => {
    const dir = criarDiretorioTemporario('pdfs-publicados-');
    gravarPdf(dir, 'catalogo-completo.pdf', 1200);
    gravarPdf(dir, 'linha-antiga.pdf', 50);
    expect(pdfsPublicados(dir, conteudoExemplo()).map((p) => p.arquivo)).toEqual(['catalogo-completo.pdf']);
    expect(pdfsPublicados(path.join(dir, 'nao-existe'), conteudoExemplo())).toEqual([]);
  });
});
