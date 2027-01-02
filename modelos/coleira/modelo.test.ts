import { quadroNa } from '../comum/folha';
import { Peca } from '../comum/malha';
import { describe, expect, it } from 'vitest';
import { produtoEscalar, produtoVetorial, subtrair, tamanho, unitario, type V3 } from '../comum/vetor';
import { caminhoDaTira } from './caminho';
import { linhaDaCostura } from './costura';
import { anelDoDestorcedor, OLHO } from './ferragens';
import { numeroGravado } from './gravacao';
import { COLEIRA_04, COLEIRA_ATANADO_10, COLEIRA_COM_DESTORCEDOR_13, COLEIRA_DE_FITA_13, COLEIRA_DUPLA_13 } from './medidas';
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
  { nome: 'com destorcedor Nº 13', m: COLEIRA_COM_DESTORCEDOR_13, comprimento: 830, furos: 6, rebites: 5, furoDoPino: 2 },
  { nome: 'dupla Nº 13', m: COLEIRA_DUPLA_13, comprimento: 830, furos: 6, rebites: 5, furoDoPino: 2 },
  { nome: 'de polipropileno Nº 13', m: COLEIRA_DE_FITA_13, comprimento: 770, furos: 5, rebites: 0, furoDoPino: 4 },
];

describe.each(COLEIRAS)('modelo da coleira $nome', ({ m, comprimento, furos, rebites, furoDoPino }) => {
  const pecas = pecasDaColeira(m);
  const caminho = caminhoDaTira(m);
  const peca = (nome: string) => pecas.find((p) => p.nome === nome)!;
  /** Do lugar da peça pronta de volta ao quadro do caminho: com a fivela à direita, ela está no espelho. */
  const noCaminho = ([x, y, z]: V3): V3 => [m.fivelaADireita ? -x : x, y, z];

  it('a tira e as ferragens são fechadas: nenhuma aresta fica solta (a base dos rebites e a dos pontos de linha ficam dentro do couro)', () => {
    for (const p of pecas.filter((p) => !/^(rebite|costura)/.test(p.nome))) {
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

  it('o couro cabe no quadro da fivela, no passador e na meia argola ou no destorcedor', () => {
    const { passador, argola, fivela, tira, rebite } = m;
    for (const { altura, arame } of [passador, argola, fivela]) expect(altura / 2 - arame).toBeGreaterThan(tira.largura / 2);
    // No passador cabem a camada de fora, as cabeças dos rebites e a ponta que passa por cima.
    expect(passador.fundo - 2 * passador.arame).toBeGreaterThan(2 * (tira.espessura + (m.forro ?? 0)) + rebite.altura);
  });

  it('sai igual toda vez', () => {
    const pontos = (ps: PecaDaColeira[]) => ps.map((p) => [p.nome, [...p.malhas].map(([m, malha]) => [m, malha.posicoes])]);
    expect(pontos(pecasDaColeira(m))).toEqual(pontos(pecas));
  });
});

describe.each([{ nome: 'simples', m: COLEIRA_COM_DESTORCEDOR_13 }, { nome: 'dupla', m: COLEIRA_DUPLA_13 }])('destorcedor da coleira $nome', ({ m }) => {
  const pontosDe = (pecas: PecaDaColeira[], nome: string) => [...pecas.find((p) => p.nome === nome)!.malhas.values()].flatMap((malha) => malha.posicoes);

  it('fica no lugar da meia argola, e só na coleira que tem um', () => {
    const nomes = (medidas: typeof m) => pecasDaColeira(medidas).map((p) => p.nome).filter((n) => /argola|destorcedor/.test(n));
    expect(nomes(m)).toEqual(['destorcedor', 'destorcedor-olho', 'destorcedor-pino', 'destorcedor-anel']);
    expect(nomes(COLEIRA_04)).toEqual(['argola']);
  });

  it('o anel dá a volta inteira no pino sem encostar no quadro', () => {
    const a = m.argola.arame;
    for (let giro = 0; giro < 360; giro += 15) {
      const girado = { ...m, destorcedor: { ...m.destorcedor!, giro } };
      const caminho = caminhoDaTira(girado);
      const { origem, fora } = caminho.argola;
      const anel: PecaDaColeira = new Peca('destorcedor-anel');
      anelDoDestorcedor(anel, girado, caminho);
      const folgas = pontosDe([anel], 'destorcedor-anel').map((p) => {
        // No quadro: `u` para fora do lado de fora dele, `t` de lado e `y` para cima.
        const d = subtrair(p, origem);
        const [u, t] = [d[0] * fora[0] + d[2] * fora[2] - m.argola.fundo, d[0] * fora[2] - d[2] * fora[0]];
        const noOlho = (t / (a * OLHO.largo)) ** 2 + (p[1] / (a * OLHO.alto)) ** 2 < 1;
        return noOlho ? u - a * OLHO.meia : Math.hypot(u, t) - a * 1.3;
      });
      expect(Math.min(...folgas), `giro ${giro}`).toBeGreaterThan(0);
    }
  });

  it('entre a cabeça do pino e o couro sobra espaço, e o pino atravessa o quadro', () => {
    const pecas = pecasDaColeira(m);
    const { origem, fora } = caminhoDaTira(m).argola;
    const paraFora = (p: V3) => produtoEscalar(subtrair(p, origem), fora);
    const perto = (p: V3) => Math.abs(p[1]) < m.tira.largura / 2 && Math.hypot(p[0] - origem[0] - fora[0] * paraFora(p), p[2] - origem[2] - fora[2] * paraFora(p)) < 6;
    const couro = Math.max(...pontosDe(pecas, 'tira').filter(perto).map(paraFora).filter((u) => u < m.argola.fundo));
    const pino = pontosDe(pecas, 'destorcedor-pino').map(paraFora);
    expect(Math.min(...pino)).toBeGreaterThan(couro + 3);
    expect(Math.min(...pino)).toBeLessThan(m.argola.fundo - m.argola.arame);
    expect(Math.max(...pino)).toBeGreaterThan(m.argola.fundo + m.argola.arame);
  });
});

describe('coleira dupla', () => {
  const m = COLEIRA_DUPLA_13;
  const pecas = pecasDaColeira(m);
  const caminho = caminhoDaTira(m);
  const peca = (nome: string) => pecas.find((p) => p.nome === nome)!;

  it('só ela tem forro e costura, e o forro tem os mesmos furos da tira e nenhuma fenda', () => {
    expect(pecasDaColeira(COLEIRA_COM_DESTORCEDOR_13).some((p) => /forro|costura/.test(p.nome))).toBe(false);
    const f = faces(peca('forro'));
    expect((2 - (new Set(f.flat()).size - arestas(peca('forro')).size / 2 + f.length)) / 2).toBe(m.furos.quantos);
  });

  it('as camadas ficam empilhadas sem uma atravessar a outra', () => {
    const E = m.tira.espessura;
    const F = m.forro!;
    const ultimo = Math.max(...m.rebites.map(([s]) => s));
    for (let s = m.barra + 9; s < ultimo; s += 1) {
      const [dentro, fora, cima] = (['dentro', 'fora', 'cima'] as const).map((c) => caminho.linha(caminho.qDe(s, c)));
      // O forro cabe entre a sobra e a tira, e de novo entre a tira e a ponta que passa por cima dela.
      expect(tamanho(subtrair(fora, dentro)), `sobra em ${s}`).toBeGreaterThan(E + F);
      expect(tamanho(subtrair(cima, fora)), `ponta em ${s}`).toBeGreaterThan(E + F);
    }
  });

  it('a costura corre perto da beira, dá a volta na ponta e não passa em cima do número nem dos furos', () => {
    const linha = linhaDaCostura(m, caminho.inicioDoForro, caminho.fim);
    const numero = numeroGravado(m.numero!, m.fivelaADireita, caminho.fim);
    for (const [x, q] of linha) {
      expect(Math.abs(x)).toBeLessThan(m.tira.largura / 2 - 2.9);
      expect(numero.ate(x, -q)).toBeGreaterThan(1.5);
      for (const f of caminho.furos) expect(Math.hypot(x, q - f)).toBeGreaterThan(m.furos.raio + 3);
    }
    // Por um lado ela só avança até a ponta: se voltasse, cruzaria consigo mesma no ombro.
    const ida = linha.slice(0, linha.length / 2);
    ida.slice(1).forEach(([, q], i) => expect(q).toBeGreaterThan(ida[i][1]));
    const daPonta = caminho.fim - Math.max(...linha.map(([, q]) => q));
    expect(daPonta).toBeGreaterThan(2);
    expect(daPonta).toBeLessThan(6);
  });
});

describe('coleira de polipropileno', () => {
  const m = COLEIRA_DE_FITA_13;
  const pecas = pecasDaColeira(m);
  const caminho = caminhoDaTira(m);
  const pontosDe = (nome: string) => [...pecas.find((p) => p.nome === nome)!.malhas.values()].flatMap((malha) => malha.posicoes);

  it('tem ilhoses e costura no lugar dos rebites, e só ela tem ilhoses', () => {
    const nomes = pecas.map((p) => p.nome);
    expect(nomes).toEqual(expect.arrayContaining(['tira', 'forro', 'costura', 'ilhoses', 'argola', 'passador']));
    expect(nomes.filter((n) => /rebite|destorcedor/.test(n))).toEqual([]);
    expect(pecasDaColeira(COLEIRA_DUPLA_13).some((p) => p.nome === 'ilhoses')).toBe(false);
  });

  it('cada furo tem o seu ilhós, que aparece dos dois lados da fita', () => {
    const ilhoses = pontosDe('ilhoses');
    for (const q of caminho.furos) {
      const { origem, ez } = quadroNa(caminho.superficie, 0, -q, 0);
      const alturas = ilhoses
        .map((p): V3 => subtrair([m.fivelaADireita ? -p[0] : p[0], p[1], p[2]], origem))
        .filter((d) => tamanho(d) < 10)
        .map((d) => produtoEscalar(d, ez));
      expect(Math.max(...alturas)).toBeGreaterThan(m.tira.espessura / 2);
      expect(Math.min(...alturas)).toBeLessThan(-m.tira.espessura / 2 - m.forro!);
    }
  });

  it('as costuras atravessam a fita sem passar da beira, e uma delas fecha a ponta', () => {
    const linha = pontosDe('costura');
    expect(Math.max(...linha.map(([, y]) => Math.abs(y)))).toBeLessThan(m.tira.largura / 2);
    expect(Math.max(...linha.map(([, y]) => Math.abs(y)))).toBeGreaterThan(m.tira.largura * 0.4);
    const ponta = caminho.linha(caminho.fim);
    const daPonta = linha.map(([x, , z]) => Math.hypot((m.fivelaADireita ? -x : x) - ponta[0], z - ponta[2]));
    expect(Math.min(...daPonta)).toBeLessThan(5);
  });

  it('a ponta passa por cima da camada de baixo sem atravessá-la', () => {
    const duas = m.tira.espessura + m.forro!;
    for (let s = m.barra + 9; s < Math.max(...m.costuras!); s += 1) {
      const [dentro, fora, cima] = (['dentro', 'fora', 'cima'] as const).map((c) => caminho.linha(caminho.qDe(s, c)));
      expect(tamanho(subtrair(fora, dentro)), `sobra em ${s}`).toBeGreaterThan(duas);
      expect(tamanho(subtrair(cima, fora)), `ponta em ${s}`).toBeGreaterThan(duas);
    }
  });
});

describe('número gravado', () => {
  it.each([true, false])('o número se lê direito, e não no espelho (fivela à direita: %s)', (fivelaADireita) => {
    const m = { ...COLEIRA_04, fivelaADireita };
    const caminho = caminhoDaTira(m);
    const numero = numeroGravado(m.numero!, m.fivelaADireita, caminho.fim);
    const pe = -(caminho.fim - m.numero!.daPonta) + 0.05 * m.numero!.altura;
    // No pé do 4 só há a haste, que fica à direita do meio de quem lê.
    const lado = m.numero!.largura * 0.14;
    const daHaste = numero.ate(lado, pe) < numero.ate(-lado, pe) ? 1 : -1;
    const noLugar = ([x, y, z]: V3): V3 => [fivelaADireita ? -x : x, y, z];
    const paraOAlto = subtrair(noLugar(caminho.superficie(0, pe + 1)), noLugar(caminho.superficie(0, pe)));
    const frente = subtrair(noLugar(caminho.superficie(0, pe)), [0, 0, 0]);
    expect(produtoEscalar(produtoVetorial(paraOAlto, frente), [0, daHaste, 0])).toBeGreaterThan(0);
  });

  it('no 10, o 1 vem antes do 0', () => {
    const m = COLEIRA_ATANADO_10;
    const { fim } = caminhoDaTira(m);
    const numero = numeroGravado(m.numero!, m.fivelaADireita, fim);
    const naAltura = (v: number) => -(fim - m.numero!.daPonta) + v * m.numero!.altura;
    const noTraco = (x: number, v: number) => numero.ate(x, naAltura(v)) < m.numero!.traco;
    const colunas = Array.from({ length: 111 }, (_, i) => (i / 110 - 0.5) * m.numero!.largura);
    /** Quantos traços uma linha atravessada no número corta, na ordem de leitura: com a fivela à esquerda, `x` cresce de quem lê para a frente. */
    const cortes = colunas.filter((x, i) => noTraco(x, 0.5) && !(i > 0 && noTraco(colunas[i - 1], 0.5)));
    expect(cortes).toHaveLength(3);
    // Entre a haste do 1 e o lado esquerdo do 0 há menos espaço que dentro do 0.
    expect(cortes[1] - cortes[0]).toBeLessThan(cortes[2] - cortes[1]);
  });

  it('no 13, o 3 tem a barriga para a direita e as pontas abertas para a esquerda', () => {
    const m = COLEIRA_COM_DESTORCEDOR_13;
    const { fim } = caminhoDaTira(m);
    const numero = numeroGravado(m.numero!, m.fivelaADireita, fim);
    const naAltura = (v: number) => -(fim - m.numero!.daPonta) + v * m.numero!.altura;
    const colunas = Array.from({ length: 241 }, (_, i) => (i / 240 - 0.5) * m.numero!.largura);
    // Com a fivela à esquerda, `x` cresce de quem lê para a frente. À meia altura de cada barriga, só o 1 e a borda direita do 3.
    for (const v of [0.26, 0.755]) {
      const cheias = colunas.filter((x) => numero.ate(x, naAltura(v)) < m.numero!.traco);
      expect(cheias.some((x) => x > m.numero!.largura * 0.4), `direita em ${v}`).toBe(true);
      expect(cheias.some((x) => x > m.numero!.largura * 0.02 && x < m.numero!.largura * 0.2), `meio em ${v}`).toBe(false);
    }
  });
});
