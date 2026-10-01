import { describe, expect, it } from 'vitest';
import { categoriasDaLinha, linhasVisiveis, obterProduto, produtosDaLinha, resumoTexto } from './consultas';
import { conteudoExemplo, produtoExemplo } from './exemplo';

describe('linhasVisiveis', () => {
  it('numera as linhas na ordem e marca a linha sem produtos como "em breve"', () => {
    const visiveis = linhasVisiveis(conteudoExemplo());
    expect(visiveis.map((l) => [l.numero, l.linha.id, l.quantidade, l.emBreve])).toEqual([
      ['01', 'profissional', 2, false],
      ['02', 'pet', 1, false],
      ['03', 'pecuaria', 0, true],
    ]);
  });

  it('esconde linha sem produtos ativos que não está marcada como "em breve"', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.map((p) => (p.linha === 'pet' ? { ...p, ativo: false } : p));
    const visiveis = linhasVisiveis(c);
    expect(visiveis.map((l) => l.linha.id)).toEqual(['profissional', 'pecuaria']);
    expect(visiveis.map((l) => l.numero)).toEqual(['01', '02']);
  });

  it('mostra normalmente uma linha "em breve" que já tem produtos', () => {
    const c = conteudoExemplo();
    c.categorias.push({ id: 'bucais', linha: 'pecuaria', nome: 'Buçais', ordem: 1 });
    c.produtos.push(produtoExemplo({ id: 'bucal-teste', linha: 'pecuaria', categoria: 'bucais' }));
    expect(linhasVisiveis(c).find((l) => l.linha.id === 'pecuaria')).toMatchObject({ emBreve: false, quantidade: 1 });
  });
});

describe('produtosDaLinha', () => {
  it('ordena por categoria, depois pela ordem do produto, e ignora inativos', () => {
    const c = conteudoExemplo();
    c.produtos.push(
      produtoExemplo({ id: 'cinto-b', nome: 'Cinto B', linha: 'profissional', categoria: 'cintos-carpinteiro', ordem: 5 }),
      produtoExemplo({ id: 'cinto-inativo', linha: 'profissional', categoria: 'cintos-carpinteiro', ativo: false }),
    );
    expect(produtosDaLinha(c, 'profissional').map((p) => p.id)).toEqual(['cinto-b', 'cinto-teste', 'bainha-teste']);
  });
});

describe('categoriasDaLinha', () => {
  it('lista só as categorias da linha que têm produto ativo', () => {
    const c = conteudoExemplo();
    c.produtos = c.produtos.map((p) => (p.id === 'bainha-teste' ? { ...p, ativo: false } : p));
    expect(categoriasDaLinha(c, 'profissional').map((cat) => cat.id)).toEqual(['cintos-carpinteiro']);
  });
});

describe('obterProduto', () => {
  it('encontra por id ou devolve undefined', () => {
    const c = conteudoExemplo();
    expect(obterProduto(c, 'cinto-teste')?.nome).toBe('Cinto Teste');
    expect(obterProduto(c, 'nao-existe')).toBeUndefined();
  });
});

describe('resumoTexto', () => {
  it('usa o resumo quando existe', () => {
    expect(resumoTexto(produtoExemplo({ resumo: 'Resumo curto.' }))).toBe('Resumo curto.');
  });

  it('usa o primeiro parágrafo da descrição quando o resumo está vazio', () => {
    const p = produtoExemplo({ resumo: '', descricao: 'Primeiro parágrafo.\n\nSegundo parágrafo.' });
    expect(resumoTexto(p)).toBe('Primeiro parágrafo.');
  });

  it('corta parágrafo longo no limite de uma palavra e acrescenta reticências', () => {
    const p = produtoExemplo({ resumo: '', descricao: 'palavra '.repeat(40).trim() });
    const resumo = resumoTexto(p, 30);
    expect(resumo).toBe('palavra palavra palavra…');
    expect(resumo.length).toBeLessThanOrEqual(30);
  });
});
