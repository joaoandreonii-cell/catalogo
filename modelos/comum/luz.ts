import { produtoEscalar, suavizar, unitario, type V3 } from './vetor';

/**
 * A luz de estúdio do visualizador: uma caixa grande na frente à esquerda e no alto, como na foto da loja, outras mais fracas em
 * volta (o cinto é visto de todos os lados) e um teto claro. É a mesma luz que calcula as sombras gravadas no modelo.
 */
export type Caixa = { de: V3; abertura: number; borda: number; forca: number; cor: V3 };
const em = (azimute: number, altura: number): V3 => {
  const [a, h] = [(azimute * Math.PI) / 180, (altura * Math.PI) / 180];
  return [Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)];
};
export const CAIXAS: Caixa[] = [
  { de: em(-38, 44), abertura: 20, borda: 9, forca: 9, cor: [1, 0.98, 0.95] },
  { de: em(62, 24), abertura: 12, borda: 8, forca: 2.8, cor: [0.96, 0.98, 1] },
  { de: em(154, 40), abertura: 20, borda: 9, forca: 6.4, cor: [1, 0.98, 0.96] },
  { de: em(-114, 24), abertura: 13, borda: 8, forca: 3, cor: [0.96, 0.98, 1] },
];

/** O claro geral do estúdio, sem as caixas: mais forte em cima. */
export const ambiente = (alto: number): number => 0.1 + 0.27 * suavizar(-0.9, 1, alto);

/** Luz que vem da direção `d` (unitária). */
export function radiancia(d: V3): V3 {
  const base = ambiente(d[1]);
  const cor: [number, number, number] = [base, base, base * 1.01];
  for (const c of CAIXAS) {
    const angulo = (Math.acos(Math.min(1, Math.max(-1, produtoEscalar(d, c.de)))) * 180) / Math.PI;
    const k = c.forca * suavizar(c.abertura + c.borda, c.abertura, angulo);
    for (let i = 0; i < 3; i++) cor[i] += k * c.cor[i];
  }
  return cor;
}

/** Direção do ponto (u, v) de uma imagem equirretangular, com v = 0 em cima, na convenção do three.js. */
export function direcaoDe(u: number, v: number): V3 {
  const [f, t] = [(u - 0.5) * 2 * Math.PI, (0.5 - v) * Math.PI];
  return unitario([Math.cos(f) * Math.cos(t), Math.sin(t), Math.sin(f) * Math.cos(t)]);
}

/** A luz num arquivo .hdr (Radiance RGBE, com compressão por repetição), o formato que o visualizador lê sem decodificador. */
export function gravarHdr(largura = 256, altura = 128): Buffer {
  const linhas: number[] = [];
  for (let y = 0; y < altura; y++) {
    const canais: number[][] = [[], [], [], []];
    for (let x = 0; x < largura; x++) {
      const c = radiancia(direcaoDe((x + 0.5) / largura, (y + 0.5) / altura));
      const maior = Math.max(...c);
      const e = Math.ceil(Math.log2(maior) + 1e-9);
      c.forEach((v, i) => canais[i].push(Math.min(255, Math.floor((v / 2 ** e) * 256))));
      canais[3].push(e + 128);
    }
    linhas.push(2, 2, largura >> 8, largura & 255);
    for (const canal of canais) {
      let i = 0;
      while (i < largura) {
        let n = 1;
        while (n < 127 && i + n < largura && canal[i + n] === canal[i]) n++;
        if (n > 2) {
          linhas.push(128 + n, canal[i]);
          i += n;
          continue;
        }
        const inicio = i;
        while (i < largura && i - inicio < 128 && !(canal[i] === canal[i + 1] && canal[i] === canal[i + 2])) i++;
        linhas.push(i - inicio, ...canal.slice(inicio, i));
      }
    }
  }
  return Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${altura} +X ${largura}\n`), Buffer.from(linhas)]);
}
