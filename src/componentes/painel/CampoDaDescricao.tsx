'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Descricao } from '@/componentes/produto/Descricao';
import { alternarMarca, alternarPrefixo, type Edicao, type Selecao } from '@/lib/painel/formatacao';
import { MARCA_ITEM, MARCA_SUBTITULO } from '@/lib/texto/descricao';
import { BOTAO_SECUNDARIO, CAMPO, ROTULO } from './classes';

type Props = { valor: string; aoMudar: (texto: string) => void };

/** O "I" é estreito: sem a largura mínima ele ficava com 40 px, abaixo dos 44 px de alvo de toque. */
const BOTAO = `${BOTAO_SECUNDARIO} min-w-11`;

/**
 * A descrição no painel (spec da 7b, §3.3): a caixa de texto com os botões B, I, Subtítulo e Lista (selecionar e clicar;
 * clicar de novo tira) e, logo abaixo, "Como vai ficar no site". Sem editor visual: as marcas ficam no próprio texto.
 */
export function CampoDaDescricao({ valor, aoMudar }: Props) {
  const caixa = useRef<HTMLTextAreaElement>(null);
  const [selecao, setSelecao] = useState<Selecao | null>(null);

  // Depois que o texto novo chega à caixa, a seleção volta para o lugar certo.
  useLayoutEffect(() => {
    if (!selecao || !caixa.current) return;
    caixa.current.focus();
    caixa.current.setSelectionRange(selecao.inicio, selecao.fim);
    setSelecao(null);
  }, [selecao]);

  function aplicar(editar: (texto: string, selecao: Selecao) => Edicao) {
    const elemento = caixa.current;
    if (!elemento) return;
    const edicao = editar(elemento.value, { inicio: elemento.selectionStart, fim: elemento.selectionEnd });
    if (edicao.texto !== elemento.value) aoMudar(edicao.texto);
    setSelecao(edicao.selecao);
  }

  return (
    <div>
      <label htmlFor="campo-descricao" className={ROTULO}>
        Descrição
      </label>
      <div role="group" aria-label="Formatação da descrição" className="mt-1 flex flex-wrap gap-1">
        <button type="button" aria-label="B (negrito)"onClick={() => aplicar((t, s) => alternarMarca(t, s, '**'))} className={BOTAO}>
          <strong>B</strong>
        </button>
        <button type="button" aria-label="I (itálico)"onClick={() => aplicar((t, s) => alternarMarca(t, s, '*'))} className={BOTAO}>
          <em>I</em>
        </button>
        <button type="button" onClick={() => aplicar((t, s) => alternarPrefixo(t, s, MARCA_SUBTITULO))} className={BOTAO}>
          Subtítulo
        </button>
        <button type="button" onClick={() => aplicar((t, s) => alternarPrefixo(t, s, MARCA_ITEM))} className={BOTAO}>
          Lista
        </button>
      </div>
      <textarea
        ref={caixa}
        id="campo-descricao"
        rows={10}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        aria-describedby="ajuda-descricao"
        className={`${CAMPO} py-2`}
      />
      <p id="ajuda-descricao" className="mt-1 text-xs text-cinza">
        Selecione o texto e clique num botão; clique de novo para tirar. Uma linha em branco separa os parágrafos.
      </p>
      <section aria-labelledby="titulo-descricao-no-site" className="mt-3 border-t border-borda pt-3">
        <h3 id="titulo-descricao-no-site" className={ROTULO}>
          Como vai ficar no site
        </h3>
        <div className="mt-2 bg-white/70 p-3">
          <Descricao texto={valor} nivelDoSubtitulo={4} />
        </div>
      </section>
    </div>
  );
}
