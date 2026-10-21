import type { Cor } from '@/lib/conteudo/esquemas';

type Props = { cores: Cor[]; tamanho?: 'pequeno' | 'medio'; sortidas?: boolean };

/** As amostras das cores do produto. Com as Sortidas (spec da 7b, §3.2), a lista termina com "ou sortidas". */
export function AmostrasCor({ cores, tamanho = 'pequeno', sortidas = false }: Props) {
  const medida = tamanho === 'medio' ? 'size-5' : 'size-3.5';
  const nomes = cores.map((c) => c.nome).join(', ');
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {/* <span role="list">, e não <ul>: o invólucro é inline, e uma lista dentro dele não é HTML válido. */}
      <span role="list" className="flex flex-wrap gap-1" aria-label={`Cores: ${nomes}${sortidas ? ' ou sortidas' : ''}`}>
        {cores.map((cor) => (
          <span role="listitem" key={cor.id} title={cor.nome} className={`${medida} ring-1 ring-black/15`} style={{ backgroundColor: cor.hex }} />
        ))}
      </span>
      {sortidas && <span aria-hidden="true">ou sortidas</span>}
    </span>
  );
}
