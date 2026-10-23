'use client';

import { useEffect, useState } from 'react';
import { Dialogo } from '@/componentes/comum/Dialogo';
import { formatarReais } from '@/lib/precos/dinheiro';
import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco, type Precos } from '@/lib/precos/esquema';
import type { ItemDePreco } from '@/lib/precos/itens';
import { precoDe } from '@/lib/precos/operacoes';
import { lerPercentual, reajustarCentavos } from '@/lib/precos/reajuste';
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, ROTULO } from './classes';

type Props = {
  aberto: boolean;
  precos: Precos;
  /** Na ordem do catálogo: o exemplo é o primeiro item com preço numa categoria marcada. */
  itens: ItemDePreco[];
  aoAplicar: (percentual: number, categorias: CategoriaDePreco[]) => void;
  aoFechar: () => void;
};

/** "Reajustar preços" (spec da fase 8, §6.3): um percentual, em todos os itens com preço das categorias marcadas. Só mexe no rascunho. */
export function DialogoDeReajuste({ aberto, precos, itens, aoAplicar, aoFechar }: Props) {
  const [texto, setTexto] = useState('');
  const [marcadas, setMarcadas] = useState<CategoriaDePreco[]>([...CATEGORIAS_DE_PRECO]);
  useEffect(() => {
    if (!aberto) return;
    setTexto('');
    setMarcadas([...CATEGORIAS_DE_PRECO]);
  }, [aberto]);

  const percentual = lerPercentual(texto);
  const invalido = texto.trim() !== '' && percentual === null;
  const exemplo = itens
    .flatMap((item) => marcadas.map((categoria) => ({ item, categoria, centavos: precoDe(precos, item.produtoId, item.chave, categoria) })))
    .find((e) => e.centavos !== undefined);

  function alternar(categoria: CategoriaDePreco) {
    setMarcadas((atuais) => (atuais.includes(categoria) ? atuais.filter((c) => c !== categoria) : CATEGORIAS_DE_PRECO.filter((c) => c === categoria || atuais.includes(c))));
  }

  return (
    <Dialogo aberto={aberto} titulo="Reajustar preços" aoFechar={aoFechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (percentual !== null && marcadas.length > 0) aoAplicar(percentual, marcadas);
        }}
        className="grid gap-4"
      >
        <fieldset>
          <legend className={ROTULO}>Aplicar em</legend>
          <div className="mt-1 flex flex-wrap gap-4">
            {CATEGORIAS_DE_PRECO.map((categoria) => (
              <label key={categoria} className="inline-flex min-h-11 items-center gap-2 text-base">
                <input type="checkbox" checked={marcadas.includes(categoria)} onChange={() => alternar(categoria)} className="size-5 accent-marinho" />
                {NOME_DA_CATEGORIA[categoria]}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="percentual-do-reajuste" className={ROTULO}>
            Percentual (%)
          </label>
          <input
            id="percentual-do-reajuste"
            inputMode="decimal"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-invalid={invalido ? true : undefined}
            aria-describedby="percentual-do-reajuste-ajuda"
            className={`${CAMPO} max-w-40 font-mono`}
          />
          <p id="percentual-do-reajuste-ajuda" className={`mt-1 text-xs ${invalido ? 'text-erro' : 'text-cinza'}`}>
            {invalido ? 'Use um percentual como 8 ou 7,5, diferente de zero.' : 'Para baixar os preços, use um número negativo (por exemplo, −5).'}
          </p>
        </div>
        {exemplo && percentual !== null && (
          <p className="bg-white px-3 py-2">
            Exemplo: {exemplo.item.produto}
            {exemplo.item.rotulo ? `, ${exemplo.item.rotulo}` : ''}, {NOME_DA_CATEGORIA[exemplo.categoria]}:{' '}
            <strong className="whitespace-nowrap text-marinho">
              R$ {formatarReais(exemplo.centavos!)} → R$ {formatarReais(reajustarCentavos(exemplo.centavos!, percentual))}
            </strong>
          </p>
        )}
        <p className="text-cinza">
          Vale para todos os produtos. O valor é arredondado para o centavo, e os itens sem preço continuam sem preço. Nada é publicado até
          você clicar em Publicar.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={aoFechar} className={BOTAO_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={percentual === null || marcadas.length === 0} className={BOTAO_PRIMARIO}>
            Aplicar reajuste
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
