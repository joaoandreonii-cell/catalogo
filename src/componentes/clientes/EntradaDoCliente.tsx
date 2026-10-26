'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { criarApiDoSite, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { ErroDaApi } from '@/lib/painel/api';

function Pessoa() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

const BOTAO = 'flex min-h-11 min-w-11 items-center justify-center gap-2 border border-papel/40 px-3 text-papel hover:bg-white/10';
const ITEM = 'flex min-h-11 w-full items-center gap-2 px-4 text-left text-sm font-bold uppercase [font-stretch:75%] hover:bg-white/10';

/**
 * O acesso do cliente no cabeçalho (spec da fase 8, §7.7). Quem não entrou vê "Entrar" (é o que o HTML estático traz, e o que
 * fica com o JavaScript desligado). Quem entrou vê o nome da empresa, com "Minha conta" e "Sair". Só aparece com a área do
 * cliente ligada (a chave do Turnstile no build), e nunca chama a API para saber quem é: o nome vem do sinal do navegador.
 * `variante="menu"`: as mesmas opções como itens do menu do celular.
 */
export function EntradaDoCliente({ api, variante = 'barra' }: { api?: ApiDoSite; variante?: 'barra' | 'menu' }) {
  const sinal = useSyncExternalStore(armazemDoSinal.assinar, armazemDoSinal.obter, armazemDoSinal.obterServidor);
  const caminho = usePathname();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const [semSair, setSemSair] = useState(false);

  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [caminho]);

  if (!sinal) {
    const voltar = caminho && caminho !== '/' && !/^\/(?:entrar|cadastro|conta)(?:\/|$)/.test(caminho) ? `?voltar=${encodeURIComponent(caminho)}` : '';
    if (variante === 'menu') {
      return (
        <Link href={`/entrar${voltar}`} className={ITEM}>
          <Pessoa />
          Entrar
        </Link>
      );
    }
    return (
      <Link href={`/entrar${voltar}`} aria-label="Entrar" className={BOTAO}>
        <Pessoa />
        <span aria-hidden="true" className="hidden font-mono text-xs uppercase sm:inline">
          Entrar
        </span>
      </Link>
    );
  }

  async function sair() {
    setSemSair(false);
    try {
      await (api ?? criarApiDoSite()).sair();
    } catch (falha) {
      // Sem rede, a sessão (cookie HttpOnly) continua valendo: o nome fica e a tela avisa, para ninguém achar que saiu. Um 401 é
      // uma sessão que já tinha acabado, e aí sair é só voltar ao início.
      if (!(falha instanceof ErroDaApi && falha.status === 401)) return setSemSair(true);
    }
    router.push('/');
  }

  const opcoes = (
    <>
      <p className="truncate px-4 pb-2 font-mono text-[11px] uppercase text-papel/75">{sinal.nome}</p>
      <Link href="/conta" className={ITEM}>
        Minha conta
      </Link>
      <button type="button" onClick={() => void sair()} className={ITEM}>
        Sair
      </button>
      {semSair && (
        <p role="alert" className="px-4 py-2 text-xs text-papel">
          Não foi possível sair agora. Confira a conexão e tente de novo.
        </p>
      )}
    </>
  );
  if (variante === 'menu') return opcoes;

  return (
    <details
      ref={menu}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && menu.current) menu.current.open = false;
      }}
    >
      <summary aria-label={`Conta de ${sinal.nome}`} className={`${BOTAO} cursor-pointer list-none`}>
        <Pessoa />
        <span aria-hidden="true" className="hidden max-w-[9rem] truncate font-mono text-xs uppercase sm:inline">
          {sinal.nome}
        </span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-56 bg-marinho py-2 text-papel shadow-xl">{opcoes}</div>
    </details>
  );
}
