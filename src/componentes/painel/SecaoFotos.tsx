'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { Foto } from '@/lib/conteudo/esquemas';
import { rotuloValor } from '@/lib/grade/resumo';
import { ErroDeFoto, nomeDaFoto, textoAlternativoInicial, type FotoReduzida } from '@/lib/painel/fotos';
import { reduzirNoNavegador } from '@/lib/painel/fotos-navegador';
import { ligarFotoAVariante } from '@/lib/painel/grade-editor';
import { comItem, semItem, trocar } from '@/lib/painel/listas';
import { definirProduto, guardarFoto, produtoAtual } from '@/lib/painel/rascunho';
import { BotaoDeOrdem } from './BotaoDeOrdem';
import { AVISO, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO, TITULO_DE_SECAO } from './classes';
import { EditorDePontos } from './EditorDePontos';
import { FotoDoPainel } from './FotoDoPainel';
import type { PropsDaSecao } from './SecaoBasico';
import { useCentral, usePainel } from './ProvedorDoPainel';
import { useChavesEstaveis } from './useChavesEstaveis';

type Tarefa = { id: number; nome: string; erro: string | null };
type Props = PropsDaSecao & { reduzir?: (arquivo: Blob) => Promise<FotoReduzida> };

const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';

/**
 * Seção "Fotos" (spec §9.4): escolher, arrastar ou tirar fotos, reduzidas no navegador; ordem, capa e texto alternativo. Com
 * grade, cada foto diz que variante mostra (spec da 7b, §3.1): o site escreve o nome e a REF dela na foto.
 */
export function SecaoFotos({ produto, conteudo, alterar, reduzir = reduzirNoNavegador }: Props) {
  const central = useCentral();
  const eixo = produto.grade.principal;
  const novas = usePainel().rascunho?.fotos ?? {};
  const { chaves, aoAdicionar, aoRemover, aoMover, refDoRemover, refSeVazia } = useChavesEstaveis(produto.fotos.length);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [arrastando, setArrastando] = useState(false);
  const contador = useRef(0);
  const ocupado = tarefas.some((t) => t.erro === null);

  async function receber(arquivos: File[]) {
    for (const arquivo of arquivos) {
      const id = (contador.current += 1);
      setTarefas((t) => [...t, { id, nome: arquivo.name, erro: null }]);
      try {
        const reduzida = await reduzir(arquivo);
        const nome = nomeDaFoto(produto.id);
        // A foto entra no produto (com o texto alternativo de partida) e os bytes entram no rascunho, de uma vez só.
        central?.editar((rascunho, base) => {
          const atual = produtoAtual(base, rascunho, produto.id);
          if (!atual) return rascunho;
          const foto: Foto = { arquivo: nome, alt: textoAlternativoInicial(atual.nome, atual.fotos.length), pontos: [] };
          return definirProduto(guardarFoto(rascunho, nome, reduzida.bytes), base, { ...atual, fotos: [...atual.fotos, foto] });
        });
        aoAdicionar();
        setTarefas((t) => t.filter((x) => x.id !== id));
      } catch (e) {
        const mensagem = e instanceof ErroDeFoto ? e.message : 'Não foi possível preparar esta foto. Tente de novo ou use outra.';
        setTarefas((t) => t.map((x) => (x.id === id ? { ...x, erro: mensagem } : x)));
      }
    }
  }

  function aoEscolher(evento: ChangeEvent<HTMLInputElement>) {
    const escolhidos = [...(evento.target.files ?? [])];
    evento.target.value = '';
    void receber(escolhidos);
  }

  function aoSoltar(evento: DragEvent) {
    evento.preventDefault();
    setArrastando(false);
    void receber([...evento.dataTransfer.files]);
  }

  return (
    <section id="campo-fotos" aria-labelledby="titulo-fotos" className={CARTAO}>
      <h2 id="titulo-fotos" className={TITULO_DE_SECAO}>
        Fotos
      </h2>
      <p className="mt-1 text-sm text-cinza">A primeira foto é a capa. O texto alternativo descreve a foto para quem não consegue vê-la (e é obrigatório).</p>

      {produto.fotos.length === 0 && <p className="mt-3 text-sm text-cinza">Nenhuma foto ainda. O produto precisa de pelo menos uma para ser publicado.</p>}
      <ul className="mt-3 grid gap-4">
        {produto.fotos.map((foto, i) => (
          <li key={chaves[i]} className="grid gap-3 border-t border-borda pt-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-start">
            <FotoDoPainel arquivo={foto.arquivo} alt={foto.alt || `Foto ${i + 1}`} className="size-28" />
            <div className="min-w-0">
              <label htmlFor={`foto-${chaves[i]}-alt`} className={ROTULO}>
                Texto alternativo da foto {i + 1}
              </label>
              <input
                id={`foto-${chaves[i]}-alt`}
                value={foto.alt}
                onChange={(e) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, { ...p.fotos[i], alt: e.target.value }) }))}
                className={CAMPO}
              />
              <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Capa</span>}
                {foto.arquivo in novas && <span className={`${SELO} text-marinho`}>Nova, ainda não publicada</span>}
              </p>
              {eixo && (
                <div className="mt-3">
                  <label htmlFor={`foto-${chaves[i]}-variante`} className={ROTULO}>
                    A foto {i + 1} mostra
                  </label>
                  <select
                    id={`foto-${chaves[i]}-variante`}
                    value={foto.variante ?? ''}
                    onChange={(e) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, ligarFotoAVariante(p.fotos[i], e.target.value)) }))}
                    className={CAMPO}
                  >
                    <option value="">O produto todo</option>
                    {eixo.valores.map((valor) => (
                      <option key={valor.id} value={valor.id}>
                        {`${rotuloValor(eixo, valor, conteudo.cores)}${valor.ref ? ` · Ref. ${valor.ref}` : ''}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <EditorDePontos
                foto={foto}
                mudar={(transformar) => alterar((p) => ({ ...p, fotos: comItem(p.fotos, i, { ...p.fotos[i], pontos: transformar(p.fotos[i].pontos) }) }))}
              />
            </div>
            <div className="flex gap-2">
              <BotaoDeOrdem
                sentido="subir"
                rotulo={`Subir a foto ${i + 1}`}
                naPonta={i === 0}
                aoClicar={() => {
                  alterar((p) => ({ ...p, fotos: trocar(p.fotos, i, -1) }));
                  aoMover(i, -1);
                }}
              />
              <BotaoDeOrdem
                sentido="descer"
                rotulo={`Descer a foto ${i + 1}`}
                naPonta={i === produto.fotos.length - 1}
                aoClicar={() => {
                  alterar((p) => ({ ...p, fotos: trocar(p.fotos, i, 1) }));
                  aoMover(i, 1);
                }}
              />
              <button
                type="button"
                ref={refDoRemover(chaves[i])}
                aria-label={`Remover a foto ${i + 1}`}
                onClick={() => {
                  alterar((p) => ({ ...p, fotos: semItem(p.fotos, i) }));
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

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={aoSoltar}
        className={`mt-4 grid gap-3 border-2 border-dashed p-4 ${arrastando ? 'border-marinho bg-white' : 'border-borda'}`}
      >
        <p className="text-sm">Arraste as fotos para cá, ou escolha no aparelho. Elas são reduzidas aqui mesmo (até 2000 px) antes de irem para o catálogo.</p>
        <div className="flex flex-wrap gap-2">
          <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
            Escolher fotos
            <input ref={refSeVazia} type="file" accept="image/*" multiple onChange={aoEscolher} className="sr-only" />
          </label>
          <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
            Tirar foto
            <input type="file" accept="image/*" capture="environment" onChange={aoEscolher} className="sr-only" />
          </label>
        </div>
      </div>

      {/* O `role` fica dentro de cada item: no próprio `li`, ele deixaria de ser item da lista. */}
      <ul className="mt-3 grid gap-2 empty:hidden">
        {tarefas.map((t) => (
          <li key={t.id}>
            {t.erro === null ? (
              <p role="status" className={AVISO}>
                Preparando {t.nome}…
              </p>
            ) : (
              <div role="alert" className={`${ERRO} flex flex-wrap items-center justify-between gap-3`}>
                <span>
                  <strong>{t.nome}:</strong> {t.erro}
                </span>
                <button type="button" onClick={() => setTarefas((lista) => lista.filter((x) => x.id !== t.id))} className={BOTAO_SECUNDARIO}>
                  Fechar aviso
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {ocupado && <p className="sr-only">Aguarde: as fotos estão sendo preparadas.</p>}
    </section>
  );
}
