'use client';

import { useId, useState } from 'react';
import { chaveCelula } from '@/lib/grade/celulas';
import { definirQuantidade, totalDaColuna, type Quantidades } from '@/lib/grade/quantidades';
import { precoDoValor, type PrecosDoProduto } from '@/lib/pedido/valores';
import type { VisaoGrade } from '@/lib/grade/visao';
import { Amostra } from './Amostra';
import { ControleQuantidade } from './ControleQuantidade';
import { Miniatura } from './Miniatura';
import { PrecoUnitario } from './PrecoUnitario';

type Props = {
  visao: VisaoGrade;
  quantidades: Quantidades;
  refDestacada: string | null;
  aoMudar: (quantidades: Quantidades) => void;
  /** Os preços de quem entrou; sem eles (visitante anônimo), a sanfona é a de sempre. */
  precos?: PrecosDoProduto;
};

/** Sanfona da grade com dois eixos (spec §8.5, tela < 900 px): uma faixa por valor secundário. */
export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar, precos }: Props) {
  const id = useId();
  // undefined: o lojista ainda não mexeu em nenhuma faixa. Fica aberta a primeira com itens, ou a primeira de todas.
  const [escolhida, setEscolhida] = useState<string | null | undefined>(undefined);
  const { principal, secundario } = visao;
  if (!principal || !secundario) return null;
  const validas = new Set(visao.celulas);
  const comFotos = principal.valores.some((v) => v.foto);
  const automatica = secundario.valores.find((s) => totalDaColuna(visao, quantidades, s.id) > 0)?.id ?? secundario.valores[0].id;
  const aberta = escolhida === undefined ? automatica : escolhida;

  return (
    <ul aria-label={secundario.nome} className="grid gap-2">
      {secundario.valores.map((s) => {
        const total = totalDaColuna(visao, quantidades, s.id);
        const estaAberta = aberta === s.id;
        const painel = `${id}-faixa-${s.id}`;
        return (
          <li key={s.id} className={`border bg-white/80 ${estaAberta ? 'border-marinho' : 'border-borda'}`}>
            <h3>
              <button
                type="button"
                aria-label={`${s.rotulo}, ${total > 0 ? `${total} un.` : 'sem itens'}`}
                aria-expanded={estaAberta}
                aria-controls={painel}
                onClick={() => setEscolhida(estaAberta ? null : s.id)}
                className="flex min-h-12 w-full items-center gap-3 px-3 text-left"
              >
                <Amostra valor={s} eixo={secundario} className="size-4 shrink-0" />
                <span className="min-w-0 flex-1 text-sm font-bold uppercase text-marinho [font-stretch:80%]">{s.rotulo}</span>
                <span className={`font-mono text-xs uppercase ${total > 0 ? 'font-semibold text-marinho' : 'text-cinza'}`}>
                  {total > 0 ? `${total} un.` : '—'}
                </span>
                <span aria-hidden="true" className="text-marinho">
                  {estaAberta ? '▴' : '▾'}
                </span>
              </button>
            </h3>
            {/* Mexer dentro da faixa fixa a escolha: ela não fecha sozinha se o total dela voltar a zero. */}
            <div id={painel} hidden={!estaAberta} onFocus={() => setEscolhida(s.id)} onClick={() => setEscolhida(s.id)}>
              <ul className="border-t border-borda">
                {principal.valores.map((p) => {
                  const chave = chaveCelula(p.id, s.id);
                  const disponivel = validas.has(chave);
                  const destacada = refDestacada !== null && p.ref === refDestacada;
                  return (
                    <li
                      key={p.id}
                      aria-current={destacada ? 'true' : undefined}
                      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3 py-1.5 last:border-b-0 ${
                        destacada ? 'bg-amarelo-claro' : disponivel ? '' : 'hachura'
                      }`}
                    >
                      {comFotos && <Miniatura arquivo={p.foto} />}
                      {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
                      <span className={`flex-1 ${comFotos ? 'min-w-32' : 'min-w-0'}`}>
                        <span className={`block text-sm font-bold ${disponivel ? 'text-marinho' : 'text-cinza'}`}>{p.rotulo}</span>
                        {(p.medida || precos) && (
                          <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">
                            {p.medida}
                            {precos && (
                              <>
                                {p.medida ? ' · ' : ''}
                                <PrecoUnitario centavos={precoDoValor(principal, p.id, precos)} />
                              </>
                            )}
                          </span>
                        )}
                      </span>
                      <div className="ml-auto">
                        {disponivel ? (
                          <ControleQuantidade
                            rotulo={`${p.rotulo}, ${s.rotulo}`}
                            valor={quantidades[chave] ?? 0}
                            aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
                          />
                        ) : (
                          <span className="font-mono text-xs uppercase text-cinza">indisponível</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
