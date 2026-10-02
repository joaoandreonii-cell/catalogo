const KB = 1024;
const MB = 1024 * 1024;

/** Tamanho de arquivo para o lojista: "850 KB" ou "4,2 MB" (base 1024, como o Windows mostra). */
export function tamanhoArquivo(bytes: number): string {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / KB))} KB`;
  return `${(bytes / MB).toFixed(1).replace('.', ',')} MB`;
}
