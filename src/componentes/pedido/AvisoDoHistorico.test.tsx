// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PedidoGravado, PedidoParaGravar } from '@/lib/api/tipos';
import { ErroDaApi } from '@/lib/painel/api';
import { armazemPedido } from '@/lib/pedido/armazem';
import { criarArmazemDeEnvios } from '@/lib/pedido/envios';
import { enviarAoHistorico } from '@/lib/pedido/gravar-no-historico';
import { salvarItem } from '@/lib/pedido/pedido';
import { AvisoDoHistorico } from './AvisoDoHistorico';

const EMAIL = 'compras@boavista.com.br';
// 17:32 em UTC é 14:32 em Capinzal.
const ENVIADO = Date.UTC(2026, 10, 3, 17, 32);
const DEPOIS = ENVIADO + 3_600_000;
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };

function armazem() {
  const guardado = new Map<string, string>();
  const storage = { getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => void guardado.set(c, v), removeItem: (c: string) => void guardado.delete(c) } as Storage;
  let n = 0;
  return criarArmazemDeEnvios(() => storage, () => `identificador-${String(++n).padStart(4, '0')}-0000`);
}

type Gravar = (pedido: PedidoParaGravar) => Promise<PedidoGravado>;
const erro = (status: number, codigo: ErroDaApi['codigo'] = 'interno') => new ErroDaApi(status, codigo, 'não deu');

describe('AvisoDoHistorico', () => {
  let envios: ReturnType<typeof armazem>;
  const gravarPedido = vi.fn<Gravar>();
  const aoGravar = vi.fn();
  const mostrar = (email = EMAIL) => render(<AvisoDoHistorico email={email} api={{ gravarPedido }} envios={envios} aoGravar={aoGravar} agora={() => DEPOIS} />);

  beforeEach(() => {
    envios = armazem();
    gravarPedido.mockReset().mockResolvedValue({ numero: 1 });
    aoGravar.mockReset();
  });

  it('sem nenhum envio pendente, não mostra nada e não chama a API', async () => {
    const { container } = mostrar();
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
    expect(gravarPedido).not.toHaveBeenCalled();
  });

  it('avisa do pedido que não entrou, tenta de novo com o mesmo identificador e diz quando entrou', async () => {
    envios.registrar(EMAIL, [CINTO], 'obs', ENVIADO);
    mostrar();
    expect(screen.getByRole('status')).toHaveTextContent('Um pedido enviado em 03/11/2026 14:32 não entrou no seu histórico. Tentando de novo…');
    expect(await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.')).toBeInTheDocument();
    expect(gravarPedido).toHaveBeenCalledWith({ identificador: 'identificador-0001-0000', enviadoEm: ENVIADO, itens: [CINTO], observacoes: 'obs' });
    expect(aoGravar).toHaveBeenCalledOnce();
    expect(envios.pendentes(EMAIL, DEPOIS)).toEqual([]);
  });

  it('se a nova tentativa falha, diz que tenta de novo na próxima vez, e "Tentar agora" repete', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    gravarPedido.mockRejectedValueOnce(erro(0, 'rede'));
    mostrar();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Um pedido enviado em 03/11/2026 14:32 não entrou no seu histórico. Vamos tentar de novo na próxima vez que você abrir esta página.',
    );
    expect(aoGravar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar agora' }));
    const entrou = await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.');
    expect(screen.queryByRole('button', { name: 'Tentar agora' })).toBeNull();
    expect(aoGravar).toHaveBeenCalledOnce();
    // O botão que a pessoa tocou saiu da tela: o foco vai para o resultado, e não volta ao topo da página.
    await waitFor(() => expect(entrou.parentElement).toHaveFocus());
  });

  it('"Tentar agora" tocado assim que aparece também leva o foco ao resultado novo', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    gravarPedido.mockRejectedValueOnce(erro(0, 'rede'));
    // O observador roda logo que o botão entra na página, antes dos efeitos (useEffect) do resultado que falhou: é a ordem que, de vez
    // em quando, também acontecia com o clique depois do findByRole.
    const observador = new MutationObserver(() => {
      const botao = screen.queryByRole('button', { name: 'Tentar agora' });
      if (!botao) return;
      observador.disconnect();
      fireEvent.click(botao);
    });
    observador.observe(document.body, { childList: true, subtree: true });
    mostrar();
    const entrou = await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.');
    expect(gravarPedido).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(entrou.parentElement).toHaveFocus());
  });

  it('vários pedidos: diz quantos e quando foram enviados', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 7 } }], '', ENVIADO + 60_000);
    gravarPedido.mockRejectedValue(erro(500));
    mostrar();
    expect(await screen.findByRole('alert')).toHaveTextContent('2 pedidos enviados (03/11/2026 14:32 e 03/11/2026 14:33) não entraram no seu histórico.');
  });

  it('um pedido que o servidor recusa (os produtos saíram do catálogo) é descartado, com a explicação', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    gravarPedido.mockRejectedValue(erro(400, 'pedido-invalido'));
    mostrar();
    expect(await screen.findByText('Um pedido enviado em 03/11/2026 14:32 não pôde ser guardado no seu histórico: os produtos dele saíram do catálogo.')).toBeInTheDocument();
    expect(envios.pendentes(EMAIL, DEPOIS)).toEqual([]);
  });

  it('a gravação do clique ainda a caminho não vira "não entrou no seu histórico" (a pessoa limpou o pedido e o aviso montou de novo)', async () => {
    let responder!: (gravado: PedidoGravado) => void;
    gravarPedido.mockReturnValueOnce(new Promise<PedidoGravado>((resolve) => (responder = resolve)));
    const andamento = enviarAoHistorico({ api: { gravarPedido }, envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: ENVIADO });
    const { container } = mostrar();
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
    expect(gravarPedido).toHaveBeenCalledOnce();
    responder({ numero: 1 });
    expect(await andamento).toBe('gravado');
  });

  it('uma nova tentativa que dá certo com o pedido já vazio esquece o envio gravado: o mesmo pedido refeito depois é outro pedido', async () => {
    armazemPedido.esquecer();
    const primeiro = envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    mostrar();
    await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.');
    expect(envios.registrar(EMAIL, [CINTO], '', DEPOIS).identificador).not.toBe(primeiro.identificador);
  });

  it('com um pedido em montagem, o envio gravado fica (reenviar o mesmo pedido, depois de "Não, manter", grava por cima)', async () => {
    armazemPedido.esquecer();
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    const primeiro = envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    mostrar();
    await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.');
    expect(envios.registrar(EMAIL, [CINTO], '', DEPOIS).identificador).toBe(primeiro.identificador);
    armazemPedido.esquecer();
  });

  it('só tenta o que é da conta que entrou', async () => {
    envios.registrar('outro@loja.com.br', [CINTO], '', ENVIADO);
    const { container } = mostrar();
    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(gravarPedido).not.toHaveBeenCalled();
  });
});
