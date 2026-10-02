// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { resumirPedido } from '@/lib/pedido/resumo';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { EnvioPedido } from './EnvioPedido';
import { usePedido } from './usePedido';

const produtos = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z').produtos;
const WHATSAPP = '554935552636';

function Envio({ limiteMensagem }: { limiteMensagem?: number }) {
  const pedido = usePedido();
  return (
    <EnvioPedido
      itens={resumirPedido(pedido, produtos)}
      lojista={pedido.lojista}
      whatsapp={WHATSAPP}
      nomeLoja="Real Acessórios"
      limiteMensagem={limiteMensagem}
    />
  );
}

const campo = (nome: string | RegExp) => screen.getByRole('textbox', { name: nome });
const digitar = (nome: string | RegExp, valor: string) => fireEvent.change(campo(nome), { target: { value: valor } });

function preencher() {
  digitar('Nome da loja ou razão social', 'Pet Shop Exemplo Ltda');
  digitar('Cidade', 'Chapecó');
  fireEvent.change(screen.getByRole('combobox', { name: 'UF' }), { target: { value: 'SC' } });
  digitar('Comprador', 'Maria');
}

const MENSAGEM = [
  '*PEDIDO · Real Acessórios*',
  'Gerado em 01/10/2026 14:32 pelo catálogo online',
  'Loja: Pet Shop Exemplo Ltda',
  'Cidade: Chapecó/SC · Comprador: Maria',
  '',
  '*1) Cinto Teste* (Ref. 1727)',
  'Quantidade: 6 un.',
  '',
  '*Total: 6 un. em 1 produto*',
].join('\n');

describe('EnvioPedido', () => {
  const abrir = vi.fn();
  const escrever = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    abrir.mockReset().mockReturnValue(null);
    vi.spyOn(window, 'open').mockImplementation(abrir);
    escrever.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: escrever } });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 1, 14, 32));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('grava cada campo no pedido enquanto o lojista digita', () => {
    render(<Envio />);
    digitar('Cidade', 'Joaçaba');
    expect(armazemPedido.obter().lojista.cidade).toBe('Joaçaba');
    expect(campo('Cidade')).toHaveValue('Joaçaba');
  });

  it('com campos faltando, mostra os erros, foca o primeiro e não abre o WhatsApp', () => {
    render(<Envio />);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Confira os campos destacados.');
    expect(campo('Nome da loja ou razão social')).toHaveFocus();
    expect(campo('Nome da loja ou razão social')).toHaveAttribute('aria-invalid', 'true');
    expect(campo('Nome da loja ou razão social')).toHaveAccessibleDescription('Informe o nome da loja ou a razão social.');
    expect(screen.getByText('Escolha a UF.')).toBeInTheDocument();
    digitar('Nome da loja ou razão social', 'Pet Shop');
    expect(screen.queryByText('Informe o nome da loja ou a razão social.')).toBeNull();
  });

  it('CNPJ é opcional, mas, se preenchido, precisa ser válido', () => {
    render(<Envio />);
    preencher();
    digitar(/^CNPJ/, '11.222.333/0001-82');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).not.toHaveBeenCalled();
    expect(campo(/^CNPJ/)).toHaveFocus();
    expect(screen.getByText('CNPJ inválido. Confira os números e as letras.')).toBeInTheDocument();
    digitar(/^CNPJ/, '12.abc.345/01de-35');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).toHaveBeenCalledTimes(1);
  });

  it('mensagem curta: abre o wa.me com o texto e pergunta "Conseguiu enviar?"', () => {
    render(<Envio />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    const link = linkWhatsApp(WHATSAPP, MENSAGEM);
    expect(abrir).toHaveBeenCalledWith(link, '_blank', 'noopener');
    expect(escrever).not.toHaveBeenCalled();
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    expect(within(dialogo).getByRole('link', { name: 'abra a conversa por aqui' })).toHaveAttribute('href', link);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sim, limpar pedido' }));
    expect(armazemPedido.obter().itens).toEqual([]);
    expect(armazemPedido.obter().lojista.loja).toBe('Pet Shop Exemplo Ltda');
  });

  it('"Não, manter" fecha a pergunta e mantém o pedido', () => {
    render(<Envio />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Não, manter' }));
    expect(dialogo).not.toHaveAttribute('open');
    expect(armazemPedido.obter().itens).toHaveLength(1);
  });

  it('mensagem acima do limite: copia, abre o wa.me sem texto e pede para colar', async () => {
    render(<Envio limiteMensagem={10} />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(escrever).toHaveBeenCalledWith(MENSAGEM);
    expect(abrir).toHaveBeenCalledWith(`https://wa.me/${WHATSAPP}`, '_blank', 'noopener');
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    expect(await within(dialogo).findByText('cole a mensagem na conversa')).toBeInTheDocument();
  });

  it('mensagem acima do limite e cópia que falha: mostra o texto para copiar à mão', async () => {
    escrever.mockRejectedValue(new Error('negado'));
    render(<Envio limiteMensagem={10} />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    expect(await within(dialogo).findByRole('textbox', { name: 'Mensagem do pedido' })).toHaveValue(MENSAGEM);
  });

  it('"Copiar pedido" valida, copia a mesma mensagem e confirma; se falhar, mostra o texto', async () => {
    render(<Envio />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
    expect(escrever).not.toHaveBeenCalled();
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
    expect(escrever).toHaveBeenCalledWith(MENSAGEM);
    expect(await screen.findByText('Pedido copiado. Cole onde quiser enviar.')).toBeInTheDocument();
    escrever.mockRejectedValue(new Error('negado'));
    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
    expect(await screen.findByRole('textbox', { name: 'Mensagem do pedido' })).toHaveValue(MENSAGEM);
  });

  it('"Limpar pedido" pede confirmação e mantém os dados da loja', () => {
    render(<Envio />);
    digitar('Comprador', 'Maria');
    fireEvent.click(screen.getByRole('button', { name: 'Limpar pedido' }));
    const dialogo = screen.getByRole('dialog', { name: 'Limpar o pedido?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Limpar pedido' }));
    expect(armazemPedido.obter().itens).toEqual([]);
    expect(armazemPedido.obter().lojista.comprador).toBe('Maria');
  });
});
