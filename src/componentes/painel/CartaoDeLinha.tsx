'use client';

import { useState, type ChangeEvent } from 'react';
import type { Conteudo, Linha } from '@/lib/conteudo/esquemas';
import { ErroDeFoto, nomeDaFoto, type FotoReduzida } from '@/lib/painel/fotos';
import { reduzirNoNavegador } from '@/lib/painel/fotos-navegador';
import { linhasEmOrdem, moverLinha, opcoesDeFotoDeAbertura } from '@/lib/painel/estrutura';
import { editarGlobal } from '@/lib/painel/globais';
import { guardarFoto } from '@/lib/painel/rascunho';
import { BOTAO_ICONE, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO, TITULO_DE_SECAO } from './classes';
import { CategoriasDaLinha } from './CategoriasDaLinha';
import { FotoDoPainel } from './FotoDoPainel';
import { useCentral } from './ProvedorDoPainel';

type Props = { linha: Linha; conteudo: Conteudo; reduzir?: (arquivo: Blob) => Promise<FotoReduzida> };

/** Uma linha (spec §9.2): nome, texto de abertura, "em breve", foto de abertura, posição entre as linhas e as categorias dela. As linhas não se criam nem se excluem aqui. */
export function CartaoDeLinha({ linha, conteudo, reduzir = reduzirNoNavegador }: Props) {
  const central = useCentral();
  const [erro, setErro] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const ordem = linhasEmOrdem(conteudo);
  const posicao = ordem.findIndex((l) => l.id === linha.id);
  const opcoes = opcoesDeFotoDeAbertura(conteudo, linha.id);
  const foraDaLista = linha.fotoAbertura !== null && !opcoes.some((o) => o.arquivo === linha.fotoAbertura);
  const nomeVazio = linha.nome.trim() === '';

  const mudar = (parte: Partial<Linha>) => central?.editar(editarGlobal('linhas', (linhas) => linhas.map((l) => (l.id === linha.id ? { ...l, ...parte } : l))));

  async function enviar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    setErro(null);
    setPreparando(true);
    try {
      const reduzida = await reduzir(arquivo);
      const nome = nomeDaFoto(linha.id);
      central?.editar((rascunho, base) => editarGlobal('linhas', (linhas) => linhas.map((l) => (l.id === linha.id ? { ...l, fotoAbertura: nome } : l)))(guardarFoto(rascunho, nome, reduzida.bytes), base));
    } catch (e) {
      setErro(e instanceof ErroDeFoto ? e.message : 'Não foi possível preparar esta foto. Tente de novo ou use outra.');
    } finally {
      setPreparando(false);
    }
  }

  return (
    <section aria-labelledby={`linha-${linha.id}-titulo`} className={CARTAO}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`linha-${linha.id}-titulo`} className={`${TITULO_DE_SECAO} [overflow-wrap:anywhere]`}>
          {linha.nome || linha.id}
          {linha.emBreve && <span className="ml-2 border border-current px-1.5 py-0.5 align-middle font-mono text-[10px] font-normal uppercase text-caramelo-acao">Em breve</span>}
        </h2>
        <div className="flex gap-2">
          <button type="button" aria-label={`Subir a linha ${linha.nome || linha.id}`} disabled={posicao <= 0} onClick={() => central?.editar(editarGlobal('linhas', (linhas) => moverLinha(linhas, linha.id, -1)))} className={BOTAO_ICONE}>
            <span aria-hidden="true">↑</span>
          </button>
          <button
            type="button"
            aria-label={`Descer a linha ${linha.nome || linha.id}`}
            disabled={posicao === ordem.length - 1}
            onClick={() => central?.editar(editarGlobal('linhas', (linhas) => moverLinha(linhas, linha.id, 1)))}
            className={BOTAO_ICONE}
          >
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      </div>
      <p className="mt-1 font-mono text-[11px] uppercase text-cinza">Id: {linha.id} (não muda)</p>

      <div className="mt-3 grid gap-4">
        <div>
          <label htmlFor={`linha-${linha.id}-nome`} className={ROTULO}>
            Nome da linha
          </label>
          <input
            id={`linha-${linha.id}-nome`}
            value={linha.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
            aria-invalid={nomeVazio ? true : undefined}
            aria-describedby={nomeVazio ? `linha-${linha.id}-erro` : undefined}
            className={CAMPO}
          />
          {nomeVazio && (
            <p id={`linha-${linha.id}-erro`} className="mt-1 text-sm text-caramelo-acao">
              O nome é obrigatório.
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`linha-${linha.id}-abertura`} className={ROTULO}>
            Texto de abertura (aparece no início da linha, no site)
          </label>
          <textarea id={`linha-${linha.id}-abertura`} rows={3} value={linha.abertura} onChange={(e) => mudar({ abertura: e.target.value })} className={`${CAMPO} py-2`} />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={linha.emBreve} onChange={(e) => mudar({ emBreve: e.target.checked })} className="size-5 accent-marinho" />
          Em breve (a linha aparece no site avisando que os produtos ainda vão chegar)
        </label>

        <fieldset className="grid gap-3 border border-borda bg-white p-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <legend className={`${ROTULO} px-1`}>Foto de abertura</legend>
          {linha.fotoAbertura ? (
            <FotoDoPainel arquivo={linha.fotoAbertura} alt={`Foto de abertura da ${linha.nome}`} className="size-28" />
          ) : (
            <p className="grid size-28 place-items-center bg-fundo-foto p-2 text-center font-mono text-[10px] uppercase text-cinza">Sem foto de abertura</p>
          )}
          <div className="grid content-start gap-3">
            <div>
              <label htmlFor={`linha-${linha.id}-foto`} className={ROTULO}>
                Escolher entre as fotos dos produtos da {linha.nome}
              </label>
              <select id={`linha-${linha.id}-foto`} value={linha.fotoAbertura ?? ''} onChange={(e) => mudar({ fotoAbertura: e.target.value || null })} className={CAMPO}>
                <option value="">Nenhuma</option>
                {foraDaLista && <option value={linha.fotoAbertura!}>Foto enviada para esta linha</option>}
                {opcoes.map((o) => (
                  <option key={o.arquivo} value={o.arquivo}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marinho focus-within:outline-offset-2`}>
                Enviar outra foto
                <input type="file" accept="image/*" onChange={enviar} className="sr-only" />
              </label>
              <button type="button" disabled={linha.fotoAbertura === null} onClick={() => mudar({ fotoAbertura: null })} className={BOTAO_SECUNDARIO}>
                Tirar a foto de abertura
              </button>
            </div>
            {preparando && (
              <p role="status" className="text-sm text-cinza">
                Preparando a foto…
              </p>
            )}
            {erro && (
              <p role="alert" className={ERRO}>
                {erro}
              </p>
            )}
          </div>
        </fieldset>
      </div>

      <CategoriasDaLinha linha={linha} conteudo={conteudo} />
    </section>
  );
}
