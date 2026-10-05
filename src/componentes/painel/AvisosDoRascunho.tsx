'use client';

import { useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { textosDoConflito } from '@/lib/painel/navegacao';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

/** O que o painel precisa dizer sobre o rascunho em toda tela: onde ele fica guardado, o que mudou por fora e os conflitos (spec §9.5 e §12). */
export function AvisosDoRascunho() {
  const painel = usePainel();
  const central = useCentral();
  const [descartando, setDescartando] = useState(false);
  if (!central) return null;
  return (
    <div className="grid gap-3 empty:hidden">
      {painel.alteracoes > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-marinho bg-white px-4 py-3 text-sm">
          <p>
            O rascunho tem {painel.alteracoes} {plural(painel.alteracoes, 'alteração', 'alterações')},{' '}
            {painel.persistente
              ? `guardada${painel.alteracoes === 1 ? '' : 's'} neste navegador.`
              : `que se ${painel.alteracoes === 1 ? 'perde' : 'perdem'} se você fechar a página.`}
          </p>
          <button type="button" onClick={() => setDescartando(true)} className={BOTAO_SECUNDARIO}>
            Descartar rascunho
          </button>
        </div>
      )}
      {!painel.persistente && (
        <p role="status" className={AVISO}>
          Este navegador não permite guardar o rascunho: ele se perde se você fechar a página.
        </p>
      )}
      {!painel.salvo && (
        <p role="alert" className={ERRO}>
          Não foi possível guardar o rascunho neste navegador. Publique o que já fez antes de fechar a página.
        </p>
      )}
      {painel.precisaRecarregar && (
        <div role="alert" className={`${ERRO} flex flex-wrap items-center justify-between gap-3`}>
          <p>A publicação foi feita, mas não deu para atualizar esta tela. O que aparece pode ser o catálogo de antes.</p>
          <button type="button" onClick={() => void central.iniciar()} className={BOTAO_PRIMARIO}>
            Recarregar o catálogo
          </button>
        </div>
      )}
      {painel.desatualizado && (
        <div role="status" className={`${AVISO} flex flex-wrap items-center justify-between gap-3`}>
          <p>O catálogo publicado mudou desde o início deste rascunho. O que você não mexeu já está atualizado.</p>
          <button type="button" onClick={() => central.dispensarAvisos()} className={BOTAO_SECUNDARIO}>
            Entendi
          </button>
        </div>
      )}
      {painel.jaPublicados.length > 0 && (
        <p role="status" className={AVISO}>
          {plural(painel.jaPublicados.length, 'Este item já estava publicado', 'Estes itens já estavam publicados')} e saiu do rascunho: {painel.jaPublicados.join(', ')}.
        </p>
      )}
      {painel.conflitos.length > 0 && (
        <section aria-labelledby="titulo-conflitos" className={ERRO}>
          {/* Não é um título: o aviso fica acima do h1 da tela. A seção leva o nome dele (aria-labelledby). */}
          <p id="titulo-conflitos" className="texto-secao text-lg text-marinho">
            {plural(painel.conflitos.length, 'Um item mudou', `${painel.conflitos.length} itens mudaram`)} no catálogo publicado
          </p>
          <p className="mt-1">Resolva antes de publicar:</p>
          <ul className="mt-3 grid gap-4">
            {painel.conflitos.map((conflito) => {
              const textos = textosDoConflito(conflito);
              return (
                <li key={conflito.caminho} className="border-t border-borda pt-3">
                  <p className="font-semibold text-marinho">{conflito.rotulo}</p>
                  <p>{textos.descricao}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => central.resolverConflito(conflito.caminho, 'minha')} className={BOTAO_PRIMARIO}>
                      {textos.manter}
                    </button>
                    <button type="button" onClick={() => central.resolverConflito(conflito.caminho, 'publicada')} className={BOTAO_SECUNDARIO}>
                      {textos.descartar}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <DialogoConfirmacao
        aberto={descartando}
        titulo="Descartar o rascunho?"
        confirmar="Descartar rascunho"
        aoConfirmar={() => {
          setDescartando(false);
          void central.descartarRascunho();
        }}
        aoFechar={() => setDescartando(false)}
      >
        <p>Todas as alterações ainda não publicadas somem, inclusive as fotos novas. O catálogo publicado não muda.</p>
      </DialogoConfirmacao>
    </div>
  );
}
