'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AVISO, BOTAO_SECUNDARIO, ERRO } from '@/componentes/clientes/classes';
import { armazemPedido } from '@/lib/pedido/armazem';
import type { ArmazemDeEnvios, EnvioSalvo } from '@/lib/pedido/envios';
import { pendentesParaTentar, tentarPendentes, type ResultadoDasTentativas } from '@/lib/pedido/gravar-no-historico';
import { dataHoraCurta } from '@/lib/texto/datas';

type Props = {
  /** A conta que entrou: só os envios dela são tentados. */
  email: string;
  api: Parameters<typeof tentarPendentes>[0]['api'];
  envios: ArmazemDeEnvios;
  /** Avisa quando algum envio entrou no histórico (Minha conta recarrega "Seus pedidos"). */
  aoGravar?: () => void;
  /** Só para testes. */
  agora?: () => number;
};

type Estado =
  | { tipo: 'tentando'; pendentes: EnvioSalvo[] }
  /** `focar`: a tentativa veio do botão "Tentar agora", e o foco vai para este resultado. */
  | { tipo: 'resultado'; resultado: ResultadoDasTentativas; focar: boolean };

const juntar = (textos: string[]) => (textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} e ${textos.at(-1)}`);

/** "Um pedido enviado em 03/11/2026 14:32" ou "2 pedidos enviados (03/11/2026 14:32 e 03/11/2026 14:33)". */
function quais(envios: readonly EnvioSalvo[]): { sujeito: string; varios: boolean } {
  const datas = envios.map((e) => dataHoraCurta(new Date(e.enviadoEm)));
  return datas.length === 1 ? { sujeito: `Um pedido enviado em ${datas[0]}`, varios: false } : { sujeito: `${datas.length} pedidos enviados (${juntar(datas)})`, varios: true };
}

function naoEntrou(envios: readonly EnvioSalvo[]): string {
  const { sujeito, varios } = quais(envios);
  return `${sujeito} ${varios ? 'não entraram' : 'não entrou'} no seu histórico.`;
}

/**
 * O pedido que foi para o WhatsApp mas não entrou no histórico (a gravação falhou na hora) é avisado e tentado de novo ao abrir a
 * página do pedido ou Minha conta, com o mesmo identificador, por até 24 horas (spec da fase 8, §8). Sem nada pendente, não aparece.
 */
export function AvisoDoHistorico({ email, api, envios, aoGravar, agora = () => Date.now() }: Props) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const vivo = useRef(true);

  const tentar = useCallback(async (focar: boolean) => {
    const pendentes = pendentesParaTentar(envios, email, agora());
    if (pendentes.length === 0) return;
    setEstado({ tipo: 'tentando', pendentes });
    const resultado = await tentarPendentes({ api, envios, email, agora: agora() });
    if (resultado.gravados.length > 0) {
      // O pedido já foi limpo enquanto a gravação esperava (a pessoa tocou em "Sim, limpar pedido"): o que acabou de entrar não precisa
      // mais evitar duplicar, e o mesmo pedido refeito depois será outro pedido, não uma regravação deste.
      if (armazemPedido.obter().itens.length === 0) envios.esquecerGravados();
      aoGravar?.();
    }
    if (vivo.current) setEstado({ tipo: 'resultado', resultado, focar });
  }, [api, envios, email, aoGravar, agora]);

  // Uma vez por vez que a página abre (ou que entra outra conta): repetir é pelo botão. A função mais nova fica numa referência para
  // o efeito não rodar de novo só porque quem chamou trocou de `aoGravar`.
  const ultimaTentativa = useRef(tentar);
  ultimaTentativa.current = tentar;
  useEffect(() => {
    vivo.current = true;
    void ultimaTentativa.current(false);
    return () => {
      vivo.current = false;
    };
  }, [email]);

  // "Tentar agora": o botão que a pessoa tocou sai da tela (entra "Tentando de novo…" e depois o resultado), e o foco iria para o início
  // da página. Quando o resultado chega, o foco vai para ele. O pedido de foco anda junto com o resultado, e não numa referência à
  // parte: o efeito do resultado anterior pode rodar só depois do toque no botão, e gastaria o pedido na caixa que está saindo.
  const resultadoNaTela = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (estado?.tipo === 'resultado' && estado.focar) resultadoNaTela.current?.focus();
  }, [estado]);

  if (!estado) return null;
  if (estado.tipo === 'tentando') {
    return (
      <p role="status" className={`${AVISO} mt-4`}>
        {naoEntrou(estado.pendentes)} Tentando de novo…
      </p>
    );
  }
  const { gravados, faltam, descartados } = estado.resultado;
  const datasGravadas = gravados.map((e) => dataHoraCurta(new Date(e.enviadoEm)));
  const recusados = descartados.length > 0 ? quais(descartados) : null;
  return (
    <div ref={resultadoNaTela} tabIndex={-1} className="mt-4 grid gap-3">
      {faltam.length > 0 && (
        <div role="alert" className={ERRO}>
          <p>{naoEntrou(faltam)} Vamos tentar de novo na próxima vez que você abrir esta página.</p>
          <button type="button" onClick={() => void tentar(true)} className={`${BOTAO_SECUNDARIO} mt-3`}>
            Tentar agora
          </button>
        </div>
      )}
      {gravados.length > 0 && (
        <p role="status" className={AVISO}>
          {gravados.length === 1 ? `O pedido enviado em ${datasGravadas[0]} entrou no seu histórico.` : `Os ${gravados.length} pedidos enviados (${juntar(datasGravadas)}) entraram no seu histórico.`}
        </p>
      )}
      {recusados && (
        <p role="status" className={AVISO}>
          {recusados.sujeito} {recusados.varios ? 'não puderam ser guardados no seu histórico: os produtos deles saíram do catálogo.' : 'não pôde ser guardado no seu histórico: os produtos dele saíram do catálogo.'}
        </p>
      )}
    </div>
  );
}
