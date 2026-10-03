'use client';

import { useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Categoria, Conteudo, Linha } from '@/lib/conteudo/esquemas';
import { comItem } from '@/lib/painel/listas';
import { categoriasDaLinha, excluirCategoria, linhasEmOrdem, mudarLinhaDaCategoria, moverCategoria, novaCategoria, produtosNaCategoria } from '@/lib/painel/estrutura';
import { editarGlobal } from '@/lib/painel/globais';
import { plural } from '@/lib/texto/plural';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_PRIMARIO, CAMPO, ROTULO } from './classes';
import { useCentral } from './ProvedorDoPainel';

type Props = { linha: Linha; conteudo: Conteudo };

/** As categorias de uma linha (spec §9.2): criar, renomear, ordenar, excluir (só vazia) e trocar de linha (só vazia). */
export function CategoriasDaLinha({ linha, conteudo }: Props) {
  const central = useCentral();
  const [nova, setNova] = useState('');
  const [excluindo, setExcluindo] = useState<Categoria | null>(null);
  const categorias = categoriasDaLinha(conteudo, linha.id);
  const outrasLinhas = linhasEmOrdem(conteudo);

  const mudar = (mudarLista: (categorias: Categoria[], conteudo: Conteudo) => Categoria[]) => central?.editar(editarGlobal('categorias', mudarLista));

  function criar(evento: FormEvent) {
    evento.preventDefault();
    if (nova.trim() === '') return;
    mudar((lista, c) => [...lista, novaCategoria(c, { nome: nova, linha: linha.id })]);
    setNova('');
  }

  return (
    <div className="mt-5 border-t border-borda pt-4">
      <h3 className="font-mono text-xs font-semibold uppercase text-marinho">Categorias da {linha.nome}</h3>
      {categorias.length === 0 && <p className="mt-2 text-sm text-cinza">Nenhuma categoria nesta linha ainda.</p>}
      <ul className="mt-2 grid gap-3">
        {categorias.map((categoria, i) => {
          const quantos = produtosNaCategoria(conteudo, categoria.id);
          const vazio = categoria.nome.trim() === '';
          return (
            <li key={categoria.id} className="grid gap-2 border border-borda bg-white p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor={`categoria-${categoria.id}-nome`} className={ROTULO}>
                    Nome da categoria
                  </label>
                  <input
                    id={`categoria-${categoria.id}-nome`}
                    value={categoria.nome}
                    onChange={(e) => mudar((lista) => comItem(lista, lista.findIndex((c) => c.id === categoria.id), { ...categoria, nome: e.target.value }))}
                    aria-invalid={vazio ? true : undefined}
                    aria-describedby={vazio ? `categoria-${categoria.id}-erro` : undefined}
                    className={CAMPO}
                  />
                  {vazio && (
                    <p id={`categoria-${categoria.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
                      O nome é obrigatório.
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor={`categoria-${categoria.id}-linha`} className={ROTULO}>
                    Linha de {categoria.nome || categoria.id}
                  </label>
                  <select
                    id={`categoria-${categoria.id}-linha`}
                    value={categoria.linha}
                    disabled={quantos > 0}
                    aria-describedby={`categoria-${categoria.id}-situacao`}
                    onChange={(e) => mudar((_, c) => mudarLinhaDaCategoria(c, categoria.id, e.target.value))}
                    className={CAMPO}
                  >
                    {outrasLinhas.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <p id={`categoria-${categoria.id}-situacao`} className="font-mono text-[11px] uppercase text-cinza sm:col-span-2">
                  Id: {categoria.id} (não muda) ·{' '}
                  {quantos === 0
                    ? 'Nenhum produto'
                    : `${quantos} ${plural(quantos, 'produto', 'produtos')}: para trocar a linha ou excluir, mova ${quantos === 1 ? 'o produto' : 'os produtos'} para outra categoria antes`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-label={`Subir a categoria ${categoria.nome || categoria.id}`} disabled={i === 0} onClick={() => mudar((lista) => moverCategoria(lista, categoria.id, -1))} className={BOTAO_ICONE}>
                  <span aria-hidden="true">↑</span>
                </button>
                <button
                  type="button"
                  aria-label={`Descer a categoria ${categoria.nome || categoria.id}`}
                  disabled={i === categorias.length - 1}
                  onClick={() => mudar((lista) => moverCategoria(lista, categoria.id, 1))}
                  className={BOTAO_ICONE}
                >
                  <span aria-hidden="true">↓</span>
                </button>
                <button type="button" aria-label={`Excluir a categoria ${categoria.nome || categoria.id}`} disabled={quantos > 0} onClick={() => setExcluindo(categoria)} className={`${BOTAO_PERIGO} px-3`}>
                  Excluir
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <form onSubmit={criar} className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <label htmlFor={`${linha.id}-nova-categoria`} className={ROTULO}>
            Nova categoria da {linha.nome}
          </label>
          <input id={`${linha.id}-nova-categoria`} value={nova} onChange={(e) => setNova(e.target.value)} className={CAMPO} />
        </div>
        <button type="submit" disabled={nova.trim() === ''} className={BOTAO_PRIMARIO}>
          Adicionar categoria
        </button>
      </form>

      <DialogoConfirmacao
        aberto={excluindo !== null}
        titulo={excluindo ? `Excluir a categoria "${excluindo.nome || excluindo.id}"?` : 'Excluir categoria'}
        confirmar="Excluir categoria"
        aoConfirmar={() => {
          if (excluindo) mudar((_, c) => excluirCategoria(c, excluindo.id));
          setExcluindo(null);
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>Ela não tem produtos. A categoria sai do site na próxima publicação; até lá, descartar o rascunho a traz de volta.</p>
      </DialogoConfirmacao>
    </div>
  );
}
