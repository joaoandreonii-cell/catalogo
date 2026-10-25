'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ClienteDoPainel, ListaDeClientes } from '@/lib/api/tipos';
import { ErroDaApi } from '@/lib/painel/api';
import { criarApiDeClientes, type ApiDeClientes } from '@/lib/painel/api-clientes';
import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes } from '@/lib/painel/clientes';
import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
import { CartaoDePendente } from './CartaoDePendente';
import { AVISO, BOTAO_PRIMARIO, CAMPO, CARTAO, ERRO, ROTULO } from './classes';
import { usePendentes } from './PendentesDeClientes';
import { useCentral } from './ProvedorDoPainel';

type Aviso = { texto: string; erro: boolean };
type Falha = { mensagem: string; configuracao: boolean };

const SEM_BANCO =
  'A lista de clientes ainda não foi ligada: falta o banco de dados na Cloudflare. O passo a passo está no guia de operação, em "Área do cliente".';

/** Uma linha da lista: razão social, nome fantasia, cidade/UF, categoria e, se for o caso, o bloqueio. */
function LinhaDoCliente({ cliente }: { cliente: ClienteDoPainel }) {
  const { dados } = cliente;
  return (
    <span className="block min-w-0">
      <span className="block font-semibold text-marinho [overflow-wrap:anywhere]">{dados.razaoSocial}</span>
      {dados.nomeFantasia && <span className="block text-sm [overflow-wrap:anywhere]">{dados.nomeFantasia}</span>}
      <span className="mt-0.5 block font-mono text-xs uppercase text-cinza">
        {dados.cidade}/{dados.uf} · {cliente.categoria ? NOME_DA_CATEGORIA[cliente.categoria] : ''}
        {cliente.situacao === 'bloqueado' && <strong className="ml-2 border border-erro px-1 text-erro">Bloqueado</strong>}
      </span>
    </span>
  );
}

/** A tela "Clientes" (spec da fase 8, §7.5): os pedidos de cadastro para aprovar ou recusar e a lista dos clientes, com busca. */
export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
  const central = useCentral();
  const { definir: definirPendentes } = usePendentes();
  const [api] = useState(() => apiDada ?? criarApiDeClientes());
  const [lista, setLista] = useState<ListaDeClientes | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [recusando, setRecusando] = useState<ClienteDoPainel | null>(null);
  const refAviso = useRef<HTMLParagraphElement>(null);

  const carregar = useCallback(async () => {
    setFalha(null);
    try {
      const nova = await api.lista();
      setLista(nova);
      definirPendentes(pedidosPendentes(nova.clientes).length);
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return void central?.iniciar();
      const configuracao = e instanceof ErroDaApi && e.codigo === 'configuracao';
      setFalha({ mensagem: e instanceof ErroDaApi ? e.message : 'Não foi possível carregar os clientes. Tente de novo.', configuracao });
    }
  }, [api, central, definirPendentes]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // O cartão ou a linha em que a pessoa estava some ou muda: o foco vai para o aviso, que diz o que aconteceu.
  useEffect(() => {
    if (aviso) refAviso.current?.focus();
  }, [aviso]);

  /** Roda uma ação, mostra o aviso dela (ou a recusa do servidor) e recarrega a lista. */
  async function agir(acao: () => Promise<string>) {
    setOcupado(true);
    try {
      setAviso({ texto: await acao(), erro: false });
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return void central?.iniciar();
      setAviso({ texto: e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.', erro: true });
    } finally {
      setOcupado(false);
    }
    await carregar();
  }

  const aprovar = (cliente: ClienteDoPainel, categoria: CategoriaDePreco) =>
    agir(async () => AVISOS.aprovado(cliente, categoria, (await api.aprovar(cliente.id, categoria)).email));

  function recusar() {
    const alvo = recusando;
    setRecusando(null);
    if (alvo) void agir(async () => AVISOS.recusado(alvo, (await api.recusar(alvo.id)).email));
  }

  const todos = lista?.clientes ?? [];
  const aguardando = pedidosPendentes(todos);
  const daLista = clientesDaLista(todos, busca);
  const aprovados = todos.length - aguardando.length;

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Clientes</h1>
      <p className="mt-1 text-sm text-cinza">Quem vê os preços no site. O que você faz aqui vale na hora, sem Publicar.</p>

      {lista && !lista.emailLigado && (
        <p role="status" className={`${AVISO} mt-4`}>
          Os e-mails ainda não estão ligados: aprovar, cadastrar e recusar funcionam, mas o cliente não recebe o aviso. Até lá, avise pelo
          WhatsApp.
        </p>
      )}
      {aviso && (
        <p ref={refAviso} tabIndex={-1} role={aviso.erro ? 'alert' : 'status'} className={`${aviso.erro ? ERRO : AVISO} mt-4`}>
          {aviso.texto}
        </p>
      )}
      {falha && (
        <div role="alert" className={`${ERRO} mt-4`}>
          <p>{falha.configuracao ? SEM_BANCO : falha.mensagem}</p>
          {!falha.configuracao && (
            <button type="button" onClick={() => void carregar()} className={`${BOTAO_PRIMARIO} mt-3`}>
              Tentar de novo
            </button>
          )}
        </div>
      )}
      {!falha && lista === null && (
        <p role="status" className="mt-8 text-center font-mono text-sm uppercase text-cinza">
          Carregando os clientes…
        </p>
      )}

      {lista && aguardando.length > 0 && (
        <section aria-labelledby="titulo-pendentes" className="mt-6">
          <h2 id="titulo-pendentes" className="texto-secao text-xl text-marinho">
            Aguardando aprovação ({aguardando.length})
          </h2>
          <ul className="mt-3 grid gap-3">
            {aguardando.map((cliente) => (
              <li key={cliente.id}>
                <CartaoDePendente
                  cliente={cliente}
                  repetido={cnpjRepetidoEm(cliente, todos)}
                  ocupado={ocupado}
                  aoAprovar={(categoria) => void aprovar(cliente, categoria)}
                  aoRecusar={() => setRecusando(cliente)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {lista && (
        <section aria-labelledby="titulo-cadastrados" className="mt-8">
          <h2 id="titulo-cadastrados" className="texto-secao text-xl text-marinho">
            Clientes cadastrados ({aprovados})
          </h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1 basis-60">
              <label htmlFor="busca-de-clientes" className={ROTULO}>
                Buscar
              </label>
              <input
                id="busca-de-clientes"
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, e-mail ou CNPJ"
                className={CAMPO}
              />
            </div>
          </div>
          {daLista.length > 0 ? (
            <ul className={`${CARTAO} mt-3`}>
              {daLista.map((cliente) => (
                <li key={cliente.id} className="border-t border-borda py-3 first:border-t-0">
                  <LinhaDoCliente cliente={cliente} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-cinza">{aprovados === 0 ? 'Nenhum cliente cadastrado ainda.' : `Nenhum cliente encontrado para "${busca.trim()}".`}</p>
          )}
        </section>
      )}

      <DialogoConfirmacao
        aberto={recusando !== null}
        titulo={`Recusar o pedido de ${recusando?.dados.razaoSocial ?? 'cadastro'}?`}
        confirmar="Recusar pedido"
        aoConfirmar={recusar}
        aoFechar={() => setRecusando(null)}
      >
        <p>O pedido é apagado, e {recusando?.dados.email} recebe um e-mail dizendo que o cadastro não foi aprovado.</p>
      </DialogoConfirmacao>
    </div>
  );
}
