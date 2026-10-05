'use client';

import { useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Cor, Eixo, Grade } from '@/lib/conteudo/esquemas';
import {
  adicionarValorDeTexto,
  alternarCor,
  colarLista,
  definirCamposDoValor,
  definirNomeDoEixo,
  definirTipoDoEixo,
  moverValor,
  removerValor,
  type NomeDoEixo,
  type TipoDoEixo,
} from '@/lib/painel/grade-editor';
import { rotuloValor } from '@/lib/grade/resumo';
import { BotaoDeOrdem } from './BotaoDeOrdem';
import { BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, ROTULO } from './classes';
import { useChavesEstaveis } from './useChavesEstaveis';

type Props = {
  nome: NomeDoEixo;
  /** A grade inteira (o eixo é o `nome` dela): precisa para contar quantos valores a lista colada cria. */
  grade: Grade;
  eixo: Eixo;
  cores: Cor[];
  /** Muda a grade do produto: recebe a função que a transforma. */
  mudar: (transformar: (grade: Grade) => Grade) => void;
};

const TITULO: Record<NomeDoEixo, string> = { principal: 'principal', secundario: 'secundário' };

/** Um eixo da grade (passos 2 e 3 do montador, spec §9.3): nome, tipo e valores, com medida e referência só no eixo principal. */
export function EditorDeEixo({ nome, grade, eixo, cores, mudar }: Props) {
  const titulo = TITULO[nome];
  const comMedidaERef = nome === 'principal';
  const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(eixo.valores.length);
  const [novo, setNovo] = useState('');
  const [lista, setLista] = useState('');
  const [tipoPendente, setTipoPendente] = useState<TipoDoEixo | null>(null);

  function adicionar(evento: FormEvent) {
    evento.preventDefault();
    if (novo.trim() === '') return;
    mudar((g) => adicionarValorDeTexto(g, nome, novo));
    aoAdicionar();
    setNovo('');
  }

  function colar() {
    const criados = (colarLista(grade, nome, lista)[nome]?.valores.length ?? 0) - eixo.valores.length;
    mudar((g) => colarLista(g, nome, lista));
    for (let i = 0; i < criados; i += 1) aoAdicionar();
    setLista('');
  }

  function trocarTipo(tipo: TipoDoEixo) {
    if (tipo === eixo.tipo) return;
    if (eixo.valores.length > 0) return setTipoPendente(tipo);
    mudar((g) => definirTipoDoEixo(g, nome, tipo));
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`eixo-${nome}-nome`} className={ROTULO}>
            Nome do eixo {titulo}
          </label>
          <input id={`eixo-${nome}-nome`} value={eixo.nome} onChange={(e) => mudar((g) => definirNomeDoEixo(g, nome, e.target.value))} placeholder={nome === 'principal' ? 'Ex.: Tamanho' : 'Ex.: Cor'} className={CAMPO} />
        </div>
        <div>
          <label htmlFor={`eixo-${nome}-tipo`} className={ROTULO}>
            Tipo do eixo {titulo}
          </label>
          <select id={`eixo-${nome}-tipo`} value={eixo.tipo} onChange={(e) => trocarTipo(e.target.value as TipoDoEixo)} className={CAMPO}>
            <option value="texto">Texto (tamanhos, modelos…)</option>
            <option value="cor">Cor (da paleta)</option>
          </select>
        </div>
      </div>

      {eixo.tipo === 'cor' && (
        <fieldset>
          <legend className={ROTULO}>Cores do eixo {titulo} (da paleta)</legend>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {cores.map((cor, posicao) => {
              const indice = eixo.valores.findIndex((v) => v.id === cor.id);
              return (
                <li key={cor.id}>
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      // No eixo de cores não há campo de valor novo: com a lista vazia, o foco vai para a primeira caixa.
                      ref={posicao === 0 ? refSeVazia : undefined}
                      type="checkbox"
                      checked={indice >= 0}
                      onChange={() => {
                        const marcada = indice >= 0;
                        mudar((g) => alternarCor(g, nome, cor.id));
                        // A caixa continua na tela: o foco fica nela.
                        if (marcada) aoRemover(indice, false);
                        else aoAdicionar();
                      }}
                      className="size-5 accent-marinho"
                    />
                    <span aria-hidden="true" className="size-5 shrink-0 ring-1 ring-black/15" style={{ backgroundColor: cor.hex }} />
                    {cor.nome}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {eixo.valores.length === 0 ? (
        <p className="text-sm text-cinza">Nenhum valor ainda.</p>
      ) : (
        <ul className="grid gap-3">
          {eixo.valores.map((valor, i) => {
            const chave = chaves[i];
            return (
              <li key={chave} className="grid gap-2 border-t border-borda pt-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-start">
                <div>
                  {eixo.tipo === 'texto' ? (
                    <>
                      <label htmlFor={`valor-${chave}-rotulo`} className={ROTULO}>
                        Rótulo do valor {i + 1} do eixo {titulo}
                      </label>
                      <input id={`valor-${chave}-rotulo`} value={valor.rotulo ?? ''} onChange={(e) => mudar((g) => definirCamposDoValor(g, nome, i, { rotulo: e.target.value }))} className={CAMPO} />
                    </>
                  ) : (
                    <>
                      <span className={ROTULO}>Valor {i + 1} do eixo {titulo}</span>
                      <p className="mt-1 flex min-h-11 items-center gap-2 text-sm font-semibold">
                        <span aria-hidden="true" className="size-5 ring-1 ring-black/15" style={{ backgroundColor: cores.find((c) => c.id === valor.id)?.hex ?? 'transparent' }} />
                        {rotuloValor(eixo, valor, cores)}
                      </p>
                    </>
                  )}
                </div>
                {comMedidaERef ? (
                  <>
                    <div>
                      <label htmlFor={`valor-${chave}-medida`} className={ROTULO}>
                        Medida do valor {i + 1}
                      </label>
                      <input id={`valor-${chave}-medida`} value={valor.medida ?? ''} onChange={(e) => mudar((g) => definirCamposDoValor(g, nome, i, { medida: e.target.value }))} placeholder="Ex.: 1,5 × 33 cm" className={CAMPO} />
                    </div>
                    <div>
                      <label htmlFor={`valor-${chave}-ref`} className={ROTULO}>
                        REF do valor {i + 1}
                      </label>
                      <input id={`valor-${chave}-ref`} value={valor.ref ?? ''} onChange={(e) => mudar((g) => definirCamposDoValor(g, nome, i, { ref: e.target.value }))} inputMode="numeric" className={`${CAMPO} font-mono`} />
                    </div>
                  </>
                ) : (
                  <span className="hidden sm:col-span-2 sm:block" />
                )}
                <div className="flex gap-2 sm:mt-5">
                  <BotaoDeOrdem
                    sentido="subir"
                    rotulo={`Subir o valor ${i + 1} do eixo ${titulo}`}
                    naPonta={i === 0}
                    aoClicar={() => {
                      mudar((g) => moverValor(g, nome, i, -1));
                      aoMover(i, -1);
                    }}
                  />
                  <BotaoDeOrdem
                    sentido="descer"
                    rotulo={`Descer o valor ${i + 1} do eixo ${titulo}`}
                    naPonta={i === eixo.valores.length - 1}
                    aoClicar={() => {
                      mudar((g) => moverValor(g, nome, i, 1));
                      aoMover(i, 1);
                    }}
                  />
                  <button
                    type="button"
                    ref={refDoRemover(chave)}
                    aria-label={`Remover o valor ${i + 1} do eixo ${titulo}`}
                    onClick={() => {
                      mudar((g) => removerValor(g, nome, i));
                      aoRemover(i);
                    }}
                    className={`${BOTAO_PERIGO} px-3`}
                  >
                    Remover
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {eixo.tipo === 'texto' && (
        <div className="grid gap-4 border-t border-borda pt-4">
          <form onSubmit={adicionar} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor={`eixo-${nome}-novo`} className={ROTULO}>
                Novo valor do eixo {titulo}
              </label>
              <input ref={refSeVazia} id={`eixo-${nome}-novo`} value={novo} onChange={(e) => setNovo(e.target.value)} className={CAMPO} />
            </div>
            <button type="submit" className={BOTAO_SECUNDARIO}>
              Adicionar valor
            </button>
          </form>
          <div>
            <label htmlFor={`eixo-${nome}-lista`} className={ROTULO}>
              Colar lista de valores do eixo {titulo} (separe por vírgula ou por linha)
            </label>
            <textarea id={`eixo-${nome}-lista`} rows={2} value={lista} onChange={(e) => setLista(e.target.value)} placeholder="Ex.: Nº 02, Nº 03, Nº 04" className={`${CAMPO} py-2`} />
            <button type="button" disabled={lista.trim() === ''} onClick={colar} className={`${BOTAO_SECUNDARIO} mt-2`}>
              Criar valores da lista
            </button>
          </div>
        </div>
      )}

      <DialogoConfirmacao
        aberto={tipoPendente !== null}
        titulo="Trocar o tipo do eixo?"
        confirmar="Trocar e apagar os valores"
        aoConfirmar={() => {
          if (tipoPendente) mudar((g) => definirTipoDoEixo(g, nome, tipoPendente));
          setTipoPendente(null);
        }}
        aoFechar={() => setTipoPendente(null)}
      >
        <p>
          Trocar entre texto e cor apaga os {eixo.valores.length} valores deste eixo e as combinações indisponíveis que usam esses valores. Dá para recomeçar
          em seguida.
        </p>
      </DialogoConfirmacao>
    </div>
  );
}
