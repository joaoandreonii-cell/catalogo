'use client';

import { useState } from 'react';
import { BOTAO_PRIMARIO } from './classes';
import { DialogoPublicar } from './DialogoPublicar';
import { usePainel } from './ProvedorDoPainel';

const EM_ANDAMENTO = ['validando', 'enviando-fotos', 'publicando', 'aguardando'];

/** O botão "Publicar" da barra de cima e o andamento da publicação, que continua visível depois de fechar o diálogo (spec §9.2 e §9.5). */
export function BarraDePublicacao() {
  const { fase, alteracoes, publicacao } = usePainel();
  const [aberto, setAberto] = useState(false);
  if (fase !== 'pronto') return null;

  const andamento = publicacao.fase !== 'ociosa' ? publicacao : null;
  let rotulo = 'Publicar';
  if (andamento && EM_ANDAMENTO.includes(andamento.fase)) rotulo = 'Publicando…';
  else if (andamento?.fase === 'no-ar') rotulo = 'No ar ✓';
  else if (andamento?.fase === 'expirou') rotulo = 'Não entrou no ar';
  else if (andamento?.fase === 'falhou') rotulo = 'Falhou';

  const desabilitado = andamento === null && alteracoes === 0;
  return (
    <>
      <button type="button" disabled={desabilitado} onClick={() => setAberto(true)} className={`${BOTAO_PRIMARIO} px-3 sm:px-4`}>
        {rotulo}
      </button>
      <DialogoPublicar aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  );
}
