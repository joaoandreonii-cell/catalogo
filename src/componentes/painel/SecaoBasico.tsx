'use client';

import type { Conteudo, Produto } from '@/lib/conteudo/esquemas';
import { LIMITES_PDF } from '@/lib/painel/limites-pdf';
import { mudarDeCategoria } from '@/lib/painel/produtos';
import { CAMPO, CARTAO, ROTULO, TITULO_DE_SECAO } from './classes';
import { Contador } from './Contador';

export type PropsDaSecao = { produto: Produto; conteudo: Conteudo; alterar: (mudar: (p: Produto) => Produto) => void };

const LIMITE_DO_RESUMO = 180;

/** Seção "Básico" do editor (spec §9.3): nome, linha, categoria, REF geral, resumo, descrição e se o produto está ativo. O id não muda. */
export function SecaoBasico({ produto, conteudo, alterar }: PropsDaSecao) {
  const categorias = conteudo.categorias.filter((c) => c.linha === produto.linha);
  return (
    <section aria-labelledby="titulo-basico" className={CARTAO}>
      <h2 id="titulo-basico" className={TITULO_DE_SECAO}>
        Básico
      </h2>
      <div className="mt-3 grid gap-4">
        <div>
          <label htmlFor="campo-nome" className={ROTULO}>
            Nome
          </label>
          <input id="campo-nome" value={produto.nome} onChange={(e) => alterar((p) => ({ ...p, nome: e.target.value }))} aria-describedby="contador-nome" className={CAMPO} />
          <Contador id="contador-nome" atual={produto.nome.length} limite={LIMITES_PDF.nome} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="campo-linha" className={ROTULO}>
              Linha
            </label>
            <select
              id="campo-linha"
              value={produto.linha}
              onChange={(e) => {
                const linha = e.target.value;
                const primeira = conteudo.categorias.find((c) => c.linha === linha);
                alterar((p) => mudarDeCategoria(conteudo, p, linha, primeira?.id ?? p.categoria));
              }}
              className={CAMPO}
            >
              {conteudo.linhas
                .filter((l) => l.id === produto.linha || conteudo.categorias.some((c) => c.linha === l.id))
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="campo-categoria" className={ROTULO}>
              Categoria
            </label>
            <select
              id="campo-categoria"
              value={produto.categoria}
              onChange={(e) => {
                const categoria = e.target.value;
                alterar((p) => mudarDeCategoria(conteudo, p, p.linha, categoria));
              }}
              className={CAMPO}
            >
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
              {!categorias.some((c) => c.id === produto.categoria) && <option value={produto.categoria}>{produto.categoria} (não existe nesta linha)</option>}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="campo-ref" className={ROTULO}>
            REF geral (quando não há REF por variação)
          </label>
          <input
            id="campo-ref"
            value={produto.ref ?? ''}
            onChange={(e) => alterar((p) => ({ ...p, ref: e.target.value.trim() === '' ? null : e.target.value }))}
            inputMode="numeric"
            className={`${CAMPO} font-mono`}
          />
        </div>

        <div>
          <label htmlFor="campo-resumo" className={ROTULO}>
            Resumo (aparece nos cartões e no PDF)
          </label>
          <textarea
            id="campo-resumo"
            rows={3}
            maxLength={LIMITE_DO_RESUMO}
            value={produto.resumo}
            onChange={(e) => alterar((p) => ({ ...p, resumo: e.target.value }))}
            aria-describedby="contador-resumo"
            className={`${CAMPO} py-2`}
          />
          <Contador id="contador-resumo" atual={produto.resumo.length} limite={LIMITE_DO_RESUMO} tipo="duro" />
        </div>

        <div>
          <label htmlFor="campo-descricao" className={ROTULO}>
            Descrição (separe os parágrafos com uma linha em branco)
          </label>
          <textarea id="campo-descricao" rows={8} value={produto.descricao} onChange={(e) => alterar((p) => ({ ...p, descricao: e.target.value }))} className={`${CAMPO} py-2`} />
        </div>

        <label htmlFor="campo-ativo" className="flex min-h-11 items-center gap-3 text-sm">
          <input id="campo-ativo" type="checkbox" checked={produto.ativo} onChange={(e) => alterar((p) => ({ ...p, ativo: e.target.checked }))} className="size-5 accent-marinho" />
          <span>
            <strong>Produto ativo</strong> <span className="text-cinza">(inativo some do site e dos PDFs, sem apagar)</span>
          </span>
        </label>
      </div>
    </section>
  );
}
