import { describe, expect, it } from 'vitest';
import { conteudoExemplo, produtoExemplo } from '../conteudo/exemplo';
import type { Grade } from '../conteudo/esquemas';
import { modeloDaPagina, type Modelo3D } from './modelos';

const cores = conteudoExemplo().cores;
const cintas: Grade = {
  principal: { nome: 'Cinta', tipo: 'texto', valores: [{ id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' }, { id: 'couro', rotulo: 'Couro', ref: '1690' }] },
  secundario: null,
  indisponiveis: [],
};
const cinto = produtoExemplo({ id: 'cinto', ref: null, grade: cintas });
const camera = { giro: 0, altura: 75, distancia: 1, campo: 27, alvo: [0, 0, 0] };
const modelo: Modelo3D = { produto: 'cinto', variante: 'polipropileno', descricao: 'Cinto em 3D', glb: '/modelos/c.glb', luz: '/modelos/l.hdr', miniatura: '/modelos/c.webp', camera, destaques: [] };

describe('modeloDaPagina', () => {
  it('o produto que tem modelo leva a ficha dele e a legenda da variante', () => {
    expect(modeloDaPagina(cinto, cores, [modelo])).toEqual({ ...modelo, legenda: { id: 'polipropileno', rotulo: 'Polipropileno', ref: '1727' } });
  });

  it('produto sem modelo não tem 3D', () => {
    expect(modeloDaPagina(produtoExemplo({ id: 'coleira' }), cores, [modelo])).toBeNull();
  });

  it('se a loja apagar a variante, ou a grade inteira, o 3D some e a página continua', () => {
    const soCouro = { ...cintas, principal: { ...cintas.principal!, valores: [cintas.principal!.valores[1]] } };
    expect(modeloDaPagina({ ...cinto, grade: soCouro }, cores, [modelo])).toBeNull();
    expect(modeloDaPagina({ ...cinto, grade: { principal: null, secundario: null, indisponiveis: [] } }, cores, [modelo])).toBeNull();
  });
});
