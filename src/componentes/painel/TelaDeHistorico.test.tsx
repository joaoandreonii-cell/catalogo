// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { ErroDaApi } from '@/lib/painel/api';
import { definirProduto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { TelaDeHistorico } from './TelaDeHistorico';
import { renderizarNoPainel } from './teste-central';

const noArNaPrimeira = (s: ServidorDeTeste) => ({
  intervaloMs: 10,
  limiteMs: 600_000,
  relogioMs: () => Date.now(),
  esperar: async () => void (s.versaoNoAr.commit = s.github.cabeca()),
});

/** Um repositório com 3 publicações do painel depois da inicial, em horas diferentes. */
async function comHistorico() {
  const servidor = await criarServidorDeTeste();
  const caminho = 'content/produtos/coleira-teste.json';
  const mudar = (nome: string, mensagem: string) => {
    servidor.avancar(3_600_000);
    return servidor.github.commitExterno({ [caminho]: `${JSON.stringify({ ...JSON.parse(servidor.github.texto(caminho)!), nome }, null, 2)}\n` }, mensagem);
  };
  const um = mudar('Versão um', 'Painel: altera Coleira Um');
  const dois = mudar('Versão dois', 'Painel: altera Coleira Dois');
  const tres = servidor.github.commitExterno({ 'content/cores.json': servidor.github.texto('content/cores.json')! + ' ' }, 'Ajuste manual das cores');
  return { servidor, um, dois, tres, caminho };
}

async function abrir(servidor: ServidorDeTeste, opcoes: Partial<Parameters<typeof renderizarNoPainel>[1]> = {}) {
  const painel = await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor, acompanhamento: noArNaPrimeira(servidor), ...opcoes });
  await screen.findByRole('list');
  return painel;
}

describe('TelaDeHistorico', () => {
  it('lista as publicações da mais nova para a mais antiga, com data, mensagem e origem', async () => {
    const { servidor } = await comHistorico();
    await abrir(servidor);
    const itens = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(itens).toHaveLength(4);
    expect(within(itens[0]).getByText('Ajuste manual das cores')).toBeInTheDocument();
    expect(within(itens[0]).getByText('Outra origem')).toBeInTheDocument();
    expect(within(itens[0]).getByText('Versão atual')).toBeInTheDocument();
    expect(within(itens[1]).getByText('Painel: altera Coleira Dois')).toBeInTheDocument();
    expect(within(itens[1]).getByText('Painel')).toBeInTheDocument();
    expect(within(itens[3]).getByText('Conteúdo inicial')).toBeInTheDocument();
    expect(within(itens[1]).getByText(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();
  });

  it('a versão atual não tem "Voltar"; as outras têm', async () => {
    const { servidor } = await comHistorico();
    await abrir(servidor);
    const botoes = screen.getAllByRole('button', { name: 'Voltar para esta versão' });
    expect(botoes.map((b) => (b as HTMLButtonElement).disabled)).toEqual([true, false, false, false]);
  });

  it('"Voltar para esta versão" pede confirmação e, confirmada, restaura o catálogo e chega a "No ar"', async () => {
    const { servidor, caminho } = await comHistorico();
    await abrir(servidor);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[2]);
    const dialogo = screen.getByRole('dialog', { name: 'Voltar para esta versão?' });
    expect(within(dialogo).getByText(/Painel: altera Coleira Um/)).toBeInTheDocument();
    expect(within(dialogo).getByText(/Isso desfaz as publicações feitas depois desta/)).toBeInTheDocument();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Voltar para esta versão' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(servidor.github.texto(caminho)).toContain('"nome": "Versão um"');
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(5));
    expect(screen.getByText(/Painel: volta o catálogo para a versão de/)).toBeInTheDocument();
  });

  it('"Desfazer a última publicação" volta para a penúltima, dizendo qual é', async () => {
    const { servidor, caminho } = await comHistorico();
    await abrir(servidor);
    const secao = screen.getByRole('region', { name: 'Desfazer a última publicação' });
    expect(within(secao).getByText(/Volta para a versão anterior a ela:.*Painel: altera Coleira Dois/)).toBeInTheDocument();
    fireEvent.click(within(secao).getByRole('button', { name: 'Desfazer a última publicação' }));
    const dialogo = screen.getByRole('dialog', { name: 'Desfazer a última publicação?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desfazer publicação' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(servidor.github.texto(caminho)).toContain('"nome": "Versão dois"');
  });

  it('cancelar a confirmação não restaura nada', async () => {
    const { servidor, tres } = await comHistorico();
    await abrir(servidor);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[1]);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Voltar para esta versão?' })).getByRole('button', { name: 'Cancelar' }));
    expect(servidor.github.cabeca()).toBe(tres);
  });

  it('com rascunho pendente, os botões ficam desabilitados e a tela explica', async () => {
    const { servidor } = await comHistorico();
    const { central } = await abrir(servidor);
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, resumo: 'Mudou.' })));
    expect(screen.getByRole('status')).toHaveTextContent('Publique ou descarte o rascunho antes de voltar uma versão.');
    for (const botao of screen.getAllByRole('button', { name: /Voltar para esta versão|Desfazer a última publicação/ })) expect(botao).toBeDisabled();
  });

  it('um erro da restauração aparece em português e dá para fechar', async () => {
    const { servidor } = await comHistorico();
    vi.spyOn(servidor.api, 'restaurar').mockRejectedValue(new ErroDaApi(404, 'versao-desconhecida', 'Essa versão não está entre as últimas 20 publicações do catálogo.'));
    await abrir(servidor);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[1]);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Voltar para esta versão?' })).getByRole('button', { name: 'Voltar para esta versão' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Essa versão não está entre as últimas 20 publicações do catálogo.');
    fireEvent.click(within(alerta).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('falha ao carregar a lista: mensagem e "Tentar de novo"', async () => {
    const { servidor } = await comHistorico();
    const historico = vi.spyOn(servidor.api, 'historico');
    historico.mockRejectedValueOnce(new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.'));
    await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor });
    expect(await screen.findByRole('alert')).toHaveTextContent('O GitHub não respondeu. Tente de novo.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('list')).toBeInTheDocument();
  });

  it('sessão expirada ao carregar: pergunta de novo pela sessão (e o molde manda para a entrada)', async () => {
    const { servidor } = await comHistorico();
    vi.spyOn(servidor.api, 'historico').mockRejectedValue(new ErroDaApi(401, 'nao-autenticado', 'Entre com a senha para continuar.'));
    const estado = vi.spyOn(servidor.api, 'estado');
    await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor });
    // Uma consulta ao abrir o painel e outra, da tela, quando o histórico respondeu 401.
    await waitFor(() => expect(estado.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('com o catálogo publicado inválido, o histórico ainda deixa voltar a uma versão boa', async () => {
    const arquivos = arquivosDoRepositorioDeTeste();
    const servidor = await criarServidorDeTeste(arquivos);
    await servidor.entrar();
    const boa = servidor.github.cabeca();
    servidor.github.commitExterno({ 'content/produtos/coleira-teste.json': JSON.stringify({ id: 'coleira-teste', nome: '' }) }, 'Painel: estragou');
    const { central } = await abrir(servidor);
    expect(central.obter().fase).toBe('conteudo-invalido');
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar para esta versão' })[1]);
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Voltar para esta versão?' })).getByRole('button', { name: 'Voltar para esta versão' }));
    expect(await screen.findByText('No ar ✓ (site e PDFs atualizados)')).toBeInTheDocument();
    expect(servidor.github.texto('content/produtos/coleira-teste.json')).toContain('"nome": "Coleira Teste"');
    expect(servidor.github.historico()[1].sha).not.toBe(boa);
    // Voltando a uma versão boa, o painel reabre sozinho (não fica preso no aviso de catálogo inválido).
    expect(central.obter().fase).toBe('pronto');
  });

  it('repositório sem publicações', async () => {
    const { servidor } = await comHistorico();
    vi.spyOn(servidor.api, 'historico').mockResolvedValue([]);
    await renderizarNoPainel(<TelaDeHistorico api={servidor.api} />, { servidor });
    expect(await screen.findByText('Ainda não há publicações.')).toBeInTheDocument();
  });
});
