'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { definirProduto, produtoAtual } from '@/lib/painel/rascunho';
import type { FotoReduzida } from '@/lib/painel/fotos';
import type { Produto } from '@/lib/conteudo/esquemas';
import { BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';
import { SecaoBasico } from './SecaoBasico';
import { SecaoFicha } from './SecaoFicha';
import { SecaoFotos } from './SecaoFotos';
import { SecaoGrade } from './SecaoGrade';
import { PreVisualizacaoLateral } from './PreVisualizacao';
import { SecaoPdf, SecaoRevisao } from './SecaoPdfERevisao';

/** O editor de um produto (spec §9.3), em `/admin/produto?id=<id>`. Cada alteração vai para o rascunho na hora. */
export function EditorDeProduto({ reduzirFoto }: { reduzirFoto?: (arquivo: Blob) => Promise<FotoReduzida> } = {}) {
  const id = useSearchParams().get('id');
  const { conteudo } = usePainel();
  const central = useCentral();
  const produto = conteudo?.produtos.find((p) => p.id === id);
  if (!conteudo || !central) return null;

  if (!produto || !id) {
    return (
      <section className={ERRO}>
        <h1 className="texto-secao text-2xl text-marinho">Produto não encontrado</h1>
        <p className="mt-2">Ele pode ter sido excluído ou o endereço está errado.</p>
        <Link href="/admin" className={`${BOTAO_SECUNDARIO} mt-4`}>
          Voltar para os produtos
        </Link>
      </section>
    );
  }

  /** Aplica a mudança ao produto como ele está agora (e não ao que a tela mostrava), para duas edições seguidas não se perderem. */
  const alterar = (mudar: (p: Produto) => Produto) =>
    central.editar((rascunho, base) => {
      const atual = produtoAtual(base, rascunho, id);
      return atual ? definirProduto(rascunho, base, mudar(atual)) : rascunho;
    });
  const secao = { produto, conteudo, alterar };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="grid min-w-0 grid-cols-1 gap-6">
        <div>
          <Link href="/admin" className="inline-flex min-h-11 items-center font-mono text-xs uppercase text-marinho hover:underline">
            ← Produtos
          </Link>
          <h1 className="texto-secao mt-1 text-3xl text-marinho [overflow-wrap:anywhere]">{produto.nome || 'Produto sem nome'}</h1>
          <p className="mt-1 font-mono text-[11px] uppercase text-cinza">
            Id: {produto.id} (não muda) · As alterações ficam no rascunho na hora e só vão para o site quando você publica.
          </p>
        </div>
        <SecaoBasico {...secao} />
        <SecaoFotos {...secao} reduzir={reduzirFoto} />
        <SecaoFicha {...secao} />
        <SecaoGrade {...secao} />
        <SecaoPdf {...secao} />
        <SecaoRevisao {...secao} />
      </div>
      <PreVisualizacaoLateral produto={produto} conteudo={conteudo} />
    </div>
  );
}
