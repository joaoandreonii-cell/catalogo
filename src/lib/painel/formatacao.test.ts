import { describe, expect, it } from 'vitest';
import { alternarMarca, alternarPrefixo, type Edicao } from './formatacao';

/** A edição escrita com colchetes no lugar da seleção: "Couro [**atanado**]" = texto com "**atanado**" selecionado. */
function marcar({ texto, selecao }: Edicao): string {
  return `${texto.slice(0, selecao.inicio)}[${texto.slice(selecao.inicio, selecao.fim)}]${texto.slice(selecao.fim)}`;
}

/** O contrário de `marcar`: "Couro [atanado]." vira o texto e a seleção. */
function desmarcar(comColchetes: string): [string, { inicio: number; fim: number }] {
  const inicio = comColchetes.indexOf('[');
  const fim = comColchetes.indexOf(']') - 1;
  return [comColchetes.replace('[', '').replace(']', ''), { inicio, fim }];
}

const negrito = (s: string) => marcar(alternarMarca(...desmarcar(s), '**'));
const italico = (s: string) => marcar(alternarMarca(...desmarcar(s), '*'));
const subtitulo = (s: string) => marcar(alternarPrefixo(...desmarcar(s), '## '));
const lista = (s: string) => marcar(alternarPrefixo(...desmarcar(s), '- '));

describe('alternarMarca (B e I)', () => {
  it('envolve a seleção com a marca, e a seleção fica no texto; clicar de novo tira', () => {
    expect(negrito('Couro [atanado].')).toBe('Couro **[atanado]**.');
    expect(negrito('Couro **[atanado]**.')).toBe('Couro [atanado].');
    expect(italico('Couro [atanado].')).toBe('Couro *[atanado]*.');
    expect(italico('Couro *[atanado]*.')).toBe('Couro [atanado].');
  });

  it('a seleção que já inclui as marcas também tira', () => {
    expect(negrito('Couro [**atanado**].')).toBe('Couro [atanado].');
  });

  it('os espaços nas pontas da seleção (o duplo clique pega um) ficam de fora das marcas', () => {
    expect(negrito('Couro [atanado ]de primeira')).toBe('Couro **[atanado]** de primeira');
  });

  it('negrito e itálico se somam e se tiram um de cada vez', () => {
    expect(italico('Couro **[atanado]**.')).toBe('Couro ***[atanado]***.');
    expect(negrito('Couro ***[atanado]***.')).toBe('Couro *[atanado]*.');
    expect(italico('Couro ***[atanado]***.')).toBe('Couro **[atanado]**.');
  });

  it('uma seleção que atravessa dois trechos já formatados deixa tudo com a marca, sem marcas no meio; de novo, tira', () => {
    expect(negrito('**[a** b **c]**')).toBe('**[a b c]**');
    expect(negrito('**[a b c]**')).toBe('[a b c]');
    expect(italico('*[a* b *c]*')).toBe('*[a b c]*');
    expect(italico('*[a b c]*')).toBe('[a b c]');
  });

  it('sem seleção, põe o par de marcas com o cursor no meio; de novo, tira', () => {
    expect(negrito('Couro []')).toBe('Couro **[]**');
    expect(negrito('Couro **[]**')).toBe('Couro []');
  });

  it('seleção de várias linhas marca cada linha, sem marcar as linhas em branco', () => {
    expect(negrito('[Primeira\n\nSegunda]')).toBe('**[Primeira**\n\n**Segunda]**');
    expect(negrito('**[Primeira**\n\n**Segunda]**')).toBe('[Primeira\n\nSegunda]');
  });
});

describe('alternarPrefixo (Subtítulo e Lista)', () => {
  it('põe o prefixo em cada linha tocada pela seleção, e tira se todas já têm', () => {
    expect(lista('Couro\n[Costura\nArgola]\nFim')).toBe('Couro\n[- Costura\n- Argola]\nFim');
    expect(lista('Couro\n[- Costura\n- Argola]\nFim')).toBe('Couro\n[Costura\nArgola]\nFim');
    expect(subtitulo('Texto\n[Cuidados]')).toBe('Texto\n[## Cuidados]');
  });

  it('seleção no meio da linha vale para a linha inteira; o cursor sem seleção vai para o fim dela', () => {
    expect(lista('Couro\nCost[ur]a\nFim')).toBe('Couro\n[- Costura]\nFim');
    expect(subtitulo('Couro\nCuid[]ados\nFim')).toBe('Couro\n## Cuidados[]\nFim');
  });

  it('numa linha vazia, põe o prefixo para começar a escrever', () => {
    expect(lista('Couro\n[]')).toBe('Couro\n- []');
  });

  it('subtítulo numa linha de lista troca o prefixo, e vice-versa; as linhas em branco ficam como estão', () => {
    expect(subtitulo('[- Cuidados]')).toBe('[## Cuidados]');
    expect(lista('[## Um\n\n## Dois]')).toBe('[- Um\n\n- Dois]');
  });

  it('a seleção que termina no começo da linha seguinte não pega essa linha', () => {
    expect(lista('[Um\n]Dois')).toBe('[- Um]\nDois');
  });
});
