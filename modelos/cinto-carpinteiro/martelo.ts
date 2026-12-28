import { colunas, folha, type Bloco, type Superficie } from '../comum/folha';
import { Peca } from '../comum/malha';
import { ruido2 } from '../comum/ruido';
import { passos, suavizar, type V2 } from '../comum/vetor';
import type { Colocar } from './contorno';
import { COURO, FENDA, MARTELO } from './medidas';
import { alturasDaAlca, LISO, marcaDosRebites, meiaLarguraDaAlca, rebite, relevoDaAlca, versoDoRebite, type Material, type PecaDoCinto } from './pecas';

const T = COURO.espessura;
const CH = COURO.chanfro;
const RAIO_DA_PLACA = 3.5;

/** Quanto o contorno recua perto de um canto redondo. */
const canto = (d: number, raio: number) => (d < raio ? raio - Math.sqrt(Math.max(0, raio ** 2 - (raio - d) ** 2)) : 0);

/** O porta-martelo e esquadro: a placa com a alça, a segunda camada (o esquadro passa entre as duas) e a argola do cabo. */
export function martelo(colocar: Colocar, semente: number): PecaDoCinto[] {
  const m = MARTELO;
  const meia = m.largura / 2;
  const centros: V2[] = m.rebites.flatMap((y): V2[] => [[-m.colunas / 2, y], [m.colunas / 2, y]]);
  const marca = marcaDosRebites(centros);
  const mole = (x: number, y: number, s: number) => 0.35 * ruido2(x / 16, y / 16, 0, semente + s) + 0.15 * ruido2(x / 6, y / 6, 0, semente + s + 1);

  const placa = new Peca<Material>('placa');
  {
    const relevo = relevoDaAlca(m.alca);
    const superficie = (z: (y: number) => number): Superficie => (x, y) => colocar([x, y, z(y) + mole(x, y, 0) * suavizar(m.alca.topo, m.alca.topo - 20, y)]);
    const largura = meiaLarguraDaAlca(m.alca, meia);
    const alturas = [...alturasDaAlca(m.alca, CH), m.alca.ombro - CH * 0.3, m.alca.ombro - CH];
    for (const y of passos(m.alca.ombro - CH - 4, m.base + RAIO_DA_PLACA, 12)) alturas.push(y);
    alturas.push(m.base + 1.8, m.base + CH, m.base + CH * 0.3, m.base);
    const w = (y: number) => largura(y) - canto(y - m.base, RAIO_DA_PLACA);
    const a = m.alca.tira / 2;
    const naFenda = (j: number) => alturas[j] <= FENDA.topo + 1e-6 && alturas[j + 1] >= FENDA.fundo - 1e-6;
    const sempre = () => true;
    const blocos: Bloco[] = [
      { grade: alturas.map((y) => colunas(-w(y), -a, 5, CH).map((x): V2 => [x, y])), superficie: superficie(relevo.lateral), esquerda: sempre, direita: naFenda },
      { grade: alturas.map((y) => colunas(-a, a, 5, CH).map((x): V2 => [x, y])), superficie: superficie(relevo.tira), esquerda: naFenda, direita: naFenda },
      { grade: alturas.map((y) => colunas(a, w(y), 5, CH).map((x): V2 => [x, y])), superficie: superficie(relevo.lateral), esquerda: naFenda, direita: sempre },
    ];
    folha(placa, { blocos, espessura: T, chanfro: CH, materiais: LISO });
    const s = superficie(() => 0);
    for (const [x, y] of centros) versoDoRebite(placa, s, x, y, T / 2, -1);
  }

  /** Vão do esquadro: as duas camadas se afastam no meio da boca e se encontram embaixo e nos rebites. */
  const vao = (x: number, y: number) => 2.4 * (1 - (Math.abs(x) / meia) ** 2.5) * suavizar(m.base + 8, m.camada, y);
  const camada = new Peca<Material>('segunda camada');
  const daCamada: Superficie = (x, y) => colocar([x, y, T + 0.1 + vao(x, y) + mole(x, y, 4) - marca(x, y)]);
  {
    const [topo, base] = [m.camada, m.base + 0.4];
    const ys = [topo, topo - CH * 0.3, topo - CH, topo - 2, ...passos(topo - RAIO_DA_PLACA, base + RAIO_DA_PLACA, 15), base + 2, base + CH, base + CH * 0.3, base];
    const w = (y: number) => meia - 0.3 - canto(Math.min(topo - y, y - base), RAIO_DA_PLACA);
    folha(camada, { blocos: [{ grade: ys.map((y) => colunas(-w(y), w(y), 18, CH).map((x): V2 => [x, y])), superficie: daCamada, esquerda: () => true, direita: () => true }], espessura: T, chanfro: CH, materiais: LISO });
    for (const x of [-m.colunas / 2, m.colunas / 2]) rebite(camada, daCamada, x, m.rebites[0], T / 2);
  }

  const argola = new Peca<Material>('argola');
  {
    const { topo, base, largura, fundo } = m.argola;
    const raio = largura / 2 - T / 2;
    const dobra = 4.5;
    const inicio = raio + dobra;
    const quarto = (Math.PI / 2) * dobra;
    const reto = fundo - 2 * T - dobra - raio + T;
    const volta = Math.PI * raio;
    const abaReal = meia - 0.6 - inicio;
    const metade = abaReal + quarto + reto + volta / 2;
    /** `u` parte do meio da argola: vai à frente dela e termina na ponta da aba. */
    const planta = (u: number): V2 => {
      const lado = Math.sign(u) || 1;
      let s = Math.abs(u);
      const z0 = 2 * T + 0.2;
      const zc = z0 + dobra + reto;
      if (s <= volta / 2) return [lado * raio * Math.sin(s / raio), zc + raio * Math.cos(s / raio)];
      s -= volta / 2;
      if (s <= reto) return [lado * (raio - 0.6 * Math.sin((Math.PI * s) / reto)), zc - s];
      s -= reto;
      if (s <= quarto) return [lado * (raio + dobra * (1 - Math.cos(s / dobra))), z0 + dobra * (1 - Math.sin(s / dobra))];
      return [lado * (inicio + s - quarto), z0];
    };
    const superficie: Superficie = (u, y) => {
      const [x, z] = planta(u);
      const naAba = Math.abs(u) > metade - abaReal;
      const assenta = naAba ? vao(x, y) - marca(x, y) : vao(raio, y);
      return colocar([x, y - 1.5 * suavizar(volta / 2 + reto, 0, Math.abs(u)), z + assenta + mole(u + 40, y, 8)]);
    };
    const us = [
      ...passos(0, volta / 2, 10),
      ...passos(volta / 2, volta / 2 + reto, 3).slice(1),
      ...passos(volta / 2 + reto, volta / 2 + reto + quarto, 4).slice(1),
      ...passos(volta / 2 + reto + quarto, metade - RAIO_DA_PLACA, 4).slice(1),
      metade - 1.8, metade - CH, metade - CH * 0.3, metade,
    ];
    const todos = [...us.slice(1).map((u) => -u).reverse(), ...us];
    const alto = (u: number) => topo - canto(metade - Math.abs(u), RAIO_DA_PLACA);
    const baixo = (u: number) => base + canto(metade - Math.abs(u), RAIO_DA_PLACA);
    const linhas = 9;
    const grade: V2[][] = Array.from({ length: linhas + 5 }, () => []);
    for (const u of todos) {
      const [t, b] = [alto(u), baixo(u)];
      [t, t - CH * 0.3, ...passos(t - CH, b + CH, linhas), b + CH * 0.3, b].forEach((y, j) => grade[j].push([u, y]));
    }
    folha(argola, { blocos: [{ grade, superficie, esquerda: () => true, direita: () => true }], espessura: T, chanfro: CH, materiais: LISO });
    const uDoRebite = metade - abaReal + (m.colunas / 2 - inicio);
    for (const y of m.rebites.slice(1)) for (const u of [-uDoRebite, uDoRebite]) rebite(argola, superficie, u, y, T / 2);
  }
  return [placa, camada, argola].map((p) => Object.assign(p, { nome: `porta-martelo: ${p.nome}` }));
}
