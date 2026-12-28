import { escalar, limitar, misturar, misturarV3, produtoVetorial, somar, subtrair, suavizar, tamanho, unitario, type V3 } from '../comum/vetor';
import { CINTA } from './medidas';

const Y: V3 = [0, 1, 0];

/** O cinto fechado visto de cima: uma cintura de frente reta. `s` anda pela cinta, em mm, a partir do centro da frente. */
function medirContorno() {
  const { meiaLargura: a, meiaProfundidade: b, contorno: n } = CINTA;
  const pontos: V3[] = Array.from({ length: 4001 }, (_, i) => {
    const f = (2 * Math.PI * i) / 4000;
    const [x, z] = [Math.sin(f), Math.cos(f)];
    const r = (Math.abs(x / a) ** n + Math.abs(z / b) ** n) ** (-1 / n);
    return [x * r, 0, z * r];
  });
  const ate = [0];
  for (let i = 1; i < pontos.length; i++) ate.push(ate[i - 1] + tamanho(subtrair(pontos[i], pontos[i - 1])));
  return { pontos, ate };
}
const { pontos, ate } = medirContorno();
export const VOLTA = ate[ate.length - 1];

function noContorno(s: number): V3 {
  const alvo = ((s % VOLTA) + VOLTA) % VOLTA;
  let i = 0;
  let j = ate.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (ate[m] <= alvo) i = m;
    else j = m;
  }
  return misturarV3(pontos[i], pontos[j], (alvo - ate[i]) / (ate[j] - ate[i]));
}

/** Ponto do contorno com a direção da cinta (para a direita de quem olha de fora) e a normal para fora. */
export function trilho(s: number): { p: V3; t: V3; n: V3 } {
  const t = unitario(subtrair(noContorno(s + 2), noContorno(s - 2)));
  return { p: noContorno(s), t, n: produtoVetorial(t, Y) };
}

/** Ponto a `y` mm acima do centro da cinta e `w` mm para fora dela. */
export function naCinta(s: number, y: number, w: number): V3 {
  const { p, n } = trilho(s);
  return somar(somar(p, escalar(n, w)), [0, y, 0]);
}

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
