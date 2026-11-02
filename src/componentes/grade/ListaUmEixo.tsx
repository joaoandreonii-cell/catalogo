import { chaveCelula } from '@/lib/grade/celulas';
import { precoDoValor, type PrecosDoProduto } from '@/lib/pedido/valores';
import { definirQuantidade, type Quantidades } from '@/lib/grade/quantidades';
import type { VisaoGrade } from '@/lib/grade/visao';
import { ControleQuantidade } from './ControleQuantidade';
import { Miniatura } from './Miniatura';
import { PrecoUnitario } from './PrecoUnitario';

type Props = {
  visao: VisaoGrade;
  quantidades: Quantidades;
  refDestacada: string | null;
  aoMudar: (quantidades: Quantidades) => void;
  /** Os preços de quem entrou; sem eles (visitante anônimo), a lista é a de sempre. */
  precos?: PrecosDoProduto;
};

/** Grade com um eixo (spec §8.5): lista de valores com rótulo, medida, ref e "− campo +", e a miniatura da foto da variante. */
export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar, precos }: Props) {
  const { principal } = visao;
  if (!principal) return null;
  const comFotos = principal.valores.some((v) => v.foto);
  return (
    <ul aria-label={principal.nome} className="border-t-2 border-marinho">
      {principal.valores.map((p) => {
        const chave = chaveCelula(p.id, null);
        const destacada = refDestacada !== null && p.ref === refDestacada;
        const detalhes = [p.medida, p.ref ? `Ref. ${p.ref}` : null].filter(Boolean).join(' · ');
        return (
          <li
            key={p.id}
            aria-current={destacada ? 'true' : undefined}
            className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 ${destacada ? 'bg-amarelo-claro' : ''}`}
          >
            {comFotos && <Miniatura arquivo={p.foto} />}
            {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
            <span className={`flex-1 ${comFotos ? 'min-w-32' : 'min-w-0'}`}>
              <span className="block text-sm font-bold text-marinho">{p.rotulo}</span>
              {(detalhes || precos) && (
                <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">
                  {detalhes}
                  {precos && (
                    <>
                      {detalhes ? ' · ' : ''}
                      <PrecoUnitario centavos={precoDoValor(principal, p.id, precos)} />
                    </>
                  )}
                </span>
              )}
            </span>
            <div className="ml-auto">
              <ControleQuantidade
                rotulo={p.rotulo}
                valor={quantidades[chave] ?? 0}
                aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
