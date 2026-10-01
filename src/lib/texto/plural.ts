/** Palavra no singular só para 1 ("1 produto", "0 produtos", "2 produtos"). */
export function plural(n: number, singular: string, formaPlural: string): string {
  return n === 1 ? singular : formaPlural;
}

/** Número com dois dígitos e a palavra concordando: "01 produto", "16 produtos". */
export function contagem(n: number, singular: string, formaPlural: string): string {
  return `${String(n).padStart(2, '0')} ${plural(n, singular, formaPlural)}`;
}
