import type { Cor } from '@/lib/conteudo/esquemas';

type Props = { cores: Cor[]; tamanho?: 'pequeno' | 'medio' };

export function AmostrasCor({ cores, tamanho = 'pequeno' }: Props) {
  const medida = tamanho === 'medio' ? 'size-5' : 'size-3.5';
  return (
    <ul className="flex flex-wrap gap-1" aria-label={`Cores: ${cores.map((c) => c.nome).join(', ')}`}>
      {cores.map((cor) => (
        <li key={cor.id} title={cor.nome} className={`${medida} ring-1 ring-black/15`} style={{ backgroundColor: cor.hex }} />
      ))}
    </ul>
  );
}
