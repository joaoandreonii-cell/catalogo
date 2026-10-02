const PESOS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/** Tira pontuação e espaços e passa para maiúsculas: "12.abc.345/01de-35" → "12ABC34501DE35". */
export function normalizarCnpj(texto: string): string {
  return texto.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

/** Módulo 11 da Receita; cada caractere vale o código ASCII menos 48 ("0"–"9" → 0–9, "A" → 17). */
function digitoVerificador(base: string): number {
  const pesos = PESOS.slice(PESOS.length - base.length);
  const soma = [...base].reduce((total, caractere, i) => total + (caractere.charCodeAt(0) - 48) * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/**
 * CNPJ numérico ou alfanumérico (Receita Federal, a partir de julho de 2026): 12 caracteres de 0–9 ou A–Z
 * e 2 dígitos verificadores numéricos. Aceita com ou sem pontuação (spec §8.7).
 */
export function cnpjValido(texto: string): boolean {
  const cnpj = normalizarCnpj(texto);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(.)\1+$/.test(cnpj)) return false;
  const base = cnpj.slice(0, 12);
  const primeiro = digitoVerificador(base);
  const segundo = digitoVerificador(`${base}${primeiro}`);
  return cnpj.endsWith(`${primeiro}${segundo}`);
}

/** "11222333000181" → "11.222.333/0001-81". Texto que não tem 14 caracteres volta só aparado. */
export function formatarCnpj(texto: string): string {
  const c = normalizarCnpj(texto);
  if (c.length !== 14) return texto.trim();
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}
