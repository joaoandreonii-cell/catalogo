'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { AvisoDoHistorico } from '@/componentes/pedido/AvisoDoHistorico';
import type { ContaDoCliente } from '@/lib/api/tipos';
import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { CAMPOS_DO_CLIENTE, dadosParaMostrar, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { armazemDeEnvios, type ArmazemDeEnvios } from '@/lib/pedido/envios';
import { CamposDoCliente } from './CamposDoCliente';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';
import { SeusPedidos } from './SeusPedidos';

const ENTRAR = '/entrar?voltar=%2Fconta';
const COM_A_LOJA = 'Para mudar o e-mail ou o CNPJ, fale com a loja.';

type Aviso = { texto: string; erro: boolean; recarregar?: boolean };

/**
 * "Minha conta" (spec da fase 8, §7.8): os dados da empresa, que o cliente corrige na hora (menos o e-mail e o CNPJ), "Sair" e
 * "Excluir minha conta". Sem o sinal de quem entrou, nem chama a API: vai direto para Entrar.
 */
export function TelaDaConta({ api: apiDada, envios = armazemDeEnvios }: { api?: ApiDoSite; envios?: ArmazemDeEnvios }) {
  const router = useRouter();
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  /** Sobe quando um envio que não tinha entrado no histórico entra: "Seus pedidos" carrega de novo. */
  const [versaoDosPedidos, setVersaoDosPedidos] = useState(0);
  const pedidoGravado = useCallback(() => setVersaoDosPedidos((v) => v + 1), []);
  const [conta, setConta] = useState<ContaDoCliente | null>(null);
  const [dados, setDados] = useState<DadosDoCliente | null>(null);
  const [tentou, setTentou] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  /** A sessão acabou (ou a loja bloqueou): o sinal já foi apagado pela API, e a pessoa entra de novo. */
  const tratar = useCallback(
    (e: unknown, recarregar = false) => {
      if (e instanceof ErroDaApi && e.status === 401) return router.replace(ENTRAR);
      setAviso({ texto: e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.', erro: true, recarregar });
    },
    [router],
  );

  const carregar = useCallback(async () => {
    setAviso(null);
    try {
      const lida = await api.conta();
      setConta(lida);
      setDados(dadosParaMostrar(lida.dados));
      setTentou(false);
    } catch (e) {
      tratar(e, true);
    }
  }, [api, tratar]);

  // Uma vez, ao abrir: recarregar depois é só pelos botões (senão um "Dados salvos." sumiria na próxima renderização).
  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current) return;
    abriu.current = true;
    if (!armazemDoSinal.obter()) router.replace(ENTRAR);
    else void carregar();
  }, [carregar, router]);

  if (!conta || !dados) {
    return (
      <div className="mt-6">
        {aviso ? (
          <div role="alert" className={ERRO}>
            <p>{aviso.texto}</p>
            <button type="button" onClick={() => void carregar()} className={`${BOTAO_SECUNDARIO} mt-3`}>
              Tentar de novo
            </button>
          </div>
        ) : (
          <p role="status" className="font-mono text-xs uppercase text-cinza">
            Carregando a sua conta…
          </p>
        )}
      </div>
    );
  }

  const erros = tentou ? validarDadosDoCliente(dados) : {};

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!dados || !conta) return;
    setTentou(true);
    setAviso(null);
    const encontrados = validarDadosDoCliente(dados);
    const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => encontrados[campo]);
    if (primeiro) return document.getElementById(`conta-${primeiro.campo}`)?.focus();
    setOcupado(true);
    try {
      const salva = await api.salvarDados(dados, conta.alteradoEm);
      setConta(salva);
      setDados(dadosParaMostrar(salva.dados));
      setTentou(false);
      setAviso({ texto: 'Dados salvos.', erro: false });
    } catch (falha) {
      tratar(falha, falha instanceof ErroDaApi && falha.status === 409);
    } finally {
      setOcupado(false);
    }
  }

  async function sair() {
    try {
      await api.sair();
    } catch (falha) {
      // Sem rede, a sessão continua valendo: avisa em vez de fingir que saiu. Um 401 é uma sessão que já tinha acabado.
      if (!(falha instanceof ErroDaApi && falha.status === 401)) return setAviso({ texto: 'Não foi possível sair agora. Confira a conexão e tente de novo.', erro: true });
    }
    router.push('/');
  }

  async function excluir() {
    setExcluindo(false);
    try {
      await api.excluirConta();
      router.replace('/');
    } catch (falha) {
      tratar(falha);
    }
  }

  const mudar = (campo: CampoDoCliente, valor: string) => setDados((atual) => (atual ? { ...atual, [campo]: valor } : atual));

  return (
    <div className="mt-6 max-w-3xl space-y-8">
      <p className="text-lg">
        Olá, <strong>{conta.nome}</strong>. Os dados abaixo vão preenchidos nos seus pedidos.
      </p>
      <form noValidate onSubmit={salvar} className="space-y-5" aria-labelledby="conta-dados">
        <h2 id="conta-dados" className="texto-secao text-2xl text-marinho">
          Dados da empresa
        </h2>
        <CamposDoCliente prefixo="conta" dados={dados} erros={erros} aoMudar={mudar} somenteLeitura={{ email: COM_A_LOJA, cnpj: COM_A_LOJA }} />
        <button type="submit" disabled={ocupado} className={BOTAO}>
          Salvar alterações
        </button>
      </form>
      {aviso && (
        <div role={aviso.erro ? 'alert' : 'status'} className={aviso.erro ? ERRO : AVISO}>
          <p>{aviso.texto}</p>
          {aviso.recarregar && (
            <button type="button" onClick={() => void carregar()} className={`${BOTAO_SECUNDARIO} mt-3`}>
              Recarregar os dados
            </button>
          )}
        </div>
      )}
      <div>
        <AvisoDoHistorico email={conta.dados.email} api={api} envios={envios} aoGravar={pedidoGravado} />
        <SeusPedidos api={api} versao={versaoDosPedidos} />
      </div>
      <section aria-labelledby="conta-acesso" className="space-y-3 border-t-2 border-marinho pt-6">
        <h2 id="conta-acesso" className="texto-secao text-2xl text-marinho">
          Acesso e privacidade
        </h2>
        <p className="text-sm">
          Como os seus dados são usados está na{' '}
          <Link href="/privacidade" className={LINK}>
            Política de privacidade
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void sair()} className={BOTAO_SECUNDARIO}>
            Sair
          </button>
          <button type="button" onClick={() => setExcluindo(true)} className={`${BOTAO_SECUNDARIO} border-erro text-erro`}>
            Excluir minha conta…
          </button>
        </div>
      </section>
      <DialogoConfirmacao aberto={excluindo} titulo="Excluir a sua conta?" confirmar="Excluir minha conta" aoConfirmar={() => void excluir()} aoFechar={() => setExcluindo(false)}>
        <p>Os dados da empresa e o histórico dos seus pedidos são apagados na hora, e você sai do site. Para voltar a ver os preços, é preciso pedir um cadastro novo.</p>
      </DialogoConfirmacao>
    </div>
  );
}
