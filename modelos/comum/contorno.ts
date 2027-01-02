import { escalar, misturarV3, produtoVetorial, somar, subtrair, tamanho, unitario, type V3 } from './vetor';

const Y: V3 = [0, 1, 0];

/** Um cinto ou uma coleira fechados, vistos de cima: metade da largura e da profundidade, e o expoente da curva (2 é uma elipse; acima disso, a frente fica mais reta). */
export type MedidasDoContorno = { meiaLargura: number; meiaProfundidade: number; contorno: number };

export type Contorno = {
  /** O comprimento de uma volta inteira, em mm. */
  volta: number;
  /** Ponto do contorno com a direção da faixa (para a direita de quem olha de fora) e a normal para fora. */
  trilho: (s: number) => { p: V3; t: V3; n: V3 };
  /** Ponto a `y` mm acima do centro da faixa e `w` mm para fora dela. */
  naFaixa: (s: number, y: number, w: number) => V3;
};

/** O contorno fechado. `s` anda pela faixa, em mm, a partir do centro da frente. */
export function contornoFechado({ meiaLargura: a, meiaProfundidade: b, contorno: n }: MedidasDoContorno): Contorno {
  const pontos: V3[] = Array.from({ length: 4001 }, (_, i) => {
    const f = (2 * Math.PI * i) / 4000;
    const [x, z] = [Math.sin(f), Math.cos(f)];
    const r = (Math.abs(x / a) ** n + Math.abs(z / b) ** n) ** (-1 / n);
    return [x * r, 0, z * r];
  });
  const ate = [0];
  for (let i = 1; i < pontos.length; i++) ate.push(ate[i - 1] + tamanho(subtrair(pontos[i], pontos[i - 1])));
  const volta = ate[ate.length - 1];

  const noContorno = (s: number): V3 => {
    const alvo = ((s % volta) + volta) % volta;
    let i = 0;
    let j = ate.length - 1;
    while (j - i > 1) {
      const m = (i + j) >> 1;
      if (ate[m] <= alvo) i = m;
      else j = m;
    }
    return misturarV3(pontos[i], pontos[j], (alvo - ate[i]) / (ate[j] - ate[i]));
  };
  const trilho = (s: number) => {
    const t = unitario(subtrair(noContorno(s + 2), noContorno(s - 2)));
    return { p: noContorno(s), t, n: produtoVetorial(t, Y) };
  };
  const naFaixa = (s: number, y: number, w: number): V3 => {
    const { p, n: fora } = trilho(s);
    return somar(somar(p, escalar(fora, w)), [0, y, 0]);
  };
  return { volta, trilho, naFaixa };
}
