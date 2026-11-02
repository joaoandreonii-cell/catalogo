'use client';

import { useMemo, useState } from 'react';
import { AvisoDosPrecos } from '@/componentes/clientes/AvisoDosPrecos';
import { useAreaDoCliente } from '@/componentes/clientes/useAreaDoCliente';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { usePedido, usePedidoPersistente } from '@/componentes/pedido/usePedido';
import { mostrarFotoDaVariante } from '@/componentes/produto/canalDaVariante';
import { CHAVE_SEM_EIXOS } from '@/lib/grade/celulas';
import { apenasValidas, definirQuantidade, linhaQueMudou, mesmasQuantidades, preencherLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
import type { VisaoGrade } from '@/lib/grade/visao';
import { armazemDaArea } from '@/lib/clientes/area-na-memoria';
import { armazemPedido } from '@/lib/pedido/armazem';
import { itemDoPedido, salvarItem } from '@/lib/pedido/pedido';
import { precoDoValor, textoDoTotal, valorDaGrade } from '@/lib/pedido/valores';
import { BarraGrade, type AvisoGrade } from './BarraGrade';
import { ControleQuantidade } from './ControleQuantidade';
import { ListaUmEixo } from './ListaUmEixo';
import { PlanilhaGrade } from './PlanilhaGrade';
import { PrecoUnitario } from './PrecoUnitario';
import { SanfonaGrade } from './SanfonaGrade';
import { useMidia } from './useMidia';

/** A planilha só cabe a partir de 900 px (spec §8.5); abaixo disso, a sanfona. */
export const MIDIA_PLANILHA = '(min-width: 900px)';

const ACAO =
  'min-h-11 border border-marinho bg-white/70 px-4 font-mono text-xs uppercase text-marinho hover:bg-white disabled:cursor-not-allowed disabled:border-borda disabled:text-cinza';

type Props = { visao: VisaoGrade; refDestacada: string | null };

/** Grade de pedido (spec §8.5): estado local que começa pelo pedido e só grava no botão principal. */
export function GradePedido({ visao, refDestacada }: Props) {
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  const planilha = useMidia(MIDIA_PLANILHA);
  // Quem entrou vê os preços da categoria dele (vêm da memória da página, nunca do pedido guardado); o anônimo não vê nada.
  const area = useAreaDoCliente();
  const precos = area.estado === 'pronto' ? (Object.hasOwn(area.precos, visao.produtoId) ? area.precos[visao.produtoId] : {}) : undefined;
  const item = itemDoPedido(pedido, visao.produtoId);
  const salvas = useMemo(() => apenasValidas(item?.quantidades ?? {}, visao.celulas), [item, visao.celulas]);
  // null: a grade mostra o que está no pedido. Ao editar, vale o rascunho, até o botão principal gravar.
  const [rascunho, setRascunho] = useState<Quantidades | null>(null);
  const [aviso, setAviso] = useState<AvisoGrade>(null);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);

  const quantidades = rascunho ?? salvas;
  const total = totalDe(quantidades);

  function mudar(proximas: Quantidades) {
    // A galeria vai para a foto da variante em que o lojista mexeu (spec da 7b, §3.1).
    const linha = linhaQueMudou(quantidades, proximas);
    if (linha) mostrarFotoDaVariante(linha);
    setRascunho(proximas);
    setAviso(null);
  }

  function gravar() {
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: visao.produtoId, nome: visao.nome, quantidades }));
    setRascunho(null);
    setAviso(total > 0 ? 'adicionado' : 'removido');
  }

  function preencher() {
    if (!selecionada) return;
    const [principalId] = selecionada.split('|');
    mudar(preencherLinha(visao, quantidades, principalId, quantidades[selecionada] ?? 0));
  }

  let botao: { rotulo: string; desabilitado: boolean };
  if (!item) botao = { rotulo: total > 0 ? `Adicionar ao pedido (${total} un.)` : 'Adicionar ao pedido', desabilitado: total === 0 };
  else if (total === 0) botao = { rotulo: 'Remover do pedido', desabilitado: false };
  else botao = { rotulo: 'Atualizar pedido', desabilitado: mesmasQuantidades(quantidades, salvas) };

  const forma = { visao, quantidades, refDestacada, aoMudar: mudar, precos };
  const valor = precos && total > 0 ? textoDoTotal(valorDaGrade(visao, quantidades, precos)) : null;

  return (
    <div>
      <AvisoDosPrecos area={area} aoTentar={() => void armazemDaArea.recarregar()} className="mb-3" />
      {visao.forma !== 'sem-eixos' && (
        <div className="mb-3 flex flex-wrap justify-end gap-2">
          {visao.forma === 'dois-eixos' && planilha && (
            <button type="button" onClick={preencher} disabled={!selecionada} className={ACAO}>
              Preencher linha
            </button>
          )}
          <button type="button" onClick={() => setConfirmandoLimpar(true)} disabled={total === 0} className={ACAO}>
            Limpar
          </button>
        </div>
      )}
      {visao.forma === 'sem-eixos' && (
        <div className="flex flex-wrap items-center gap-4">
          <span aria-hidden="true" className="font-mono text-xs uppercase text-cinza">
            Quantidade
          </span>
          <ControleQuantidade
            rotulo="Quantidade"
            valor={quantidades[CHAVE_SEM_EIXOS] ?? 0}
            aoMudar={(n) => mudar(definirQuantidade(quantidades, CHAVE_SEM_EIXOS, n))}
          />
          {precos && (
            <span className="font-mono text-xs text-cinza">
              <PrecoUnitario centavos={precoDoValor(null, CHAVE_SEM_EIXOS, precos)} />
            </span>
          )}
        </div>
      )}
      {visao.forma === 'um-eixo' && <ListaUmEixo {...forma} />}
      {visao.forma === 'dois-eixos' &&
        (planilha ? <PlanilhaGrade {...forma} aoSelecionar={setSelecionada} /> : <SanfonaGrade {...forma} />)}
      <BarraGrade
        total={total}
        rotuloBotao={botao.rotulo}
        desabilitado={botao.desabilitado}
        aoConfirmar={gravar}
        aviso={aviso}
        persistente={persistente}
        valor={valor}
      />
      <DialogoConfirmacao
        aberto={confirmandoLimpar}
        titulo="Limpar a grade?"
        confirmar="Limpar"
        aoConfirmar={() => {
          mudar({});
          setConfirmandoLimpar(false);
        }}
        aoFechar={() => setConfirmandoLimpar(false)}
      >
        <p>Todas as quantidades desta grade voltam a zero. O pedido só muda quando você clicar no botão abaixo da grade.</p>
      </DialogoConfirmacao>
    </div>
  );
}
