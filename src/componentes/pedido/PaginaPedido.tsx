'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AvisoDosPrecos } from '@/componentes/clientes/AvisoDosPrecos';
import { useAreaDoCliente } from '@/componentes/clientes/useAreaDoCliente';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { AvisoDoHistorico } from './AvisoDoHistorico';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import type { ProdutoIndice } from '@/lib/conteudo/indice';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDaArea } from '@/lib/clientes/area-na-memoria';
import { armazemPedido } from '@/lib/pedido/armazem';
import { armazemDeEnvios, type ArmazemDeEnvios } from '@/lib/pedido/envios';
import { enviarAoHistorico } from '@/lib/pedido/gravar-no-historico';
import { removerItem } from '@/lib/pedido/pedido';
import { resumirPedido, type ResumoItem } from '@/lib/pedido/resumo';
import { textoDoTotal, valorizarPedido } from '@/lib/pedido/valores';
import { plural } from '@/lib/texto/plural';
import { EnvioPedido } from './EnvioPedido';
import { ItemDoPedido } from './ItemDoPedido';
import { useHidratado, usePedido, usePedidoPersistente } from './usePedido';

type Props = {
  whatsapp: string;
  nomeLoja: string;
  hrefMontar: string;
  /** Só para testes: a API que grava no histórico e o que o navegador lembra dos envios. */
  api?: Parameters<typeof enviarAoHistorico>[0]['api'];
  envios?: ArmazemDeEnvios;
};
type Catalogo = { tipo: 'carregando' } | { tipo: 'pronto'; produtos: ProdutoIndice[] } | { tipo: 'erro' };

const MENSAGEM = 'mt-6 font-mono text-xs uppercase text-cinza';
const BOTAO =
  'inline-flex min-h-12 items-center bg-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-marinho/90';

/** Página do pedido (spec §8.7): lista, totais, formulário do lojista e envio. */
export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar, api: apiDada, envios = armazemDeEnvios }: Props) {
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  const hidratado = useHidratado();
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  // A página do pedido renova os preços e a conta sempre que abre: a mensagem sai com os valores e os dados de agora.
  const area = useAreaDoCliente({ renovar: true });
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

  // Pedido esvaziado ("Sim, limpar pedido", ou todos os produtos removidos): o que já foi gravado no histórico não precisa mais evitar
  // duplicar. O que ainda não entrou continua esperando a nova tentativa.
  useEffect(() => {
    if (hidratado && !temItens) envios.esquecerGravados();
  }, [hidratado, temItens, envios]);

  const avisoMemoria = !persistente && (
    <p className="mt-4 border-l-4 border-marinho bg-amarelo-claro px-3 py-2 text-sm">
      O pedido não será salvo se você fechar a página.
    </p>
  );

  // O envio que não entrou no histórico é avisado e tentado de novo também com o pedido vazio (a pessoa pode ter limpado o pedido).
  const avisoDoHistorico = area.estado === 'pronto' && <AvisoDoHistorico email={area.conta.dados.email} api={api} envios={envios} />;

  const carregando = <p className={MENSAGEM}>Carregando o pedido…</p>;
  if (!hidratado) return carregando;
  if (!temItens) {
    return (
      <div className="mt-6">
        {avisoMemoria}
        {avisoDoHistorico}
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
  const valorizado = area.estado === 'pronto' ? valorizarPedido(itens, area.precos) : null;
  // O que vai para o histórico é o que a pessoa montou (só os produtos que a mensagem leva): o servidor confere e calcula os valores.
  const itensDoEnvio = pedido.itens.filter((item) => itens.some((resumo) => resumo.produto.id === item.produtoId)).map((item) => ({ produtoId: item.produtoId, quantidades: { ...item.quantidades } }));

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="pedido-produtos">
        <h2 id="pedido-produtos" className="texto-secao text-2xl text-marinho">
          Produtos
        </h2>
        {avisoMemoria}
        {avisoDoHistorico}
        <ol className="mt-4 border-t-2 border-marinho">
          {itens.map((resumo, i) => (
            <ItemDoPedido key={resumo.produto.id} resumo={resumo} aoRemover={() => setRemovendo(resumo)} valorizado={valorizado?.itens[i]} />
          ))}
        </ol>
        <p className="mt-4 font-mono text-sm uppercase text-marinho">
          {itens.length} {plural(itens.length, 'produto', 'produtos')} · {unidades} un.
        </p>
        {valorizado && (
          <p className="mt-1 font-mono text-sm uppercase text-marinho">
            Total: <strong className="texto-secao font-sans text-2xl">{textoDoTotal(valorizado.total)}</strong>
          </p>
        )}
      </section>
      <section aria-labelledby="pedido-dados" className="border-t-2 border-marinho bg-cartao p-4 sm:p-6">
        <h2 id="pedido-dados" className="texto-secao mb-4 text-2xl text-marinho">
          {valorizado ? 'Dados da sua conta' : 'Dados da loja'}
        </h2>
        {area.estado === 'carregando' ? (
          <AvisoDosPrecos area={area} aoTentar={() => void armazemDaArea.recarregar()} />
        ) : (
          <>
            <AvisoDosPrecos area={area} aoTentar={() => void armazemDaArea.recarregar()} className="mb-4" />
            <EnvioPedido
              itens={itens}
              lojista={pedido.lojista}
              whatsapp={whatsapp}
              nomeLoja={nomeLoja}
              cliente={
                area.estado === 'pronto' && valorizado
                  ? {
                      conta: area.conta.dados,
                      itens: valorizado.itens,
                      total: valorizado.total,
                      aoEnviar: () => void enviarAoHistorico({ api, envios, email: area.conta.dados.email, itens: itensDoEnvio, observacoes: pedido.lojista.observacoes }),
                    }
                  : undefined
              }
            />
          </>
        )}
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
