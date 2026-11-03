'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ClienteDoPainel, PedidosDoCliente } from '@/lib/api/tipos';
import { CAMPOS_DO_CLIENTE, clienteVazio, dadosParaMostrar, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
import { ErroDaApi } from '@/lib/painel/api';
import type { ApiDeClientes } from '@/lib/painel/api-clientes';
import { AVISOS, cnpjRepetidoEm, textoDosPedidos } from '@/lib/painel/clientes';
import { UFS } from '@/lib/pedido/lojista';
import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
import { dataHoraCurta } from '@/lib/texto/datas';
import { AVISO, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO } from './classes';

type Props = {
  /** `null` cadastra um cliente novo. */
  cliente: ClienteDoPainel | null;
  /** Quantos pedidos o cliente mandou pelo site e o último (fase 8c); `undefined` se nunca pediu. */
  pedidos?: PedidosDoCliente;
  /** Todos os clientes, para o aviso de CNPJ repetido. */
  todos: readonly ClienteDoPainel[];
  api: ApiDeClientes;
  /** Volta para a lista, com a frase do que aconteceu (ou `null` em "Voltar"). */
  aoVoltar: (aviso: string | null) => void;
  aoPerderASessao: () => void;
};

/** A largura de cada campo na grade de 6 colunas do computador (no celular, um embaixo do outro). */
const LARGURA: Record<CampoDoCliente, string> = {
  razaoSocial: 'sm:col-span-3',
  nomeFantasia: 'sm:col-span-3',
  cnpj: 'sm:col-span-2',
  contato: 'sm:col-span-2',
  email: 'sm:col-span-2',
  cep: 'sm:col-span-2',
  rua: 'sm:col-span-3',
  numero: 'sm:col-span-1',
  complemento: 'sm:col-span-3',
  bairro: 'sm:col-span-3',
  cidade: 'sm:col-span-4',
  uf: 'sm:col-span-2',
};

const SITUACAO = { pendente: 'Pedido de cadastro, aguardando aprovação', ativo: 'Ativo', bloqueado: 'Bloqueado: não entra no site' };

/** A ficha do cliente (spec da fase 8, §7.5): todos os dados, a categoria, o bloqueio e a exclusão. Cadastra também um cliente novo. */
export function FichaDoCliente({ cliente, pedidos, todos, api, aoVoltar, aoPerderASessao }: Props) {
  const novo = cliente === null;
  const pendente = cliente?.situacao === 'pendente';
  const [dados, setDados] = useState<DadosDoCliente>(() => (cliente ? dadosParaMostrar(cliente.dados) : clienteVazio()));
  const [categoria, setCategoria] = useState<CategoriaDePreco | null>(cliente?.categoria ?? null);
  const [tentou, setTentou] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  const erros = tentou ? validarDadosDoCliente(dados) : {};
  const faltaCategoria = tentou && !pendente && categoria === null;
  const repetido = cliente ? cnpjRepetidoEm(cliente, todos) : [];

  /** Roda a ação e volta para a lista; uma recusa do servidor fica na ficha, para a pessoa corrigir. */
  async function executar(acao: () => Promise<string>) {
    setOcupado(true);
    setRecusa(null);
    try {
      aoVoltar(await acao());
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return aoPerderASessao();
      setRecusa(e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setOcupado(false);
    }
  }

  function salvar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const encontrados = validarDadosDoCliente(dados);
    const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => encontrados[campo]);
    if (primeiro) return document.getElementById(`cliente-${primeiro.campo}`)?.focus();
    if (!pendente && categoria === null) return document.getElementById(`cliente-categoria-${CATEGORIAS_DE_PRECO[0]}`)?.focus();
    void executar(async () => {
      const r = await api.salvar({ ...(cliente ? { id: cliente.id, alteradoEm: cliente.alteradoEm } : {}), dados, categoria: pendente ? null : categoria });
      return novo ? AVISOS.cadastrado(r.cliente!, r.email) : AVISOS.salvo(r.cliente!);
    });
  }

  function campo(campo: CampoDoCliente, valor: string) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  return (
    <section aria-labelledby="titulo-da-ficha" className="mt-6">
      <button type="button" onClick={() => aoVoltar(null)} className="min-h-11 font-mono text-xs uppercase text-marinho underline">
        ← Voltar para a lista
      </button>
      <h2 id="titulo-da-ficha" ref={titulo} tabIndex={-1} className="texto-secao mt-2 text-2xl text-marinho [overflow-wrap:anywhere]">
        {novo ? 'Novo cliente' : cliente.dados.razaoSocial}
      </h2>
      {novo ? (
        <p className="mt-1 text-sm text-cinza">Quem você cadastra aqui já entra aprovado e recebe um e-mail de boas-vindas: no site, ele entra só com o e-mail.</p>
      ) : (
        <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className={ROTULO}>Situação</dt>
          <dd>{SITUACAO[cliente.situacao]}</dd>
          <dt className={ROTULO}>{pendente ? 'Pedido em' : 'Cadastrado em'}</dt>
          <dd>{dataHoraCurta(new Date(cliente.criadoEm))}</dd>
          {!pendente && (
            <>
              <dt className={ROTULO}>Pedidos</dt>
              <dd>{textoDosPedidos(pedidos)}</dd>
            </>
          )}
          {!cliente.emailConfirmado && (
            <>
              <dt className={ROTULO}>E-mail</dt>
              <dd>Ainda não confirmado: fica confirmado no primeiro código que o cliente usar.</dd>
            </>
          )}
        </dl>
      )}
      {repetido.length > 0 && <p className={`${AVISO} mt-3`}>CNPJ já cadastrado em {repetido.join(', ')}.</p>}

      <form noValidate onSubmit={salvar} className={`${CARTAO} mt-4`}>
        <div className="grid gap-4 sm:grid-cols-6">
          {CAMPOS_DO_CLIENTE.map(({ campo: nome, rotulo, obrigatorio, maximo, exemplo, inputMode }) => {
            const erro = erros[nome];
            const comum = {
              id: `cliente-${nome}`,
              name: nome,
              value: dados[nome],
              'aria-invalid': erro ? true : undefined,
              'aria-describedby': erro ? `cliente-${nome}-erro` : undefined,
              className: `${CAMPO} ${nome === 'cnpj' ? 'font-mono' : ''}`,
            };
            return (
              <div key={nome} className={`min-w-0 ${LARGURA[nome]}`}>
                <label htmlFor={`cliente-${nome}`} className={ROTULO}>
                  {rotulo}
                  {obrigatorio ? '' : ' (opcional)'}
                </label>
                {nome === 'uf' ? (
                  <select {...comum} onChange={(e) => campo(nome, e.target.value)}>
                    <option value="">—</option>
                    {UFS.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...comum}
                    type={nome === 'email' ? 'email' : 'text'}
                    inputMode={inputMode}
                    maxLength={maximo}
                    placeholder={exemplo}
                    // Quem preenche é a loja, com os dados de outra empresa: o navegador não deve sugerir os da própria loja.
                    autoComplete="off"
                    autoCapitalize={nome === 'cnpj' ? 'characters' : undefined}
                    spellCheck={nome === 'email' || nome === 'cnpj' ? false : undefined}
                    onChange={(e) => campo(nome, e.target.value)}
                  />
                )}
                {erro && (
                  <p id={`cliente-${nome}-erro`} className="mt-1 text-sm text-erro">
                    {erro}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {!pendente && (
          <fieldset className="mt-5" aria-describedby={faltaCategoria ? 'cliente-categoria-erro' : 'cliente-categoria-dica'}>
            <legend className={ROTULO}>Categoria de preço</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {CATEGORIAS_DE_PRECO.map((opcao) => (
                <label key={opcao} className="flex min-h-11 items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    id={`cliente-categoria-${opcao}`}
                    name="categoria"
                    checked={categoria === opcao}
                    onChange={() => setCategoria(opcao)}
                    className="size-5 accent-marinho"
                  />
                  {NOME_DA_CATEGORIA[opcao]}
                </label>
              ))}
            </div>
            {faltaCategoria ? (
              <p id="cliente-categoria-erro" className="text-sm text-erro">
                Escolha a categoria.
              </p>
            ) : (
              <p id="cliente-categoria-dica" className="text-xs text-cinza">
                O cliente vê só os preços da categoria dele, sem saber que existem outras.
              </p>
            )}
          </fieldset>
        )}

        {recusa && (
          <p role="alert" className={`${ERRO} mt-4`}>
            {recusa}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="submit" disabled={ocupado} className={BOTAO_PRIMARIO}>
            {novo ? 'Cadastrar cliente' : pendente ? 'Salvar correções' : 'Salvar alterações'}
          </button>
          <button type="button" disabled={ocupado} onClick={() => aoVoltar(null)} className={BOTAO_SECUNDARIO}>
            Cancelar
          </button>
        </div>
      </form>

      {cliente && !pendente && (
        <section aria-labelledby="titulo-do-acesso" className={`${CARTAO} mt-6`}>
          <h3 id="titulo-do-acesso" className="texto-secao text-lg text-marinho">
            Acesso ao site
          </h3>
          {cliente.situacao === 'ativo' ? (
            <>
              <p className="mt-1 text-sm">Bloquear impede o cliente de entrar e encerra na hora as sessões abertas. Os dados continuam guardados.</p>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void executar(async () => AVISOS.bloqueado((await api.bloquear(cliente.id, true)).cliente!))}
                className={`${BOTAO_SECUNDARIO} mt-3`}
              >
                Bloquear acesso
              </button>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm">O cliente está bloqueado e não entra no site.</p>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void executar(async () => AVISOS.desbloqueado((await api.bloquear(cliente.id, false)).cliente!))}
                className={`${BOTAO_SECUNDARIO} mt-3`}
              >
                Desbloquear acesso
              </button>
            </>
          )}
          <p className="mt-5 text-sm">Excluir apaga o cadastro na hora, sem como desfazer.</p>
          <button type="button" disabled={ocupado} onClick={() => setExcluindo(true)} className={`${BOTAO_PERIGO} mt-3`}>
            Excluir cliente…
          </button>
        </section>
      )}

      {cliente && (
        <DialogoConfirmacao
          aberto={excluindo}
          titulo={`Excluir ${cliente.dados.razaoSocial}?`}
          confirmar="Excluir cliente"
          aoConfirmar={() => {
            setExcluindo(false);
            void executar(async () => {
              await api.excluir(cliente.id);
              return AVISOS.excluido(cliente);
            });
          }}
          aoFechar={() => setExcluindo(false)}
        >
          <p>O cadastro e o histórico de pedidos dele são apagados na hora e não dá para desfazer. Para voltar a ver os preços, o cliente precisa ser cadastrado de novo.</p>
        </DialogoConfirmacao>
      )}
    </section>
  );
}
