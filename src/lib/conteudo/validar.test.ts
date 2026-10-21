import { describe, expect, it } from 'vitest';
import { conteudoExemplo, FOTOS_EXEMPLO, gradeTamanhoCor, produtoExemplo } from './exemplo';
import type { Conteudo } from './esquemas';
import { validarConteudo } from './validar';

const erros = (c: Conteudo, fotos: ReadonlySet<string> = FOTOS_EXEMPLO) =>
  validarConteudo(c, fotos).filter((p) => p.nivel === 'erro');

function trocarProduto(c: Conteudo, id: string, mudanca: Parameters<typeof produtoExemplo>[0]): Conteudo {
  return { ...c, produtos: c.produtos.map((p) => (p.id === id ? { ...p, ...mudanca } : p)) };
}

describe('validarConteudo', () => {
  it('não acusa nada no conteúdo de exemplo', () => {
    expect(validarConteudo(conteudoExemplo(), FOTOS_EXEMPLO)).toEqual([]);
  });

  it('acusa categoria de outra linha', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { categoria: 'coleiras' });
    expect(erros(c)).toContainEqual(
      expect.objectContaining({ caminho: 'produtos/cinto-teste.json', mensagem: expect.stringContaining('não pertence à linha') }),
    );
  });

  it('acusa linha e categoria inexistentes', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { linha: 'nautica', categoria: 'remos' });
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Linha inexistente: nautica');
    expect(mensagens).toContain('Categoria inexistente: remos');
  });

  it('acusa foto que não está em content/fotos', () => {
    expect(erros(conteudoExemplo(), new Set())).toHaveLength(3);
  });

  it('aceita foto ligada a um valor do eixo principal e acusa a ligação com um valor que não existe', () => {
    const ligada = (variante: string) =>
      trocarProduto(conteudoExemplo(), 'coleira-teste', { fotos: [{ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Coleira de teste', pontos: [], variante }] });
    expect(erros(ligada('n-03'))).toEqual([]);
    expect(erros(ligada('n-09')).map((p) => [p.caminho, p.mensagem])).toEqual([['produtos/coleira-teste.json', 'Foto 1 ligada a uma variante que não existe: n-09']]);
  });

  it('acusa foto ligada a uma variante num produto sem grade', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { fotos: [{ arquivo: 'cinto-teste-11111111.jpg', alt: 'Cinto de teste', pontos: [], variante: 'couro' }] });
    expect(erros(c).map((p) => p.mensagem)).toEqual(['Foto 1 ligada a uma variante que não existe: couro']);
  });

  it('acusa uma cor da paleta com o id reservado das Sortidas', () => {
    const c = conteudoExemplo();
    c.cores.push({ id: 'sortidas', nome: 'Sortidas', hex: '#000000' });
    expect(erros(c).map((p) => [p.caminho, p.mensagem])).toEqual([
      ['cores.json', 'O id "sortidas" é reservado: o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais'],
    ]);
  });

  it('acusa uma cor renomeada para "Sortidas" (o id é outro, mas o catálogo ficaria com duas "Sortidas")', () => {
    const c = conteudoExemplo();
    c.cores[0] = { ...c.cores[0], nome: ' sortídas ' };
    expect(erros(c).map((p) => [p.caminho, p.mensagem])).toEqual([
      ['cores.json', `A cor ${c.cores[0].id} não pode se chamar "Sortidas": o catálogo cria as Sortidas sozinho em todo produto com duas cores ou mais`],
    ]);
  });

  it('acusa ids de produto repetidos', () => {
    const c = conteudoExemplo();
    c.produtos.push({ ...c.produtos[0] });
    expect(erros(c).map((p) => p.mensagem)).toContain('Id de produto repetido: cinto-teste');
  });

  it('acusa eixo secundário sem eixo principal', () => {
    const grade = { ...gradeTamanhoCor(), principal: null, indisponiveis: [] };
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    expect(erros(c).map((p) => p.mensagem)).toContain('A grade tem eixo secundário sem eixo principal');
  });

  it('acusa valor de texto sem rótulo, cor fora da paleta e ref no eixo secundário', () => {
    const grade = gradeTamanhoCor();
    grade.principal!.valores[0] = { id: 'n-02' };
    grade.secundario!.valores = [{ id: 'preto', ref: '999' }, { id: 'roxo' }];
    grade.indisponiveis = [];
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Valor n-02 do eixo Tamanho sem rótulo');
    expect(mensagens).toContain('Cor inexistente na paleta: roxo');
    expect(mensagens).toContain('Medida e referência só podem ficar no eixo principal (valor preto)');
  });

  it('acusa valores repetidos no mesmo eixo', () => {
    const grade = gradeTamanhoCor();
    grade.principal!.valores.push({ id: 'n-02', rotulo: 'Nº 02 de novo' });
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    expect(erros(c).map((p) => p.mensagem)).toContain('Valor repetido no eixo Tamanho: n-02');
  });

  it('acusa combinação indisponível que não aponta para valores existentes', () => {
    const grade = { ...gradeTamanhoCor(), indisponiveis: ['n-99|preto', 'n-02'] };
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Combinação indisponível inválida: n-99|preto');
    expect(mensagens).toContain('Combinação indisponível inválida: n-02');
  });

  it('acusa combinação indisponível em grade de um eixo só', () => {
    const grade = { ...gradeTamanhoCor(), secundario: null };
    const c = trocarProduto(conteudoExemplo(), 'coleira-teste', { grade });
    expect(erros(c).map((p) => p.mensagem)).toContain('Combinações indisponíveis só existem com dois eixos');
  });

  it('acusa produto em destaque inativo', () => {
    const c = trocarProduto(conteudoExemplo(), 'cinto-teste', { ativo: false });
    expect(erros(c)).toContainEqual(
      expect.objectContaining({ caminho: 'config.json', mensagem: 'Produto em destaque inexistente ou inativo: cinto-teste' }),
    );
  });

  it('acusa categoria apontando para linha inexistente e foto de abertura ausente', () => {
    const c = conteudoExemplo();
    c.categorias.push({ id: 'remos', linha: 'nautica', nome: 'Remos', ordem: 9 });
    c.linhas[0] = { ...c.linhas[0], fotoAbertura: 'abertura-00000000.jpg' };
    const mensagens = erros(c).map((p) => p.mensagem);
    expect(mensagens).toContain('Categoria "Remos" aponta para linha inexistente: nautica');
    expect(mensagens).toContain('Foto de abertura não encontrada: abertura-00000000.jpg');
  });

  it('só avisa (sem erro) sobre referência repetida e marcadores de revisão', () => {
    let c = trocarProduto(conteudoExemplo(), 'bainha-teste', { ref: '1727', revisar: ['referencia'] });
    c = trocarProduto(c, 'coleira-teste', { ref: '1593' });
    const problemas = validarConteudo(c, FOTOS_EXEMPLO);
    expect(problemas.filter((p) => p.nivel === 'erro')).toEqual([]);
    expect(problemas).toContainEqual({
      nivel: 'aviso',
      caminho: 'produtos',
      mensagem: 'Referência 1727 usada mais de uma vez: bainha-teste, cinto-teste',
    });
    expect(problemas).toContainEqual({ nivel: 'aviso', caminho: 'produtos/bainha-teste.json', mensagem: 'A revisar: referencia' });
    expect(problemas.some((p) => p.mensagem.startsWith('Referência 1593'))).toBe(false);
  });
});
