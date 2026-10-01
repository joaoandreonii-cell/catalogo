import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import { rotasPublicas } from './rotas';

describe('rotasPublicas', () => {
  it('início, linhas com produtos e produtos ativos; nem linha "em breve" nem produto inativo', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'coleira-inativa', ativo: false }));
    expect(rotasPublicas(c)).toEqual([
      '/',
      '/linha/profissional',
      '/linha/pet',
      '/p/cinto-teste',
      '/p/bainha-teste',
      '/p/coleira-teste',
    ]);
  });
});
