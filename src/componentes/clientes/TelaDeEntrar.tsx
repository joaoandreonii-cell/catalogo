'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { caminhoDeVolta } from '@/lib/clientes/area';
import { lerEmail } from '@/lib/clientes/dados';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { CampoDoCodigo } from './CampoDoCodigo';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, CAMPO, ERRO, LINK, ROTULO } from './classes';
import { VerificacaoContraRobos } from './VerificacaoContraRobos';

type Props = { chave: string; whatsapp: string; api?: ApiDoSite };

const SEM_ROBO = 'Espere a verificação contra robôs terminar e tente de novo.';
const mensagemDe = (e: unknown) => (e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');

/**
 * "Entrar" (spec da fase 8, §7.3): o e-mail e a verificação contra robôs pedem o código; depois, o código de 6 números abre a
 * sessão. A resposta ao pedido de código é a mesma para qualquer e-mail, para não revelar quem é cliente.
 */
export function TelaDeEntrar({ chave, whatsapp, api: apiDada }: Props) {
  const router = useRouter();
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  const sinal = useSyncExternalStore(armazemDoSinal.assinar, armazemDoSinal.obter, armazemDoSinal.obterServidor);
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [token, setToken] = useState<string | null>(null);
  /** Cada token do Turnstile vale um envio: trocar a chave monta a verificação de novo. */
  const [rodada, setRodada] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (etapa === 'codigo') titulo.current?.focus();
  }, [etapa]);

  async function pedirCodigo(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const lido = lerEmail(email);
    if (!lido) return setErro('E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.');
    if (!token) return setErro(SEM_ROBO);
    setOcupado(true);
    try {
      await api.pedirCodigo({ email: lido, finalidade: 'entrar', turnstile: token });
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

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (codigo.length !== 6) return setErro('Digite os 6 números do código.');
    setOcupado(true);
    try {
      await api.entrar(lerEmail(email)!, codigo);
      router.replace(caminhoDeVolta(new URLSearchParams(window.location.search).get('voltar')));
    } catch (falha) {
      setErro(mensagemDe(falha));
      setOcupado(false);
    }
  }

  const contato = (
    <p className="text-sm">
      Ainda não tem cadastro?{' '}
      <Link href="/cadastro" className={LINK}>
        Pedir cadastro
      </Link>
      . Dúvidas,{' '}
      <a href={linkWhatsApp(whatsapp)} className={LINK}>
        fale com a loja pelo WhatsApp
      </a>
      .
    </p>
  );

  return (
    <div className="mt-6 max-w-md space-y-5">
      {sinal && (
        <p className={AVISO}>
          Você já entrou como {sinal.nome}.{' '}
          <Link href="/conta" className={LINK}>
            Ir para Minha conta
          </Link>
        </p>
      )}
      {etapa === 'email' ? (
        <form noValidate onSubmit={pedirCodigo} className="space-y-4">
          <p>Digite o e-mail do cadastro. Mandamos um código de 6 números para você entrar, sem senha.</p>
          <div>
            <label htmlFor="entrar-email" className={ROTULO}>
              E-mail
            </label>
            <input id="entrar-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Ex.: compras@boavista.com.br" className={CAMPO} />
          </div>
          <VerificacaoContraRobos key={rodada} chave={chave} aoMudar={setToken} />
          <button type="submit" disabled={ocupado} className={BOTAO}>
            Enviar código
          </button>
        </form>
      ) : (
        <form noValidate onSubmit={entrar} className="space-y-4">
          <h2 ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
            Digite o código
          </h2>
          <p role="status" className={AVISO}>
            Se este e-mail tiver cadastro aprovado, o código chega em até um minuto. Confira também o spam.
          </p>
          <CampoDoCodigo valor={codigo} aoMudar={setCodigo} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={ocupado} className={BOTAO}>
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setErro(null);
                setEtapa('email');
              }}
              className={BOTAO_SECUNDARIO}
            >
              Pedir outro código
            </button>
          </div>
        </form>
      )}
      {erro && (
        <p role="alert" className={ERRO}>
          {erro}
        </p>
      )}
      {contato}
    </div>
  );
}
