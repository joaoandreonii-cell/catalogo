import { contornoFechado } from '../comum/contorno';
import { escalar, limitar, misturar, misturarV3, somar, suavizar, type V3 } from '../comum/vetor';
import { CINTA } from './medidas';

const { volta, trilho: doTrilho, naFaixa } = contornoFechado(CINTA);

/** O cinto fechado visto de cima: uma cintura de frente reta. `s` anda pela cinta, em mm, a partir do centro da frente. */
export const VOLTA = volta;
export const trilho = doTrilho;
export const naCinta = naFaixa;

export type Posicao = { s: number; giro: number; balanco: number; rolagem: number };
/** Leva um ponto do quadro da peça (x para a direita, y para cima desde o centro da cinta, z para fora) ao lugar dele no cinto. */
export type Colocar = (p: V3) => V3;

/**
 * Coloca uma peça no cinto. Na altura da cinta ela acompanha a curva; abaixo da `ate` ela é reta, girada de `giro` graus, e a base
 * vai para a frente `balanco` graus e para o lado `rolagem` graus.
 */
export function colocarNoCinto({ s, giro, balanco, rolagem }: Posicao, de: number, ate: number): Colocar {
  const { p, t, n } = trilho(s);
  const g = (giro * Math.PI) / 180;
  const ex = somar(escalar(t, Math.cos(g)), escalar(n, -Math.sin(g)));
  const ez = somar(escalar(n, Math.cos(g)), escalar(t, Math.sin(g)));
  const angulo = (balanco * Math.PI) / 180;
  // Linha do meio da peça: vertical na cinta, inclinada abaixo do pescoço, com a curva entre as duas alturas.
  const PASSO = 0.5;
  const linha: { y: number; z: number; a: number }[] = [{ y: de, z: 0, a: 0 }];
  for (let h = de; h > -260; h -= PASSO) {
    const a = angulo * suavizar(de, ate, h - PASSO / 2);
    const u = linha[linha.length - 1];
    linha.push({ y: u.y - PASSO * Math.cos(a), z: u.z + PASSO * Math.sin(a), a });
  }
  return ([x0, y0, z]) => {
    const tomba = ((rolagem * Math.PI) / 180) * suavizar(de, ate, y0);
    const x = x0 * Math.cos(tomba) - (y0 - de) * Math.sin(tomba);
    const y = de + (y0 - de) * Math.cos(tomba) + x0 * Math.sin(tomba);
    let [yy, zz, a] = [y, 0, 0];
    if (y < de) {
      const k = limitar((de - y) / PASSO, 0, linha.length - 1.001);
      const i = Math.floor(k);
      const [u, v] = [linha[i], linha[i + 1]];
      [yy, zz, a] = [misturar(u.y, v.y, k - i), misturar(u.z, v.z, k - i), misturar(u.a, v.a, k - i)];
    }
    const [alto, fora] = [yy + z * Math.sin(a), zz + z * Math.cos(a)];
    const reto = somar(somar(p, escalar(ex, x)), somar(escalar(ez, fora), [0, alto, 0]));
    const c = 1 - suavizar(de, ate, y);
    if (c === 0) return reto;
    return misturarV3(reto, naCinta(s + x, alto, fora), c);
  };
}
