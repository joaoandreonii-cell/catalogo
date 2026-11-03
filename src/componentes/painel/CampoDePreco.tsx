'use client';

import { useEffect, useState, type ClipboardEvent } from 'react';
import { lerColagem } from '@/lib/precos/colagem';
import { formatarReais, lerReais } from '@/lib/precos/dinheiro';

type Props = {
  id: string;
  /** O nome acessível completo: "Coleira Dupla de Polipropileno, Nº 02, preço Lojista". */
  rotulo: string;
  valor: number | undefined;
  /** O preço publicado: quando é outro, aparece riscado embaixo até a publicação. */
  publicado: number | undefined;
  aoConfirmar: (centavos: number | null) => void;
  /** Uma coluna colada (várias linhas): quem desenha a lista preenche este campo e os de baixo. */
  aoColar: (valores: (number | null)[]) => void;
  /** O id de uma nota da linha que descreve este campo (por exemplo, o aviso de Atacado maior que o Lojista): o leitor de tela a diz junto. */
  notaId?: string;
};

const textoDe = (centavos: number | undefined) => (centavos === undefined ? '' : formatarReais(centavos));

/**
 * Um preço em reais. Como o código da cor (`TelaDeCores`), vale quando a pessoa sai do campo ou tecla Enter, não a cada letra.
 * Enquanto o texto não é um preço, o campo avisa e o preço guardado continua o de antes.
 */
export function CampoDePreco({ id, rotulo, valor, publicado, aoConfirmar, aoColar, notaId }: Props) {
  const [texto, setTexto] = useState(textoDe(valor));
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    setTexto(textoDe(valor));
    setErro(null);
  }, [valor]);

  function confirmar() {
    const lido = lerReais(texto);
    if (lido.tipo === 'invalido') {
      setErro('Use um valor como 7,80.');
      return;
    }
    setErro(null);
    const novo = lido.tipo === 'valor' ? lido.centavos : null;
    setTexto(textoDe(novo ?? undefined));
    if (novo !== (valor ?? null)) aoConfirmar(novo);
  }

  function colar(e: ClipboardEvent<HTMLInputElement>) {
    const colagem = lerColagem(e.clipboardData.getData('text'));
    if (colagem.tipo === 'uma') return;
    e.preventDefault();
    if (colagem.tipo === 'invalida') {
      setErro(`A linha ${colagem.linha} do que foi colado não é um preço. Nada foi colado.`);
      return;
    }
    setErro(null);
    aoColar(colagem.valores);
  }

  const mudou = (publicado ?? null) !== (valor ?? null);
  const antes = publicado === undefined ? 'sem preço' : formatarReais(publicado);
  return (
    <div className="min-w-0">
      {/* O contorno do foco fica na caixa inteira (com o "R$"), e não só no texto. */}
      <div
        className={`flex items-center border-2 border-marinho outline-offset-2 outline-marinho has-[:focus-visible]:outline-2 has-[[aria-invalid=true]]:border-erro ${mudou ? 'bg-amarelo-claro' : 'bg-white'}`}
      >
        <span aria-hidden="true" className="pl-2 font-mono text-xs text-cinza">
          R$
        </span>
        <input
          id={id}
          aria-label={rotulo}
          inputMode="decimal"
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={confirmar}
          onKeyDown={(e) => e.key === 'Enter' && confirmar()}
          onPaste={colar}
          aria-invalid={erro ? true : undefined}
          aria-describedby={[erro ? `${id}-erro` : mudou ? `${id}-antes` : undefined, notaId].filter(Boolean).join(' ') || undefined}
          className={`block min-h-11 w-full min-w-0 bg-transparent px-1.5 text-right font-mono text-base focus-visible:outline-none ${mudou ? 'font-semibold text-marinho' : 'text-tinta'}`}
        />
      </div>
      {mudou && !erro && (
        <p id={`${id}-antes`} className="mt-0.5 text-right font-mono text-[11px] text-cinza">
          <span className="sr-only">{`Publicado: ${antes}`}</span>
          <s aria-hidden="true">{antes}</s>
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="mt-0.5 text-[11px] leading-tight text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
