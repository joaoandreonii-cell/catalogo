/** Os limites da API (spec §9.4 e §10). O painel os confere antes de enviar; o servidor, de novo ao receber. */
export const LIMITE_ARQUIVOS = 300;
export const LIMITE_TEXTO_JSON = 256 * 1024;
export const LIMITE_TOTAL_TEXTO = 1024 * 1024;
export const LIMITE_CORPO = LIMITE_TOTAL_TEXTO + 256 * 1024;
export const LIMITE_MENSAGEM = 300;
/** Foto reduzida no navegador (≤ 2 MB) em Base64, mais o envelope JSON: o envio aceita até 3 MB (spec §9.4). */
export const LIMITE_BLOB_BYTES = 3 * 1024 * 1024;
