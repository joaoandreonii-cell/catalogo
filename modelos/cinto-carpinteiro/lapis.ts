import { colunas, folha, type Superficie } from '../comum/folha';
import { Peca } from '../comum/malha';
import { ruido2 } from '../comum/ruido';
import { misturar, passos, suavizar, type V2 } from '../comum/vetor';
import type { Colocar } from './contorno';
import { COURO, LAPIS, type MedidasDaBolsa } from './medidas';
import { LISO, type Material, type PecaDoCinto } from './pecas';

const CH = 0.55;

/** O tubo do lápis: uma tira que sai de trás da aba de trás, à esquerda de quem olha, e enrola até quase fechar. */
export function tuboDoLapis(m: MedidasDaBolsa, colocar: Colocar, semente: number): PecaDoCinto {
  const { topo, base, raioDoTopo, raioDaBase, espessura, fimDaAba, inclina } = LAPIS;
  const raio = (y: number) => misturar(raioDaBase, raioDoTopo, (y - base) / (topo - base));
  const fora = raioDoTopo + espessura / 2;
  const x0 = -(m.colunas / 2 - 6.5);
  const xc = (y: number) => -(m.largura / 2 + fora + 0.6) - inclina * (y - (topo + base) / 2);
  const z0 = -(COURO.espessura + COURO.espessura / 2 + espessura / 2 + 0.1);
  const aba = x0 - xc((topo + base) / 2);
  const giro = (318 * Math.PI) / 180;
  const total = aba + giro * raioDoTopo;
  const superficie: Superficie = (u, y) => {
    const mole = 0.18 * ruido2(u / 12, y / 14, 0, semente);
    if (u <= aba) return colocar([misturar(x0, xc(y), u / aba), y, z0 - mole]);
    const a = (u - aba) / raioDoTopo;
    const r = raio(y) + mole;
    return colocar([xc(y) - r * Math.sin(a), y, z0 + raio(y) - r * Math.cos(a)]);
  };
  const us = [...colunas(0, aba, 5, CH, true, false), ...passos(aba, total - CH, 18).slice(1), total - CH * 0.3, total];
  const baixo = (u: number) => misturar(fimDaAba, base, suavizar(aba * 0.1, aba * 0.72, u));
  const linhas = 15;
  const grade: V2[][] = Array.from({ length: linhas + 5 }, () => []);
  for (const u of us) {
    const b = baixo(u);
    [topo, topo - CH * 0.3, ...passos(topo - CH, b + CH, linhas), b + CH * 0.3, b].forEach((y, j) => grade[j].push([u, y]));
  }
  const peca = new Peca<Material>('porta-lápis');
  folha(peca, { blocos: [{ grade, superficie, esquerda: () => true, direita: () => true }], espessura, chanfro: CH, materiais: LISO });
  return peca;
}
