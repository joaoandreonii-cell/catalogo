import type { CatalogoIndice } from '../conteudo/indice';

type BuscarArquivo = (url: string) => Promise<Response>;

let promessa: Promise<CatalogoIndice> | null = null;

/** Baixa o `/catalogo.json` uma vez por página. Se falhar, a próxima chamada tenta de novo. */
export function carregarIndice(buscarArquivo: BuscarArquivo = (url) => fetch(url)): Promise<CatalogoIndice> {
  promessa ??= buscarArquivo('/catalogo.json')
    .then(async (resposta) => {
      if (!resposta.ok) throw new Error(`Não foi possível baixar o catálogo (HTTP ${resposta.status}).`);
      return (await resposta.json()) as CatalogoIndice;
    })
    .catch((erro: unknown) => {
      promessa = null;
      throw erro;
    });
  return promessa;
}

/** Só para testes: esquece o catálogo baixado. */
export function limparCacheIndice(): void {
  promessa = null;
}
