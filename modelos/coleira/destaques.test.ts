import { Triangle, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { coleiraDeCouroAtanado, coleiraDeCouroAtanadoComDestorcedor, coleiraDeCouroCromo, coleiraDeCouroCromoComDestorcedor, coleiraDeCouroDupla, coleiraDePolipropileno } from './index';
import { COLEIRA_04, COLEIRA_ATANADO_10, COLEIRA_COM_DESTORCEDOR_13, COLEIRA_DE_FITA_13, COLEIRA_DUPLA_13 } from './medidas';
import { pecasDaColeira } from './modelo';

/** De que peça cada destaque fala. */
const PECAS = [/^(tira|forro)$/, /^rolete$/, /^(argola|destorcedor)$/, /^passador$/, /^tira$/, /^tira$/];

describe.each([
  { nome: 'cromo', daTira: 'Couro cromo', daGuia: 'Meia argola', fonte: coleiraDeCouroCromo, medidas: COLEIRA_04 },
  { nome: 'atanado', daTira: 'Couro atanado', daGuia: 'Meia argola', fonte: coleiraDeCouroAtanado, medidas: COLEIRA_ATANADO_10 },
  { nome: 'cromo com destorcedor', daTira: 'Couro cromo', daGuia: 'Destorcedor', fonte: coleiraDeCouroCromoComDestorcedor, medidas: COLEIRA_COM_DESTORCEDOR_13 },
  { nome: 'atanado com destorcedor', daTira: 'Couro atanado', daGuia: 'Destorcedor', fonte: coleiraDeCouroAtanadoComDestorcedor, medidas: COLEIRA_COM_DESTORCEDOR_13 },
  { nome: 'dupla', daTira: 'Couro duplo', daGuia: 'Destorcedor', fonte: coleiraDeCouroDupla, medidas: COLEIRA_DUPLA_13 },
  { nome: 'polipropileno', daTira: 'Fita dupla', daGuia: 'Meia argola', fim: ['Ilhoses', 'Ponta costurada'], fonte: coleiraDePolipropileno, medidas: COLEIRA_DE_FITA_13 },
])('destaques da coleira $nome', ({ daTira, daGuia, fim = ['Furos de ajuste', 'Número do tamanho'], fonte: { camera, destaques }, medidas }) => {
  it('são seis, na ordem das letras', () => {
    expect(destaques.map((d) => d.titulo)).toEqual([daTira, 'Fivela', daGuia, 'Passador', ...fim]);
  });

  it('cada marcador fica encostado na peça dele', () => {
    const pecas = pecasDaColeira(medidas);
    destaques.forEach((d, i) => {
      const marcador = new Vector3(...d.posicao).multiplyScalar(1000);
      const faces = pecas.filter((p) => PECAS[i].test(p.nome)).flatMap((p) => [...p.malhas.values()].flatMap((m) => m.triangulos.map((t) => t.map((v) => new Vector3(...m.posicoes[v])))));
      const distancia = Math.min(...faces.map(([a, b, c]) => new Triangle(a, b, c).closestPointToPoint(marcador, new Vector3()).distanceTo(marcador)));
      expect(distancia, d.titulo).toBeLessThan(1);
    });
  });

  it('cada vista cabe nos limites de zoom da página (Quadro3D): o visualizador não corta a câmera do destaque', () => {
    for (const d of destaques) {
      expect(d.camera.distancia, d.titulo).toBeGreaterThanOrEqual(camera.distancia * 0.38);
      expect(d.camera.distancia, d.titulo).toBeLessThanOrEqual(camera.distancia * 1.2);
      expect(d.camera.campo, d.titulo).toBeGreaterThanOrEqual(camera.campo * 0.3);
      expect(d.camera.campo, d.titulo).toBeLessThanOrEqual(camera.campo);
    }
  });
});
