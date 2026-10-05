'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Dialogo } from '@/componentes/comum/Dialogo';
import { URL_DAS_IMPLANTACOES } from '@/lib/painel/links';
import { descricaoDoItem, mensagemAutomatica } from '@/lib/painel/pedido';
import { itensAlterados } from '@/lib/painel/rascunho';
import { validarTrabalho } from '@/lib/painel/validar';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
import { useCentral, usePainel } from './ProvedorDoPainel';

type Props = { aberto: boolean; aoFechar: () => void };

const EM_ANDAMENTO = ['validando', 'enviando-fotos', 'publicando'];

/** O diálogo "Publicar" (spec §9.5): confere o que vai, bloqueia por erro, mostra o andamento e termina em "No ar ✓". */
export function DialogoPublicar({ aberto, aoFechar }: Props) {
  const painel = usePainel();
  const central = useCentral();
  const { base, rascunho, publicacao } = painel;
  const itens = useMemo(() => (base && rascunho ? itensAlterados(base, rascunho) : []), [base, rascunho]);
  const problemas = useMemo(() => (aberto && base && rascunho ? validarTrabalho(base, rascunho) : []), [aberto, base, rascunho]);
  if (!central || !base || !rascunho) return null;

  const emAndamento = EM_ANDAMENTO.includes(publicacao.fase);
  const erros = problemas.filter((p) => p.nivel === 'erro');
  const avisos = problemas.filter((p) => p.nivel === 'aviso');
  const comConflito = painel.conflitos.length > 0;
  const fechar = () => {
    central.dispensarPublicacao();
    aoFechar();
  };

  /** O que vai ser publicado: conflitos, erros, avisos, a lista de arquivos, a mensagem do histórico e os botões. */
  const revisao = (textoDeFechar: string) => (
    <>
      {comConflito && (
        <p role="alert" className={ERRO}>
          Há itens que mudaram no catálogo publicado. Resolva os conflitos no alto da página antes de publicar.
        </p>
      )}
      {erros.length > 0 && (
        <section aria-labelledby="titulo-erros-publicar" className={ERRO}>
          <h3 id="titulo-erros-publicar" className="font-bold text-marinho">
            Corrija antes de publicar
          </h3>
          <ul className="mt-2 grid gap-1">
            {erros.map((p) => (
              <li key={`${p.onde}|${p.mensagem}`}>
                <Link href={p.href} onClick={aoFechar} className="inline-flex min-h-11 items-center font-semibold text-marinho underline">
                  {p.onde}
                </Link>
                : {p.mensagem}
              </li>
            ))}
          </ul>
        </section>
      )}
      {avisos.length > 0 && (
        <section aria-labelledby="titulo-avisos-publicar" className={AVISO}>
          <h3 id="titulo-avisos-publicar" className="font-bold text-marinho">
            Atenção (não impede de publicar)
          </h3>
          <ul className="mt-2 grid gap-1">
            {avisos.map((p) => (
              <li key={`${p.onde}|${p.mensagem}`}>
                <Link href={p.href} onClick={aoFechar} className="inline-flex min-h-11 items-center font-semibold text-marinho underline">
                  {p.onde}
                </Link>
                : {p.mensagem}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ul className="grid gap-1 border-t border-borda pt-3 font-mono text-xs">
        {itens.map((item) => (
          <li key={item.caminho}>{descricaoDoItem(item)}</li>
        ))}
      </ul>
      <p className="text-cinza">
        Mensagem no histórico: <span className="font-mono text-xs text-tinta">{mensagemAutomatica(base, rascunho)}</span>
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={fechar} className={BOTAO_SECUNDARIO}>
          {textoDeFechar}
        </button>
        <button type="button" disabled={erros.length > 0 || comConflito || itens.length === 0} onClick={() => void central.publicar()} className={BOTAO_PRIMARIO}>
          {publicacao.fase === 'falhou' && publicacao.repetivel ? 'Tentar de novo' : 'Publicar agora'}
        </button>
      </div>
    </>
  );

  let titulo = `Publicar ${itens.length} ${plural(itens.length, 'alteração', 'alterações')}`;
  let corpo;
  if (publicacao.fase === 'validando' || publicacao.fase === 'enviando-fotos' || publicacao.fase === 'publicando') {
    titulo = 'Publicando…';
    corpo = (
      <p role="status">
        {publicacao.fase === 'validando' && 'Conferindo o conteúdo…'}
        {publicacao.fase === 'enviando-fotos' && `Enviando fotos ${Math.min(publicacao.enviadas + 1, publicacao.total)}/${publicacao.total}`}
        {publicacao.fase === 'publicando' && 'Enviando as alterações para o catálogo…'}
      </p>
    );
  } else if (publicacao.fase === 'aguardando') {
    titulo = 'Publicando…';
    corpo = (
      <>
        <p role="status">As alterações já foram enviadas. O site e os PDFs estão sendo atualizados, o que leva alguns minutos.</p>
        <p className="text-cinza">Você pode fechar esta janela e seguir trabalhando: o andamento aparece na barra de cima.</p>
        {itens.length > 0 ? (
          <>
            <p className="border-t border-borda pt-3 font-semibold text-marinho">Há alterações novas, ainda não publicadas. Dá para publicá-las agora, sem esperar o site.</p>
            {revisao('Fechar')}
          </>
        ) : (
          <div className="flex justify-end">
            <button type="button" onClick={fechar} className={BOTAO_SECUNDARIO}>
              Fechar
            </button>
          </div>
        )}
      </>
    );
  } else if (publicacao.fase === 'no-ar') {
    titulo = publicacao.tipo === 'restauracao' ? 'Versão restaurada' : 'Publicado';
    corpo = (
      <>
        <p role="status" className="font-bold text-marinho">
          No ar ✓ (site e PDFs atualizados)
        </p>
        <div className="flex justify-end">
          <button type="button" onClick={fechar} className={BOTAO_PRIMARIO}>
            Fechar
          </button>
        </div>
      </>
    );
  } else if (publicacao.fase === 'expirou') {
    titulo = 'A publicação não entrou no ar';
    corpo = (
      <>
        <p role="alert" className={ERRO}>
          Passaram 10 minutos e o site ainda não mostra esta publicação. O build pode ter falhado: o site continua na versão anterior.
        </p>
        <p>
          <a href={URL_DAS_IMPLANTACOES} target="_blank" rel="noreferrer" className="font-semibold text-marinho underline">
            Ver as implantações na Cloudflare
          </a>
        </p>
        <div className="flex justify-end">
          <button type="button" onClick={fechar} className={BOTAO_SECUNDARIO}>
            Fechar
          </button>
        </div>
      </>
    );
  } else {
    // Ociosa (ou falhou): o que vai ser publicado.
    corpo = (
      <>
        {publicacao.fase === 'falhou' && (
          <p role="alert" className={ERRO}>
            {publicacao.mensagem}
          </p>
        )}
        {revisao('Cancelar')}
      </>
    );
  }

  return (
    <Dialogo aberto={aberto} titulo={titulo} aoFechar={aoFechar} bloqueado={emAndamento}>
      {corpo}
    </Dialogo>
  );
}
