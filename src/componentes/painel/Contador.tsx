type Props = {
  id: string;
  atual: number;
  limite: number;
  /** "aviso": passar do limite só avisa (o PDF pode estourar a página). "duro": o campo já impede (`maxLength`). */
  tipo?: 'aviso' | 'duro';
};

/**
 * O contador "12/86" de um campo (spec §9.3). Passando do limite do PDF, avisa em texto, sem bloquear nada. O número não é
 * uma região ao vivo (seria lido a cada tecla): o campo o lê pela descrição, e só a passagem do limite é anunciada, à parte.
 */
export function Contador({ id, atual, limite, tipo = 'aviso' }: Props) {
  const passou = tipo === 'aviso' && atual > limite;
  return (
    <>
      <p id={id} className={`mt-1 text-right font-mono text-[11px] ${passou ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
        {atual}/{limite}
        {passou && ` · acima de ${limite} o PDF pode estourar a página`}
      </p>
      {tipo === 'aviso' && (
        <span role="status" className="sr-only">
          {passou ? `Passou de ${limite} caracteres: o PDF pode estourar a página.` : ''}
        </span>
      )}
    </>
  );
}
