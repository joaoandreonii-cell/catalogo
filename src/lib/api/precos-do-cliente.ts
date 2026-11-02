import { CATEGORIAS_DE_PRECO, type CategoriaDePreco } from '../precos/categorias';
import type { PrecosDoCliente } from './tipos';

const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/**
 * Os preços de uma categoria, no formato que o cliente recebe (spec da fase 8, §7.1 e §7.7): `{ produtoId: { valorId: centavos } }`,
 * só com os itens que têm preço nela, e sem o nome da categoria. A tabela é o `precos` do `content/precos.json`, que o build já
 * validou; aqui ela é lida com desconfiança mesmo assim (sem zod: as Functions não carregam pacotes de fora).
 */
export function precosDaCategoria(tabela: unknown, categoria: CategoriaDePreco): PrecosDoCliente {
  if (!(CATEGORIAS_DE_PRECO as readonly string[]).includes(categoria) || !ehObjeto(tabela)) return {};
  const resposta: PrecosDoCliente = {};
  for (const [produtoId, itens] of Object.entries(tabela)) {
    if (!ehObjeto(itens)) continue;
    const doProduto = Object.fromEntries(
      Object.entries(itens).flatMap(([chave, precos]) => {
        const centavos = ehObjeto(precos) ? precos[categoria] : undefined;
        return typeof centavos === 'number' && Number.isInteger(centavos) && centavos > 0 ? [[chave, centavos]] : [];
      }),
    );
    if (Object.keys(doProduto).length > 0) resposta[produtoId] = doProduto;
  }
  return resposta;
}
