'use client';

import type { Cor, Grade } from '@/lib/conteudo/esquemas';
import { rotuloValor } from '@/lib/grade/resumo';
import { alternarIndisponivel, estaDisponivel } from '@/lib/painel/grade-editor';

type Props = { grade: Grade; cores: Cor[]; mudar: (transformar: (grade: Grade) => Grade) => void };

/**
 * Passo 4 do montador (spec §9.3): a matriz do eixo principal (linhas) pelo secundário (colunas), em que um clique alterna
 * a célula entre disponível e indisponível. As indisponíveis ficam hachuradas, como na grade do lojista (spec §8.5).
 */
export function MatrizDeDisponibilidade({ grade, cores, mudar }: Props) {
  const { principal, secundario } = grade;
  if (!principal || !secundario) return null;
  if (principal.valores.length === 0 || secundario.valores.length === 0) {
    return <p className="text-sm text-cinza">Cadastre valores nos dois eixos para marcar as combinações que não existem.</p>;
  }
  return (
    <div>
      <p className="text-sm text-cinza">Toque numa célula para marcar a combinação como indisponível (ela some da grade do lojista). Toque de novo para voltar.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <td className="p-1" />
              {secundario.valores.map((coluna) => (
                <th key={coluna.id} scope="col" className="min-w-11 p-1 text-center font-mono font-semibold uppercase text-marinho">
                  {rotuloValor(secundario, coluna, cores)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {principal.valores.map((linha) => (
              <tr key={linha.id}>
                <th scope="row" className="whitespace-nowrap p-1 pr-3 text-left font-mono font-semibold uppercase text-marinho">
                  {rotuloValor(principal, linha, cores)}
                </th>
                {secundario.valores.map((coluna) => {
                  const disponivel = estaDisponivel(grade, linha.id, coluna.id);
                  const nome = `${rotuloValor(principal, linha, cores)}, ${rotuloValor(secundario, coluna, cores)}`;
                  return (
                    <td key={coluna.id} className="p-0.5">
                      <button
                        type="button"
                        aria-pressed={!disponivel}
                        aria-label={`${nome}: ${disponivel ? 'disponível' : 'indisponível'}`}
                        onClick={() => mudar((g) => alternarIndisponivel(g, linha.id, coluna.id))}
                        className={`grid min-h-11 min-w-11 place-items-center border border-borda font-mono text-sm ${disponivel ? 'bg-white text-marinho' : 'hachura bg-concreto text-cinza'}`}
                      >
                        <span aria-hidden="true">{disponivel ? '✓' : '✕'}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
