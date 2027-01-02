import { produtoEscalar, produtoVetorial, subtrair, tamanho, type V2, type V3 } from './vetor';

/** Uma malha de triângulos de um material só. O lado de fora é o que se vê com os vértices em sentido anti-horário. */
export class Malha {
  readonly posicoes: V3[] = [];
  /** Em milímetros sobre a peça plana: a escala da textura é do material, na gravação. */
  readonly uvs: V2[] = [];
  readonly triangulos: [number, number, number][] = [];

  vertice(p: V3, uv: V2 = [0, 0]): number {
    this.posicoes.push(p);
    this.uvs.push(uv);
    return this.posicoes.length - 1;
  }

  triangulo(a: number, b: number, c: number, virar = false): void {
    if (virar) this.triangulos.push([a, c, b]);
    else this.triangulos.push([a, b, c]);
  }

  quadrado(a: number, b: number, c: number, d: number, virar = false): void {
    // Corta pela diagonal mais curta: numa superfície dobrada, dá um vinco menos visível.
    const [pa, pb, pc, pd] = [a, b, c, d].map((i) => this.posicoes[i]);
    if (tamanho(subtrair(pa, pc)) <= tamanho(subtrair(pb, pd))) {
      this.triangulo(a, b, c, virar);
      this.triangulo(a, c, d, virar);
    } else {
      this.triangulo(a, b, d, virar);
      this.triangulo(b, c, d, virar);
    }
  }
}

/** Uma peça do produto (a alça, um rebite, a fivela) com as malhas dela, uma por material. */
export class Peca<M extends string = string> {
  readonly malhas = new Map<M, Malha>();
  constructor(readonly nome: string) {}

  malha(material: M): Malha {
    let m = this.malhas.get(material);
    if (!m) this.malhas.set(material, (m = new Malha()));
    return m;
  }
}

/** A malha pronta para gravar: vértices com normal, sem repetir os iguais. */
export type MalhaPronta = { posicoes: Float32Array; normais: Float32Array; uvs: Float32Array; indices: Uint32Array };

const COS_DA_QUINA = Math.cos((50 * Math.PI) / 180);

/**
 * Calcula as normais da peça inteira de uma vez, com os materiais juntos: o couro passa liso para a aresta cortada. Faces que se
 * encontram num ângulo maior que 50 graus ficam com quina.
 */
export function comNormais<M extends string>(peca: Peca<M>): Map<M, MalhaPronta> {
  const chave = (p: V3) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)},${Math.round(p[2] * 2000)}`;
  type Face = { normal: V3; pesos: V3 };
  const vizinhas = new Map<string, { face: Face; canto: number }[]>();
  const facesDe = new Map<M, Face[]>();
  for (const [material, malha] of peca.malhas) {
    const faces = malha.triangulos.map((t) => {
      const [a, b, c] = t.map((i) => malha.posicoes[i]);
      const n = produtoVetorial(subtrair(b, a), subtrair(c, a));
      const area = tamanho(n);
      const normal: V3 = area < 1e-9 ? [0, 0, 0] : [n[0] / area, n[1] / area, n[2] / area];
      const angulo = (p: V3, q: V3, r: V3) => {
        const u = subtrair(q, p);
        const v = subtrair(r, p);
        const d = tamanho(u) * tamanho(v);
        return d < 1e-12 ? 0 : Math.acos(Math.min(1, Math.max(-1, produtoEscalar(u, v) / d)));
      };
      const face: Face = { normal, pesos: area < 1e-9 ? [0, 0, 0] : [angulo(a, b, c), angulo(b, c, a), angulo(c, a, b)] };
      [a, b, c].forEach((p, canto) => {
        const k = chave(p);
        const lista = vizinhas.get(k);
        if (lista) lista.push({ face, canto });
        else vizinhas.set(k, [{ face, canto }]);
      });
      return face;
    });
    facesDe.set(material, faces);
  }

  const prontas = new Map<M, MalhaPronta>();
  for (const [material, malha] of peca.malhas) {
    const posicoes: number[] = [];
    const normais: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const vistos = new Map<string, number>();
    malha.triangulos.forEach((t, f) => {
      const face = facesDe.get(material)![f];
      if (tamanho(face.normal) < 0.5) return;
      for (const i of t) {
        const p = malha.posicoes[i];
        const k = chave(p);
        let nx = 0;
        let ny = 0;
        let nz = 0;
        for (const { face: outra, canto } of vizinhas.get(k)!) {
          if (produtoEscalar(outra.normal, face.normal) < COS_DA_QUINA) continue;
          const peso = outra.pesos[canto];
          nx += outra.normal[0] * peso;
          ny += outra.normal[1] * peso;
          nz += outra.normal[2] * peso;
        }
        const c = Math.hypot(nx, ny, nz) || 1;
        const n: V3 = [nx / c, ny / c, nz / c];
        const uv = malha.uvs[i];
        const id = `${k}|${Math.round(n[0] * 200)},${Math.round(n[1] * 200)},${Math.round(n[2] * 200)}|${Math.round(uv[0] * 200)},${Math.round(uv[1] * 200)}`;
        let v = vistos.get(id);
        if (v === undefined) {
          v = posicoes.length / 3;
          vistos.set(id, v);
          posicoes.push(...p);
          normais.push(...n);
          uvs.push(...uv);
        }
        indices.push(v);
      }
    });
    if (indices.length === 0) continue;
    prontas.set(material, {
      posicoes: new Float32Array(posicoes),
      normais: new Float32Array(normais),
      uvs: new Float32Array(uvs),
      indices: new Uint32Array(indices),
    });
  }
  return prontas;
}

/** A peça vista no espelho (direita vira esquerda), com as faces ainda para fora. */
export function espelhar<M extends string>(peca: Peca<M>): Peca<M> {
  const nova = new Peca<M>(peca.nome);
  for (const [material, malha] of peca.malhas) {
    const m = nova.malha(material);
    malha.posicoes.forEach(([x, y, z], i) => m.vertice([-x, y, z], malha.uvs[i]));
    for (const [a, b, c] of malha.triangulos) m.triangulo(a, b, c, true);
  }
  return nova;
}
