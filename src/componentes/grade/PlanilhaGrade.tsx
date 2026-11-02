'use client';

import { useRef, type KeyboardEvent } from 'react';
import { chaveCelula } from '@/lib/grade/celulas';
import { moverNaPlanilha, type Direcao } from '@/lib/grade/navegacao';
import { definirQuantidade, lerQuantidade, totalDaColuna, totalDaLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
import { precoDoValor, textoDoTotal, valorDaGrade, type PrecosDoProduto } from '@/lib/pedido/valores';
import { reaisComSimbolo } from '@/lib/texto/reais';
import type { VisaoGrade } from '@/lib/grade/visao';
import { Amostra } from './Amostra';
import { Miniatura } from './Miniatura';
import { selecionarAoFocar } from './selecionar';

type Props = {
  visao: VisaoGrade;
  quantidades: Quantidades;
  refDestacada: string | null;
  aoMudar: (quantidades: Quantidades) => void;
  /** A última célula focada: é a que "Preencher linha" copia. */
  aoSelecionar: (chave: string) => void;
  /** Os preços de quem entrou: acrescentam as colunas "Preço un." e "Valor". Sem eles, a planilha é a de sempre. */
  precos?: PrecosDoProduto;
};

const TECLAS: Partial<Record<string, Direcao>> = {
  ArrowUp: 'cima',
  ArrowDown: 'baixo',
  ArrowLeft: 'esquerda',
  ArrowRight: 'direita',
  Enter: 'baixo',
};

/** O foco rola a página só até a borda da tela: as margens de rolagem (cabeçalho e barra de total fixos) evitam que a célula fique escondida. */
const FIXA = 'sticky left-0 z-10';

/** Planilha da grade com dois eixos (spec §8.5, tela ≥ 900 px): valores principais × secundários. */
export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSelecionar, precos }: Props) {
  const tabela = useRef<HTMLTableElement>(null);
  const { principal, secundario } = visao;
  if (!principal || !secundario) return null;
  const validas = new Set(visao.celulas);
  const temMedida = principal.valores.some((v) => v.medida);
  const comFotos = principal.valores.some((v) => v.foto);

  function focar(chave: string) {
    tabela.current?.querySelector<HTMLInputElement>(`input[data-chave="${chave}"]`)?.focus();
  }

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>, chave: string) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const direcao = TECLAS[e.key];
    if (direcao) {
      e.preventDefault();
      const proxima = moverNaPlanilha(visao, chave, direcao);
      if (proxima) focar(proxima);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      aoMudar(definirQuantidade(quantidades, chave, 0));
    }
  }

  return (
    <div className="overflow-x-auto">
      <table
        ref={tabela}
        aria-label={`Planilha: ${principal.nome} × ${secundario.nome}`}
        className="w-full border-collapse border-t-2 border-marinho font-mono text-xs"
      >
        <thead>
          <tr className="border-b-2 border-marinho text-[10px] uppercase text-cinza">
            <th scope="col" className={`${FIXA} bg-marinho px-2 py-2 text-left font-semibold text-white`}>
              {principal.nome}
            </th>
            {temMedida && (
              <th scope="col" className="px-2 py-2 text-left font-normal">
                Medida
              </th>
            )}
            {precos && (
              <th scope="col" className="px-2 py-2 text-right font-normal">
                Preço un.
              </th>
            )}
            {secundario.valores.map((s) => (
              <th key={s.id} scope="col" className="px-1 py-2 font-normal">
                <span className="flex flex-col items-center gap-1">
                  <Amostra valor={s} eixo={secundario} className="size-3.5" />
                  {s.rotulo}
                </span>
              </th>
            ))}
            <th scope="col" className="px-2 py-2 text-right font-normal">
              Total
            </th>
            {precos && (
              <th scope="col" className="px-2 py-2 text-right font-normal">
                Valor
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {principal.valores.map((p) => {
            const destacada = refDestacada !== null && p.ref === refDestacada;
            const totalLinha = totalDaLinha(visao, quantidades, p.id);
            const unitario = precos ? precoDoValor(principal, p.id, precos) : null;
            return (
              <tr
                key={p.id}
                aria-current={destacada ? 'true' : undefined}
                className={`border-b border-borda ${destacada ? 'bg-amarelo-claro' : ''}`}
              >
                <th scope="row" className={`${FIXA} px-2 text-left font-semibold text-marinho ${destacada ? 'bg-amarelo-claro' : 'bg-papel'}`}>
                  {comFotos ? (
                    <span className="flex items-center gap-2">
                      <Miniatura arquivo={p.foto} tamanho="size-8" />
                      {p.rotulo}
                    </span>
                  ) : (
                    p.rotulo
                  )}
                </th>
                {temMedida && <td className="whitespace-nowrap px-2 text-cinza">{p.medida ?? '—'}</td>}
                {precos && <td className="whitespace-nowrap px-2 text-right text-marinho">{unitario === null ? 'sob consulta' : reaisComSimbolo(unitario)}</td>}
                {secundario.valores.map((s) => {
                  const chave = chaveCelula(p.id, s.id);
                  if (!validas.has(chave)) {
                    return (
                      <td key={s.id} className="hachura border-l border-borda">
                        <span className="sr-only">indisponível</span>
                      </td>
                    );
                  }
                  const n = quantidades[chave] ?? 0;
                  return (
                    <td key={s.id} className="border-l border-borda p-0">
                      <input
                        data-chave={chave}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label={`${p.rotulo}, ${s.rotulo}`}
                        value={n > 0 ? String(n) : ''}
                        placeholder="–"
                        onChange={(e) => aoMudar(definirQuantidade(quantidades, chave, lerQuantidade(e.target.value)))}
                        onKeyDown={(e) => aoTeclar(e, chave)}
                        onFocus={(e) => {
                          selecionarAoFocar.onFocus(e);
                          aoSelecionar(chave);
                        }}
                        onMouseUp={selecionarAoFocar.onMouseUp}
                        onBlur={selecionarAoFocar.onBlur}
                        className={`block h-9 w-full min-w-14 scroll-mt-20 scroll-mb-32 text-center placeholder:text-cinza ${
                          n > 0 ? 'bg-amarelo-claro font-semibold text-marinho' : 'bg-white/70'
                        }`}
                      />
                    </td>
                  );
                })}
                <td className="px-2 text-right font-semibold text-marinho">{totalLinha > 0 ? totalLinha : ''}</td>
                {precos && (
                  <td className="whitespace-nowrap px-2 text-right font-semibold text-marinho">
                    {totalLinha > 0 ? (unitario === null ? 'sob consulta' : reaisComSimbolo(unitario * totalLinha)) : ''}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-marinho font-semibold">
            <th scope="row" className={`${FIXA} bg-marinho px-2 py-2 text-left text-white`}>
              Total
            </th>
            {temMedida && <td />}
            {precos && <td />}
            {secundario.valores.map((s) => {
              const totalColuna = totalDaColuna(visao, quantidades, s.id);
              return (
                <td key={s.id} className="py-2 text-center text-marinho">
                  {totalColuna > 0 ? totalColuna : ''}
                </td>
              );
            })}
            <td className="px-2 py-2 text-right font-semibold text-marinho">{totalDe(quantidades)}</td>
            {precos && (
              <td className="whitespace-nowrap px-2 py-2 text-right text-xs text-marinho">
                {totalDe(quantidades) > 0 ? textoDoTotal(valorDaGrade(visao, quantidades, precos)) : ''}
              </td>
            )}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
