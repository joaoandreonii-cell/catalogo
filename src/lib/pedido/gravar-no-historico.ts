import type { PedidoGravado, PedidoParaGravar } from '../api/tipos';
import { ErroDaApi } from '../painel/api';
import type { ArmazemDeEnvios, EnvioSalvo } from './envios';

/** Só o que este arquivo pede da API do site. */
type ApiDeGravacao = { gravarPedido(pedido: PedidoParaGravar, opcoes?: { keepalive?: boolean }): Promise<PedidoGravado> };

const paraGravar = (envio: EnvioSalvo): PedidoParaGravar => ({ identificador: envio.identificador, enviadoEm: envio.enviadoEm, itens: envio.itens, observacoes: envio.observacoes });

/**
 * Grava no histórico o pedido que acaba de ir para o WhatsApp (spec da fase 8, §8). Roda dentro do clique de enviar: a chamada à API
 * sai antes de qualquer espera, com `keepalive` para terminar mesmo que o celular troque de aplicativo, e nada aqui atrasa o
 * WhatsApp nem mostra erro. Se a gravação falha, o envio fica pendente no navegador e é tentado de novo (`tentarPendentes`).
 */
export function enviarAoHistorico(entrada: { api: ApiDeGravacao; envios: ArmazemDeEnvios; email: string; itens: PedidoParaGravar['itens']; observacoes: string; agora?: number }): Promise<'gravado' | 'pendente'> {
  const envio = entrada.envios.registrar(entrada.email, entrada.itens, entrada.observacoes, entrada.agora ?? Date.now());
  return entrada.api.gravarPedido(paraGravar(envio), { keepalive: true }).then(
    () => {
      entrada.envios.marcarGravado(envio.identificador);
      return 'gravado';
    },
    () => 'pendente',
  );
}

export type ResultadoDasTentativas = { gravados: EnvioSalvo[]; faltam: EnvioSalvo[]; descartados: EnvioSalvo[] };

/**
 * Tenta de novo o que ficou sem entrar no histórico (ao abrir o pedido ou Minha conta), com o mesmo identificador. Sessão que acabou
 * (401) e limite de envios (429) param tudo: o resto também falharia. Um pedido recusado (400) nunca vai dar certo e é descartado.
 */
export async function tentarPendentes(entrada: { api: ApiDeGravacao; envios: ArmazemDeEnvios; email: string; agora?: number }): Promise<ResultadoDasTentativas> {
  const resultado: ResultadoDasTentativas = { gravados: [], faltam: [], descartados: [] };
  const pendentes = entrada.envios.pendentes(entrada.email, entrada.agora ?? Date.now());
  for (const [i, envio] of pendentes.entries()) {
    try {
      await entrada.api.gravarPedido(paraGravar(envio));
      entrada.envios.marcarGravado(envio.identificador);
      resultado.gravados.push(envio);
    } catch (e) {
      const status = e instanceof ErroDaApi ? e.status : 0;
      if (status === 400) {
        entrada.envios.descartar(envio.identificador);
        resultado.descartados.push(envio);
      } else {
        resultado.faltam.push(envio);
        if (status === 401 || status === 429) {
          resultado.faltam.push(...pendentes.slice(i + 1));
          break;
        }
      }
    }
  }
  return resultado;
}
