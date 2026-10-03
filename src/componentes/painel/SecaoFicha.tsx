'use client';

import { comItem, semItem, trocar } from '@/lib/painel/listas';
import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
import { usaPaginaInteira } from '@/lib/pdf/paginacao';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { Contador } from './Contador';
import type { PropsDaSecao } from './SecaoBasico';
import { useChavesEstaveis } from './useChavesEstaveis';

/** Seção "Ficha técnica" (spec §9.3): pares rótulo/valor que se adicionam, removem e reordenam. */
export function SecaoFicha({ produto, alterar }: PropsDaSecao) {
  const { chaves, aoAdicionar, aoRemover, aoMover } = useChavesEstaveis(produto.ficha.length);
  const limiteDoValor = usaPaginaInteira(produto) ? LIMITES_PDF.valorDaFichaPaginaInteira : LIMITES_PDF.valorDaFicha;

  return (
    <section id="campo-ficha" aria-labelledby="titulo-ficha" className={CARTAO}>
      <h2 id="titulo-ficha" className={TITULO_DE_SECAO}>
        Ficha técnica
      </h2>
      {produto.ficha.length === 0 && <p className="mt-2 text-sm text-cinza">Nenhum item ainda. Ex.: Material — Couro cromo.</p>}
      <ul className="mt-3 grid gap-4">
        {produto.ficha.map((item, i) => (
          <li key={chaves[i]} className="grid gap-2 border-t border-borda pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-start">
            <div>
              <label htmlFor={`ficha-rotulo-${chaves[i]}`} className={ROTULO}>
                Rótulo do item {i + 1}
              </label>
              <input
                id={`ficha-rotulo-${chaves[i]}`}
                value={item.rotulo}
                onChange={(e) => alterar((p) => ({ ...p, ficha: comItem(p.ficha, i, { ...p.ficha[i], rotulo: e.target.value }) }))}
                className={CAMPO}
              />
            </div>
            <div>
              <label htmlFor={`ficha-valor-${chaves[i]}`} className={ROTULO}>
                Valor do item {i + 1}
              </label>
              <input
                id={`ficha-valor-${chaves[i]}`}
                value={item.valor}
                onChange={(e) => alterar((p) => ({ ...p, ficha: comItem(p.ficha, i, { ...p.ficha[i], valor: e.target.value }) }))}
                aria-describedby={`ficha-contador-${chaves[i]}`}
                className={CAMPO}
              />
              <Contador id={`ficha-contador-${chaves[i]}`} atual={item.valor.length} limite={limiteDoValor} />
            </div>
            <div className="flex gap-2 sm:mt-5">
              <button
                type="button"
                aria-label={`Subir o item ${i + 1} da ficha`}
                disabled={i === 0}
                onClick={() => {
                  alterar((p) => ({ ...p, ficha: trocar(p.ficha, i, -1) }));
                  aoMover(i, -1);
                }}
                className={BOTAO_ICONE}
              >
                <span aria-hidden="true">↑</span>
              </button>
              <button
                type="button"
                aria-label={`Descer o item ${i + 1} da ficha`}
                disabled={i === produto.ficha.length - 1}
                onClick={() => {
                  alterar((p) => ({ ...p, ficha: trocar(p.ficha, i, 1) }));
                  aoMover(i, 1);
                }}
                className={BOTAO_ICONE}
              >
                <span aria-hidden="true">↓</span>
              </button>
              <button
                type="button"
                aria-label={`Remover o item ${i + 1} da ficha`}
                onClick={() => {
                  alterar((p) => ({ ...p, ficha: semItem(p.ficha, i) }));
                  aoRemover(i);
                }}
                className={`${BOTAO_PERIGO} px-3`}
              >
                Remover
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          alterar((p) => ({ ...p, ficha: [...p.ficha, { rotulo: '', valor: '' }] }));
          aoAdicionar();
        }}
        className={`${BOTAO_SECUNDARIO} mt-4`}
      >
        Adicionar item
      </button>
    </section>
  );
}
