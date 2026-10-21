import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Conteudo, Cor } from '../conteudo/esquemas';
import { candidatosAoDestaque, editarGlobal, errosDaConfig, nomeDeCorReservado, normalizarHex, novaCor, usosDaCor } from './globais';
import { rascunhoVazio } from './rascunho';
import { baseDeConteudo } from './teste-painel';

describe('normalizarHex', () => {
  it('aceita com ou sem #, de 3 ou 6 dígitos, em qualquer caixa, e devolve #RRGGBB em maiúsculas', () => {
    expect(normalizarHex('#1b1b1b')).toBe('#1B1B1B');
    expect(normalizarHex(' 1447c4 ')).toBe('#1447C4');
    expect(normalizarHex('#fa0')).toBe('#FFAA00');
    expect(normalizarHex('abc')).toBe('#AABBCC');
  });

  it('o que não é cor vira null', () => {
    for (const texto of ['', '#', '12345', '#12345g', 'azul', '#1234567', '##123456']) expect(normalizarHex(texto)).toBeNull();
  });
});

describe('novaCor', () => {
  const cores: Cor[] = conteudoExemplo().cores;

  it('o id nasce do nome e ganha sufixo se já existe', () => {
    expect(novaCor(cores, { nome: ' Verde Musgo ', hex: '#445522' })).toEqual({ id: 'verde-musgo', nome: 'Verde Musgo', hex: '#445522' });
    expect(novaCor(cores, { nome: 'Preto', hex: '#000000' }).id).toBe('preto-2');
    expect(novaCor(cores, { nome: '???', hex: '#000000' }).id).toBe('cor');
  });
});

describe('nomeDeCorReservado', () => {
  it('"Sortidas", em qualquer caixa, com acento ou espaços, é reservado; "Sortida" não', () => {
    expect(nomeDeCorReservado('Sortidas')).toBe(true);
    expect(nomeDeCorReservado(' SÓRTIDAS ')).toBe(true);
    expect(nomeDeCorReservado('Sortida')).toBe(false);
    expect(nomeDeCorReservado('Azul')).toBe(false);
  });
});

describe('usosDaCor', () => {
  it('lista os produtos que têm a cor num eixo de cor, inativos também', () => {
    const c: Conteudo = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'inativo', nome: 'Inativo', ativo: false, grade: { principal: { nome: 'Cor', tipo: 'cor', valores: [{ id: 'azul' }] }, secundario: null, indisponiveis: [] } }));
    expect(usosDaCor(c, 'azul').map((p) => p.id)).toEqual(['coleira-teste', 'inativo']);
    expect(usosDaCor(c, 'preto').map((p) => p.id)).toEqual(['coleira-teste']);
    expect(usosDaCor(c, 'vermelho')).toEqual([]);
  });

  it('um valor de texto com o mesmo id da cor não conta como uso', () => {
    const c: Conteudo = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'sem-cor', nome: 'Sem cor', grade: { principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'azul', rotulo: 'Azul' }] }, secundario: null, indisponiveis: [] } }));
    expect(usosDaCor(c, 'azul').map((p) => p.id)).toEqual(['coleira-teste']);
  });
});

describe('errosDaConfig', () => {
  it('uma configuração boa não tem erros', () => {
    expect(errosDaConfig(conteudoExemplo().config)).toEqual({});
  });

  it('diz o erro de cada campo, pelo caminho', () => {
    const config = conteudoExemplo().config;
    const erros = errosDaConfig({
      loja: { ...config.loja, nome: ' ', whatsapp: '49 99999', email: 'sem-arroba', instagram: 'instagram', fundacao: 1700 },
      catalogo: { ...config.catalogo, titulo: '' },
    });
    expect(Object.keys(erros).sort()).toEqual(['catalogo.titulo', 'loja.email', 'loja.fundacao', 'loja.instagram', 'loja.nome', 'loja.whatsapp']);
    expect(erros['loja.whatsapp']).toBe('WhatsApp só com dígitos: 55 + DDD + número');
  });
});

describe('candidatosAoDestaque', () => {
  it('só os produtos ativos, por nome', () => {
    const c = conteudoExemplo();
    c.produtos.push(produtoExemplo({ id: 'inativo', nome: 'Inativo', ativo: false }));
    expect(candidatosAoDestaque(c).map((p) => p.id)).toEqual(['bainha-teste', 'cinto-teste', 'coleira-teste']);
  });
});

describe('editarGlobal', () => {
  it('muda um arquivo global a partir do valor de trabalho (o do rascunho, se já foi mexido) e registra o SHA original', () => {
    const base = baseDeConteudo(conteudoExemplo());
    const inicial = rascunhoVazio(base);
    const primeira = editarGlobal('cores', (cores) => [...cores, { id: 'verde', nome: 'Verde', hex: '#00AA00' }])(inicial, base);
    expect(primeira.globais.cores).toHaveLength(3);
    expect(Object.keys(primeira.shaOriginal)).toEqual(['content/cores.json']);
    const segunda = editarGlobal('cores', (cores, c) => [...cores, { id: `outra-${c.cores.length}`, nome: 'Outra', hex: '#0000AA' }])(primeira, base);
    expect(segunda.globais.cores!.map((c) => c.id)).toEqual(['preto', 'azul', 'verde', 'outra-3']);
    expect(segunda.shaOriginal).toEqual(primeira.shaOriginal);
  });

  it('voltar ao que está publicado tira a alteração do rascunho', () => {
    const base = baseDeConteudo(conteudoExemplo());
    const mudado = editarGlobal('cores', (cores) => cores.slice(0, 1))(rascunhoVazio(base), base);
    const desfeito = editarGlobal('cores', () => base.conteudo.cores)(mudado, base);
    expect(desfeito.globais).toEqual({});
    expect(desfeito.shaOriginal).toEqual({});
  });
});
