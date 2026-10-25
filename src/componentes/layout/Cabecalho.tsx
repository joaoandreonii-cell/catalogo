import Link from 'next/link';
import { EntradaDoCliente } from '@/componentes/clientes/EntradaDoCliente';
import { Logo } from '@/componentes/marca/Logo';
import { BotaoPedido } from '@/componentes/pedido/BotaoPedido';
import { nomeCurto, type LinhaVisivel } from '@/lib/conteudo/consultas';
import { Busca } from './Busca';
import { LinkLinha } from './LinkLinha';
import { MenuCelular } from './MenuCelular';

const ATUAL = 'border-b-2 border-transparent aria-[current=page]:border-amarelo aria-[current=page]:text-white';

function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; vertical?: boolean }) {
  const item = `flex items-center gap-2 text-sm font-bold uppercase [font-stretch:75%] ${vertical ? 'min-h-11 px-4' : ''}`;
  return (
    <ul className={vertical ? 'flex flex-col' : 'flex items-center gap-7'}>
      {linhas.map(({ linha, numero, emBreve }) => (
        <li key={linha.id}>
          {emBreve ? (
            <span className={`${item} opacity-60`}>
              <span className="font-mono text-[10px] font-normal">{numero}</span> {nomeCurto(linha.nome)}
              <span className="border border-current px-1 font-mono text-[9px] font-normal">em breve</span>
            </span>
          ) : (
            <LinkLinha href={`/linha/${linha.id}`} className={`${item} ${ATUAL} hover:text-white`}>
              <span className="font-mono text-[10px] font-normal opacity-70">{numero}</span> {nomeCurto(linha.nome)}
            </LinkLinha>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * `areaDoCliente`: com a área do cliente ligada (a chave do Turnstile no build), o cabeçalho tem "Entrar" (spec da fase 8, §7.7). No
 * computador, ele fica na barra. No celular, vai para dentro do menu, que passa a se chamar "Menu": em 320 px, um quarto botão de
 * 44 px espremia o logo para 13 px (medido).
 */
export function Cabecalho({ linhas, nomeDaLoja, areaDoCliente = false }: { linhas: LinhaVisivel[]; nomeDaLoja: string; areaDoCliente?: boolean }) {
  return (
    <header className="sticky top-0 z-40 bg-marinho text-papel">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 min-[360px]:gap-4 sm:px-6 md:gap-8">
        {/*
          O oval é largo: no celular estreito ele encolhe para caber ao lado dos botões (que crescem quando o pedido tem
          itens), sem deformar. O link continua com 44 px de altura para o toque.
        */}
        <Link href="/" aria-label={`${nomeDaLoja}, página inicial`} className="flex min-h-11 min-w-0 items-center">
          <Logo variante="compacta" className="h-11 w-auto min-w-0 max-w-full object-contain object-left sm:h-12" />
        </Link>
        <nav aria-label="Linhas de produtos" className="hidden md:block">
          <ItensLinhas linhas={linhas} />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Busca />
          {areaDoCliente && (
            <div className="hidden md:flex">
              <EntradaDoCliente />
            </div>
          )}
          <BotaoPedido />
          <MenuCelular rotulo={areaDoCliente ? 'Menu' : 'Linhas'}>
            <div className="absolute right-0 z-50 mt-2 w-60 bg-marinho py-2 shadow-xl">
              <nav aria-label="Linhas de produtos (menu)">
                <ItensLinhas linhas={linhas} vertical />
              </nav>
              {areaDoCliente && (
                <div className="mt-2 border-t border-papel/20 pt-2">
                  <EntradaDoCliente variante="menu" />
                </div>
              )}
            </div>
          </MenuCelular>
        </div>
      </div>
    </header>
  );
}
