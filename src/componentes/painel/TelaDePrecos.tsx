'use client';

import { useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { editarPrecos } from '@/lib/painel/globais';
import { descartarItem, precosDeTrabalho } from '@/lib/painel/rascunho';
import { formatarReais } from '@/lib/precos/dinheiro';
import { CAMINHO_DOS_PRECOS, CATEGORIAS_DE_PRECO, MAXIMO_EM_CENTAVOS, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/esquema';
import { itensDePreco, type ItemDePreco } from '@/lib/precos/itens';
import { colarNaColuna, comPreco, faltaPreco, filtrarItens, precoDe } from '@/lib/precos/operacoes';
import { formatarPercentual, reajustar } from '@/lib/precos/reajuste';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PERIGO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ROTULO } from './classes';
import { CampoDePreco } from './CampoDePreco';
import { DialogoDeReajuste } from './DialogoDeReajuste';
import { useCentral, usePainel } from './ProvedorDoPainel';

type Grupo = { produtoId: string; produto: string; ativo: boolean; itens: { item: ItemDePreco; indice: number }[] };

/** Os itens da tela juntos por produto, guardando a posição de cada um na lista (é dela que a colagem desce). */
function agrupar(itens: ItemDePreco[]): Grupo[] {
  const grupos: Grupo[] = [];
  itens.forEach((item, indice) => {
    const ultimo = grupos.at(-1);
    if (ultimo?.produtoId === item.produtoId) ultimo.itens.push({ item, indice });
    else grupos.push({ produtoId: item.produtoId, produto: item.produto, ativo: item.ativo, itens: [{ item, indice }] });
  });
  return grupos;
}

/** No celular, o nome do tamanho em cima e os dois campos lado a lado embaixo; a partir de 640 px, tudo numa linha. */
const COLUNAS = 'grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]';

/** A tela "Preços" (spec da fase 8, §6.2): um preço por tamanho ou variante em cada categoria, com busca, filtro e colagem do Excel. */
export function TelaDePrecos() {
  const painel = usePainel();
  const central = useCentral();
  const [busca, setBusca] = useState('');
  const [soSemPreco, setSoSemPreco] = useState(false);
  /** Os itens sem preço na hora em que o filtro foi ligado: eles ficam na lista enquanto a pessoa os preenche. */
  const [semPrecoAoFiltrar, setSemPrecoAoFiltrar] = useState<ReadonlySet<string>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);
  const [reajustando, setReajustando] = useState(false);
  const { base, rascunho, conteudo } = painel;
  if (!base || !rascunho || !conteudo || !central) return null;

  const precos = precosDeTrabalho(base, rascunho);
  const todos = itensDePreco(conteudo);
  const faltando = todos.filter((i) => faltaPreco(precos, i.produtoId, i.chave)).length;
  const chaveDoItem = (i: ItemDePreco) => `${i.produtoId}/${i.chave}`;
  // Com o filtro ligado, o item que acabou de ficar completo não some na hora (o valor confirmado e o foco ficam onde estão): a lista só se refaz quando o filtro é ligado de novo.
  const naTela = filtrarItens(todos, busca, false, precos).filter(
    (i) => !soSemPreco || semPrecoAoFiltrar.has(chaveDoItem(i)) || faltaPreco(precos, i.produtoId, i.chave),
  );
  const grupos = agrupar(naTela);

  const trocar = (item: ItemDePreco, categoria: CategoriaDePreco, centavos: number | null) =>
    central.editar(editarPrecos((p) => comPreco(p, item.produtoId, item.chave, categoria, centavos)));

  const colar = (indice: number, categoria: CategoriaDePreco, valores: (number | null)[]) => {
    const colagem = colarNaColuna(precos, naTela, indice, categoria, valores);
    central.editar(editarPrecos((p) => colarNaColuna(p, naTela, indice, categoria, valores).precos));
    const sobra = colagem.sobraram > 0 ? ` ${colagem.sobraram} ${plural(colagem.sobraram, 'linha sobrou', 'linhas sobraram')}: a lista acabou antes.` : '';
    setAviso(`${colagem.colados} ${plural(colagem.colados, 'preço colado', 'preços colados')} em ${NOME_DA_CATEGORIA[categoria]}.${sobra}`);
  };

  const aplicarReajuste = (percentual: number, categorias: CategoriaDePreco[]) => {
    const { mudados, limitados } = reajustar(precos, percentual, categorias);
    central.editar(editarPrecos((p) => reajustar(p, percentual, categorias).precos));
    setReajustando(false);
    const onde = categorias.map((c) => NOME_DA_CATEGORIA[c]).join(' e ');
    const teto = limitados > 0 ? ` ${limitados} ${plural(limitados, 'preço passou', 'preços passaram')} do limite de R$ ${formatarReais(MAXIMO_EM_CENTAVOS)} e ficou nele.` : '';
    setAviso(
      `Reajuste de ${formatarPercentual(percentual)} aplicado em ${onde}: ${mudados} ${plural(mudados, 'preço mudou', 'preços mudaram')}.${teto} Confira e clique em Publicar, ou descarte as alterações.`,
    );
  };

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Preços</h1>
      <p className="mt-1 max-w-prose text-sm text-cinza">
        Um preço por tamanho ou variante, em cada categoria. Os preços nunca aparecem no site público: quando a área do cliente entrar no
        ar, cada cliente vai ver só os da categoria dele. Para colar uma coluna do Excel, cole no primeiro campo: os de baixo são preenchidos
        na ordem da lista.
      </p>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor="busca-precos" className={ROTULO}>
            Buscar produto ou REF
          </label>
          <input id="busca-precos" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} className={CAMPO} />
        </div>
        <button
          type="button"
          aria-pressed={soSemPreco}
          onClick={() => {
            setSemPrecoAoFiltrar(new Set(todos.filter((i) => faltaPreco(precos, i.produtoId, i.chave)).map(chaveDoItem)));
            setSoSemPreco(!soSemPreco);
          }}
          className={`${BOTAO_SECUNDARIO} aria-pressed:bg-marinho aria-pressed:text-white`}
        >
          Só sem preço ({faltando})
        </button>
        <button type="button" onClick={() => setReajustando(true)} className={BOTAO_SECUNDARIO}>
          Reajustar preços…
        </button>
        {rascunho.globais.precos !== undefined && (
          <button type="button" onClick={() => setConfirmarDescarte(true)} className={BOTAO_PERIGO}>
            Descartar alterações dos preços
          </button>
        )}
      </form>

      {faltando > 0 && (
        <p className={`${AVISO} mt-3`}>
          {faltando} {plural(faltando, 'item está', 'itens estão')} sem preço em alguma categoria.
        </p>
      )}
      <p role="status" className="mt-3 text-sm empty:hidden">
        {aviso}
      </p>
      {grupos.length === 0 && <p className="mt-8 text-center text-cinza">Nenhum item encontrado.</p>}

      <div className="mt-4 grid max-w-3xl gap-6">
        {grupos.map((grupo) => (
          <section key={grupo.produtoId} aria-labelledby={`precos-${grupo.produtoId}`} className={CARTAO}>
            <h2 id={`precos-${grupo.produtoId}`} className="texto-secao text-lg text-marinho">
              {grupo.produto}
              {!grupo.ativo && <span className="ml-2 align-middle font-mono text-[11px] uppercase text-cinza">inativo</span>}
            </h2>
            <div aria-hidden="true" className={`${COLUNAS} mt-2 font-mono text-[11px] uppercase text-cinza`}>
              <span className="hidden sm:block">Tamanho ou variante</span>
              {CATEGORIAS_DE_PRECO.map((categoria) => (
                <span key={categoria} className="text-right">
                  {NOME_DA_CATEGORIA[categoria]}
                </span>
              ))}
            </div>
            <ul>
              {grupo.itens.map(({ item, indice }) => (
                <li key={item.chave} className={`${COLUNAS} items-start border-b border-borda py-2 last:border-b-0`}>
                  <div className="col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-2 [overflow-wrap:anywhere] sm:col-span-1 sm:pt-2.5">
                    <span className="font-semibold text-marinho">{item.rotulo ?? 'Preço único'}</span>
                    {item.medida && <span className="font-mono text-[11px] text-cinza">{item.medida}</span>}
                    {item.ref && <span className="font-mono text-[11px] text-cinza">REF {item.ref}</span>}
                  </div>
                  {CATEGORIAS_DE_PRECO.map((categoria) => (
                    <CampoDePreco
                      key={categoria}
                      id={`preco-${item.produtoId}-${item.chave}-${categoria}`}
                      rotulo={`${item.produto}, ${item.rotulo ?? 'preço único'}, preço ${NOME_DA_CATEGORIA[categoria]}`}
                      valor={precoDe(precos, item.produtoId, item.chave, categoria)}
                      publicado={precoDe(base.precos, item.produtoId, item.chave, categoria)}
                      aoConfirmar={(centavos) => trocar(item, categoria, centavos)}
                      aoColar={(valores) => colar(indice, categoria, valores)}
                    />
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <DialogoDeReajuste aberto={reajustando} precos={precos} itens={todos} aoAplicar={aplicarReajuste} aoFechar={() => setReajustando(false)} />
      <DialogoConfirmacao
        aberto={confirmarDescarte}
        titulo="Descartar as alterações dos preços?"
        confirmar="Descartar"
        aoConfirmar={() => {
          central.editar((r, b) => descartarItem(r, b, CAMINHO_DOS_PRECOS));
          setConfirmarDescarte(false);
          setAviso(null);
        }}
        aoFechar={() => setConfirmarDescarte(false)}
      >
        Os preços voltam a ser os publicados.
      </DialogoConfirmacao>
    </div>
  );
}
