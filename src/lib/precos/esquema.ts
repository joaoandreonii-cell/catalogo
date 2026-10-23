import { z } from 'zod';
import { esquemaId } from '../conteudo/esquemas';

/**
 * Os preços por categoria de cliente (spec da fase 8, §6.1). Ficam em `content/precos.json`, separados dos produtos de
 * propósito: o build do site nunca lê este arquivo, então nenhuma página, índice ou PDF tem como levar preço.
 */
export const CATEGORIAS_DE_PRECO = ['lojista', 'atacado'] as const;
export type CategoriaDePreco = (typeof CATEGORIAS_DE_PRECO)[number];

/** Os nomes só aparecem no painel: o cliente nunca fica sabendo que existem categorias. */
export const NOME_DA_CATEGORIA: Record<CategoriaDePreco, string> = { lojista: 'Lojista', atacado: 'Atacado' };

/** A chave do preço único de um produto sem eixo principal, ou com eixo principal de cor (a cor nunca muda o preço). */
export const ITEM_UNICO = '_';

/** O maior preço aceito: R$ 999.999,99. */
export const MAXIMO_EM_CENTAVOS = 99_999_999;

export const CAMINHO_DOS_PRECOS = 'content/precos.json';

const esquemaCentavos = z
  .number()
  .int('O preço vai em centavos inteiros')
  .min(1, 'O preço precisa ser maior que zero')
  .max(MAXIMO_EM_CENTAVOS, 'O preço passa de R$ 999.999,99');

export const esquemaPrecoDoItem = z.strictObject({ lojista: esquemaCentavos.optional(), atacado: esquemaCentavos.optional() });

/** `{ precos: { <id do produto>: { <id do valor do eixo principal, ou "_">: { lojista?, atacado? } } } }`, em centavos. */
export const esquemaPrecos = z.strictObject({
  precos: z.record(esquemaId, z.record(z.union([esquemaId, z.literal(ITEM_UNICO)]), esquemaPrecoDoItem)),
});

export type PrecoDoItem = z.infer<typeof esquemaPrecoDoItem>;
export type Precos = z.infer<typeof esquemaPrecos>;

export const PRECOS_VAZIOS: Precos = { precos: {} };
