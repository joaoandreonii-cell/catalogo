const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
const GLOBAL = /^content\/(?:config|linhas|categorias|cores|precos)\.json$/;
const PRODUTO = new RegExp(`^content/produtos/${SLUG}\\.json$`);
const FOTO = new RegExp(`^content/fotos/${SLUG}\\.jpg$`);

export const SHA_GIT = /^[0-9a-f]{40}$/;

/**
 * Escopo de escrita da API (spec §10 e §13): só `content/**\/*.json` e `content/fotos/*.jpg`. Aqui vale a forma
 * exata do conteúdo: os 5 arquivos globais (os preços inclusive), `produtos/<id>.json` e `fotos/<nome>.jpg`, com ids e nomes em slug.
 * Isso recusa `..`, `//`, barras invertidas, maiúsculas e qualquer subpasta fora desses três lugares.
 */
export function caminhoPermitido(caminho: string): boolean {
  return GLOBAL.test(caminho) || PRODUTO.test(caminho) || FOTO.test(caminho);
}

export function ehFoto(caminho: string): boolean {
  return FOTO.test(caminho);
}
