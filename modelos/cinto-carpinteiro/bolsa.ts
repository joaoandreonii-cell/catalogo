import { colunas, folha, type Bloco, type Superficie } from '../comum/folha';
import { Peca } from '../comum/malha';
import { ruido2 } from '../comum/ruido';
import { limitar, suavizar, type V2, type V3 } from '../comum/vetor';
import type { Colocar } from './contorno';
import { COURO, FENDA, type MedidasDaBolsa } from './medidas';
import { alturasDaAlca, DA_BOLSA, DENTRO_DA_BOLSA, LISO, marcaDosRebites, meiaLarguraDaAlca, rebite, relevoDaAlca, versoDoRebite, type Material, type PecaDoCinto } from './pecas';

const T = COURO.espessura;
const CH = COURO.chanfro;
const CANTO = 7.5;
const DOBRA_DE_TRAS = 7;
const DOBRA_DA_FRENTE = 9;
const FOLGA_DA_ABA = 7.5;
const PASSO = 5;

/** As contas comuns às peças de uma bolsa, no quadro dela (x para a direita, y desde o centro da cinta, z para fora). */
function formaDa(m: MedidasDaBolsa) {
  /** Distância entre o meio do couro das costas e o da frente. */
  const vao = m.fundo - 3 * T;
  /** Onde a lateral começa a virar no canto. */
  const canto = m.largura / 2 - T / 2 - CANTO;
  const estufa = (x: number, y: number) => m.barriga * (1 - (Math.abs(x) / (m.largura / 2)) ** 2.4) * suavizar(m.base, m.boca + 12, y);
  const abaComeca = m.colunas / 2 - FOLGA_DA_ABA;
  /** Metade da largura da tira a `z` mm das costas: ela encosta por dentro nas laterais, que são redondas nos cantos. */
  const encosta = (z: number) => {
    const curva = CANTO - T;
    const d = Math.max(0, curva - z, z - (vao - curva));
    return canto + Math.sqrt((CANTO - T / 2) ** 2 - Math.min(d, curva) ** 2) - 0.25;
  };
  return { vao, canto, estufa, abaComeca, encosta };
}

/** A tira principal: alça, pescoço e costas, a dobra do fundo e a frente, num couro só. */
function tira(m: MedidasDaBolsa, colocar: Colocar, semente: number): { peca: PecaDoCinto; superficie: Superficie; yDaFrente: (altura: number) => number } {
  const { vao, estufa, encosta } = formaDa(m);
  const y1 = m.base + DOBRA_DE_TRAS;
  const q1 = (Math.PI / 2) * DOBRA_DE_TRAS;
  const base = vao - DOBRA_DE_TRAS - DOBRA_DA_FRENTE;
  const q2 = (Math.PI / 2) * DOBRA_DA_FRENTE;
  const yDaFrente = (altura: number) => y1 - q1 - base - q2 - (altura - m.base - DOBRA_DA_FRENTE);
  const caminho = (y: number): V2 => {
    if (y >= y1) return [y, 0];
    let s = y1 - y;
    if (s <= q1) return [m.base + DOBRA_DE_TRAS * (1 - Math.sin(s / DOBRA_DE_TRAS)), DOBRA_DE_TRAS * (1 - Math.cos(s / DOBRA_DE_TRAS))];
    s -= q1;
    if (s <= base) return [m.base, DOBRA_DE_TRAS + s];
    s -= base;
    if (s <= q2) return [m.base + DOBRA_DA_FRENTE * (1 - Math.cos(s / DOBRA_DA_FRENTE)), vao - DOBRA_DA_FRENTE * (1 - Math.sin(s / DOBRA_DA_FRENTE))];
    s -= q2;
    return [m.base + DOBRA_DA_FRENTE + s, vao];
  };
  const frente = yDaFrente(m.base + DOBRA_DA_FRENTE);
  const relevo = relevoDaAlca(m.alca);
  const superficieCom = (z: (y: number) => number): Superficie => (x, y) => {
    const [altura, fora] = caminho(y);
    const mole = 0.75 * ruido2(x / 31, y / 31, 0, semente + 2) + 0.4 * ruido2(x / 15, y / 15, 0, semente);
    const daFrente = y < frente ? estufa(x, altura) : 0;
    return colocar([x, altura, fora + daFrente + z(y) + mole * suavizar(m.alca.topo, m.alca.topo - 20, y)]);
  };
  const daAlca = meiaLarguraDaAlca(m.alca, encosta(0));
  const meiaLargura = (y: number) => (y > y1 ? daAlca(y) : encosta(caminho(y)[1]));
  const boca = yDaFrente(m.boca);
  const alturas = [...alturasDaAlca(m.alca, CH), m.alca.ombro - CH * 0.3, m.alca.ombro - CH];
  for (let y = m.alca.ombro - CH - PASSO * 0.8; y > y1 + 2; y -= PASSO) alturas.push(y);
  for (let i = 0; i <= 4; i++) alturas.push(y1 - (q1 * i) / 4);
  const nBase = Math.max(2, Math.round(base / 8));
  for (let i = 1; i <= nBase; i++) alturas.push(y1 - q1 - (base * i) / nBase);
  for (let i = 1; i <= 5; i++) alturas.push(y1 - q1 - base - (q2 * i) / 5);
  const nFrente = Math.round((frente - boca) / PASSO);
  for (let i = 1; i < nFrente; i++) alturas.push(frente + ((boca + CH - frente) * i) / nFrente);
  alturas.push(boca + CH, boca + CH * 0.3, boca);
  /** A boca da frente desce um pouco no meio. */
  const noPlano = (x: number, y: number): V2 => [x, y + m.descida * (1 - (x / encosta(0)) ** 2) * suavizar(boca + 40, boca, y)];

  const a = m.alca.tira / 2;
  const nLado = Math.max(4, Math.round((encosta(0) - a) / PASSO));
  const nMeio = Math.max(4, Math.round((2 * a) / PASSO));
  const naFenda = (j: number) => alturas[j] <= FENDA.topo + 1e-6 && alturas[j + 1] >= FENDA.fundo - 1e-6;
  const sempre = () => true;
  const lateral = superficieCom(relevo.lateral);
  const blocos: Bloco[] = [
    { grade: alturas.map((y) => colunas(-meiaLargura(y), -a, nLado, CH).map((x) => noPlano(x, y))), superficie: lateral, esquerda: sempre, direita: naFenda },
    { grade: alturas.map((y) => colunas(-a, a, nMeio, CH).map((x) => noPlano(x, y))), superficie: superficieCom(relevo.tira), esquerda: naFenda, direita: naFenda },
    { grade: alturas.map((y) => colunas(a, meiaLargura(y), nLado, CH).map((x) => noPlano(x, y))), superficie: lateral, esquerda: naFenda, direita: sempre },
  ];
  const peca = new Peca<Material>('tira');
  folha(peca, { blocos, espessura: T, chanfro: CH, materiais: DA_BOLSA, naLinha: (j) => (alturas[j] < m.boca - 12 ? DENTRO_DA_BOLSA : null) });
  return { peca, superficie: lateral, yDaFrente };
}

/** Uma lateral: aba da frente, lado e aba de trás, num couro só que abraça a tira. `lado` é 1 na direita de quem olha. */
function lateral(m: MedidasDaBolsa, lado: 1 | -1, colocar: Colocar, semente: number): { peca: PecaDoCinto; superficie: Superficie; naAba: (x: number, atras: boolean) => number } {
  const { vao, canto, estufa, abaComeca } = formaDa(m);
  const aba = canto - abaComeca;
  const arco = (Math.PI / 2) * CANTO;
  const reto = vao + 2 * T - 2 * CANTO;
  const total = 2 * aba + 2 * arco + reto;
  const marcas = marcaDosRebites([
    ...m.rebitesDaFrente.map((y): V2 => [FOLGA_DA_ABA, y]),
    ...m.rebitesDeTras.map((y): V2 => [total - FOLGA_DA_ABA, y]),
  ]);
  /** `u` anda da ponta da aba da frente até a ponta da aba de trás. */
  const planta = (u: number, y: number): V2 => {
    const zf = vao + T + estufa(abaComeca + Math.min(u, aba), y);
    const cheio = m.barrigaDosLados * suavizar(m.base - 4, m.boca + 14, y);
    if (u <= aba) return [abaComeca + u, zf];
    let s = u - aba;
    if (s <= arco) return [canto + CANTO * Math.sin(s / CANTO), zf - CANTO * (1 - Math.cos(s / CANTO))];
    s -= arco;
    if (s <= reto) {
      const z0 = zf - CANTO;
      const z1 = -T + CANTO;
      return [canto + CANTO + cheio * Math.sin((Math.PI * s) / reto) ** 1.25, z0 + ((z1 - z0) * s) / reto];
    }
    s -= reto;
    if (s <= arco) return [canto + CANTO * Math.cos(s / CANTO), -T + CANTO * (1 - Math.sin(s / CANTO))];
    s -= arco;
    return [canto - s, -T];
  };
  const superficie: Superficie = (x, y) => {
    const u = lado === 1 ? x : -x;
    const [px, pz] = planta(u, y);
    const mole = 0.3 * ruido2(u / 15, y / 15, 0, semente) - marcas(u, y);
    // O couro mole e as marcas empurram para fora da bolsa em cada trecho.
    const e = 0.2;
    const [ax, az] = planta(u - e, y);
    const [bx, bz] = planta(u + e, y);
    const c = Math.hypot(bx - ax, bz - az) || 1;
    const [nx, nz] = [-(bz - az) / c, (bx - ax) / c];
    const q: V3 = [lado * (px + nx * mole), y, pz + nz * mole];
    return colocar(q);
  };

  const RAIO = 8;
  const canteado = (u: number) => {
    const d = Math.min(u, total - u);
    return d < RAIO ? RAIO - Math.sqrt(Math.max(0, RAIO ** 2 - (RAIO - d) ** 2)) : 0;
  };
  const subida = m.alca.ombro - m.boca;
  const topo = (u: number) => {
    // Do ombro para a frente a boca cai devagar e só perto da frente desce de vez.
    const k = limitar((u - aba * 0.6) / (total - 1.4 * aba - arco * 0.6), 0, 1);
    return m.boca + 0.3 + (subida - 0.8) * (1 - (1 - k) ** 1.8) * suavizar(0, 0.25, k) - canteado(u);
  };
  const fundo = (u: number) => m.base - T / 2 - 0.4 - 2.2 * suavizar(aba * 0.5, aba + arco, u) * suavizar(total - aba * 0.5, total - aba - arco, u) + canteado(u);

  const us = [0, CH * 0.3, CH, 1.8, 3.4, 5.6, RAIO];
  for (let u = RAIO + 3; u < aba - 1; u += 3) us.push(u);
  const nArco = 4;
  for (let i = 0; i <= nArco; i++) us.push(aba + (arco * i) / nArco);
  const nReto = Math.max(4, Math.round(reto / 5.5));
  for (let i = 1; i < nReto; i++) us.push(aba + arco + (reto * i) / nReto);
  const metade = us.filter((u) => u < total / 2 - 0.5);
  const todos = [...new Set([...metade, ...metade.map((u) => total - u)])].sort((a, b) => a - b);
  const linhas = Math.round((m.boca - m.base) / 4);
  const grade: V2[][] = Array.from({ length: linhas + 5 }, () => []);
  for (const u of todos) {
    const [t, b] = [topo(u), fundo(u)];
    const ys = [t, t - CH * 0.3, ...Array.from({ length: linhas + 1 }, (_, i) => t - CH + ((b + CH - t + CH) * i) / linhas), b + CH * 0.3, b];
    // A ponta da aba não é reta: foi cortada à mão.
    ys.forEach((y, j) => {
      const mao = 0.5 * ruido2(y / 13, u < total / 2 ? 3 : 9, 0, semente + 5) * (1 - suavizar(0, 6, Math.min(u, total - u)));
      grade[j].push([u + (u < total / 2 ? mao : -mao), y]);
    });
  }
  const plana = grade.map((linha) => (lado === 1 ? linha : linha.map(([u, y]): V2 => [-u, y]).reverse()));
  const peca = new Peca<Material>('lateral');
  folha(peca, { blocos: [{ grade: plana, superficie, esquerda: () => true, direita: () => true }], espessura: T, chanfro: CH, materiais: LISO });
  return { peca, superficie, naAba: (dist, atras) => lado * (atras ? total - dist : dist) };
}

/** Monta uma bolsa inteira: a tira, as duas laterais e os rebites. */
export function bolsa(nome: string, m: MedidasDaBolsa, colocar: Colocar, semente: number): PecaDoCinto[] {
  const principal = tira(m, colocar, semente);
  const pecas: PecaDoCinto[] = [principal.peca];
  const rebites = new Peca<Material>('rebites');
  for (const lado of [1, -1] as const) {
    const l = lateral(m, lado, colocar, semente + 20 + lado);
    pecas.push(l.peca);
    for (const y of m.rebitesDaFrente) {
      rebite(rebites, l.superficie, l.naAba(FOLGA_DA_ABA, false), y, T / 2);
      versoDoRebite(rebites, principal.superficie, (lado * m.colunas) / 2, principal.yDaFrente(y), T / 2, 1);
    }
    for (const y of m.rebitesDeTras) {
      rebite(rebites, l.superficie, l.naAba(FOLGA_DA_ABA, true), y, T / 2);
      versoDoRebite(rebites, principal.superficie, (lado * m.colunas) / 2, y, T / 2, 1);
    }
  }
  pecas.push(rebites);
  return pecas.map((p) => Object.assign(p, { nome: `${nome}: ${p.nome}` }));
}
