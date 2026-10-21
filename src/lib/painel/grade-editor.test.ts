import { describe, expect, it } from 'vitest';
import { esquemaGrade, type Grade } from '../conteudo/esquemas';
import { chavesValidas } from '../grade/celulas';
import { gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import {
  adicionarValorDeTexto,
  alternarCor,
  alternarIndisponivel,
  colarLista,
  definirCamposDoValor,
  definirForma,
  definirNomeDoEixo,
  definirTipoDoEixo,
  eixoVazio,
  estaDisponivel,
  formaDaGrade,
  GRADE_VAZIA,
  lembretesDaGrade,
  moverValor,
  perdaAoMudarForma,
  removerValor,
  rotulosDeUmaLista,
  soltarFotosSemVariante,
} from './grade-editor';

const completa = (): Grade => gradeTamanhoCor();
const ids = (g: Grade, eixo: 'principal' | 'secundario') => g[eixo]?.valores.map((v) => v.id);

describe('forma da grade (passo 1)', () => {
  it('reconhece sem variação, um eixo e dois eixos', () => {
    expect(formaDaGrade(GRADE_VAZIA)).toBe('sem');
    expect(formaDaGrade({ ...completa(), secundario: null, indisponiveis: [] })).toBe('um');
    expect(formaDaGrade(completa())).toBe('dois');
  });

  it('ampliar cria o eixo que falta: "Tamanho" de texto e "Cor" de cor', () => {
    const um = definirForma(GRADE_VAZIA, 'um');
    expect(um).toEqual({ principal: { nome: 'Tamanho', tipo: 'texto', valores: [] }, secundario: null, indisponiveis: [] });
    expect(definirForma(um, 'dois').secundario).toEqual({ nome: 'Cor', tipo: 'cor', valores: [] });
    expect(formaDaGrade(definirForma(GRADE_VAZIA, 'dois'))).toBe('dois');
  });

  it('reduzir tira o que sobra: de dois para um perde o secundário e as combinações; para "sem", tudo', () => {
    const um = definirForma(completa(), 'um');
    expect(um.secundario).toBeNull();
    expect(um.indisponiveis).toEqual([]);
    expect(um.principal).toEqual(completa().principal);
    expect(definirForma(completa(), 'sem')).toEqual(GRADE_VAZIA);
  });

  it('manter ou ampliar não perde nada; o que se perde ao reduzir é contado', () => {
    expect(definirForma(completa(), 'dois')).toEqual(completa());
    expect(perdaAoMudarForma(completa(), 'dois')).toBe(0);
    expect(perdaAoMudarForma(completa(), 'um')).toBe(2 + 1);
    expect(perdaAoMudarForma(completa(), 'sem')).toBe(3 + 2);
    expect(perdaAoMudarForma(GRADE_VAZIA, 'dois')).toBe(0);
  });

  it('o resultado de definirForma nunca altera a grade original', () => {
    const original = completa();
    definirForma(original, 'sem');
    expect(original).toEqual(completa());
  });
});

describe('eixos', () => {
  it('o nome do eixo muda sem tocar nos valores', () => {
    expect(definirNomeDoEixo(completa(), 'principal', 'Comprimento').principal?.nome).toBe('Comprimento');
    expect(definirNomeDoEixo(GRADE_VAZIA, 'principal', 'X')).toEqual(GRADE_VAZIA);
  });

  it('trocar o tipo do eixo recomeça os valores e limpa as combinações dele', () => {
    const g = definirTipoDoEixo(completa(), 'secundario', 'texto');
    expect(g.secundario).toEqual({ nome: 'Cor', tipo: 'texto', valores: [] });
    expect(g.indisponiveis).toEqual([]);
    expect(definirTipoDoEixo(completa(), 'secundario', 'cor')).toEqual(completa());
    const principal = definirTipoDoEixo(completa(), 'principal', 'cor');
    expect(principal.principal?.valores).toEqual([]);
    expect(principal.indisponiveis).toEqual([]);
  });
});

describe('valores de texto', () => {
  it('o id nasce do rótulo, e repetido ganha sufixo', () => {
    let g = definirForma(GRADE_VAZIA, 'um');
    g = adicionarValorDeTexto(g, 'principal', 'Nº 02');
    g = adicionarValorDeTexto(g, 'principal', 'N° 02');
    g = adicionarValorDeTexto(g, 'principal', '  Grande  ');
    expect(g.principal?.valores).toEqual([
      { id: 'n-02', rotulo: 'Nº 02' },
      { id: 'n-02-2', rotulo: 'N° 02' },
      { id: 'grande', rotulo: 'Grande' },
    ]);
  });

  it('rótulo vazio não cria nada; rótulo só com símbolos ganha um id genérico', () => {
    const g = definirForma(GRADE_VAZIA, 'um');
    expect(adicionarValorDeTexto(g, 'principal', '   ')).toBe(g);
    expect(adicionarValorDeTexto(g, 'principal', '???').principal?.valores).toEqual([{ id: 'valor', rotulo: '???' }]);
  });

  it('não adiciona texto num eixo de cor', () => {
    const g = completa();
    expect(adicionarValorDeTexto(g, 'secundario', 'Roxo')).toBe(g);
  });

  it('o id não muda quando o rótulo é editado (spec §6.3)', () => {
    const g = definirCamposDoValor(completa(), 'principal', 0, { rotulo: 'Número 2' });
    expect(g.principal?.valores[0]).toEqual({ id: 'n-02', rotulo: 'Número 2', medida: '1,5 × 33 cm', ref: '1593' });
  });
});

describe('colar lista', () => {
  it('"02, 03, 04" cria os valores de uma vez', () => {
    const g = colarLista(definirForma(GRADE_VAZIA, 'um'), 'principal', '02, 03, 04');
    expect(g.principal?.valores).toEqual([
      { id: '02', rotulo: '02' },
      { id: '03', rotulo: '03' },
      { id: '04', rotulo: '04' },
    ]);
  });

  it('aceita vírgula, ponto e vírgula, linhas e tabulações, ignora vazios e repetidos', () => {
    expect(rotulosDeUmaLista('P; M\nG\t GG,, ,M, g')).toEqual(['P', 'M', 'G', 'GG']);
    expect(rotulosDeUmaLista('   ')).toEqual([]);
  });

  it('pula o que o eixo já tem e continua a numeração dos ids', () => {
    const g = colarLista(colarLista(definirForma(GRADE_VAZIA, 'um'), 'principal', 'Nº 02, Nº 03'), 'principal', 'nº 03, Nº 04');
    expect(g.principal?.valores.map((v) => v.rotulo)).toEqual(['Nº 02', 'Nº 03', 'Nº 04']);
    expect(ids(g, 'principal')).toEqual(['n-02', 'n-03', 'n-04']);
  });

  it('não vale para eixo de cor', () => {
    const g = completa();
    expect(colarLista(g, 'secundario', 'Roxo, Rosa')).toBe(g);
  });
});

describe('medida e referência (só no eixo principal)', () => {
  it('edita os dois campos, e vazio apaga o campo em vez de guardar texto vazio', () => {
    let g = definirCamposDoValor(completa(), 'principal', 1, { medida: '2 × 36 cm', ref: '9999' });
    expect(g.principal?.valores[1]).toEqual({ id: 'n-03', rotulo: 'Nº 03', medida: '2 × 36 cm', ref: '9999' });
    g = definirCamposDoValor(g, 'principal', 1, { medida: '  ', ref: '' });
    expect(g.principal?.valores[1]).toEqual({ id: 'n-03', rotulo: 'Nº 03' });
  });

  it('o eixo secundário não ganha medida nem referência', () => {
    const g = definirForma(GRADE_VAZIA, 'dois');
    const comTexto = definirTipoDoEixo(adicionarValorDeTexto(definirTipoDoEixo(g, 'secundario', 'texto'), 'secundario', 'Liso'), 'secundario', 'texto');
    const tentativa = definirCamposDoValor(comTexto, 'secundario', 0, { medida: '1 cm', ref: '1', rotulo: 'Estampado' });
    expect(tentativa.secundario?.valores[0]).toEqual({ id: 'liso', rotulo: 'Estampado' });
  });

  it('o rótulo de um valor de cor vem da paleta e não se edita', () => {
    const g = definirCamposDoValor(completa(), 'secundario', 0, { rotulo: 'Pretíssimo' });
    expect(g.secundario?.valores[0]).toEqual({ id: 'preto' });
  });

  it('índice fora do eixo não faz nada', () => {
    const g = completa();
    expect(definirCamposDoValor(g, 'principal', 9, { ref: '1' })).toBe(g);
  });
});

describe('ordem e remoção de valores', () => {
  it('sobe e desce valores, e a lista de combinações segue válida', () => {
    const g = moverValor(completa(), 'principal', 0, 1);
    expect(ids(g, 'principal')).toEqual(['n-03', 'n-02', 'n-04']);
    expect(moverValor(g, 'principal', 0, -1)).toEqual(g);
    expect(esquemaGrade.safeParse(g).success).toBe(true);
  });

  it('remover um valor tira também as combinações indisponíveis que o citam', () => {
    const sem = removerValor(completa(), 'principal', 0);
    expect(ids(sem, 'principal')).toEqual(['n-03', 'n-04']);
    expect(sem.indisponiveis).toEqual([]);
    const semAzul = removerValor(completa(), 'secundario', 1);
    expect(semAzul.indisponiveis).toEqual([]);
    const outro = removerValor(completa(), 'secundario', 0);
    expect(outro.indisponiveis).toEqual(['n-02|azul']);
  });

  it('remover o último valor deixa o eixo vazio (a validação da publicação cobra depois)', () => {
    let g = definirForma(GRADE_VAZIA, 'um');
    g = adicionarValorDeTexto(g, 'principal', 'Único');
    expect(removerValor(g, 'principal', 0).principal?.valores).toEqual([]);
  });
});

describe('cores da paleta', () => {
  it('liga e desliga cores no eixo de cor, na ordem em que foram ligadas', () => {
    let g = definirForma(GRADE_VAZIA, 'dois');
    g = alternarCor(g, 'secundario', 'azul');
    g = alternarCor(g, 'secundario', 'preto');
    expect(ids(g, 'secundario')).toEqual(['azul', 'preto']);
    g = alternarCor(g, 'secundario', 'azul');
    expect(ids(g, 'secundario')).toEqual(['preto']);
  });

  it('desligar uma cor limpa as combinações dela', () => {
    expect(alternarCor(completa(), 'secundario', 'azul').indisponiveis).toEqual([]);
  });

  it('não vale para eixo de texto', () => {
    const g = completa();
    expect(alternarCor(g, 'principal', 'preto')).toBe(g);
  });
});

describe('matriz de disponibilidade (passo 4)', () => {
  it('um clique alterna a célula; a ordem fica a da matriz', () => {
    let g = completa();
    expect(estaDisponivel(g, 'n-02', 'azul')).toBe(false);
    g = alternarIndisponivel(g, 'n-04', 'preto');
    g = alternarIndisponivel(g, 'n-03', 'azul');
    expect(g.indisponiveis).toEqual(['n-02|azul', 'n-03|azul', 'n-04|preto']);
    g = alternarIndisponivel(g, 'n-02', 'azul');
    expect(g.indisponiveis).toEqual(['n-03|azul', 'n-04|preto']);
    expect(estaDisponivel(g, 'n-02', 'azul')).toBe(true);
  });

  it('com um eixo só não há combinações', () => {
    const g = definirForma(completa(), 'um');
    expect(alternarIndisponivel(g, 'n-02', 'azul')).toBe(g);
  });

  it('as células que o lojista pode preencher acompanham a matriz', () => {
    const g = alternarIndisponivel(completa(), 'n-03', 'preto');
    expect(chavesValidas(g)).toEqual(['n-02|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
  });
});

describe('lembretes', () => {
  it('uma grade boa não tem lembrete', () => {
    expect(lembretesDaGrade(completa())).toEqual([]);
    expect(lembretesDaGrade(GRADE_VAZIA)).toEqual([]);
  });

  it('eixo sem nome, sem valores, valor sem rótulo e rótulos repetidos', () => {
    let g = definirForma(GRADE_VAZIA, 'dois');
    expect(lembretesDaGrade(definirNomeDoEixo(g, 'principal', ' '))).toEqual(['Dê um nome ao eixo principal.', 'O eixo principal precisa de pelo menos um valor.', 'O eixo secundário precisa de pelo menos um valor.']);
    g = colarLista(g, 'principal', 'A, B');
    g = definirCamposDoValor(g, 'principal', 1, { rotulo: 'a' });
    expect(lembretesDaGrade(g)).toContain('Há dois valores com o mesmo rótulo no eixo principal.');
    g = definirCamposDoValor(g, 'principal', 1, { rotulo: '' });
    expect(lembretesDaGrade(g)).toContain('Há valor sem rótulo no eixo principal.');
  });

  it('um eixo vazio criado à mão tem o formato certo', () => {
    expect(eixoVazio('Tamanho', 'texto')).toEqual({ nome: 'Tamanho', tipo: 'texto', valores: [] });
  });
});

describe('fotos ligadas a variantes', () => {
  const fotos = [
    { arquivo: 'coleira-teste-11111111.jpg', alt: 'Nº 03', pontos: [], variante: 'n-03' },
    { arquivo: 'coleira-teste-22222222.jpg', alt: 'Nº 09', pontos: [], variante: 'n-09' },
    { arquivo: 'coleira-teste-33333333.jpg', alt: 'Todas', pontos: [] },
  ];

  it('a foto ligada a um valor que saiu do eixo principal volta a ser do produto todo', () => {
    const solto = soltarFotosSemVariante(produtoExemplo({ grade: completa(), fotos }));
    expect(solto.fotos.map((f) => f.variante ?? null)).toEqual(['n-03', null, null]);
    expect(solto.fotos[1]).not.toHaveProperty('variante');
  });

  it('sem eixo principal, nenhuma foto continua ligada; sem nada a soltar, devolve o mesmo produto', () => {
    expect(soltarFotosSemVariante(produtoExemplo({ grade: GRADE_VAZIA, fotos })).fotos.every((f) => !('variante' in f))).toBe(true);
    const certo = produtoExemplo({ grade: completa(), fotos: [fotos[0], fotos[2]] });
    expect(soltarFotosSemVariante(certo)).toBe(certo);
  });
});
