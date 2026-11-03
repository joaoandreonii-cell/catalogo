'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { PaginaDePedidos, PedidoDoHistorico } from '@/lib/api/tipos';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import { ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemPedido } from '@/lib/pedido/armazem';
import { itensDaCopia } from '@/lib/pedido/copia';
import { reconciliar, textoRemocao } from '@/lib/pedido/reconciliar';
import { textoLinha } from '@/lib/pedido/resumo';
import { textoDaConta, textoDoTotal } from '@/lib/pedido/valores';
import { plural } from '@/lib/texto/plural';
import { dataHoraCurta } from '@/lib/texto/datas';
import { usePedido } from '@/componentes/pedido/usePedido';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';

type Props = {
  api: Pick<ApiDoSite, 'historico' | 'pedido'>;
  /** Sobe quando um pedido acaba de entrar no histórico (a nova tentativa de um envio pendente): a primeira página é carregada de novo. */
  versao?: number;
};

type Aviso = { texto: string; erro: boolean; remocoes?: string[]; verPedido?: boolean };

const mensagemDe = (e: unknown) => (e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');

/**
 * "Seus pedidos" em Minha conta (spec da fase 8, §8): a lista dos pedidos que o cliente mandou pelo site, 20 por página, do mais novo
 * para o mais antigo; o detalhe, com a cópia como foi enviada (os valores são os do dia do envio); e "Repetir", que põe as mesmas
 * quantidades no pedido atual, depois de perguntar se ele já tem produtos, e conferindo o catálogo de hoje.
 */
export function SeusPedidos({ api, versao = 0 }: Props) {
  const pedidoAtual = usePedido();
  const [pagina, setPagina] = useState<PaginaDePedidos | null>(null);
  const [numeroDaPagina, setNumeroDaPagina] = useState(1);
  const [aberto, setAberto] = useState<PedidoDoHistorico | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [substituindo, setSubstituindo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const tituloDoDetalhe = useRef<HTMLHeadingElement>(null);

  const carregar = useCallback(
    async (numero: number) => {
      setCarregando(true);
      setAviso(null);
      try {
        const lida = await api.historico(numero);
        setPagina(lida);
        setNumeroDaPagina(lida.pagina);
      } catch (e) {
        setAviso({ texto: mensagemDe(e), erro: true });
      } finally {
        setCarregando(false);
      }
    },
    [api],
  );

  // Ao abrir, e quando um envio pendente entra no histórico: a primeira página (a mais nova).
  useEffect(() => {
    void carregar(1);
  }, [carregar, versao]);

  // Trocar de página: o botão que a pessoa tocou fica desligado (ou some, na última página) enquanto carrega, e o foco iria para o
  // início da página. Quando a página chega, o foco vai para o título de "Seus pedidos".
  const focarAoCarregar = useRef(false);
  useEffect(() => {
    if (!carregando && focarAoCarregar.current) {
      focarAoCarregar.current = false;
      titulo.current?.focus();
    }
  }, [carregando]);
  function irParaPagina(numero: number) {
    focarAoCarregar.current = true;
    void carregar(numero);
  }

  async function abrir(numero: number) {
    setAviso(null);
    try {
      setAberto(await api.pedido(numero));
    } catch (e) {
      setAviso({ texto: mensagemDe(e), erro: true });
    }
  }

  // Abrir um pedido leva o foco ao título dele; voltar para a lista, ao título de "Seus pedidos".
  const voltou = useRef(false);
  useEffect(() => {
    if (aberto) tituloDoDetalhe.current?.focus();
    else if (voltou.current) {
      voltou.current = false;
      titulo.current?.focus();
    }
  }, [aberto]);

  async function repetir(copia: PedidoDoHistorico) {
    setSubstituindo(false);
    let produtos;
    try {
      produtos = (await carregarIndice()).produtos;
    } catch {
      return setAviso({ texto: 'Não foi possível conferir o catálogo agora. Tente de novo.', erro: true });
    }
    // O catálogo de hoje decide: o que saiu dele fica de fora, como na conferência de qualquer pedido.
    const { pedido, remocoes } = reconciliar({ ...armazemPedido.obter(), itens: itensDaCopia(copia.copia) }, produtos);
    if (pedido.itens.length === 0) return setAviso({ texto: 'Nenhum produto deste pedido está mais no catálogo.', erro: true });
    armazemPedido.atualizar((atual) => ({ ...atual, itens: pedido.itens }));
    setAviso({ texto: `O pedido nº ${copia.numero} foi colocado no seu pedido, com os preços de hoje.`, erro: false, remocoes: remocoes.map(textoRemocao), verPedido: true });
  }

  const quantosNoPedido = pedidoAtual.itens.length;
  const avisoNaTela = aviso && (
    <div role={aviso.erro ? 'alert' : 'status'} className={`${aviso.erro ? ERRO : AVISO} mt-3`}>
      <p>{aviso.texto}</p>
      {aviso.remocoes && aviso.remocoes.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {aviso.remocoes.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      {aviso.verPedido && (
        <Link href="/pedido" className={`${LINK} mt-2 inline-flex min-h-11 items-center`}>
          Ver o pedido →
        </Link>
      )}
    </div>
  );

  if (aberto) {
    const { copia } = aberto;
    return (
      <section aria-labelledby="conta-pedidos" className="space-y-4 border-t-2 border-marinho pt-6">
        <h2 id="conta-pedidos" className="texto-secao text-2xl text-marinho">
          Seus pedidos
        </h2>
        <button
          type="button"
          onClick={() => {
            voltou.current = true;
            setAberto(null);
            setAviso(null);
          }}
          className="min-h-11 font-mono text-xs uppercase text-marinho underline"
        >
          ← Voltar para os pedidos
        </button>
        <h3 ref={tituloDoDetalhe} tabIndex={-1} className="texto-secao text-xl text-marinho">
          Pedido nº {aberto.numero}
        </h3>
        <p className="font-mono text-xs uppercase text-cinza">Enviado em {dataHoraCurta(new Date(aberto.enviadoEm))}</p>
        <ol className="border-t-2 border-marinho">
          {copia.itens.map((item) => (
            <li key={item.produtoId} className="border-b border-borda py-4">
              <h4 className="texto-cartao text-base leading-tight [overflow-wrap:anywhere]">
                {item.nome}
                {item.ref && <span className="ml-2 font-mono text-xs uppercase text-cinza">REF. {item.ref}</span>}
              </h4>
              <ul className="mt-2 space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
                {item.linhas.map((linha, i) => (
                  <li key={i}>
                    {textoLinha(linha.linha)}
                    <span className="block font-semibold text-marinho">{textoDaConta(linha, false)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-mono text-[11px] uppercase text-cinza">
                Subtotal: <strong className="text-marinho">{item.unidades} un.</strong> · <strong className="text-marinho">{textoDoTotal(item.subtotal)}</strong>
              </p>
            </li>
          ))}
        </ol>
        <p className="font-mono text-sm uppercase text-marinho">
          Total: {copia.unidades} un. · <strong className="texto-secao font-sans text-2xl">{textoDoTotal(copia.total)}</strong>
        </p>
        {copia.observacoes && <p className="whitespace-pre-line text-sm [overflow-wrap:anywhere]">Obs.: {copia.observacoes}</p>}
        <p className="text-sm text-cinza">Os valores são os do dia do envio.</p>
        <button type="button" onClick={() => (quantosNoPedido > 0 ? setSubstituindo(true) : void repetir(aberto))} className={BOTAO}>
          Repetir este pedido
        </button>
        {avisoNaTela}
        <DialogoConfirmacao
          aberto={substituindo}
          titulo="Substituir o seu pedido atual?"
          confirmar="Substituir pedido"
          aoConfirmar={() => void repetir(aberto)}
          aoFechar={() => setSubstituindo(false)}
        >
          <p>
            O pedido que você está montando tem {quantosNoPedido} {plural(quantosNoPedido, 'produto', 'produtos')}. Repetir o pedido nº {aberto.numero} troca os produtos dele pelos deste pedido, com os
            preços de hoje.
          </p>
        </DialogoConfirmacao>
      </section>
    );
  }

  return (
    <section aria-labelledby="conta-pedidos" className="space-y-3 border-t-2 border-marinho pt-6">
      <h2 id="conta-pedidos" ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
        Seus pedidos
      </h2>
      {avisoNaTela}
      {carregando && !pagina && (
        <p role="status" className="font-mono text-xs uppercase text-cinza">
          Carregando os seus pedidos…
        </p>
      )}
      {aviso?.erro && !pagina && (
        <button type="button" onClick={() => void carregar(numeroDaPagina)} className={BOTAO_SECUNDARIO}>
          Tentar de novo
        </button>
      )}
      {pagina && pagina.total === 0 && (
        <p className="text-sm">
          Você ainda não mandou nenhum pedido pelo site. Quando mandar um pelo WhatsApp, ele aparece aqui, e dá para repeti-lo com um toque. O
          pedido só entra aqui quando você toca em &quot;Enviar pelo WhatsApp&quot;; o pedido copiado e colado à mão não é guardado.
        </p>
      )}
      {pagina && pagina.total > 0 && (
        <>
          <ul className="border-y-2 border-marinho">
            {pagina.pedidos.map((p) => (
              <li key={p.numero} className="border-t border-borda first:border-t-0">
                <button type="button" onClick={() => void abrir(p.numero)} className="flex min-h-11 w-full items-center gap-3 py-3 text-left hover:bg-white">
                  <span className="block min-w-0">
                    <span className="block font-semibold text-marinho">Pedido nº {p.numero}</span>
                    <span className="block font-mono text-xs uppercase text-cinza">
                      {dataHoraCurta(new Date(p.enviadoEm))} · {p.unidades} un. · {textoDoTotal(p.total)}
                    </span>
                  </span>
                  <span aria-hidden="true" className="ml-auto pr-1 text-xl text-marinho">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {pagina.paginas > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={carregando || pagina.pagina <= 1} onClick={() => irParaPagina(pagina.pagina - 1)} className={BOTAO_SECUNDARIO} hidden={pagina.pagina <= 1}>
                ← Mais novos
              </button>
              <span className="font-mono text-xs uppercase text-cinza">
                Página {pagina.pagina} de {pagina.paginas}
              </span>
              <button type="button" disabled={carregando || pagina.pagina >= pagina.paginas} onClick={() => irParaPagina(pagina.pagina + 1)} className={BOTAO_SECUNDARIO} hidden={pagina.pagina >= pagina.paginas}>
                Mais antigos →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
