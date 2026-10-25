'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { CAMPOS_DO_CLIENTE, clienteVazio, normalizarDadosDoCliente, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { CampoDoCodigo } from './CampoDoCodigo';
import { CamposDoCliente } from './CamposDoCliente';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';
import { VerificacaoContraRobos } from './VerificacaoContraRobos';

type Props = { chave: string; whatsapp: string; api?: ApiDoSite };
type Etapa = 'formulario' | 'codigo' | 'pronto';
/** O fim que não é erro: um e-mail que já tem cadastro, ou pedido em análise (só aparece depois do código). */
type Desfecho = { tipo: 'ja-cadastrado' | 'em-analise'; mensagem: string } | null;

const mensagemDe = (e: unknown) => (e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');

/**
 * "Pedir cadastro" (spec da fase 8, §7.2): o formulário fica no navegador; o servidor só recebe o e-mail para mandar o código.
 * Com o código certo, o pedido vai para a loja, que aprova no painel.
 */
export function TelaDeCadastro({ chave, whatsapp, api: apiDada }: Props) {
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  const [etapa, setEtapa] = useState<Etapa>('formulario');
  const [dados, setDados] = useState<DadosDoCliente>(clienteVazio);
  const [aceite, setAceite] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [rodada, setRodada] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [desfecho, setDesfecho] = useState<Desfecho>(null);
  const [ocupado, setOcupado] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (etapa !== 'formulario') titulo.current?.focus();
  }, [etapa, desfecho]);

  const erros = tentou ? validarDadosDoCliente(dados) : {};
  const faltaAceite = tentou && !aceite;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    setErro(null);
    const encontrados = validarDadosDoCliente(dados);
    const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => encontrados[campo]);
    if (primeiro) return document.getElementById(`cadastro-${primeiro.campo}`)?.focus();
    if (!aceite) return document.getElementById('cadastro-aceite')?.focus();
    if (!token) return setErro('Espere a verificação contra robôs terminar e tente de novo.');
    setOcupado(true);
    try {
      await api.pedirCodigo({ email: normalizarDadosDoCliente(dados).email, finalidade: 'cadastro', turnstile: token });
      setCodigo('');
      setEtapa('codigo');
    } catch (falha) {
      setErro(mensagemDe(falha));
    } finally {
      setToken(null);
      setRodada((n) => n + 1);
      setOcupado(false);
    }
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (codigo.length !== 6) return setErro('Digite os 6 números do código.');
    setOcupado(true);
    try {
      await api.pedirCadastro({ dados, codigo, aceite: true });
      setEtapa('pronto');
    } catch (falha) {
      if (falha instanceof ErroDaApi && (falha.codigo === 'ja-cadastrado' || falha.codigo === 'cadastro-em-analise')) {
        setDesfecho({ tipo: falha.codigo === 'ja-cadastrado' ? 'ja-cadastrado' : 'em-analise', mensagem: falha.message });
        setEtapa('pronto');
      } else setErro(mensagemDe(falha));
    } finally {
      setOcupado(false);
    }
  }

  const mudar = (campo: CampoDoCliente, valor: string) => setDados((atual) => ({ ...atual, [campo]: valor }));
  const alerta = erro && (
    <p role="alert" className={ERRO}>
      {erro}
    </p>
  );

  if (etapa === 'pronto') {
    return (
      <div className="mt-6 max-w-xl space-y-4">
        <h2 ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
          {desfecho ? 'Este e-mail já está com a loja' : 'Pedido enviado'}
        </h2>
        <p role="status" className={AVISO}>
          {desfecho?.mensagem ?? 'Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado.'}
        </p>
        {desfecho?.tipo === 'ja-cadastrado' ? (
          <Link href="/entrar" className={BOTAO}>
            Entrar
          </Link>
        ) : (
          <Link href="/" className={LINK}>
            Voltar ao catálogo
          </Link>
        )}
      </div>
    );
  }

  if (etapa === 'codigo') {
    return (
      <form noValidate onSubmit={confirmar} className="mt-6 max-w-md space-y-4">
        <h2 ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
          Confirme o e-mail
        </h2>
        <p role="status" className={AVISO}>
          Mandamos um código de 6 números para {normalizarDadosDoCliente(dados).email}. Ele chega em até um minuto; confira também o spam.
        </p>
        <CampoDoCodigo valor={codigo} aoMudar={setCodigo} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={ocupado} className={BOTAO}>
            Confirmar pedido
          </button>
          <button
            type="button"
            onClick={() => {
              setErro(null);
              setEtapa('formulario');
            }}
            className={BOTAO_SECUNDARIO}
          >
            Corrigir os dados
          </button>
        </div>
        {alerta}
      </form>
    );
  }

  return (
    <form noValidate onSubmit={enviar} className="mt-6 max-w-3xl space-y-5">
      <p>
        Para ver os preços e fazer pedidos com os dados da empresa já preenchidos. A loja analisa o pedido e avisa por e-mail. Já tem
        cadastro?{' '}
        <Link href="/entrar" className={LINK}>
          Entrar
        </Link>
        .
      </p>
      <CamposDoCliente prefixo="cadastro" dados={dados} erros={erros} aoMudar={mudar} />
      <div>
        <label className="flex items-start gap-3">
          <input
            id="cadastro-aceite"
            type="checkbox"
            checked={aceite}
            onChange={(e) => setAceite(e.target.checked)}
            aria-invalid={faltaAceite ? true : undefined}
            aria-describedby={faltaAceite ? 'cadastro-aceite-erro' : undefined}
            className="mt-1 size-5 shrink-0 accent-marinho"
          />
          <span>
            Li a{' '}
            <Link href="/privacidade" className={LINK}>
              Política de Privacidade
            </Link>{' '}
            e concordo com o uso destes dados para o cadastro e os pedidos.
          </span>
        </label>
        {faltaAceite && (
          <p id="cadastro-aceite-erro" className="mt-1 text-sm text-erro">
            Marque que leu a Política de Privacidade para enviar.
          </p>
        )}
      </div>
      <VerificacaoContraRobos key={rodada} chave={chave} aoMudar={setToken} />
      <button type="submit" disabled={ocupado} className={BOTAO}>
        Enviar pedido de cadastro
      </button>
      {alerta}
      <p className="text-sm">
        Dúvidas?{' '}
        <a href={linkWhatsApp(whatsapp)} className={LINK}>
          Fale com a loja pelo WhatsApp
        </a>
        .
      </p>
    </form>
  );
}
