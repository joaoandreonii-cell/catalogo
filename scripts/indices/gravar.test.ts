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
    expect(versao).toEqual({ commit: 'abc123', geradoEm });
    expect(JSON.parse(fs.readFileSync(path.join(destino, 'catalogo.json'), 'utf8'))).toEqual(catalogo);
    expect(JSON.parse(fs.readFileSync(path.join(destino, 'versao.json'), 'utf8'))).toEqual(versao);
  });
});
