'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { Produto } from '@/lib/conteudo/esquemas';
import { faixaReferencias } from '@/lib/grade/resumo';
import { agruparProdutos, duplicarProduto, efeitoDaExclusao, moverProduto, novoProduto } from '@/lib/painel/produtos';
import { definirProduto, excluirProduto } from '@/lib/painel/rascunho';
import { plural } from '@/lib/texto/plural';
import { BOTAO_ICONE, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO } from './classes';
import { DialogoNovoProduto, type DadosDoNovoProduto } from './DialogoNovoProduto';
import { FotoDoPainel } from './FotoDoPainel';
import { useCentral, usePainel } from './ProvedorDoPainel';

const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';

/** A tela "Produtos" (spec §9.3): busca e filtros, ativar, ordenar, duplicar, excluir e criar. */
export function ListaDeProdutos() {
  const { base, conteudo, rascunho } = usePainel();
  const central = useCentral();
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const [linha, setLinha] = useState('');
  const [categoria, setCategoria] = useState('');
  const [novoAberto, setNovoAberto] = useState(false);
  const [excluindo, setExcluindo] = useState<Produto | null>(null);

  const grupos = useMemo(() => (conteudo ? agruparProdutos(conteudo, { busca, linha, categoria }) : []), [conteudo, busca, linha, categoria]);
  if (!conteudo || !central) return null;

  const alterados = new Set(Object.keys(rascunho?.produtos ?? {}));
  const publicados = new Set((base?.conteudo.produtos ?? []).map((p) => p.id));
  const total = conteudo.produtos.length;
  const filtrando = busca.trim() !== '' || linha !== '' || categoria !== '';
  const categoriasDoFiltro = conteudo.categorias.filter((c) => !linha || c.linha === linha);
  const efeito = excluindo ? efeitoDaExclusao(conteudo, excluindo.id) : null;

  const alterar = (produto: Produto) => central.editar((r, base) => definirProduto(r, base, produto));

  function mover(id: string, direcao: -1 | 1) {
    const mudados = moverProduto(conteudo!, id, direcao);
    if (mudados.length > 0) central!.editar((r, base) => mudados.reduce((atual, p) => definirProduto(atual, base, p), r));
  }

  function duplicar(produto: Produto) {
    const copia = duplicarProduto(conteudo!, produto);
    alterar(copia);
    router.push(`/admin/produto?id=${encodeURIComponent(copia.id)}`);
  }

  function criar(dados: DadosDoNovoProduto) {
    const produto = novoProduto(conteudo!, dados);
    alterar(produto);
    setNovoAberto(false);
    router.push(`/admin/produto?id=${encodeURIComponent(produto.id)}`);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="texto-secao text-3xl text-marinho">Produtos</h1>
        <p className="font-mono text-xs uppercase text-cinza">
          {total} {plural(total, 'produto', 'produtos')}
        </p>
        <button type="button" onClick={() => setNovoAberto(true)} className={BOTAO_PRIMARIO}>
          Novo produto
        </button>
      </div>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor="busca-produtos" className={ROTULO}>
            Buscar por nome, REF ou ficha
          </label>
          <input id="busca-produtos" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} className={CAMPO} />
        </div>
        <div>
          <label htmlFor="filtro-linha" className={ROTULO}>
            Linha
          </label>
          <select
            id="filtro-linha"
            value={linha}
            onChange={(e) => {
              setLinha(e.target.value);
              setCategoria('');
            }}
            className={CAMPO}
          >
            <option value="">Todas</option>
            {conteudo.linhas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filtro-categoria" className={ROTULO}>
            Categoria
          </label>
          <select id="filtro-categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)} className={CAMPO}>
            <option value="">Todas</option>
            {categoriasDoFiltro.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
      </form>

      {filtrando && <p className="mt-3 font-mono text-xs uppercase text-cinza">Para reordenar, limpe a busca e os filtros.</p>}
      {grupos.length === 0 && (
        <p role="status" className="mt-8 text-center text-cinza">
          Nenhum produto encontrado.
        </p>
      )}

      <div className="mt-4 grid gap-6">
        {grupos.map((grupo) => (
          <section key={grupo.categoria.id} aria-labelledby={`grupo-${grupo.categoria.id}`} className={CARTAO}>
            <h2 id={`grupo-${grupo.categoria.id}`} className="texto-secao text-lg text-marinho">
              {grupo.linha.nome} <span className="font-mono text-xs font-normal normal-case text-cinza">· {grupo.categoria.nome}</span>
            </h2>
            {grupo.produtos.length === 0 && <p className="mt-2 text-sm text-cinza">Nenhum produto nesta categoria.</p>}
            <ul className="mt-2">
              {grupo.produtos.map((produto, i) => {
                const novo = !publicados.has(produto.id);
                return (
                  <li key={produto.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t border-borda py-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
                    {produto.fotos[0] ? <FotoDoPainel arquivo={produto.fotos[0].arquivo} alt={produto.fotos[0].alt} className="size-14" /> : <span className="grid size-14 place-items-center bg-fundo-foto font-mono text-[10px] uppercase text-cinza">Sem foto</span>}
                    <div className="min-w-0">
                      <Link href={`/admin/produto?id=${encodeURIComponent(produto.id)}`} className="font-bold text-marinho [overflow-wrap:anywhere] hover:underline">
                        {produto.nome || produto.id}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase text-cinza">
                        {faixaReferencias(produto) ?? 'Sem REF'}
                        {!produto.ativo && <span className={`${SELO} text-cinza`}>Inativo</span>}
                        {novo && <span className={`${SELO} text-marinho`}>Novo</span>}
                        {!novo && alterados.has(produto.id) && <span className={`${SELO} text-marinho`}>Alterado</span>}
                        {produto.revisar.length > 0 && (
                          <span className={`${SELO} text-caramelo-acao`} title={`A revisar: ${produto.revisar.join(', ')}`}>
                            A revisar
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={produto.ativo}
                        aria-label={`Ativo: ${produto.nome || produto.id}`}
                        onClick={() => alterar({ ...produto, ativo: !produto.ativo })}
                        className="flex min-h-11 items-center gap-2 border border-borda bg-white px-3 font-mono text-[11px] uppercase text-marinho hover:border-marinho"
                      >
                        <span aria-hidden="true" className={`block h-4 w-8 border-2 border-marinho p-px ${produto.ativo ? 'bg-marinho' : 'bg-white'}`}>
                          <span className={`block size-2.5 ${produto.ativo ? 'ml-4 bg-white' : 'bg-marinho'}`} />
                        </span>
                        {produto.ativo ? 'Ativo' : 'Inativo'}
                      </button>
                      <button type="button" aria-label={`Subir ${produto.nome || produto.id}`} disabled={filtrando || i === 0} onClick={() => mover(produto.id, -1)} className={BOTAO_ICONE}>
                        <span aria-hidden="true">↑</span>
                      </button>
                      <button type="button" aria-label={`Descer ${produto.nome || produto.id}`} disabled={filtrando || i === grupo.produtos.length - 1} onClick={() => mover(produto.id, 1)} className={BOTAO_ICONE}>
                        <span aria-hidden="true">↓</span>
                      </button>
                      <button type="button" onClick={() => duplicar(produto)} className={BOTAO_SECUNDARIO}>
                        Duplicar
                      </button>
                      <button type="button" onClick={() => setExcluindo(produto)} className={BOTAO_PERIGO}>
                        Excluir
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <DialogoNovoProduto aberto={novoAberto} conteudo={conteudo} aoCriar={criar} aoFechar={() => setNovoAberto(false)} />

      <DialogoConfirmacao
        aberto={excluindo !== null && efeito?.bloqueio === null}
        titulo={excluindo ? `Excluir "${excluindo.nome || excluindo.id}"?` : 'Excluir produto'}
        confirmar="Excluir produto"
        aoConfirmar={() => {
          if (excluindo) central.editar((r, base) => excluirProduto(r, base, excluindo.id));
          setExcluindo(null);
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>O produto sai do site e dos PDFs na próxima publicação. Até lá, você pode descartar o rascunho para desfazer.</p>
        {efeito && efeito.fotosQueSaem.length > 0 && (
          <>
            <p>
              {plural(efeito.fotosQueSaem.length, 'Esta foto será apagada', 'Estas fotos serão apagadas')} junto:
            </p>
            <ul className="flex flex-wrap gap-2">
              {efeito.fotosQueSaem.map((arquivo) => (
                <li key={arquivo}>
                  <FotoDoPainel arquivo={arquivo} alt={`Foto ${arquivo}`} className="size-16" />
                </li>
              ))}
            </ul>
          </>
        )}
        {efeito && efeito.fotosQueFicam.length > 0 && (
          <p>
            {efeito.fotosQueFicam.length} {plural(efeito.fotosQueFicam.length, 'foto continua', 'fotos continuam')} no catálogo, porque outra parte dele a usa.
          </p>
        )}
      </DialogoConfirmacao>

      <DialogoConfirmacao
        aberto={excluindo !== null && efeito?.bloqueio === 'destaque'}
        titulo="Não dá para excluir este produto"
        confirmar="Ir para as configurações"
        aoConfirmar={() => {
          setExcluindo(null);
          router.push('/admin/configuracoes');
        }}
        aoFechar={() => setExcluindo(null)}
      >
        <p>Ele é o produto em destaque da página inicial. Escolha outro destaque em Configurações antes de excluí-lo.</p>
      </DialogoConfirmacao>
    </div>
  );
}
