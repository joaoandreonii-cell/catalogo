/**
 * A grade de pedido e a galeria ficam em partes diferentes da página de produto (spec da 7b, §3.1): quando o lojista mexe
 * na quantidade de uma variante, a grade pede a foto dela, e a galeria vai para a foto ligada a essa variante, se houver.
 */
type Ouvinte = (valorId: string) => void;

const ouvintes = new Set<Ouvinte>();

/** O lojista mexeu na quantidade do valor `valorId` do eixo principal. */
export function mostrarFotoDaVariante(valorId: string): void {
  for (const ouvinte of ouvintes) ouvinte(valorId);
}

/** Ouve os pedidos da grade; devolve a função que para de ouvir (para o useEffect). */
export function ouvirVariante(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}
