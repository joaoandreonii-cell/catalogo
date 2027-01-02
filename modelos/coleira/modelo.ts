import { espelhar, Peca } from '../comum/malha';
import type { V2, V3 } from '../comum/vetor';
import { caminhoDaTira } from './caminho';
import { costura } from './costura';
import { anelDoDestorcedor, argola, ilhos, olhoDoDestorcedor, passador, pino, pinoDoDestorcedor, quadroDaFivela, quadroDoDestorcedor, rolete } from './ferragens';
import { numeroGravado, tintaDoTraco } from './gravacao';
import type { MedidasDaColeira } from './medidas';
import { cabecaDoRebite, pontaDoRebite, type Material, type PecaDaColeira } from './pecas';
import { forro, marcaDoFuro, tira } from './tira';

/** Todas as peças da coleira fechada, prontas para gravar. */
export function pecasDaColeira(m: MedidasDaColeira): PecaDaColeira[] {
  const caminho = caminhoDaTira(m);
  const ferragem = (nome: string, montar: (p: PecaDaColeira) => void) => {
    const p = new Peca<Material>(nome);
    montar(p);
    return p;
  };
  const meia = m.tira.espessura / 2;
  const pecas = [
    tira(m, caminho),
    ...(m.forro ? [forro(m, caminho), ferragem('costura', (p) => costura(p, m, caminho))] : []),
    ferragem('fivela', (p) => quadroDaFivela(p, m, caminho)),
    ferragem('rolete', (p) => rolete(p, m, caminho)),
    ferragem('pino', (p) => pino(p, m, caminho)),
    ferragem('passador', (p) => passador(p, m, caminho)),
    ...(m.destorcedor
      ? [
          ferragem('destorcedor', (p) => quadroDoDestorcedor(p, m, caminho)),
          ferragem('destorcedor-olho', (p) => olhoDoDestorcedor(p, m, caminho)),
          ferragem('destorcedor-pino', (p) => pinoDoDestorcedor(p, m, caminho)),
          ferragem('destorcedor-anel', (p) => anelDoDestorcedor(p, m, caminho)),
        ]
      : [ferragem('argola', (p) => argola(p, m, caminho))]),
    ...(m.ilhos ? [ferragem('ilhoses', (p) => caminho.furos.forEach((q) => ilhos(p, m, caminho, q)))] : []),
    ...m.rebites.flatMap(([s, y], i) => [
      ferragem(`rebite-${i + 1}`, (p) => cabecaDoRebite(p, caminho.superficie, [y, -caminho.qDe(s, 'fora')], meia, m.rebite)),
      ferragem(`rebite-${i + 1}-dentro`, (p) => pontaDoRebite(p, caminho.superficie, [y, -caminho.qDe(s, 'dentro')], meia, m.rebite.raio)),
    ]),
  ];
  return m.fivelaADireita ? pecas.map(espelhar) : pecas;
}

/** Quanto da cor do couro sobra no fundo do número batido (em vermelho, verde e azul) e na beira dos furos. */
export type MarcasNoCouro = { numero: Readonly<V3>; furo: number };

/** O número batido e a beira dos furos ficam mais escuros que o resto do couro. */
export function tintaDaColeira(m: MedidasDaColeira, marcas: MarcasNoCouro): (peca: string, material: Material, uv: V2) => V3 {
  const { furos, fim } = caminhoDaTira(m);
  const numero = m.numero && { traco: m.numero.traco, ...numeroGravado(m.numero, m.fivelaADireita, fim) };
  return (peca, material, [x, y]) => {
    const igual = (v: number): V3 => [v, v, v];
    if ((peca !== 'tira' && peca !== 'forro') || material === 'carnal') return igual(1);
    const furo = Math.min(...furos.map((q) => Math.hypot(x, y + q)));
    // Na aresta cortada, só a parede dos furos guarda o lugar dela na peça plana.
    if (material === 'borda') return igual(furo < m.furos.raio + 0.1 ? 0.45 : 1);
    const naBeira = 1 - (1 - marcas.furo) * marcaDoFuro(furo, m.furos.raio);
    if (peca === 'forro' || !numero) return igual(naBeira);
    const d = numero.ate(x, y);
    const [r, g, b] = marcas.numero.map((c) => tintaDoTraco(d, numero.traco, c) * naBeira);
    return [r, g, b];
  };
}
