import type { MalhaPronta } from './malha';

/**
 * Grava o modelo num arquivo .glb (glTF 2.0 binário). As posições, as normais e as coordenadas de textura vão em inteiros
 * (KHR_mesh_quantization): o arquivo fica com menos da metade do tamanho e o aparelho lê sem baixar nenhum decodificador.
 */
export type TexturaDoMaterial = { imagem: string; /** Tamanho de um azulejo da textura, em mm. */ azulejo: readonly [number, number] };
export type MaterialDoModelo = {
  /** Cor de base em sRGB, de 0 a 255. */
  cor: readonly [number, number, number];
  aspereza: number;
  metal: number;
  corTextura?: TexturaDoMaterial;
  relevo?: TexturaDoMaterial & { forca: number };
};
export type ParteDoModelo = { material: string; malha: MalhaPronta; /** Luz gravada em cada vértice, em vermelho, verde e azul, de 0 a 1. */ luz: Float32Array };

const linear = (c: number) => {
  const x = c / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const arredondar = (x: number, casas = 5) => Number(x.toFixed(casas));

/** Subdivisões de milímetro nas coordenadas de textura. */
const UV_POR_MM = 16;

export function gravarGlb({ nome, partes, materiais, imagens }: { nome: string; partes: ParteDoModelo[]; materiais: Record<string, MaterialDoModelo>; imagens: Record<string, Buffer> }): Buffer {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const { malha } of partes) for (let i = 0; i < malha.posicoes.length; i++) {
    min[i % 3] = Math.min(min[i % 3], malha.posicoes[i]);
    max[i % 3] = Math.max(max[i % 3], malha.posicoes[i]);
  }
  const centro = min.map((v, i) => (v + max[i]) / 2);
  const alcance = Math.max(...min.map((v, i) => (max[i] - v) / 2));

  const pedacos: Buffer[] = [];
  let bytes = 0;
  const vistas: object[] = [];
  const guardar = (b: Buffer, extra: object = {}): number => {
    const sobra = (4 - (b.length % 4)) % 4;
    vistas.push({ buffer: 0, byteOffset: bytes, byteLength: b.length, ...extra });
    pedacos.push(b, Buffer.alloc(sobra));
    bytes += b.length + sobra;
    return vistas.length - 1;
  };

  const acessores: object[] = [];
  const acessor = (a: object) => acessores.push(a) - 1;
  const nomes = Object.keys(materiais).filter((m) => partes.some((p) => p.material === m));
  const primitivas = nomes.map((material, indiceDoMaterial) => {
    const minhas = partes.filter((p) => p.material === material);
    const vertices = minhas.reduce((s, p) => s + p.malha.posicoes.length / 3, 0);
    const LARGURA = 20;
    const v = Buffer.alloc(vertices * LARGURA);
    const indices: number[] = [];
    const pmin = [Infinity, Infinity, Infinity];
    const pmax = [-Infinity, -Infinity, -Infinity];
    let base = 0;
    for (const { malha, luz } of minhas) {
      const n = malha.posicoes.length / 3;
      for (let i = 0; i < n; i++) {
        const o = (base + i) * LARGURA;
        for (let c = 0; c < 3; c++) {
          const q = Math.round(((malha.posicoes[i * 3 + c] - centro[c]) / alcance) * 32767);
          v.writeInt16LE(q, o + c * 2);
          pmin[c] = Math.min(pmin[c], q);
          pmax[c] = Math.max(pmax[c], q);
          v.writeInt8(Math.round(malha.normais[i * 3 + c] * 127), o + 8 + c);
          v.writeUInt8(Math.round(Math.min(1, Math.max(0, luz[i * 3 + c])) * 255), o + 16 + c);
        }
        v.writeInt16LE(Math.round(malha.uvs[i * 2] * UV_POR_MM), o + 12);
        v.writeInt16LE(Math.round(malha.uvs[i * 2 + 1] * UV_POR_MM), o + 14);
        v.writeUInt8(255, o + 19);
      }
      for (const i of malha.indices) indices.push(i + base);
      base += n;
    }
    const vista = guardar(v, { byteStride: LARGURA, target: 34962 });
    const longo = vertices > 65535;
    const idx = Buffer.alloc(indices.length * (longo ? 4 : 2));
    indices.forEach((i, k) => (longo ? idx.writeUInt32LE(i, k * 4) : idx.writeUInt16LE(i, k * 2)));
    const comum = { bufferView: vista, count: vertices };
    return {
      attributes: {
        POSITION: acessor({ ...comum, byteOffset: 0, componentType: 5122, normalized: true, type: 'VEC3', min: pmin, max: pmax }),
        NORMAL: acessor({ ...comum, byteOffset: 8, componentType: 5120, normalized: true, type: 'VEC3' }),
        TEXCOORD_0: acessor({ ...comum, byteOffset: 12, componentType: 5122, type: 'VEC2' }),
        COLOR_0: acessor({ ...comum, byteOffset: 16, componentType: 5121, normalized: true, type: 'VEC4' }),
      },
      indices: acessor({ bufferView: guardar(idx, { target: 34963 }), componentType: longo ? 5125 : 5123, count: indices.length, type: 'SCALAR' }),
      material: indiceDoMaterial,
    };
  });

  const usadas = [...new Set(nomes.flatMap((m) => [materiais[m].corTextura?.imagem, materiais[m].relevo?.imagem]).filter((i): i is string => !!i))];
  const imagensDoArquivo = usadas.map((i) => ({ name: i, mimeType: 'image/webp', bufferView: guardar(imagens[i]) }));
  const textura = ({ imagem, azulejo }: TexturaDoMaterial) => ({
    index: usadas.indexOf(imagem),
    extensions: { KHR_texture_transform: { scale: azulejo.map((mm) => arredondar(1 / (UV_POR_MM * mm), 8)) } },
  });
  const json = {
    asset: { version: '2.0', generator: 'catalogo Pacce Coleiras (modelos/)' },
    extensionsUsed: ['KHR_mesh_quantization', 'KHR_texture_transform', 'EXT_texture_webp'],
    extensionsRequired: ['KHR_mesh_quantization', 'KHR_texture_transform', 'EXT_texture_webp'],
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: nome, mesh: 0, scale: Array(3).fill(arredondar(alcance / 1000, 8)), translation: centro.map((c) => arredondar(c / 1000, 8)) }],
    meshes: [{ name: nome, primitives: primitivas }],
    materials: nomes.map((n) => {
      const m = materiais[n];
      return {
        name: n,
        pbrMetallicRoughness: {
          baseColorFactor: [...m.cor.map((c) => arredondar(linear(c))), 1],
          metallicFactor: m.metal,
          roughnessFactor: m.aspereza,
          ...(m.corTextura && { baseColorTexture: textura(m.corTextura) }),
        },
        ...(m.relevo && { normalTexture: { ...textura(m.relevo), scale: m.relevo.forca } }),
      };
    }),
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
    textures: usadas.map((_, i) => ({ sampler: 0, extensions: { EXT_texture_webp: { source: i } } })),
    images: imagensDoArquivo,
    accessors: acessores,
    bufferViews: vistas,
    buffers: [{ byteLength: bytes }],
  };
  const texto = Buffer.from(JSON.stringify(json));
  const jsonBytes = Buffer.concat([texto, Buffer.alloc((4 - (texto.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(pedacos);
  const cabeca = Buffer.alloc(20);
  cabeca.writeUInt32LE(0x46546c67, 0);
  cabeca.writeUInt32LE(2, 4);
  cabeca.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + bin.length, 8);
  cabeca.writeUInt32LE(jsonBytes.length, 12);
  cabeca.writeUInt32LE(0x4e4f534a, 16);
  const meio = Buffer.alloc(8);
  meio.writeUInt32LE(bin.length, 0);
  meio.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([cabeca, jsonBytes, meio, bin]);
}
