'use client';

import { useCallback, useEffect, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ItemHistorico } from '@/lib/api/tipos';
import { criarClienteApi, ErroDaApi, type ClienteApi } from '@/lib/painel/api';
import { dataHoraCurta } from '@/lib/texto/datas';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

const SELO = 'border border-current px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none';

type Alvo = { item: ItemHistorico; desfazer: boolean };

/** A tela "Histórico" (spec §9.6): as últimas 20 publicações, "Voltar para esta versão" e "Desfazer a última publicação". */
export function TelaDeHistorico({ api }: { api?: ClienteApi }) {
  const painel = usePainel();
  const central = useCentral();
  const [itens, setItens] = useState<ItemHistorico[] | null>(null);
  const [erro, setErro] = useState<{ mensagem: string } | null>(null);
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const [recusa, setRecusa] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      setItens(await (api ?? criarClienteApi()).historico());
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return void central?.iniciar();
      setErro({ mensagem: e instanceof ErroDaApi ? e.message : 'Não foi possível carregar o histórico. Tente de novo.' });
    }
  }, [api, central]);

  // Recarrega a lista também quando uma publicação ou restauração acaba de entrar (a lista ganha uma linha).
  const sha = painel.publicacao.fase === 'aguardando' || painel.publicacao.fase === 'no-ar' ? painel.publicacao.sha : null;
  useEffect(() => {
    void carregar();
  }, [carregar, sha]);

  if (!central) return null;
  const pendente = painel.alteracoes > 0;
  const emAndamento = ['validando', 'enviando-fotos', 'publicando'].includes(painel.publicacao.fase);
  const bloqueado = pendente || emAndamento;
  const atual = itens?.[0];
  const penultima = itens?.[1];

  async function voltar() {
    if (!alvo) return;
    const resultado = await central!.restaurar(alvo.item.sha);
    setAlvo(null);
    if (resultado.tipo === 'rascunho-pendente') setRecusa('Publique ou descarte o rascunho antes de voltar uma versão.');
    else setRecusa(null);
  }

  const descreve = (item: ItemHistorico) => `${dataHoraCurta(new Date(item.data))} · ${item.mensagem}`;
  const p = painel.publicacao;
  const restaurando = 'tipo' in p && p.tipo === 'restauracao';

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Histórico</h1>
      <p className="mt-1 text-sm text-cinza">As últimas 20 publicações que mexeram no catálogo. Voltar para uma versão cria uma publicação nova com o catálogo daquele dia; o código do site não muda.</p>

      {bloqueado && (
        <p role="status" className={`${AVISO} mt-4`}>
          {emAndamento ? 'Há uma publicação em andamento. Espere terminar para voltar uma versão.' : 'Publique ou descarte o rascunho antes de voltar uma versão.'}
        </p>
      )}
      {recusa && (
        <p role="alert" className={`${ERRO} mt-4`}>
          {recusa}
        </p>
      )}
      {restaurando && p.fase === 'aguardando' && (
        <p role="status" className={`${AVISO} mt-4`}>
          Versão restaurada. O site e os PDFs estão sendo atualizados, o que leva alguns minutos.
        </p>
      )}
      {restaurando && p.fase === 'no-ar' && (
        <div role="status" className={`${AVISO} mt-4 flex flex-wrap items-center justify-between gap-3`}>
          <strong>No ar ✓ (site e PDFs atualizados)</strong>
          <button type="button" onClick={() => central.dispensarPublicacao()} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      )}
      {restaurando && p.fase === 'expirou' && (
        <div role="alert" className={`${ERRO} mt-4 flex flex-wrap items-center justify-between gap-3`}>
          <p>A restauração não entrou no ar em 10 minutos. O build pode ter falhado: o site continua na versão anterior.</p>
          <button type="button" onClick={() => central.dispensarPublicacao()} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      )}
      {p.fase === 'falhou' && (
        <div role="alert" className={`${ERRO} mt-4 flex flex-wrap items-center justify-between gap-3`}>
          <p>{p.mensagem}</p>
          <button type="button" onClick={() => central.dispensarPublicacao()} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      )}

      {erro && (
        <div role="alert" className={`${ERRO} mt-4`}>
          <p>{erro.mensagem}</p>
          <button type="button" onClick={() => void carregar()} className={`${BOTAO_PRIMARIO} mt-3`}>
            Tentar de novo
          </button>
        </div>
      )}
      {!erro && itens === null && (
        <p role="status" className="mt-8 text-center font-mono text-sm uppercase text-cinza">
          Carregando o histórico…
        </p>
      )}
      {itens?.length === 0 && <p className="mt-8 text-center text-cinza">Ainda não há publicações.</p>}

      {penultima && atual && (
        <section aria-labelledby="titulo-desfazer" className={`${CARTAO} mt-4`}>
          <h2 id="titulo-desfazer" className="texto-secao text-lg text-marinho">
            Desfazer a última publicação
          </h2>
          <p className="mt-1 text-sm">Volta para a versão anterior a ela: {descreve(penultima)}.</p>
          <button type="button" disabled={bloqueado} onClick={() => setAlvo({ item: penultima, desfazer: true })} className={`${BOTAO_SECUNDARIO} mt-3`}>
            Desfazer a última publicação
          </button>
        </section>
      )}

      {itens && itens.length > 0 && (
        <ol className={`${CARTAO} mt-4`}>
          {itens.map((item, i) => (
            <li key={item.sha} className="grid gap-2 border-t border-borda py-3 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase text-cinza">{dataHoraCurta(new Date(item.data))}</p>
                <p className="font-semibold text-marinho [overflow-wrap:anywhere]">{item.mensagem}</p>
                <p className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                  <span className={`${SELO} ${item.origem === 'painel' ? 'text-marinho' : 'text-cinza'}`}>{item.origem === 'painel' ? 'Painel' : 'Outra origem'}</span>
                  {i === 0 && <span className={`${SELO} text-caramelo-acao`}>Versão atual</span>}
                </p>
              </div>
              <button type="button" disabled={bloqueado || i === 0} onClick={() => setAlvo({ item, desfazer: false })} className={BOTAO_SECUNDARIO}>
                Voltar para esta versão
              </button>
            </li>
          ))}
        </ol>
      )}

      <DialogoConfirmacao
        aberto={alvo !== null}
        titulo={alvo?.desfazer ? 'Desfazer a última publicação?' : 'Voltar para esta versão?'}
        confirmar={alvo?.desfazer ? 'Desfazer publicação' : 'Voltar para esta versão'}
        aoConfirmar={() => void voltar()}
        aoFechar={() => setAlvo(null)}
      >
        {alvo && <p className="font-mono text-xs">{descreve(alvo.item)}</p>}
        <p>Isso desfaz as publicações feitas depois desta. O catálogo volta a ser o daquele momento, fotos incluídas, numa publicação nova.</p>
      </DialogoConfirmacao>
    </div>
  );
}
