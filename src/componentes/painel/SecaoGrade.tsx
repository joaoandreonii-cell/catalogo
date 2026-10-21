'use client';

import { useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Grade } from '@/lib/conteudo/esquemas';
import { definirForma, formaDaGrade, lembretesDaGrade, perdaAoMudarForma, soltarFotosSemVariante, type FormaDaGrade } from '@/lib/painel/grade-editor';
import { plural } from '@/lib/texto/plural';
import { AVISO, CARTAO, TITULO_DE_SECAO } from './classes';
import { EditorDeEixo } from './EditorDeEixo';
import { MatrizDeDisponibilidade } from './MatrizDeDisponibilidade';
import type { PropsDaSecao } from './SecaoBasico';

const FORMAS: { forma: FormaDaGrade; titulo: string; ajuda: string }[] = [
  { forma: 'sem', titulo: 'Sem variação', ajuda: 'Um produto só, o lojista escolhe a quantidade.' },
  { forma: 'um', titulo: 'Um eixo', ajuda: 'Uma lista de variações, por exemplo só os tamanhos.' },
  { forma: 'dois', titulo: 'Dois eixos', ajuda: 'Uma tabela de variações, por exemplo tamanho × cor.' },
];

/** Seção "Grade" (spec §9.3): o montador em 4 passos, forma, eixo principal, eixo secundário e a matriz de disponibilidade. */
export function SecaoGrade({ produto, conteudo, alterar }: PropsDaSecao) {
  const grade = produto.grade;
  const forma = formaDaGrade(grade);
  const [pendente, setPendente] = useState<FormaDaGrade | null>(null);
  // A foto ligada a um valor que sai da grade volta a ser do produto todo (spec da 7b, §3.1).
  const mudar = (transformar: (g: Grade) => Grade) => alterar((p) => soltarFotosSemVariante({ ...p, grade: transformar(p.grade) }));
  const lembretes = lembretesDaGrade(grade);

  function escolher(nova: FormaDaGrade) {
    if (nova === forma) return;
    if (perdaAoMudarForma(grade, nova) > 0) return setPendente(nova);
    mudar((g) => definirForma(g, nova));
  }

  return (
    <section id="campo-grade" aria-labelledby="titulo-grade" className={CARTAO}>
      <h2 id="titulo-grade" className={TITULO_DE_SECAO}>
        Grade
      </h2>
      <p className="mt-1 text-sm text-cinza">A grade é a tabela de variações que o lojista preenche com quantidades.</p>

      <fieldset className="mt-4">
        <legend className="font-bold text-marinho">1. Forma da grade</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {FORMAS.map((f) => (
            <label key={f.forma} className={`flex min-h-11 cursor-pointer items-start gap-3 border-2 p-3 text-sm ${forma === f.forma ? 'border-marinho bg-white' : 'border-borda'}`}>
              <input type="radio" name="forma-da-grade" checked={forma === f.forma} onChange={() => escolher(f.forma)} className="mt-0.5 size-5 shrink-0 accent-marinho" />
              <span>
                <strong className="block">{f.titulo}</strong>
                <span className="text-cinza">{f.ajuda}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {grade.principal && (
        <section aria-labelledby="titulo-eixo-principal" className="mt-6 border-t border-borda pt-4">
          <h3 id="titulo-eixo-principal" className="font-bold text-marinho">
            2. Eixo principal (as linhas da tabela)
          </h3>
          <div className="mt-3">
            <EditorDeEixo nome="principal" grade={grade} eixo={grade.principal} cores={conteudo.cores} mudar={mudar} />
          </div>
        </section>
      )}

      {grade.secundario && (
        <section aria-labelledby="titulo-eixo-secundario" className="mt-6 border-t border-borda pt-4">
          <h3 id="titulo-eixo-secundario" className="font-bold text-marinho">
            3. Eixo secundário (as colunas da tabela)
          </h3>
          <div className="mt-3">
            <EditorDeEixo nome="secundario" grade={grade} eixo={grade.secundario} cores={conteudo.cores} mudar={mudar} />
          </div>
        </section>
      )}

      {forma === 'dois' && (
        <section aria-labelledby="titulo-matriz" className="mt-6 border-t border-borda pt-4">
          <h3 id="titulo-matriz" className="font-bold text-marinho">
            4. Combinações que não existem
          </h3>
          <div className="mt-3">
            <MatrizDeDisponibilidade grade={grade} cores={conteudo.cores} mudar={mudar} />
          </div>
        </section>
      )}

      {lembretes.length > 0 && (
        // A região ao vivo fica em volta da lista: com o `role` na própria `ul`, ela deixa de ser lista e os itens ficam soltos.
        <div role="status" className={`${AVISO} mt-6`}>
          <ul className="grid list-disc gap-1 pl-4">
            {lembretes.map((lembrete) => (
              <li key={lembrete}>{lembrete}</li>
            ))}
          </ul>
        </div>
      )}

      <DialogoConfirmacao
        aberto={pendente !== null}
        titulo="Mudar a forma da grade?"
        confirmar="Mudar e apagar"
        aoConfirmar={() => {
          if (pendente) mudar((g) => definirForma(g, pendente));
          setPendente(null);
        }}
        aoFechar={() => setPendente(null)}
      >
        {pendente && (
          <p>
            Esta mudança apaga {perdaAoMudarForma(grade, pendente)} {plural(perdaAoMudarForma(grade, pendente), 'item', 'itens')} da grade (valores e combinações indisponíveis). Dá para
            desfazer descartando o rascunho, se você ainda não o publicou.
          </p>
        )}
      </DialogoConfirmacao>
    </section>
  );
}
