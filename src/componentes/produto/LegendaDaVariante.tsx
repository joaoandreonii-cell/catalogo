import { legendaDaVariante, type VarianteDaFoto } from '@/lib/grade/variantes';

/**
 * O nome e a REF da variante escritos no canto da foto (spec da 7b, §3.1), na galeria e na pré-visualização do painel. Sem
 * `pointer-events`: um ponto de anatomia que caia debaixo dela continua recebendo o toque.
 */
export function LegendaDaVariante({ variante }: { variante: VarianteDaFoto }) {
  return (
    <p className="pointer-events-none absolute bottom-2 left-2 max-w-[calc(100%-1rem)] bg-marinho px-2 py-1 font-mono text-[11px] font-semibold uppercase leading-tight tracking-wide text-white">
      {legendaDaVariante(variante)}
    </p>
  );
}
