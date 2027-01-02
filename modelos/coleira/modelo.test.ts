import { describe, expect, it } from 'vitest';
import { produtoEscalar, produtoVetorial, subtrair, tamanho, unitario, type V3 } from '../comum/vetor';
import { caminhoDaTira } from './caminho';
import { numeroGravado } from './gravacao';
import { COLEIRA_04 } from './medidas';
import { pecasDaColeira } from './modelo';
import type { PecaDaColeira } from './pecas';

const pecas = pecasDaColeira(COLEIRA_04);
const caminho = caminhoDaTira(COLEIRA_04);
const peca = (nome: string) => pecas.find((p) => p.nome === nome)!;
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

describe('modelo da coleira de couro cromo Nº 04', () => {
  it('a tira e as ferragens são fechadas: nenhuma aresta fica solta (a base dos rebites fica dentro do couro)', () => {
    for (const p of pecas.filter((p) => !p.nome.startsWith('rebite'))) {
      const contagem = arestas(p);
      const soltas = [...contagem].filter(([k, n]) => contagem.get(k.split('>').reverse().join('>')) !== n);
      expect(soltas, p.nome).toEqual([]);
    }
  });

  it('a tira é uma peça só, com os 7 furos e a fenda do pino, e nada mais vazado', () => {
    const f = faces(peca('tira'));
    const vertices = new Set(f.flat()).size;
    // Fórmula de Euler: cada passagem de um lado ao outro tira 2 da conta de uma superfície fechada.
    expect((2 - (vertices - arestas(peca('tira')).size / 2 + f.length)) / 2).toBe(COLEIRA_04.furos.quantos + 1);
    expect(COLEIRA_04.furos.quantos).toBe(7);
  });

  it('tem os 3 rebites da foto, com cabeça por fora e ponta por dentro', () => {
    expect(pecas.filter((p) => /^rebite-\d$/.test(p.nome))).toHaveLength(3);
    expect(pecas.filter((p) => /^rebite-\d-dentro$/.test(p.nome))).toHaveLength(3);
  });

  it('da dobra da fivela à ponta tem os 34 cm do cadastro, e a largura é a da foto', () => {
    const comprimento = caminho.fim - (caminho.dobra[0] + caminho.dobra[1]) / 2;
    expect(Math.abs(comprimento - 340)).toBeLessThan(3);
    const alturas = [...peca('tira').malhas.values()].flatMap((m) => m.posicoes.map((p) => p[1]));
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeCloseTo(COLEIRA_04.tira.largura, 1);
  });

  it('o pino passa pelo 4º furo, e a tira passa por dentro do rolete, sem encostar nele', () => {
    const furo = caminho.linha(caminho.furos[COLEIRA_04.furos.noPino - 1]);
    const [a, b] = [caminho.pino(0), caminho.pino(COLEIRA_04.fivela.comprimento)];
    const reta = unitario(subtrair(b, a));
    expect(tamanho(produtoVetorial(subtrair(furo, a), reta))).toBeLessThan(0.1);
    const aoLongo = produtoEscalar(subtrair(furo, a), reta);
    expect(aoLongo).toBeGreaterThan(0);
    expect(aoLongo).toBeLessThan(COLEIRA_04.fivela.comprimento);

    const { comprimento, rolete } = COLEIRA_04.fivela;
    const origem = caminho.naFivela(0, 0, 0);
    const [eu, ew] = [subtrair(caminho.naFivela(1, 0, 0), origem), subtrair(caminho.naFivela(0, 0, 1), origem)];
    // A peça está no espelho do caminho: a fivela fica à direita.
    const daTira = [...peca('tira').malhas.values()].flatMap((m) => m.posicoes.map(([x, y, z]) => subtrair([-x, y, z], origem)));
    const noRolete = daTira.filter((p) => Math.abs(produtoEscalar(p, eu) - comprimento) < rolete.lado / 2);
    expect(noRolete.length).toBeGreaterThan(0);
    expect(Math.max(...noRolete.map((p) => produtoEscalar(p, ew)))).toBeLessThan(-rolete.lado / 2);
  });

  it.each([true, false])('o número se lê direito, e não no espelho (fivela à direita: %s)', (fivelaADireita) => {
    const m = { ...COLEIRA_04, fivelaADireita };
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

  it('sai igual toda vez', () => {
    const pontos = (ps: PecaDaColeira[]) => ps.map((p) => [p.nome, [...p.malhas].map(([m, malha]) => [m, malha.posicoes])]);
    expect(pontos(pecasDaColeira(COLEIRA_04))).toEqual(pontos(pecas));
  });
});
