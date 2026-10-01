/** Parágrafos da descrição (spec §6.2): separados por linha em branco; as quebras simples ficam. */
export function paragrafos(texto: string): string[] {
  return texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
