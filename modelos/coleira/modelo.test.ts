import { describe, expect, it } from 'vitest';
import { produtoEscalar, produtoVetorial, subtrair, tamanho, unitario, type V3 } from '../comum/vetor';
import { caminhoDaTira } from './caminho';
import { numeroGravado } from './gravacao';
import { COLEIRA_04, COLEIRA_ATANADO_10 } from './medidas';
import { pecasDaColeira } from './modelo';
import type { PecaDaColeira } from './pecas';

const chave = (p: V3) => p.map((v) => Math.round(v * 2000)).join(',');

/** As faces de uma peça, com os vértices trocados pela posição: as malhas dos materiais se juntam. */
function faces(p: PecaDaColeira): string[][] {
  return [...p.malhas.values()].flatMap((m) => m.triangulos.map((t) => t.map((i) => chave(m.posicoes[i])))).filter((t) => new Set(t).size === 3);
}
function arestas(p: PecaDaColeira): Map<string, number> {
  const contagem = new Map<string, number>();
  for (const [a, b, c] of faces(p)) for (const [i, j] of [[a, b], [b, c], [c, a]]) contagem.set(`${i}>${j}`, (contagem.get(`${i}>${j}`) ?? 0) + 1);
  return contagem;
}

/** O que o cadastro e as fotos dizem de cada uma. */
const COLEIRAS = [
  { nome: 'de couro cromo Nº 04', m: COLEIRA_04, comprimento: 340, furos: 7, rebites: 3, furoDoPino: 4 },
  { nome: 'de couro atanado Nº 10', m: COLEIRA_ATANADO_10, comprimento: 620, furos: 6, rebites: 5, furoDoPino: 2 },
];

describe.each(COLEIRAS)('modelo da coleira $nome', ({ m, comprimento, furos, rebites, furoDoPino }) => {
  const pecas = pecasDaColeira(m);
  const caminho = caminhoDaTira(m);
  const peca = (nome: string) => pecas.find((p) => p.nome === nome)!;
  /** Do lugar da peça pronta de volta ao quadro do caminho: com a fivela à direita, ela está no espelho. */
  const noCaminho = ([x, y, z]: V3): V3 => [m.fivelaADireita ? -x : x, y, z];

  it('a tira e as ferragens são fechadas: nenhuma aresta fica solta (a base dos rebites fica dentro do couro)', () => {
    for (const p of pecas.filter((p) => !p.nome.startsWith('rebite'))) {
      const contagem = arestas(p);
      const soltas = [...contagem].filter(([k, n]) => contagem.get(k.split('>').reverse().join('>')) !== n);
      expect(soltas, p.nome).toEqual([]);
    }
  });

  it('a tira é uma peça só, com os furos do cadastro e a fenda do pino, e nada mais vazado', () => {
    const f = faces(peca('tira'));
    const vertices = new Set(f.flat()).size;
    // Fórmula de Euler: cada passagem de um lado ao outro tira 2 da conta de uma superfície fechada.
    expect((2 - (vertices - arestas(peca('tira')).size / 2 + f.length)) / 2).toBe(furos + 1);
  });

  it('tem os rebites da foto, com cabeça por fora e ponta por dentro', () => {
    expect(pecas.filter((p) => /^rebite-\d$/.test(p.nome))).toHaveLength(rebites);
    expect(pecas.filter((p) => /^rebite-\d-dentro$/.test(p.nome))).toHaveLength(rebites);
  });

  it('da dobra da fivela à ponta tem o comprimento do cadastro, e a largura é a da foto', () => {
    const daDobraAPonta = caminho.fim - (caminho.dobra[0] + caminho.dobra[1]) / 2;
    expect(Math.abs(daDobraAPonta - comprimento)).toBeLessThan(3);
    const alturas = [...peca('tira').malhas.values()].flatMap((m) => m.posicoes.map((p) => p[1]));
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeCloseTo(m.tira.largura, 1);
  });

  it('o pino passa pelo furo da foto, e a tira passa por dentro do rolete, sem encostar nele', () => {
    const furo = caminho.linha(caminho.furos[furoDoPino - 1]);
    const [a, b] = [caminho.pino(0), caminho.pino(m.fivela.comprimento)];
    const reta = unitario(subtrair(b, a));
    expect(tamanho(produtoVetorial(subtrair(furo, a), reta))).toBeLessThan(0.1);
    const aoLongo = produtoEscalar(subtrair(furo, a), reta);
    expect(aoLongo).toBeGreaterThan(0);
    expect(aoLongo).toBeLessThan(m.fivela.comprimento);

    const { comprimento: ate, rolete } = m.fivela;
    const origem = caminho.naFivela(0, 0, 0);
    const [eu, ew] = [subtrair(caminho.naFivela(1, 0, 0), origem), subtrair(caminho.naFivela(0, 0, 1), origem)];
    const daTira = [...peca('tira').malhas.values()].flatMap((malha) => malha.posicoes.map((p) => subtrair(noCaminho(p), origem)));
    const noRolete = daTira.filter((p) => Math.abs(produtoEscalar(p, eu) - ate) < rolete.lado / 2);
    expect(noRolete.length).toBeGreaterThan(0);
    expect(Math.max(...noRolete.map((p) => produtoEscalar(p, ew)))).toBeLessThan(-rolete.lado / 2);
  });

  it('o couro cabe no quadro da fivela, no passador e na meia argola', () => {
    const { passador, argola, fivela, tira, rebite } = m;
    for (const { altura, arame } of [passador, argola, fivela]) expect(altura / 2 - arame).toBeGreaterThan(tira.largura / 2);
    // No passador cabem a camada de fora, as cabeças dos rebites e a ponta que passa por cima.
    expect(passador.fundo - 2 * passador.arame).toBeGreaterThan(2 * tira.espessura + rebite.altura);
  });

  it('sai igual toda vez', () => {
    const pontos = (ps: PecaDaColeira[]) => ps.map((p) => [p.nome, [...p.malhas].map(([m, malha]) => [m, malha.posicoes])]);
    expect(pontos(pecasDaColeira(m))).toEqual(pontos(pecas));
  });
});

describe('número gravado', () => {
  it.each([true, false])('o número se lê direito, e não no espelho (fivela à direita: %s)', (fivelaADireita) => {
    const m = { ...COLEIRA_04, fivelaADireita };
    const caminho = caminhoDaTira(m);
    const numero = numeroGravado(m, caminho.fim);
    const pe = -(caminho.fim - m.numero.daPonta) + 0.05 * m.numero.altura;
    // No pé do 4 só há a haste, que fica à direita do meio de quem lê.
    const lado = m.numero.largura * 0.14;
    const daHaste = numero.ate(lado, pe) < numero.ate(-lado, pe) ? 1 : -1;
    const noLugar = ([x, y, z]: V3): V3 => [fivelaADireita ? -x : x, y, z];
    const paraOAlto = subtrair(noLugar(caminho.superficie(0, pe + 1)), noLugar(caminho.superficie(0, pe)));
    const frente = subtrair(noLugar(caminho.superficie(0, pe)), [0, 0, 0]);
    expect(produtoEscalar(produtoVetorial(paraOAlto, frente), [0, daHaste, 0])).toBeGreaterThan(0);
  });

  it('no 10, o 1 vem antes do 0', () => {
    const m = COLEIRA_ATANADO_10;
    const { fim } = caminhoDaTira(m);
    const numero = numeroGravado(m, fim);
    const naAltura = (v: number) => -(fim - m.numero.daPonta) + v * m.numero.altura;
    const noTraco = (x: number, v: number) => numero.ate(x, naAltura(v)) < m.numero.traco;
    const colunas = Array.from({ length: 111 }, (_, i) => (i / 110 - 0.5) * m.numero.largura);
    /** Quantos traços uma linha atravessada no número corta, na ordem de leitura: com a fivela à esquerda, `x` cresce de quem lê para a frente. */
    const cortes = colunas.filter((x, i) => noTraco(x, 0.5) && !(i > 0 && noTraco(colunas[i - 1], 0.5)));
    expect(cortes).toHaveLength(3);
    // Entre a haste do 1 e o lado esquerdo do 0 há menos espaço que dentro do 0.
    expect(cortes[1] - cortes[0]).toBeLessThan(cortes[2] - cortes[1]);
  });
});
