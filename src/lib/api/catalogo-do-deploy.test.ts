import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import type { Ambiente } from './ambiente';
import { catalogoDoDeploy } from './catalogo-do-deploy';

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z');

/** O `ASSETS` das Pages Functions: entrega os arquivos do próprio deploy. Guarda o que foi pedido. */
function assets(resposta: () => Response) {
  const pedidos: string[] = [];
  const env: Ambiente = {
    ASSETS: {
      fetch: async (entrada) => {
        pedidos.push(typeof entrada === 'string' ? entrada : entrada.url);
        return resposta();
      },
    },
  };
  return { env, pedidos };
}

describe('o catálogo do deploy', () => {
  it('lê o /catalogo.json que o build publicou, pelos arquivos do próprio deploy', async () => {
    const { env, pedidos } = assets(() => Response.json(catalogo));
    expect(await catalogoDoDeploy(env)()).toEqual(catalogo.produtos);
    expect(pedidos).toHaveLength(1);
    expect(new URL(pedidos[0]).pathname).toBe('/catalogo.json');
  });

  it('sem o ASSETS, com resposta que não é 200 ou com um formato desconhecido, não inventa um catálogo: falha', async () => {
    await expect(catalogoDoDeploy({})()).rejects.toThrow('ASSETS');
    await expect(catalogoDoDeploy(assets(() => new Response('', { status: 404 })).env)()).rejects.toThrow('404');
    await expect(catalogoDoDeploy(assets(() => Response.json({ versao: 2, produtos: [] })).env)()).rejects.toThrow('formato');
    await expect(catalogoDoDeploy(assets(() => Response.json({ versao: 1, produtos: 'x' })).env)()).rejects.toThrow('formato');
    await expect(catalogoDoDeploy(assets(() => new Response('<html>')).env)()).rejects.toThrow();
  });
});
