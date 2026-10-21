import { describe, expect, it } from 'vitest';
import { blocosDaDescricao, lerTrechos, primeiroParagrafo } from './descricao';

describe('lerTrechos', () => {
  it('texto sem marca é um trecho só', () => {
    expect(lerTrechos('Couro atanado.')).toEqual([{ texto: 'Couro atanado.' }]);
  });

  it('**negrito**, *itálico*, itálico dentro do negrito e ***os dois***', () => {
    expect(lerTrechos('Couro **atanado** de *ótima* qualidade')).toEqual([
      { texto: 'Couro ' },
      { texto: 'atanado', negrito: true },
      { texto: ' de ' },
      { texto: 'ótima', italico: true },
      { texto: ' qualidade' },
    ]);
    expect(lerTrechos('**muito *forte* mesmo**')).toEqual([
      { texto: 'muito ', negrito: true },
      { texto: 'forte', negrito: true, italico: true },
      { texto: ' mesmo', negrito: true },
    ]);
    expect(lerTrechos('***Atenção***')).toEqual([{ texto: 'Atenção', negrito: true, italico: true }]);
  });

  it('negrito dentro do itálico (o que os botões I e B geram nessa ordem) não deixa asterisco solto', () => {
    expect(lerTrechos('*só couro **atanado** e cromo*')).toEqual([
      { texto: 'só couro ', italico: true },
      { texto: 'atanado', negrito: true, italico: true },
      { texto: ' e cromo', italico: true },
    ]);
    expect(lerTrechos('Veja: *muito **forte***, de verdade')).toEqual([
      { texto: 'Veja: ' },
      { texto: 'muito ', italico: true },
      { texto: 'forte', negrito: true, italico: true },
      { texto: ', de verdade' },
    ]);
  });

  it('marca sem par, ou asterisco solto entre espaços, fica como está', () => {
    expect(lerTrechos('**sem fechar')).toEqual([{ texto: '**sem fechar' }]);
    expect(lerTrechos('5 * 3 * 2')).toEqual([{ texto: '5 * 3 * 2' }]);
  });
});

describe('blocosDaDescricao', () => {
  it('parágrafos separados por linha em branco; a quebra simples continua dentro do parágrafo', () => {
    expect(blocosDaDescricao('Primeiro.\nSegunda linha.\n\n\n  Último.  ')).toEqual([
      { tipo: 'paragrafo', linhas: [[{ texto: 'Primeiro.' }], [{ texto: 'Segunda linha.' }]] },
      { tipo: 'paragrafo', linhas: [[{ texto: 'Último.' }]] },
    ]);
  });

  it('"## " faz o subtítulo e "- " faz a lista, mesmo sem linha em branco entre eles', () => {
    expect(blocosDaDescricao('Texto.\n## Cuidados\n- Limpe com pano úmido\n- Guarde em local **seco**\nFim.')).toEqual([
      { tipo: 'paragrafo', linhas: [[{ texto: 'Texto.' }]] },
      { tipo: 'subtitulo', trechos: [{ texto: 'Cuidados' }] },
      { tipo: 'lista', itens: [[{ texto: 'Limpe com pano úmido' }], [{ texto: 'Guarde em local ' }, { texto: 'seco', negrito: true }]] },
      { tipo: 'paragrafo', linhas: [[{ texto: 'Fim.' }]] },
    ]);
  });

  it('subtítulo vazio, texto só de espaços ou nada: nenhum bloco vazio; "##" sem espaço e "-" sozinho ficam como texto', () => {
    expect(blocosDaDescricao('##   \n\n   \n')).toEqual([]);
    expect(blocosDaDescricao('')).toEqual([]);
    expect(blocosDaDescricao('##Sem espaço\n-')).toEqual([{ tipo: 'paragrafo', linhas: [[{ texto: '##Sem espaço' }], [{ texto: '-' }]] }]);
  });

  it('o texto nunca vira HTML: os sinais ficam como texto', () => {
    expect(blocosDaDescricao('<b>oi</b> & tchau')).toEqual([{ tipo: 'paragrafo', linhas: [[{ texto: '<b>oi</b> & tchau' }]] }]);
  });
});

describe('primeiroParagrafo', () => {
  it('o primeiro bloco que não é subtítulo, sem as marcas, numa linha só', () => {
    expect(primeiroParagrafo('Linha um\nlinha **dois**.\n\nSegundo.')).toBe('Linha um linha dois.');
    expect(primeiroParagrafo('## Características\n- Couro **atanado**\n- Costura *dupla*\n\nOutro.')).toBe('Couro atanado; Costura dupla');
    expect(primeiroParagrafo('## Só o título')).toBe('');
  });
});
