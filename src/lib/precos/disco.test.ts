import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { criarDiretorioTemporario } from '../conteudo/teste-disco';
import { PRECOS_VAZIOS } from './esquema';
import { lerPrecosDaPasta } from './disco';

function pastaCom(texto: string | null): string {
  const dir = criarDiretorioTemporario('precos-');
  if (texto !== null) fs.writeFileSync(path.join(dir, 'precos.json'), texto);
  return dir;
}

describe('lerPrecosDaPasta', () => {
  it('sem precos.json: nenhum preço e nenhum problema', () => {
    expect(lerPrecosDaPasta(pastaCom(null), conteudoExemplo())).toEqual({ precos: PRECOS_VAZIOS, problemas: [] });
  });

  it('um arquivo válido volta lido e sem problemas', () => {
    const precos = { precos: { 'coleira-teste': { 'n-02': { lojista: 780 } } } };
    expect(lerPrecosDaPasta(pastaCom(JSON.stringify(precos)), conteudoExemplo())).toEqual({ precos, problemas: [] });
  });

  it('JSON malformado é erro', () => {
    const { problemas } = lerPrecosDaPasta(pastaCom('{ "precos": '), conteudoExemplo());
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toMatchObject({ nivel: 'erro', caminho: 'precos.json' });
    expect(problemas[0].mensagem).toMatch(/^JSON malformado/);
  });

  it('valor fora do esquema é erro, com o caminho do campo', () => {
    const { problemas } = lerPrecosDaPasta(pastaCom('{ "precos": { "coleira-teste": { "n-02": { "lojista": 7.8 } } } }'), conteudoExemplo());
    expect(problemas).toEqual([{ nivel: 'erro', caminho: 'precos.json → precos.coleira-teste.n-02.lojista', mensagem: 'O preço vai em centavos inteiros' }]);
  });

  it('preço de item que não existe é erro (as regras de validarPrecos)', () => {
    const { problemas } = lerPrecosDaPasta(pastaCom('{ "precos": { "guia-teste": { "_": { "lojista": 780 } } } }'), conteudoExemplo());
    expect(problemas).toEqual([{ nivel: 'erro', caminho: 'precos.json', mensagem: 'Preço de um produto que não existe: guia-teste' }]);
  });
});
