// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErroDaApi } from '@/lib/painel/api';
import { criarArmazemEmMemoria } from '@/lib/painel/armazem';
import { definirProduto } from '@/lib/painel/rascunho';
import type { ServidorDeTeste } from '@/lib/painel/teste-painel';
import { AvisosDoRascunho } from './AvisosDoRascunho';
import { renderizarNoPainel } from './teste-central';

/** A pessoa mexe na coleira, a outra pessoa mexe direto no repositório, e o painel é aberto de novo. */
async function reabrirDepoisDeMudarPorFora(mudar: (s: ServidorDeTeste) => void) {
  const painel = await renderizarNoPainel(<AvisosDoRascunho />);
  const { central, servidor } = painel;
  const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
  act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Minha Coleira' })));
  await act(() => central.salvarAgora());
  mudar(servidor);
  await act(() => central.iniciar());
  return painel;
}

const mudarProdutoPorFora = (s: ServidorDeTeste, id: string, nome: string) => {
  const caminho = `content/produtos/${id}.json`;
  s.github.commitExterno({ [caminho]: `${JSON.stringify({ ...JSON.parse(s.github.texto(caminho)!), nome }, null, 2)}\n` });
};

describe('AvisosDoRascunho', () => {
  describe('descartar o rascunho', () => {
    async function comAlteracao() {
      const painel = await renderizarNoPainel(<AvisosDoRascunho />);
      const coleira = painel.central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
      act(() => painel.central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Outro nome' })));
      return painel;
    }

    it('com alterações, diz quantas e oferece "Descartar rascunho"', async () => {
      await comAlteracao();
      expect(screen.getByText('O rascunho tem 1 alteração, guardada neste navegador.')).toBeInTheDocument();
    });

    it('pede confirmação, e só então descarta (o catálogo publicado não muda)', async () => {
      const { central } = await comAlteracao();
      fireEvent.click(screen.getByRole('button', { name: 'Descartar rascunho' }));
      const dialogo = screen.getByRole('dialog', { name: 'Descartar o rascunho?' });
      expect(central.obter().alteracoes).toBe(1);
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Descartar rascunho' }));
      expect(central.obter().alteracoes).toBe(0);
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira Teste');
      expect(screen.queryByText(/O rascunho tem/)).toBeNull();
    });

    it('cancelar mantém o rascunho', async () => {
      const { central } = await comAlteracao();
      fireEvent.click(screen.getByRole('button', { name: 'Descartar rascunho' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Descartar o rascunho?' })).getByRole('button', { name: 'Cancelar' }));
      expect(central.obter().alteracoes).toBe(1);
    });
  });

  it('sem nada a avisar, não escreve nada', async () => {
    await renderizarNoPainel(<AvisosDoRascunho />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Descartar rascunho' })).toBeNull();
  });

  it('avisa quando este navegador não guarda o rascunho (sem IndexedDB)', async () => {
    await renderizarNoPainel(<AvisosDoRascunho />, { armazem: criarArmazemEmMemoria() });
    expect(screen.getByRole('status')).toHaveTextContent('Este navegador não permite guardar o rascunho: ele se perde se você fechar a página.');
  });

  it('sem armazenamento, a contagem não diz "guardada neste navegador" (não está): diz que se perde ao fechar', async () => {
    const { central } = await renderizarNoPainel(<AvisosDoRascunho />, { armazem: criarArmazemEmMemoria() });
    act(() => central.editar((r, base) => definirProduto(r, base, { ...base.conteudo.produtos[0], nome: 'Outro' })));
    expect(screen.getByText('O rascunho tem 1 alteração, que se perde se você fechar a página.')).toBeInTheDocument();
    expect(screen.queryByText(/guardada neste navegador/)).toBeNull();
  });

  it('avisa quando a gravação do rascunho falhou', async () => {
    const armazem = { ...criarArmazemEmMemoria(), persistente: true, gravar: () => Promise.reject(new Error('cota cheia')) };
    const { central } = await renderizarNoPainel(<AvisosDoRascunho />, { armazem });
    act(() => central.editar((r, base) => definirProduto(r, base, { ...base.conteudo.produtos[0], nome: 'Outro' })));
    await act(() => central.salvarAgora());
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível guardar o rascunho neste navegador.');
  });

  it('se o catálogo novo não pôde ser lido depois de publicar, avisa e oferece "Recarregar o catálogo"', async () => {
    const painel = await renderizarNoPainel(<AvisosDoRascunho />);
    const { central, servidor } = painel;
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Nome Publicado' })));
    const consulta = vi.spyOn(servidor.api, 'estado').mockRejectedValue(new ErroDaApi(0, 'rede', 'Sem conexão'));
    await act(async () => {
      await central.publicar();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('A publicação foi feita, mas não deu para atualizar esta tela. O que aparece pode ser o catálogo de antes.');
    consulta.mockRestore();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Recarregar o catálogo' }));
    });
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Nome Publicado');
  });

  it('o catálogo publicado mudou em outro arquivo: aviso, sem conflito, e "Entendi" fecha', async () => {
    await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'cinto-teste', 'Cinto Novo'));
    const aviso = screen.getByText(/O catálogo publicado mudou desde o início deste rascunho/);
    expect(aviso).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /mudou.*no catálogo publicado/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Entendi' }));
    expect(screen.queryByText(/O catálogo publicado mudou desde o início/)).toBeNull();
  });

  it('o aviso de conflito não é um título: ele aparece acima do h1 da tela, e um h2 antes do h1 bagunça o mapa de títulos', async () => {
    await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
    expect(screen.getByRole('region', { name: 'Um item mudou no catálogo publicado' })).toBeInTheDocument();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('o mesmo arquivo mudou nos dois lados: lista o conflito, com as duas saídas, e "manter a minha" resolve', async () => {
    const { central } = await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
    const secao = screen.getByRole('region', { name: 'Um item mudou no catálogo publicado' });
    expect(within(secao).getByText('Minha Coleira')).toBeInTheDocument();
    expect(within(secao).getByText('Outra publicação também alterou este item.')).toBeInTheDocument();
    expect(within(secao).getByRole('button', { name: 'Descartar minhas alterações neste item' })).toBeInTheDocument();
    fireEvent.click(within(secao).getByRole('button', { name: 'Manter a minha versão' }));
    expect(screen.queryByRole('region')).toBeNull();
    expect(central.obter()).toMatchObject({ conflitos: [], alteracoes: 1 });
  });

  it('"descartar minhas alterações neste item" volta o produto para o publicado', async () => {
    const { central } = await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Coleira da Outra Pessoa'));
    fireEvent.click(screen.getByRole('button', { name: 'Descartar minhas alterações neste item' }));
    expect(central.obter().alteracoes).toBe(0);
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'coleira-teste')?.nome).toBe('Coleira da Outra Pessoa');
  });

  it('vários conflitos: o título diz quantos', async () => {
    const painel = await renderizarNoPainel(<AvisosDoRascunho />);
    const { central, servidor } = painel;
    const [a, b] = central.obter().base!.conteudo.produtos;
    act(() => {
      central.editar((r, base) => definirProduto(r, base, { ...a, nome: 'Mudei A' }));
      central.editar((r, base) => definirProduto(r, base, { ...b, nome: 'Mudei B' }));
    });
    await act(() => central.salvarAgora());
    mudarProdutoPorFora(servidor, a.id, 'Dela A');
    mudarProdutoPorFora(servidor, b.id, 'Dela B');
    await act(() => central.iniciar());
    expect(screen.getByRole('region', { name: '2 itens mudaram no catálogo publicado' })).toBeInTheDocument();
  });

  it('o que já estava publicado igual sai do rascunho e é dito', async () => {
    await reabrirDepoisDeMudarPorFora((s) => mudarProdutoPorFora(s, 'coleira-teste', 'Minha Coleira'));
    expect(screen.getByText(/Este item já estava publicado e saiu do rascunho: Minha Coleira\./)).toBeInTheDocument();
  });
});
