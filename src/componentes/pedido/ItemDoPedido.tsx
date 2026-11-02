import Link from 'next/link';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import { urlWebp } from '@/lib/imagens/variantes';
import { textoLinha, type ResumoItem } from '@/lib/pedido/resumo';
import { textoDaConta, textoDoTotal, type ItemValorizado } from '@/lib/pedido/valores';

type Props = {
  resumo: ResumoItem;
  aoRemover: () => void;
  /** Os valores de quem entrou: "15 × R$ 9,60 = R$ 144,00" em cada linha e o subtotal em reais. */
  valorizado?: ItemValorizado;
};

/** Um produto na página do pedido (spec §8.7): foto, nome, REF geral, células, subtotal e ações. */
export function ItemDoPedido({ resumo, aoRemover, valorizado }: Props) {
  const { produto } = resumo;
  return (
    <li className="flex gap-3 border-b border-borda py-4 sm:gap-4">
      <span className="size-20 shrink-0 bg-fundo-foto sm:size-24">
        <img
          src={urlWebp(produto.foto.arquivo, 400)}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          className="size-full object-cover mix-blend-multiply"
        />
      </span>
      <div className="min-w-0 flex-1">
        {produto.ref && <EtiquetaRef>REF. {produto.ref}</EtiquetaRef>}
        <h3 className="texto-cartao mt-1 text-base leading-tight [overflow-wrap:anywhere]">{produto.nome}</h3>
        <ul className="mt-2 space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
          {resumo.linhas.map((linha, i) => (
            <li key={i}>
              {textoLinha(linha)}
              {valorizado && <span className="block font-semibold text-marinho">{textoDaConta(valorizado.linhas[i], false)}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-2 font-mono text-[11px] uppercase text-cinza">
          Subtotal: <strong className="text-marinho">{resumo.total} un.</strong>
          {valorizado && (
            <>
              {' '}
              · <strong className="text-marinho">{textoDoTotal(valorizado.total)}</strong>
            </>
          )}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href={`/p/${produto.id}#grade`}
            aria-label={`Editar grade de ${produto.nome}`}
            className="inline-flex min-h-11 items-center border border-marinho px-3 font-mono text-xs uppercase text-marinho hover:bg-white"
          >
            Editar grade
          </Link>
          <button
            type="button"
            onClick={aoRemover}
            aria-label={`Remover ${produto.nome} do pedido`}
            className="min-h-11 px-3 font-mono text-xs uppercase text-cinza underline hover:text-tinta"
          >
            Remover
          </button>
        </div>
      </div>
    </li>
  );
}
