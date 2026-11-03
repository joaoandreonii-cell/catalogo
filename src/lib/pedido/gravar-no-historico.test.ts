import { describe, expect, it, vi } from 'vitest';
import type { PedidoGravado, PedidoParaGravar } from '../api/tipos';
import { ErroDaApi } from '../painel/api';
import { criarArmazemDeEnvios } from './envios';
import { enviarAoHistorico, pendentesParaTentar, tentarPendentes } from './gravar-no-historico';

const AGORA = Date.UTC(2026, 10, 3, 15, 0, 0);
const EMAIL = 'compras@boavista.com.br';
const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };

function armazem() {
  const guardado = new Map<string, string>();
  const storage = { getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => void guardado.set(c, v), removeItem: (c: string) => void guardado.delete(c) } as Storage;
  let n = 0;
  return criarArmazemDeEnvios(() => storage, () => `identificador-${String(++n).padStart(4, '0')}-0000`);
}

type Gravar = (pedido: PedidoParaGravar, opcoes?: { keepalive?: boolean }) => Promise<PedidoGravado>;
const apiQue = (gravar: Gravar) => ({ gravarPedido: vi.fn(gravar) });
const funciona: Gravar = async () => ({ numero: 1 });
const falha = (status: number, codigo: ErroDaApi['codigo'] = 'interno') => async () => {
  throw new ErroDaApi(status, codigo, 'não deu');
};

describe('enviarAoHistorico', () => {
  it('manda o pedido na hora (antes de qualquer espera, para o clique continuar síncrono), com keepalive, e marca como gravado', async () => {
    const envios = armazem();
    const api = apiQue(funciona);
    const promessa = enviarAoHistorico({ api, envios, email: EMAIL, itens: [COLEIRA, CINTO], observacoes: 'obs', agora: AGORA });
    // Nenhum await aconteceu ainda: a chamada à API já saiu.
    expect(api.gravarPedido).toHaveBeenCalledTimes(1);
    expect(api.gravarPedido).toHaveBeenCalledWith({ identificador: 'identificador-0001-0000', enviadoEm: AGORA, itens: [COLEIRA, CINTO], observacoes: 'obs' }, { keepalive: true });
    expect(await promessa).toBe('gravado');
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
  });

  it('se a gravação falha, o envio fica pendente para uma nova tentativa, e a falha não chega a quem clicou', async () => {
    const envios = armazem();
    expect(await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA })).toBe('pendente');
    expect(envios.pendentes(EMAIL, AGORA)).toHaveLength(1);
  });

  it('reenviar o mesmo pedido manda o mesmo identificador (o servidor grava por cima)', async () => {
    const envios = armazem();
    const api = apiQue(funciona);
    await enviarAoHistorico({ api, envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    await enviarAoHistorico({ api, envios, email: EMAIL, itens: [CINTO], observacoes: 'depois', agora: AGORA + 5000 });
    expect(api.gravarPedido.mock.calls.map(([pedido]) => pedido.identificador)).toEqual(['identificador-0001-0000', 'identificador-0001-0000']);
  });
});

describe('tentarPendentes', () => {
  it('manda de novo o que ficou pendente, sem keepalive e com o mesmo identificador e a data do envio, e marca o que deu certo', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: 'obs', agora: AGORA });
    const api = apiQue(funciona);
    const r = await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 3_600_000 });
    expect(api.gravarPedido).toHaveBeenCalledWith({ identificador: 'identificador-0001-0000', enviadoEm: AGORA, itens: [CINTO], observacoes: 'obs' });
    expect([r.gravados.length, r.faltam.length]).toEqual([1, 0]);
    expect(envios.pendentes(EMAIL, AGORA + 3_600_000)).toEqual([]);
  });

  it('sem rede, ou com erro do servidor, o envio continua pendente e a tela sabe qual', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    for (const status of [0, 500, 502]) {
      const r = await tentarPendentes({ api: apiQue(falha(status)), envios, email: EMAIL, agora: AGORA + 1000 });
      expect([status, r.gravados.length, r.faltam.map((e) => e.enviadoEm)]).toEqual([status, 0, [AGORA]]);
    }
  });

  it('sessão que acabou (401) ou limite de envios (429): continua pendente e não insiste com os outros', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [COLEIRA], observacoes: '', agora: AGORA });
    for (const status of [401, 429]) {
      const api = apiQue(falha(status));
      const r = await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 1000 });
      expect([status, api.gravarPedido.mock.calls.length, r.faltam.length]).toEqual([status, 1, 2]);
    }
  });

  it('um pedido que o servidor recusa (400: nada dele está mais no catálogo) nunca vai dar certo: é descartado', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    const r = await tentarPendentes({ api: apiQue(falha(400, 'pedido-invalido')), envios, email: EMAIL, agora: AGORA + 1000 });
    expect([r.gravados.length, r.faltam.length, r.descartados.length]).toEqual([0, 0, 1]);
    expect(envios.pendentes(EMAIL, AGORA + 1000)).toEqual([]);
  });

  it('um 400 que não é a recusa do servidor (sem JSON, da borda ou de um proxy) não descarta o envio: ele continua pendente', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    const r = await tentarPendentes({ api: apiQue(falha(400, 'resposta')), envios, email: EMAIL, agora: AGORA + 1000 });
    expect([r.gravados.length, r.faltam.length, r.descartados.length]).toEqual([0, 1, 0]);
    expect(envios.pendentes(EMAIL, AGORA + 1000)).toHaveLength(1);
  });

  it('enquanto a primeira gravação ainda não voltou, o envio não é tentado de novo (nem aparece como "não entrou")', async () => {
    const envios = armazem();
    let responder!: (gravado: PedidoGravado) => void;
    const api = apiQue(() => new Promise<PedidoGravado>((resolve) => (responder = resolve)));
    const andamento = enviarAoHistorico({ api, envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    expect(pendentesParaTentar(envios, EMAIL, AGORA + 1000)).toEqual([]);
    expect(await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 1000 })).toEqual({ gravados: [], faltam: [], descartados: [] });
    expect(api.gravarPedido).toHaveBeenCalledTimes(1);
    responder({ numero: 1 });
    expect(await andamento).toBe('gravado');
  });

  it('se a primeira gravação falha, o envio passa a ser tentado de novo na próxima abertura', async () => {
    const envios = armazem();
    let falhar!: (erro: Error) => void;
    const andamento = enviarAoHistorico({ api: apiQue(() => new Promise<PedidoGravado>((_, rejeitar) => (falhar = rejeitar))), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    falhar(new Error('rede'));
    expect(await andamento).toBe('pendente');
    expect(pendentesParaTentar(envios, EMAIL, AGORA + 1000)).toHaveLength(1);
  });

  it('só tenta o que é da conta que entrou, e passadas 24 horas desiste', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    const api = apiQue(funciona);
    expect(await tentarPendentes({ api, envios, email: 'outro@loja.com.br', agora: AGORA + 1000 })).toEqual({ gravados: [], faltam: [], descartados: [] });
    expect(await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 25 * 3_600_000 })).toEqual({ gravados: [], faltam: [], descartados: [] });
    expect(api.gravarPedido).not.toHaveBeenCalled();
  });
});
