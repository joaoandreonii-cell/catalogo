import type { ProdutoIndice } from '../conteudo/indice';
import type { Ambiente } from './ambiente';

/** O host não importa: o `ASSETS` das Pages Functions só olha o caminho. */
const ENDERECO_DO_CATALOGO = 'https://assets.invalid/catalogo.json';

/**
 * O catálogo que o build publicou (`/catalogo.json`), lido dos arquivos do próprio deploy pelo `ASSETS` das Pages Functions (spec da
 * fase 8, §8): o site e as Functions saem juntos, então os produtos que a Function enxerga são os que o cliente viu. Os produtos são
 * os ativos, com os eixos e as células que valem no pedido. Falha, em vez de inventar um catálogo, quando não consegue ler.
 */
export function catalogoDoDeploy(env: Ambiente): () => Promise<readonly ProdutoIndice[]> {
  return async () => {
    if (!env.ASSETS) throw new Error('O ASSETS não está ligado: não dá para ler o catálogo do deploy.');
    const resposta = await env.ASSETS.fetch(ENDERECO_DO_CATALOGO);
    if (!resposta.ok) throw new Error(`O catalogo.json do deploy respondeu ${resposta.status}.`);
    const catalogo = (await resposta.json()) as { versao?: unknown; produtos?: unknown };
    if (catalogo.versao !== 1 || !Array.isArray(catalogo.produtos)) throw new Error('O catalogo.json do deploy está em um formato desconhecido.');
    return catalogo.produtos as ProdutoIndice[];
  };
}
