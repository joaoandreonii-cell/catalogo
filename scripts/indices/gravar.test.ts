import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../../src/lib/conteudo/exemplo';
import { criarDiretorioTemporario } from '../../src/lib/conteudo/teste-disco';
import { gravarIndices } from './gravar';

describe('gravarIndices', () => {
  it('grava catalogo.json e versao.json no diretório de destino, criando-o', () => {
    const destino = path.join(criarDiretorioTemporario('indices-'), 'public');
    const geradoEm = '2026-10-01T12:00:00.000Z';
    const { catalogo, versao } = gravarIndices(destino, conteudoExemplo(), { CF_PAGES_COMMIT_SHA: 'abc123' }, geradoEm);
    expect(catalogo.produtos).toHaveLength(3);
    expect(catalogo.pdfs).toEqual([]);
    expect(versao).toEqual({ commit: 'abc123', geradoEm });
    expect(JSON.parse(fs.readFileSync(path.join(destino, 'catalogo.json'), 'utf8'))).toEqual(catalogo);
    expect(JSON.parse(fs.readFileSync(path.join(destino, 'versao.json'), 'utf8'))).toEqual(versao);
  });

  it('publica no catalogo.json os PDFs que o passo anterior gravou em pdf/', () => {
    const destino = criarDiretorioTemporario('indices-');
    fs.mkdirSync(path.join(destino, 'pdf'));
    const data = new Date('2026-10-02T11:00:00.000Z');
    fs.writeFileSync(path.join(destino, 'pdf', 'linha-pet.pdf'), Buffer.alloc(2048));
    fs.utimesSync(path.join(destino, 'pdf', 'linha-pet.pdf'), data, data);
    const { catalogo } = gravarIndices(destino, conteudoExemplo(), {}, data.toISOString());
    expect(catalogo.pdfs).toEqual([{ arquivo: 'linha-pet.pdf', titulo: 'Linha Pet', bytes: 2048, atualizadoEm: data.toISOString() }]);
  });
});
