/** O texto de um arquivo JSON de `content/`: 2 espaços e uma quebra de linha no fim (o painel e o importador escrevem igual). */
export function serializarJson(valor: unknown): string {
  return `${JSON.stringify(valor, null, 2)}\n`;
}
