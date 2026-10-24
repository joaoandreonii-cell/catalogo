'use client';

import { Dialogo } from '@/componentes/comum/Dialogo';
import { descreverMudanca, type Importacao } from '@/lib/precos/planilha';
import { plural } from '@/lib/texto/plural';
import { AVISO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';

/** O que a janela mostra: lendo o arquivo, o arquivo que nem deu para ler, ou a comparação com os preços. */
export type EstadoDaImportacao = { arquivo: string } & ({ tipo: 'lendo' } | { tipo: 'falhou'; mensagem: string } | Importacao);

type Props = {
  estado: EstadoDaImportacao | null;
  aoAplicar: () => void;
  aoFechar: () => void;
};

/** Quantas linhas a janela lista de uma vez (mudanças ou erros); o resto vira "e mais N". */
const MAXIMO_NA_LISTA = 20;

function Lista({ itens, rotulo }: { itens: string[]; rotulo: string }) {
  const resto = itens.length - MAXIMO_NA_LISTA;
  return (
    <ul aria-label={rotulo} className="grid gap-1 font-mono text-xs">
      {itens.slice(0, MAXIMO_NA_LISTA).map((texto, i) => (
        <li key={i}>{texto}</li>
      ))}
      {resto > 0 && <li className="text-cinza">e mais {resto}</li>}
    </ul>
  );
}

/** O resumo da planilha importada (spec da fase 8, §14.3): nada muda no rascunho até a pessoa clicar em "Aplicar". */
export function DialogoDeImportacao({ estado, aoAplicar, aoFechar }: Props) {
  const fechar = (
    <button type="button" onClick={aoFechar} className={BOTAO_SECUNDARIO}>
      {estado?.tipo === 'pronta' ? 'Cancelar' : 'Fechar'}
    </button>
  );
  let corpo = null;
  if (estado?.tipo === 'lendo') corpo = <p role="status">Lendo {estado.arquivo}…</p>;
  else if (estado?.tipo === 'falhou') {
    corpo = (
      <p role="alert" className={ERRO}>
        {estado.mensagem}
      </p>
    );
  } else if (estado?.tipo === 'erros') {
    corpo = (
      <div role="alert" className={`${ERRO} grid gap-2`}>
        <p>
          <strong>Nada foi importado.</strong> Corrija {plural(estado.erros.length, 'este ponto', 'estes pontos')} na planilha e importe de novo:
        </p>
        <Lista itens={estado.erros} rotulo="Erros da planilha" />
      </div>
    );
  } else if (estado?.tipo === 'pronta') {
    const n = estado.mudancas.length;
    // A lista mostra só as primeiras linhas: o total de preços tirados fica à vista, para não passar despercebido.
    const semPreco = estado.mudancas.filter((m) => m.depois === undefined).length;
    corpo = (
      <>
        <p className="text-base font-semibold text-marinho">
          {n === 0 ? 'Nenhum preço muda.' : `${n} ${plural(n, 'preço muda', 'preços mudam')}:`}
        </p>
        {n > 0 && <Lista itens={estado.mudancas.map(descreverMudanca)} rotulo="Preços que mudam" />}
        {semPreco > 0 && (
          <p className="font-semibold text-marinho">
            {semPreco} {plural(semPreco, 'deles fica', 'deles ficam')} sem preço.
          </p>
        )}
        <p className="text-cinza">
          {estado.iguais} {plural(estado.iguais, 'preço fica igual', 'preços ficam iguais')}. Nada é publicado até você clicar em Publicar.
        </p>
        {estado.avisos.length > 0 && (
          <div className={`${AVISO} grid gap-1`}>
            {estado.avisos.map((aviso) => (
              <p key={aviso}>{aviso}</p>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <Dialogo aberto={estado !== null} titulo="Importar planilha" aoFechar={aoFechar} bloqueado={estado?.tipo === 'lendo'}>
      {estado && <p className="font-mono text-xs text-cinza [overflow-wrap:anywhere]">{estado.arquivo}</p>}
      {corpo}
      <div className="flex flex-wrap justify-end gap-2">
        {estado?.tipo !== 'lendo' && fechar}
        {estado?.tipo === 'pronta' && estado.mudancas.length > 0 && (
          <button type="button" onClick={aoAplicar} className={BOTAO_PRIMARIO}>
            Aplicar {estado.mudancas.length} {plural(estado.mudancas.length, 'mudança', 'mudanças')}
          </button>
        )}
      </div>
    </Dialogo>
  );
}
