import { reaisComSimbolo } from '@/lib/texto/reais';

/** "R$ 9,60/un." (ou "sob consulta" quando o item não tem preço) para quem entrou: ao lado da medida de cada tamanho. */
export function PrecoUnitario({ centavos }: { centavos: number | null }) {
  if (centavos === null) return <span>sob consulta</span>;
  return <strong className="font-semibold text-marinho">{reaisComSimbolo(centavos)}/un.</strong>;
}
