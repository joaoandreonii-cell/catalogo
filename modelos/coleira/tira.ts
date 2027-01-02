import { anelAbaulado, folha, type Bloco, type Superficie } from '../comum/folha';
import { Peca } from '../comum/malha';
import { escalar, limitar, passos, somar, subtrair, unitario, type V2 } from '../comum/vetor';
import type { Caminho } from './caminho';
import { fundoDoTraco, numeroGravado } from './gravacao';
import type { MedidasDaColeira } from './medidas';
import { COURO, type Material, type PecaDaColeira } from './pecas';

/** Quanto o vão quadrado que cada furo ocupa na grade passa da beira do furo. */
const FOLGA_DO_VAO = 0.7;
const LINHAS_DO_VAO = 6;

/** Meia largura da tira a `d` mm do fim da ponta, em partes da largura inteira. */
const perfilDaPonta = (d: number, { comprimento, cheia }: MedidasDaColeira['ponta']) => Math.sqrt(1 - (1 - limitar(d / comprimento, 0, 1)) ** cheia);

/** A tira de couro inteira, da sobra de dentro até a ponta, com a fenda do pino, os furos e o número gravado. */
export function tira(m: MedidasDaColeira, caminho: Caminho): PecaDaColeira {
  const { largura, espessura: E, chanfro: ch } = m.tira;
  const H = largura / 2;
  const S = m.fenda.meia;
  const VAO = m.furos.raio + FOLGA_DO_VAO;
  const canto = m.cantoDaSobra;
  /** Espaço entre as linhas e entre as colunas onde o número é gravado: fino, para o traço aparecer. */
  const miudo = m.numero.traco * 0.83;
  const peca = new Peca<Material>('tira');
  const { furos, fim, superficie } = caminho;
  const numero = numeroGravado(m, fim);
  const fenda = [caminho.dobra[0] - m.fenda.dentro, caminho.dobra[1] + m.fenda.fora];

  // Linhas: ao longo da tira, mais juntas na dobra, entre os rebites, nos furos, no número e na ponta.
  const aCada = (mm: number, a: number, b: number) => passos(a, b, Math.ceil((b - a) / mm));
  const fimDosRebites = caminho.qDe(Math.max(...m.rebites.map(([s]) => s)), 'fora') + 8;
  const livres = [
    ...aCada(2.5, canto, caminho.dobra[0] - 8), ...passos(caminho.dobra[0] - 8, caminho.dobra[0], 4), ...passos(caminho.dobra[0], caminho.dobra[1], 12),
    ...aCada(1.8, caminho.dobra[1], fimDosRebites), ...aCada(4.2, fimDosRebites, furos[furos.length - 1] + 6),
    ...passos(furos[furos.length - 1] + 6, fim - m.ponta.comprimento, 5), ...passos(1, 0, 16).map((t) => fim - m.ponta.comprimento * t ** 2 - 0.03 * (1 - t)),
  ];
  const fixas = [
    0, ch * 0.3, ch, ...passos(20, 90, 7).map((g) => canto * (1 - Math.cos((g * Math.PI) / 180))).filter((q) => q > ch * 1.2), ...fenda, ...fenda.flatMap((q, i) => [q + (i ? ch : -ch), q + (i ? ch : -ch) * 0.3]),
    ...furos.flatMap((q) => passos(q - VAO, q + VAO, LINHAS_DO_VAO)),
    ...passos(numero.de - 0.8, numero.a + 0.8, Math.round((m.numero.altura + 1.6) / miudo)),
  ];
  const proibidas = [...furos.map((q) => [q - VAO - 0.5, q + VAO + 0.5]), [numero.de - 1.1, numero.a + 1.1]];
  const qs = [...fixas, ...livres.filter((q) => proibidas.every(([a, b]) => q < a || q > b) && fixas.every((f) => Math.abs(f - q) > (fim - q < 2 ? 0 : 0.5)))].sort((a, b) => a - b).filter((q, i, t) => i === 0 || q - t[i - 1] > 1e-6);

  // Colunas: a altura na largura da tira. Na ponta e nos cantos da sobra elas se fecham, mas o chanfro da beira guarda a largura dele.
  const alturas = (q: number, xs: number[]) => {
    const h = H * perfilDaPonta(fim - q, m.ponta) - (q < canto ? canto - Math.sqrt(canto ** 2 - (canto - q) ** 2) : 0);
    const beira = ch * Math.min(1, h / (3 * ch));
    return xs.map((x) => {
      const daBeira = H - Math.abs(x);
      return Math.sign(x) * (daBeira <= ch ? h - (daBeira * beira) / ch : (Math.abs(x) * (h - beira)) / (H - ch));
    });
  };
  const doMeio = passos(-S, S, Math.round((2 * S) / miudo));
  const meioNumero = m.numero.largura / 2 + 0.6;
  const naColuna = (a: number, b: number) => passos(a, b, Math.max(1, Math.round((b - a) / miudo)));
  const doLado = [...naColuna(S, VAO), ...naColuna(VAO, meioNumero).slice(1), ...passos(meioNumero, H - ch, 3).slice(1), H - ch * 0.3, H];
  const doOutro = doLado.map((x) => -x).reverse();
  const grade = (xs: number[], linhas: number[]) => linhas.map((q) => alturas(q, xs).map((x): V2 => [x, -q]));

  const centroDoFuro = (q: number) => furos.find((f) => Math.abs(q - f) < VAO);
  const abertoEm = (g: V2[][]) => (j: number, i: number) => {
    const [x, y] = [(g[j][i][0] + g[j][i + 1][0]) / 2, (g[j][i][1] + g[j + 1][i][1]) / 2];
    return Math.abs(x) < VAO && centroDoFuro(-y) !== undefined;
  };
  // No número, o couro batido afunda inteiro, o verso junto.
  const comNumero: Superficie = (x, y) => {
    const p = superficie(x, y);
    if (-y < numero.de - 1 || -y > numero.a + 1) return p;
    const d = subtrair(superficie(x, y - 0.5), superficie(x, y + 0.5));
    const fora = unitario([-d[2], 0, d[0]]);
    return somar(p, escalar(fora, -fundoDoTraco(numero.ate(x, y), m.numero.traco)));
  };
  const naFenda = (linhas: number[]) => (j: number) => linhas[j] >= fenda[0] - 1e-6 && linhas[j + 1] <= fenda[1] + 1e-6;
  const nunca = () => false;
  const sempre = () => true;
  const bloco = (xs: number[], linhas: number[], esquerda: Bloco['esquerda'], direita: Bloco['direita']): Bloco => {
    const g = grade(xs, linhas);
    return { grade: g, superficie: comNumero, esquerda, direita, aberto: abertoEm(g) };
  };
  const antes = qs.filter((q) => q <= fenda[0] + 1e-6);
  const depois = qs.filter((q) => q >= fenda[1] - 1e-6);
  folha(peca, {
    blocos: [bloco(doOutro, qs, sempre, naFenda(qs)), bloco(doMeio, antes, nunca, nunca), bloco(doMeio, depois, nunca, nunca), bloco(doLado, qs, naFenda(qs), sempre)],
    espessura: E,
    chanfro: ch,
    materiais: COURO,
  });
  const xsDoVao = [...doOutro, ...doMeio, ...doLado].filter((x, i, t) => Math.abs(x) < VAO + 1e-6 && t.findIndex((o) => Math.abs(o - x) < 1e-6) === i);
  for (const f of furos) {
    const qsDoVao = passos(f - VAO, f + VAO, LINHAS_DO_VAO);
    const volta: V2[] = [
      ...xsDoVao.map((x): V2 => [x, -qsDoVao[LINHAS_DO_VAO]]),
      ...qsDoVao.slice(1, -1).reverse().map((q): V2 => [xsDoVao[xsDoVao.length - 1], -q]),
      ...xsDoVao.map((x): V2 => [x, -qsDoVao[0]]).reverse(),
      ...qsDoVao.slice(1, -1).map((q): V2 => [xsDoVao[0], -q]),
    ];
    anelAbaulado(peca, { centro: [0, -f], raio: m.furos.raio, volta, superficie, espessura: E, materiais: COURO });
  }
  return peca;
}

/** Quanto o furo marca o couro em volta dele, de 0 (longe) a 1 (na beira). */
export const marcaDoFuro = (d: number, raio: number) => 1 - limitar((d - raio) / 1.1, 0, 1);
