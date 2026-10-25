import { describe, expect, it } from 'vitest';
import { caminhoDeRetorno, enderecoDeEntrada, telaDoCaminho, textosDoConflito, TELAS } from './navegacao';

describe('caminhoDeRetorno', () => {
  it('aceita caminhos de dentro do painel, com parâmetros e âncora', () => {
    for (const ok of ['/admin', '/admin/linhas', '/admin/produto?id=coleira-teste', '/admin/produto?id=x#campo-nome', '/admin#topo']) {
      expect(caminhoDeRetorno(ok), ok).toBe(ok);
    }
  });

  it.each([
    ['nada', null],
    ['vazio', ''],
    ['o site público', '/linha/pet'],
    ['outro site com barras', '//outro.com/admin'],
    ['outro site com endereço', 'https://outro.com/admin'],
    ['prefixo parecido', '/administrador'],
    ['barra invertida', '/admin\\..\\x'],
    ['quebra de linha', '/admin\nSet-Cookie: x=1'],
    ['a própria entrada', '/admin/entrar'],
    ['a própria entrada com parâmetro', '/admin/entrar?voltar=/admin'],
  ])('manda para /admin quando o retorno é perigoso ou inútil: %s', (_motivo, voltar) => {
    expect(caminhoDeRetorno(voltar)).toBe('/admin');
  });
});

describe('enderecoDeEntrada', () => {
  it('guarda a tela de onde a pessoa saiu, codificada', () => {
    expect(enderecoDeEntrada('/admin/produto?id=coleira-teste')).toBe('/admin/entrar?voltar=%2Fadmin%2Fproduto%3Fid%3Dcoleira-teste');
    expect(enderecoDeEntrada('/admin/cores')).toBe('/admin/entrar?voltar=%2Fadmin%2Fcores');
  });

  it('não guarda o que é o padrão ou o que não é do painel', () => {
    expect(enderecoDeEntrada('/admin')).toBe('/admin/entrar');
    expect(enderecoDeEntrada('//outro.com')).toBe('/admin/entrar');
  });
});

describe('telas', () => {
  it('são sete, na ordem do spec §9.2, com Clientes depois de Preços (fase 8b)', () => {
    expect(TELAS.map((t) => t.rotulo)).toEqual(['Produtos', 'Preços', 'Clientes', 'Linhas e categorias', 'Cores', 'Configurações', 'Histórico']);
  });

  it('cada uma tem um nome curto para a barra do celular', () => {
    expect(TELAS.map((t) => t.curto)).toEqual(['Produtos', 'Preços', 'Clientes', 'Linhas', 'Cores', 'Config.', 'Histórico']);
  });

  it('o editor de produto pertence a "Produtos"', () => {
    expect(telaDoCaminho('/admin')).toBe('/admin');
    expect(telaDoCaminho('/admin/produto')).toBe('/admin');
    expect(telaDoCaminho('/admin/historico')).toBe('/admin/historico');
    expect(telaDoCaminho('/admin/entrar')).toBeNull();
    expect(telaDoCaminho('/linha/pet')).toBeNull();
  });
});

describe('textosDoConflito', () => {
  const base = { caminho: 'content/produtos/x.json', tipo: 'produto' as const, rotulo: 'X' };

  it('alterado dos dois lados', () => {
    expect(textosDoConflito({ ...base, motivo: 'alterado', minha: 'gravar' })).toEqual({
      descricao: 'Outra publicação também alterou este item.',
      manter: 'Manter a minha versão',
      descartar: 'Descartar minhas alterações neste item',
    });
  });

  it('o item foi excluído por outra publicação', () => {
    const t = textosDoConflito({ ...base, motivo: 'apagado-por-outro', minha: 'gravar' });
    expect([t.descricao, t.manter]).toEqual(['Outra publicação excluiu este item.', 'Manter a minha versão (o item volta)']);
  });

  it('criado por outra publicação com o mesmo nome interno', () => {
    expect(textosDoConflito({ ...base, motivo: 'criado-por-outro', minha: 'gravar' }).descartar).toBe('Descartar o meu');
  });

  it('os preços criados pelas duas pessoas: o texto fala do arquivo, e não de "um item com o mesmo nome interno"', () => {
    expect(textosDoConflito({ caminho: 'content/precos.json', tipo: 'global', rotulo: 'Preços', motivo: 'criado-por-outro', minha: 'gravar' })).toEqual({
      descricao: 'Outra publicação também criou os preços.',
      manter: 'Manter a minha versão (substitui a outra)',
      descartar: 'Descartar o meu',
    });
  });

  it('eu excluí e a outra publicação alterou', () => {
    expect(textosDoConflito({ ...base, motivo: 'alterado', minha: 'apagar' })).toEqual({
      descricao: 'Você excluiu este produto, mas outra publicação o alterou.',
      manter: 'Excluir mesmo assim',
      descartar: 'Manter o produto como está publicado',
    });
  });
});
