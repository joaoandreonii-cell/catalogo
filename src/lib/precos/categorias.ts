/** As duas categorias de preço, fixas (spec da fase 8, §6.1). Sem zod: a API dos clientes também usa este arquivo. */
export const CATEGORIAS_DE_PRECO = ['lojista', 'atacado'] as const;
export type CategoriaDePreco = (typeof CATEGORIAS_DE_PRECO)[number];

/** Os nomes só aparecem no painel: o cliente nunca fica sabendo que existem categorias. */
export const NOME_DA_CATEGORIA: Record<CategoriaDePreco, string> = { lojista: 'Lojista', atacado: 'Atacado' };
