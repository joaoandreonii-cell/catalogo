import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { ambiente, CAIXAS } from './luz';
import type { MalhaPronta } from './malha';

/** Raios por vértice: para o claro geral e para cada caixa de luz. */
const RAIOS = 48;
const POR_CAIXA = 8;
/** Até quantos mm uma peça escurece a vizinha no claro geral. */
const ALCANCE = 90;

/** Pontos bem espalhados no disco unitário (sequência de Hammersley). */
const noDisco = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    let v = 0;
    for (let bits = i, f = 0.5; bits > 0; bits >>= 1, f /= 2) v += (bits & 1) * f;
    return { r: Math.sqrt((i + 0.5) / n), f: 2 * Math.PI * v };
  });

/**
 * Que parte da luz do estúdio chega a cada vértice, de 0 a 1. O visualizador ilumina sem sombra; esta conta, gravada no modelo, põe
 * a sombra das abas, da cinta e de dentro das bolsas, e o aparelho não calcula nada.
 */
export function luzGravada(malhas: MalhaPronta[]): Float32Array[] {
  const total = malhas.reduce((s, m) => s + m.posicoes.length, 0);
  const posicoes = new Float32Array(total);
  const indices: number[] = [];
  let base = 0;
  for (const m of malhas) {
    posicoes.set(m.posicoes, base * 3);
    for (const i of m.indices) indices.push(i + base);
    base += m.posicoes.length / 3;
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(posicoes, 3));
  geometria.setIndex(indices);
  const bvh = new MeshBVH(geometria);

  const gerais = noDisco(RAIOS);
  const daCaixa = noDisco(POR_CAIXA);
  const raio = new Ray(new Vector3(), new Vector3());
  const [n, u, w] = [new Vector3(), new Vector3(), new Vector3()];
  const caixas = CAIXAS.map((c) => {
    const d = new Vector3(...c.de);
    const a = new Vector3(0, 1, 0).cross(d).normalize();
    const meia = ((c.abertura + c.borda / 2) * Math.PI) / 180;
    return { d, a, b: new Vector3().crossVectors(d, a), seno: Math.sin(meia), peso: c.forca * 2 * Math.PI * (1 - Math.cos(meia)) };
  });
  const origem = new Vector3();
  const bate = (longe: number) => {
    raio.origin.copy(origem).addScaledVector(raio.direction, 0.05);
    return bvh.raycastFirst(raio, DoubleSide, 0, longe);
  };
  return malhas.map((m) => {
    const saida = new Float32Array(m.posicoes.length / 3);
    for (let k = 0; k < saida.length; k++) {
      n.fromArray(m.normais, k * 3);
      origem.fromArray(m.posicoes, k * 3).addScaledVector(n, 0.3);
      u.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize();
      w.crossVectors(n, u);
      let chega = 0;
      let cheia = 0;
      for (const { r, f } of gerais) {
        const [c, s, h] = [r * Math.cos(f), r * Math.sin(f), Math.sqrt(1 - r * r)];
        raio.direction.set(u.x * c + w.x * s + n.x * h, u.y * c + w.y * s + n.y * h, u.z * c + w.z * s + n.z * h);
        const l = (ambiente(raio.direction.y) * Math.PI) / RAIOS;
        const batida = bate(ALCANCE);
        cheia += l;
        chega += batida ? l * (batida.distance / ALCANCE) : l;
      }
      for (const c of caixas) {
        const frontal = n.dot(c.d);
        if (frontal <= 0.02) continue;
        let livres = 0;
        for (const { r, f } of daCaixa) {
          const [p, q] = [r * c.seno * Math.cos(f), r * c.seno * Math.sin(f)];
          raio.direction.copy(c.d).multiplyScalar(Math.sqrt(1 - p * p - q * q)).addScaledVector(c.a, p).addScaledVector(c.b, q);
          if (raio.direction.dot(n) > 0 && !bate(700)) livres++;
        }
        cheia += c.peso * frontal;
        chega += (c.peso * frontal * livres) / POR_CAIXA;
      }
      saida[k] = chega / cheia;
    }
    return saida;
  });
}
