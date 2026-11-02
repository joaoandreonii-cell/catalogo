/**
 * 78000 → "R$ 780,00"; 123456 → "R$ 1.234,56". É a mesma conta de `formatarReais` do painel (`lib/precos/dinheiro.ts`) com o
 * "R$" na frente, escrita aqui porque o site não pode importar nada de `lib/precos/` (a guarda de isolamento dos preços).
 */
export function reaisComSimbolo(centavos: number): string {
  const reais = Math.floor(centavos / 100);
  const fracao = String(centavos % 100).padStart(2, '0');
  return `R$ ${String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${fracao}`;
}
