'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import type { ProdutoIndice } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { removerItem } from '@/lib/pedido/pedido';
import { resumirPedido, type ResumoItem } from '@/lib/pedido/resumo';
import { plural } from '@/lib/texto/plural';
import { EnvioPedido } from './EnvioPedido';
import { ItemDoPedido } from './ItemDoPedido';
import { useHidratado, usePedido, usePedidoPersistente } from './usePedido';

type Props = { whatsapp: string; nomeLoja: string; hrefMontar: string };
type Catalogo = { tipo: 'carregando' } | { tipo: 'pronto'; produtos: ProdutoIndice[] } | { tipo: 'erro' };

const MENSAGEM = 'mt-6 font-mono text-xs uppercase text-cinza';
const BOTAO =
  'inline-flex min-h-12 items-center bg-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-marinho/90';

/** Página do pedido (spec §8.7): lista, totais, formulário do lojista e envio. */
export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
  const hidratado = useHidratado();
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  const [catalogo, setCatalogo] = useState<Catalogo>({ tipo: 'carregando' });
  const [removendo, setRemovendo] = useState<ResumoItem | null>(null);
  const temItens = pedido.itens.length > 0;

  function carregar() {
    setCatalogo({ tipo: 'carregando' });
    carregarIndice().then(
      (indice) => setCatalogo({ tipo: 'pronto', produtos: indice.produtos }),
      () => setCatalogo({ tipo: 'erro' }),
    );
  }

  useEffect(() => {
    if (temItens) carregar();
  }, [temItens]);

  const avisoMemoria = !persistente && (
    <p className="mt-4 border-l-2 border-caramelo bg-caramelo-claro px-3 py-2 text-sm">
      O pedido não será salvo se você fechar a página.
    </p>
  );

  const carregando = <p className={MENSAGEM}>Carregando o pedido…</p>;
  if (!hidratado) return carregando;
  if (!temItens) {
    return (
      <div className="mt-6">
        {avisoMemoria}
        <p className="mt-4 text-lg">Seu pedido está vazio.</p>
        <Link href={hrefMontar} className={`mt-6 ${BOTAO}`}>
          Montar pedido →
        </Link>
      </div>
    );
  }
  if (catalogo.tipo === 'carregando') return carregando;
  if (catalogo.tipo === 'erro') {
    return (
      <div className="mt-6">
        <p className="text-lg">Não foi possível carregar o catálogo para montar o pedido.</p>
        <button type="button" onClick={carregar} className={`mt-4 ${BOTAO}`}>
          Tentar de novo
        </button>
      </div>
    );
  }

  const itens = resumirPedido(pedido, catalogo.produtos);
  const unidades = itens.reduce((total, item) => total + item.total, 0);

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="pedido-produtos">
        <h2 id="pedido-produtos" className="texto-secao text-2xl text-marinho">
          Produtos
        </h2>
        {avisoMemoria}
        <ol className="mt-4 border-t-2 border-marinho">
          {itens.map((resumo) => (
            <ItemDoPedido key={resumo.produto.id} resumo={resumo} aoRemover={() => setRemovendo(resumo)} />
          ))}
        </ol>
        <p className="mt-4 font-mono text-sm uppercase text-marinho">
          {itens.length} {plural(itens.length, 'produto', 'produtos')} · {unidades} un.
        </p>
      </section>
      <section aria-labelledby="pedido-dados" className="border-t-2 border-marinho bg-cartao p-4 sm:p-6">
        <h2 id="pedido-dados" className="texto-secao mb-4 text-2xl text-marinho">
          Dados da loja
        </h2>
        <EnvioPedido itens={itens} lojista={pedido.lojista} whatsapp={whatsapp} nomeLoja={nomeLoja} />
      </section>
      <DialogoConfirmacao
        aberto={removendo !== null}
        titulo={`Remover ${removendo?.produto.nome ?? 'o produto'}?`}
        confirmar="Remover"
        aoConfirmar={() => {
          if (removendo) armazemPedido.atualizar((p) => removerItem(p, removendo.produto.id));
          setRemovendo(null);
        }}
        aoFechar={() => setRemovendo(null)}
      >
        <p>A grade deste produto sai do pedido.</p>
      </DialogoConfirmacao>
    </div>
  );
}
