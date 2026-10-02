/**
 * Copia para a área de transferência. Chame dentro do clique: o writeText começa antes do primeiro await e por isso
 * conta como ação do usuário. Falha (sem permissão, sem HTTPS, navegador antigo) rejeita a promessa.
 */
export async function copiarTexto(texto: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Área de transferência indisponível.');
  await navigator.clipboard.writeText(texto);
}
