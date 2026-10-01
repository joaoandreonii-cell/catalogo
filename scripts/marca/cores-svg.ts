const escaparRegex = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Troca cores num SVG em uma única passada (a troca de A→B e B→A não se anula). */
export function trocarCores(svg: string, mapa: Record<string, string>): string {
  const chaves = Object.keys(mapa);
  if (chaves.length === 0) return svg;
  const destino = new Map(chaves.map((k) => [k.toLowerCase(), mapa[k]]));
  const padrao = new RegExp(chaves.map(escaparRegex).join('|'), 'gi');
  return svg.replace(padrao, (achado) => destino.get(achado.toLowerCase()) ?? achado);
}
