type Props = {
  id: string;
  atual: number;
  limite: number;
  /** "aviso": passar do limite só avisa (o PDF pode estourar a página). "duro": o campo já impede (`maxLength`). */
  tipo?: 'aviso' | 'duro';
};

/** O contador "12/86" de um campo (spec §9.3). Passando do limite do PDF, avisa em texto, sem bloquear nada. */
export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
  const passou = tipo === 'aviso' && atual > limite;
  return (
    <p id={id} aria-live="polite" className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
      {atual}/{limite}
      {passou && ` · acima de ${limite} o PDF pode estourar a página`}
    </p>
  );
}
