import { CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, type CategoriaDePreco, type Precos } from './esquema';

/** "8", "7,5", "-5", "+3%" → o percentual; `null` se não for um número com até 2 casas, se for zero ou se sair de −99,99 a 1.000. */
export function lerPercentual(texto: string): number | null {
  const limpo = texto.replace(/\s|%/g, '').replace('−', '-').replace(',', '.');
  if (!/^[+-]?\d+(?:\.\d{1,2})?$/.test(limpo)) return null;
  const percentual = Number(limpo);
  if (percentual === 0 || percentual <= -100 || percentual > 1000) return null;
  return percentual;
}

/**
 * O reajuste de um preço, em centavos inteiros e com arredondamento de metade para cima (7,80 + 8% = 8,424 → 8,42;
 * 1,25 + 10% = 1,375 → 1,38). Nunca abaixo de R$ 0,01 nem acima do máximo.
 */
export function reajustarCentavos(centavos: number, percentual: number): number {
  const fator = 10_000 + Math.round(percentual * 100);
  const novo = Math.floor((2 * centavos * fator + 10_000) / 20_000);
  return Math.min(Math.max(novo, 1), MAXIMO_EM_CENTAVOS);
}

/** "Reajustar preços" (spec da fase 8, §6.3): todo preço das categorias marcadas. Item sem preço continua sem preço. `limitados` conta os que o reajuste levou ao teto. */
export function reajustar(
  precos: Precos,
  percentual: number,
  categorias: readonly CategoriaDePreco[],
): { precos: Precos; mudados: number; limitados: number } {
  let mudados = 0;
  let limitados = 0;
  const novos: Precos['precos'] = {};
  for (const [produtoId, doProduto] of Object.entries(precos.precos)) {
    novos[produtoId] = {};
    for (const [chave, doItem] of Object.entries(doProduto)) {
      const item = { ...doItem };
      for (const categoria of CATEGORIAS_DE_PRECO) {
        const atual = item[categoria];
        if (atual === undefined || !categorias.includes(categoria)) continue;
        const novo = reajustarCentavos(atual, percentual);
        if (novo === MAXIMO_EM_CENTAVOS && novo !== atual) limitados += 1;
        if (novo !== atual) mudados += 1;
        item[categoria] = novo;
      }
      novos[produtoId][chave] = item;
    }
  }
  return { precos: { precos: novos }, mudados, limitados };
}

/** 8 → "+8%"; -5 → "−5%"; 7.5 → "+7,5%" (o aviso do reajuste aplicado). */
export function formatarPercentual(percentual: number): string {
  return `${percentual > 0 ? '+' : '−'}${String(Math.abs(percentual)).replace('.', ',')}%`;
}
