'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { buscar } from '@/lib/busca/buscar';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import type { ProdutoIndice } from '@/lib/conteudo/indice';
import { urlWebp } from '@/lib/imagens/variantes';
import { plural } from '@/lib/texto/plural';

type Estado =
  | { tipo: 'ocioso' }
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; produtos: ProdutoIndice[] }
  | { tipo: 'erro' };

function editavel(alvo: EventTarget | null): boolean {
  return alvo instanceof HTMLElement && (alvo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName));
}

function Lupa() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

/** Busca do cabeçalho (spec §8.6): painel sobreposto com atalho "/", sobre o /catalogo.json. */
export function Busca() {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [aberto, setAberto] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [estado, setEstado] = useState<Estado>({ tipo: 'ocioso' });

  function carregar() {
    setEstado({ tipo: 'carregando' });
    carregarIndice().then(
      (indice) => setEstado({ tipo: 'pronto', produtos: indice.produtos }),
      () => setEstado({ tipo: 'erro' }),
    );
  }

  useEffect(() => {
    function aoTeclar(e: globalThis.KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || editavel(e.target)) return;
      e.preventDefault();
      if (dialogo.current?.open) campo.current?.focus();
      else setAberto(true);
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      campo.current?.focus();
      campo.current?.select();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  useEffect(() => {
    // Só ao abrir: carrega na primeira vez e tenta de novo se a última tentativa falhou.
    if (aberto && (estado.tipo === 'ocioso' || estado.tipo === 'erro')) carregar();
  }, [aberto]);

  const resultados = estado.tipo === 'pronto' ? buscar(estado.produtos, consulta) : [];

  let mensagem = '';
  if (estado.tipo === 'carregando') mensagem = 'Carregando o catálogo…';
  else if (estado.tipo === 'erro') mensagem = 'Não foi possível carregar a busca.';
  else if (estado.tipo === 'pronto') {
    if (!consulta.trim()) mensagem = 'Digite o nome, a referência ou um material.';
    else if (resultados.length === 0) mensagem = `Nenhum produto encontrado para "${consulta.trim()}".`;
    else mensagem = `${resultados.length} ${plural(resultados.length, 'resultado', 'resultados')}`;
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (!resultados[0]) return;
    setAberto(false);
    router.push(resultados[0].href);
  }

  function navegar(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = Array.from(lista.current?.querySelectorAll('a') ?? []);
    if (links.length === 0) return;
    e.preventDefault();
    const atual = links.indexOf(document.activeElement as HTMLAnchorElement);
    const proximo = e.key === 'ArrowDown' ? Math.min(atual + 1, links.length - 1) : atual - 1;
    if (proximo < 0) campo.current?.focus();
    else links[proximo].focus();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Buscar produto ou REF"
        aria-haspopup="dialog"
        aria-keyshortcuts="/"
        className="flex min-h-11 min-w-11 items-center justify-center gap-3 border border-papel/40 px-3 text-papel hover:bg-white/10 lg:w-72 lg:justify-start"
      >
        <Lupa />
        <span aria-hidden="true" className="hidden font-mono text-xs uppercase text-papel/80 lg:inline">
          Buscar produto ou REF
        </span>
        <kbd aria-hidden="true" className="ml-auto hidden border border-papel/40 px-1.5 font-mono text-[10px] lg:inline">
          /
        </kbd>
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby="busca-titulo"
        onClose={() => setAberto(false)}
        onClick={(e) => {
          if (e.target === dialogo.current) setAberto(false);
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-concreto p-0 text-tinta backdrop:bg-marinho/70 md:mx-auto md:mt-[10vh] md:h-fit md:max-w-2xl"
      >
        <div onKeyDown={navegar} className="flex h-full flex-col border-t-2 border-marinho p-4 md:h-auto md:max-h-[75vh]">
          <h2 id="busca-titulo" className="sr-only">
            Buscar no catálogo
          </h2>
          <form role="search" onSubmit={aoEnviar} className="flex gap-2">
            <label htmlFor="busca-campo" className="sr-only">
              Buscar produto ou referência
            </label>
            <input
              id="busca-campo"
              ref={campo}
              type="search"
              autoComplete="off"
              enterKeyHint="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              onKeyDown={(e) => {
                // O Chromium usa o Esc para limpar um campo de busca preenchido e não fecha o painel.
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setAberto(false);
                }
              }}
              placeholder="Nome, REF ou material"
              className="min-h-11 min-w-0 flex-1 border-2 border-marinho bg-white px-3 text-base placeholder:text-cinza"
            />
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="min-h-11 border border-marinho px-3 font-mono text-xs uppercase text-marinho hover:bg-white"
            >
              Fechar
            </button>
          </form>
          <p aria-live="polite" className="mt-3 font-mono text-[11px] uppercase text-cinza">
            {mensagem}
          </p>
          {estado.tipo === 'erro' && (
            <button
              type="button"
              onClick={() => {
                carregar();
                campo.current?.focus();
              }}
              className="mt-2 min-h-11 self-start border border-marinho px-4 font-mono text-xs uppercase text-marinho hover:bg-white"
            >
              Tentar de novo
            </button>
          )}
          <ul ref={lista} className="mt-2 min-h-0 flex-1 overflow-y-auto">
            {resultados.map((r) => (
              <li key={`${r.href}|${r.variacao?.rotulo ?? ''}`} className="border-b border-borda">
                <Link
                  href={r.href}
                  onClick={() => setAberto(false)}
                  className="flex min-h-11 items-center gap-3 p-2 hover:bg-caramelo-claro focus-visible:bg-caramelo-claro"
                >
                  <span className="size-12 shrink-0 bg-fundo-foto">
                    <img
                      src={urlWebp(r.produto.foto.arquivo, 400)}
                      alt=""
                      width={48}
                      height={48}
                      loading="lazy"
                      className="size-full object-cover mix-blend-multiply"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold [font-stretch:85%]">{r.produto.nome}</span>
                    <span className="block font-mono text-[11px] uppercase text-cinza">
                      {r.variacao
                        ? `${r.variacao.rotulo} · Ref. ${r.variacao.ref}`
                        : [r.produto.faixaRef, r.produto.categoria.nome].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
