'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Logo } from '@/componentes/marca/Logo';
import { criarClienteApi, ErroDaApi } from '@/lib/painel/api';
import { criarApiDeClientes } from '@/lib/painel/api-clientes';
import { pedidosPendentes } from '@/lib/painel/clientes';
import { enderecoDeEntrada, ROTA_DE_ENTRADA, TELAS, telaDoCaminho } from '@/lib/painel/navegacao';
import { plural } from '@/lib/texto/plural';
import { AvisosDoRascunho } from './AvisosDoRascunho';
import { BarraDePublicacao } from './BarraDePublicacao';
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
import { ContextoDosPendentes } from './PendentesDeClientes';
import { useCentral, usePainel } from './ProvedorDoPainel';

function Carregando({ texto = 'Carregando o painel…' }: { texto?: string }) {
  return (
    <p role="status" className="py-16 text-center font-mono text-sm uppercase text-cinza">
      {texto}
    </p>
  );
}

function ErroDeAbertura() {
  const painel = usePainel();
  const central = useCentral();
  return (
    <section aria-labelledby="titulo-erro" className={`${ERRO} mt-6`}>
      <h1 id="titulo-erro" className="texto-secao text-2xl text-marinho">
        Não foi possível abrir o painel
      </h1>
      <p className="mt-2">{painel.mensagemDeErro}</p>
      {painel.repetivel && (
        <button type="button" onClick={() => void central?.iniciar()} className={`${BOTAO_PRIMARIO} mt-4`}>
          Tentar de novo
        </button>
      )}
    </section>
  );
}

/** O catálogo publicado não passa nas regras do build: não há o que editar, mas o histórico ainda deixa voltar a uma versão boa. */
function CatalogoInvalido() {
  const painel = usePainel();
  const erros = painel.problemasDoCatalogo.filter((p) => p.nivel === 'erro');
  return (
    <section aria-labelledby="titulo-invalido" className={`${ERRO} mt-6`}>
      <h1 id="titulo-invalido" className="texto-secao text-2xl text-marinho">
        O catálogo publicado tem problemas
      </h1>
      <p className="mt-2">
        O painel não edita um catálogo que o site recusaria. Volte para uma versão anterior no histórico, ou peça ajuda a quem cuida do site.
      </p>
      <ul className="mt-3 list-disc pl-5 font-mono text-xs">
        {erros.map((p, i) => (
          <li key={i}>
            {p.caminho ? `${p.caminho}: ` : ''}
            {p.mensagem}
          </li>
        ))}
      </ul>
      <Link href="/admin/historico" className={`${BOTAO_PRIMARIO} mt-4`}>
        Abrir o histórico
      </Link>
    </section>
  );
}

/** A mensagem do servidor no meio de uma frase (depois dos dois-pontos) começa em minúscula, salvo sigla ou nome como "GitHub". */
function seguindoODoisPontos(mensagem: string): string {
  return /^\p{Lu}\p{Ll}*(?![\p{L}\p{N}])/u.test(mensagem) ? mensagem.charAt(0).toLowerCase() + mensagem.slice(1) : mensagem;
}

function Estrutura({ children }: { children: ReactNode }) {
  const painel = usePainel();
  const central = useCentral();
  const caminho = usePathname();
  const router = useRouter();
  const parametros = useSearchParams().toString();
  const atual = parametros ? `${caminho}?${parametros}` : caminho;
  const tela = telaDoCaminho(caminho);
  /** Por que o "Sair" não saiu (`null` enquanto não falhou). */
  const [falhaAoSair, setFalhaAoSair] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState<number | null>(null);
  const contextoDosPendentes = useMemo(() => ({ pendentes, definir: setPendentes }), [pendentes]);
  const aberto = painel.fase === 'pronto' || painel.fase === 'conteudo-invalido';

  useEffect(() => {
    if (painel.fase === 'sem-sessao') router.replace(enderecoDeEntrada(atual));
  }, [painel.fase, atual, router]);

  // "Clientes (N)" no menu: os pedidos de cadastro esperando a loja. Sem o banco ligado, o menu só não mostra o número.
  useEffect(() => {
    if (!aberto) return;
    let ativo = true;
    criarApiDeClientes()
      .lista()
      .then(
        (lista) => ativo && setPendentes(pedidosPendentes(lista.clientes).length),
        () => ativo && setPendentes(null),
      );
    return () => {
      ativo = false;
    };
  }, [aberto]);

  async function sair() {
    setFalhaAoSair(null);
    try {
      await criarClienteApi().logout();
    } catch (e) {
      // Sem resposta, ou com o servidor recusando, o cookie da sessão continua no navegador: a pessoa precisa saber que não saiu.
      // Só a falta de resposta é caso de conferir a internet; uma recusa traz a mensagem do servidor.
      const recusa = e instanceof ErroDaApi && e.status !== 0 ? seguindoODoisPontos(e.message) : null;
      setFalhaAoSair(recusa ?? 'confira a internet e tente de novo.');
      return;
    }
    router.replace(ROTA_DE_ENTRADA);
    await central?.iniciar();
  }

  let conteudo: ReactNode;
  if (painel.fase === 'carregando') conteudo = <Carregando />;
  else if (painel.fase === 'sem-sessao') conteudo = <Carregando texto="Indo para a entrada…" />;
  else if (painel.fase === 'erro') conteudo = <ErroDeAbertura />;
  else if (painel.fase === 'conteudo-invalido' && tela !== '/admin/historico') conteudo = <CatalogoInvalido />;
  else conteudo = children;

  return (
    <div className="min-h-screen bg-concreto text-tinta">
      <a
        href="#conteudo-do-painel"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-papel focus:px-4 focus:py-3 focus:text-marinho"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-40 bg-marinho text-papel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6">
          <Link href="/admin" aria-label="Painel do catálogo, página inicial" className="flex min-h-11 shrink-0 items-center">
            {/* No celular o oval (largo) fica com 24 px de altura para "Nada para publicar", Publicar e Sair caberem na linha em 390 px. */}
            <Logo variante="compacta" className="h-6 w-auto sm:h-10" />
          </Link>
          <span className="hidden font-mono text-xs uppercase sm:inline">Painel</span>
          <p role="status" className="ml-auto text-right font-mono text-[11px] uppercase leading-tight sm:text-xs">
            {painel.alteracoes > 0
              ? `${painel.alteracoes} ${plural(painel.alteracoes, 'alteração não publicada', 'alterações não publicadas')}`
              : 'Nada para publicar'}
          </p>
          <BarraDePublicacao />
          <button type="button" onClick={() => void sair()} className={`${BOTAO_SECUNDARIO} border-papel/50 text-papel hover:bg-white/10`}>
            Sair
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl md:gap-6 md:px-6">
        <nav
          aria-label="Telas do painel"
          className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-marinho bg-papel md:sticky md:inset-x-auto md:bottom-auto md:top-16 md:h-fit md:w-52 md:shrink-0 md:border-t-0 md:py-6"
        >
          {/*
            No celular, sete telas em 304 px (43 px cada): o rótulo curto usa a Archivo bem estreita (62,5%), com 10 px abaixo de
            360 px de tela. Medido no navegador: "Produtos" e "Histórico" ocupam 39 px; a 75%, com 11 px, ocupavam 50.
          */}
          <ul className="grid grid-cols-7 md:grid-cols-1">
            {TELAS.map((t) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={tela === t.href ? 'page' : undefined}
                  className="relative flex min-h-14 items-center justify-center px-0 text-center text-[10px] font-bold uppercase text-marinho [font-stretch:62.5%] min-[360px]:text-[11px] md:font-mono md:font-semibold md:[font-stretch:100%] aria-[current=page]:bg-marinho aria-[current=page]:text-white md:min-h-11 md:justify-start md:px-3 md:text-xs md:hover:bg-white md:aria-[current=page]:hover:bg-marinho"
                >
                  <span className="md:hidden">{t.curto}</span>
                  <span className="hidden md:inline">{t.rotulo}</span>
                  {t.href === '/admin/clientes' && pendentes ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute right-0.5 top-1 bg-amarelo px-1 font-mono text-[10px] leading-4 text-marinho md:static md:ml-2"
                      >
                        {pendentes}
                      </span>
                      <span className="sr-only"> ({pendentes} aguardando aprovação)</span>
                    </>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main id="conteudo-do-painel" className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 md:px-0 md:pb-10 md:pt-6">
          {falhaAoSair && (
            <p role="alert" className={`${ERRO} mb-3`}>
              Não foi possível sair: {falhaAoSair} Enquanto isso, a sessão continua aberta neste navegador.
            </p>
          )}
          {aberto ? <AvisosDoRascunho /> : null}
          <ContextoDosPendentes.Provider value={contextoDosPendentes}>{conteudo}</ContextoDosPendentes.Provider>
        </main>
      </div>
    </div>
  );
}

/** O molde das telas do painel: barra de cima, menu, avisos do rascunho e, no meio, a tela (ou o "carregando", o erro ou o catálogo inválido). */
export function MoldeDoPainel({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Estrutura>{children}</Estrutura>
    </Suspense>
  );
}
