import type { Ponto } from '@/lib/conteudo/esquemas';

export function letraPonto(i: number): string {
  return String.fromCharCode(65 + i);
}

type PropsMarcador = { indice: number; tamanho?: 'grande' | 'pequeno'; ativo?: boolean };

/** Círculo amarelo, com a borda e a letra do ponto em azul (spec §7.3 e §4.1 da 7c). O grande pulsa uma vez ao aparecer. */
export function Marcador({ indice, tamanho = 'grande', ativo = false }: PropsMarcador) {
  const medida = tamanho === 'grande' ? 'size-7 text-xs animate-pulso' : 'size-5 text-[10px]';
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full border-2 border-marinho bg-amarelo font-mono font-bold text-marinho ${medida} ${
        ativo ? 'ring-4 ring-marinho/30' : ''
      }`}
    >
      {letraPonto(indice)}
    </span>
  );
}

/** Legenda dos pontos de anatomia, em mono (spec §7.3). `ativo` destaca o item tocado na foto. */
export function LegendaPontos({ pontos, ativo = null }: { pontos: Ponto[]; ativo?: number | null }) {
  return (
    <ol className="grid gap-1.5 font-mono text-xs uppercase">
      {pontos.map((ponto, i) => (
        <li
          key={i}
          aria-current={ativo === i ? 'true' : undefined}
          className={`flex items-center gap-2 px-1 py-0.5 ${ativo === i ? 'bg-amarelo-claro' : ''}`}
        >
          <Marcador indice={i} tamanho="pequeno" />
          {ponto.texto}
        </li>
      ))}
    </ol>
  );
}
